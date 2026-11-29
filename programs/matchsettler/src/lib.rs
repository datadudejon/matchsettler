use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f");

#[program]
pub mod matchsettler {
    use super::*;

    /// Buyer creates a Purchase Order and deposits maximum escrow (ordered_qty * unit_price + max_surcharge).
    pub fn create_po(
        ctx: Context<CreatePo>,
        po_id: u64,
        supplier: Pubkey,
        inspector: Pubkey,
        unit_price: u64,
        ordered_qty: u64,
        tolerance_bps: u16,
        max_surcharge: u64,
    ) -> Result<()> {
        require!(ordered_qty > 0, MatchSettlerError::InvalidQuantity);
        require!(unit_price > 0, MatchSettlerError::InvalidPrice);
        require!(tolerance_bps <= 5_000, MatchSettlerError::InvalidTolerance);

        let base_total = ordered_qty
            .checked_mul(unit_price)
            .ok_or(MatchSettlerError::MathOverflow)?;
        let escrow_amount = base_total
            .checked_add(max_surcharge)
            .ok_or(MatchSettlerError::MathOverflow)?;

        let po = &mut ctx.accounts.purchase_order;
        po.po_id = po_id;
        po.buyer = ctx.accounts.buyer.key();
        po.supplier = supplier;
        po.inspector = inspector;
        po.mint = ctx.accounts.mint.key();
        po.unit_price = unit_price;
        po.ordered_qty = ordered_qty;
        po.tolerance_bps = tolerance_bps;
        po.max_surcharge = max_surcharge;
        po.escrow_amount = escrow_amount;
        po.received_qty = 0;
        po.damaged_qty = 0;
        po.grn_hash = [0u8; 32];
        po.invoiced_amount = 0;
        po.invoice_hash = [0u8; 32];
        po.status = PoStatus::Funded;
        po.dispute_reason = DisputeReason::None;
        po.bump = ctx.bumps.purchase_order;

        // Transfer escrow funds from buyer ATA to PO vault ATA
        let cpi_accounts = Transfer {
            from: ctx.accounts.buyer_token_account.to_account_info(),
            to: ctx.accounts.vault.to_account_info(),
            authority: ctx.accounts.buyer.to_account_info(),
        };
        let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
        token::transfer(cpi_ctx, escrow_amount)?;

        emit!(PoCreated {
            po_id,
            buyer: po.buyer,
            supplier,
            inspector,
            escrow_amount,
        });

        Ok(())
    }

    /// Warehouse inspector records the Goods Received Note (GRN) on-chain.
    pub fn record_grn(
        ctx: Context<RecordGrn>,
        received_qty: u64,
        damaged_qty: u64,
        grn_hash: [u8; 32],
    ) -> Result<()> {
        let po = &mut ctx.accounts.purchase_order;
        require!(
            po.status == PoStatus::Funded,
            MatchSettlerError::InvalidPoStatus
        );
        require!(
            damaged_qty <= received_qty,
            MatchSettlerError::InvalidQuantity
        );

        po.received_qty = received_qty;
        po.damaged_qty = damaged_qty;
        po.grn_hash = grn_hash;
        po.status = PoStatus::GrnRecorded;

        emit!(GrnRecorded {
            po_id: po.po_id,
            inspector: ctx.accounts.inspector.key(),
            received_qty,
            damaged_qty,
        });

        Ok(())
    }

    /// Supplier submits an invoice; the program runs deterministic 3-way match math.
    /// If within tolerance, it auto-settles to the supplier and refunds excess to the buyer.
    /// Otherwise, it marks the PO as Disputed with a structured reason.
    pub fn submit_invoice_and_settle(
        ctx: Context<SubmitInvoiceAndSettle>,
        invoiced_qty: u64,
        invoiced_unit_price: u64,
        surcharge_amount: u64,
        invoice_hash: [u8; 32],
    ) -> Result<()> {
        let po = &mut ctx.accounts.purchase_order;
        require!(
            po.status == PoStatus::GrnRecorded,
            MatchSettlerError::InvalidPoStatus
        );

        let accepted_qty = po
            .received_qty
            .checked_sub(po.damaged_qty)
            .ok_or(MatchSettlerError::MathOverflow)?;

        let invoiced_base = invoiced_qty
            .checked_mul(invoiced_unit_price)
            .ok_or(MatchSettlerError::MathOverflow)?;
        let total_invoiced = invoiced_base
            .checked_add(surcharge_amount)
            .ok_or(MatchSettlerError::MathOverflow)?;

        po.invoiced_amount = total_invoiced;
        po.invoice_hash = invoice_hash;

        // 1. Check surcharge ceiling
        if surcharge_amount > po.max_surcharge {
            po.status = PoStatus::Disputed;
            po.dispute_reason = DisputeReason::SurchargeExceeded;
            emit!(DisputeRaised {
                po_id: po.po_id,
                reason: DisputeReason::SurchargeExceeded,
                total_invoiced,
            });
            return Ok(());
        }

        // 2. Check quantity variance against accepted_qty within tolerance_bps
        let qty_diff = invoiced_qty.abs_diff(accepted_qty);
        let max_qty_variance = (accepted_qty as u128)
            .checked_mul(po.tolerance_bps as u128)
            .ok_or(MatchSettlerError::MathOverflow)?
            / 10_000;
        if (qty_diff as u128) > max_qty_variance {
            po.status = PoStatus::Disputed;
            po.dispute_reason = DisputeReason::QtyMismatch;
            emit!(DisputeRaised {
                po_id: po.po_id,
                reason: DisputeReason::QtyMismatch,
                total_invoiced,
            });
            return Ok(());
        }

        // 3. Check unit price variance against po.unit_price within tolerance_bps
        let price_diff = invoiced_unit_price.abs_diff(po.unit_price);
        let max_price_variance = (po.unit_price as u128)
            .checked_mul(po.tolerance_bps as u128)
            .ok_or(MatchSettlerError::MathOverflow)?
            / 10_000;
        if (price_diff as u128) > max_price_variance {
            po.status = PoStatus::Disputed;
            po.dispute_reason = DisputeReason::PriceMismatch;
            emit!(DisputeRaised {
                po_id: po.po_id,
                reason: DisputeReason::PriceMismatch,
                total_invoiced,
            });
            return Ok(());
        }

        // 4. Cap payout at funded escrow_amount and settle immediately
        require!(
            total_invoiced <= po.escrow_amount,
            MatchSettlerError::InsufficientEscrow
        );

        let refund_amount = po
            .escrow_amount
            .checked_sub(total_invoiced)
            .ok_or(MatchSettlerError::MathOverflow)?;

        let po_id_bytes = po.po_id.to_le_bytes();
        let seeds: &[&[u8]] = &[
            b"po",
            po.buyer.as_ref(),
            &po_id_bytes,
            &[po.bump],
        ];
        let signer_seeds = &[seeds];

        if total_invoiced > 0 {
            let pay_ctx = CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.supplier_token_account.to_account_info(),
                    authority: po.to_account_info(),
                },
                signer_seeds,
            );
            token::transfer(pay_ctx, total_invoiced)?;
        }

        if refund_amount > 0 {
            let refund_ctx = CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.buyer_token_account.to_account_info(),
                    authority: po.to_account_info(),
                },
                signer_seeds,
            );
            token::transfer(refund_ctx, refund_amount)?;
        }

        po.status = PoStatus::Settled;
        po.dispute_reason = DisputeReason::None;

        emit!(PoSettled {
            po_id: po.po_id,
            paid_to_supplier: total_invoiced,
            refunded_to_buyer: refund_amount,
        });

        Ok(())
    }

    /// Buyer resolves a Disputed PO by approving a partial (or zero) payout and refunding the rest.
    pub fn resolve_dispute(
        ctx: Context<ResolveDispute>,
        approved_payout_amount: u64,
    ) -> Result<()> {
        let po = &mut ctx.accounts.purchase_order;
        require!(
            po.status == PoStatus::Disputed,
            MatchSettlerError::InvalidPoStatus
        );
        require!(
            approved_payout_amount <= po.escrow_amount,
            MatchSettlerError::InsufficientEscrow
        );

        let refund_amount = po
            .escrow_amount
            .checked_sub(approved_payout_amount)
            .ok_or(MatchSettlerError::MathOverflow)?;

        let po_id_bytes = po.po_id.to_le_bytes();
        let seeds: &[&[u8]] = &[
            b"po",
            po.buyer.as_ref(),
            &po_id_bytes,
            &[po.bump],
        ];
        let signer_seeds = &[seeds];

        if approved_payout_amount > 0 {
            let pay_ctx = CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.supplier_token_account.to_account_info(),
                    authority: po.to_account_info(),
                },
                signer_seeds,
            );
            token::transfer(pay_ctx, approved_payout_amount)?;
        }

        if refund_amount > 0 {
            let refund_ctx = CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.buyer_token_account.to_account_info(),
                    authority: po.to_account_info(),
                },
                signer_seeds,
            );
            token::transfer(refund_ctx, refund_amount)?;
        }

        po.status = if approved_payout_amount > 0 {
            PoStatus::Settled
        } else {
            PoStatus::Refunded
        };

        emit!(DisputeResolved {
            po_id: po.po_id,
            approved_payout_amount,
            refunded_to_buyer: refund_amount,
        });

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(po_id: u64)]
pub struct CreatePo<'info> {
    #[account(mut)]
    pub buyer: Signer<'info>,
    pub mint: Account<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = buyer
    )]
    pub buyer_token_account: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = buyer,
        space = 8 + PurchaseOrder::INIT_SPACE,
        seeds = [b"po", buyer.key().as_ref(), &po_id.to_le_bytes()],
        bump
    )]
    pub purchase_order: Account<'info, PurchaseOrder>,
    #[account(
        init,
        payer = buyer,
        associated_token::mint = mint,
        associated_token::authority = purchase_order
    )]
    pub vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RecordGrn<'info> {
    pub inspector: Signer<'info>,
    #[account(
        mut,
        has_one = inspector @ MatchSettlerError::UnauthorizedInspector
    )]
    pub purchase_order: Account<'info, PurchaseOrder>,
}

#[derive(Accounts)]
pub struct SubmitInvoiceAndSettle<'info> {
    pub supplier: Signer<'info>,
    #[account(
        mut,
        has_one = supplier @ MatchSettlerError::UnauthorizedSupplier
    )]
    pub purchase_order: Account<'info, PurchaseOrder>,
    #[account(
        mut,
        associated_token::mint = purchase_order.mint,
        associated_token::authority = purchase_order
    )]
    pub vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = purchase_order.mint,
        token::authority = purchase_order.supplier
    )]
    pub supplier_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = purchase_order.mint,
        token::authority = purchase_order.buyer
    )]
    pub buyer_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ResolveDispute<'info> {
    pub buyer: Signer<'info>,
    #[account(
        mut,
        has_one = buyer @ MatchSettlerError::UnauthorizedBuyer
    )]
    pub purchase_order: Account<'info, PurchaseOrder>,
    #[account(
        mut,
        associated_token::mint = purchase_order.mint,
        associated_token::authority = purchase_order
    )]
    pub vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = purchase_order.mint,
        token::authority = purchase_order.supplier
    )]
    pub supplier_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = purchase_order.mint,
        token::authority = purchase_order.buyer
    )]
    pub buyer_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[account]
#[derive(InitSpace)]
pub struct PurchaseOrder {
    pub po_id: u64,
    pub buyer: Pubkey,
    pub supplier: Pubkey,
    pub inspector: Pubkey,
    pub mint: Pubkey,
    pub unit_price: u64,
    pub ordered_qty: u64,
    pub tolerance_bps: u16,
    pub max_surcharge: u64,
    pub escrow_amount: u64,
    pub received_qty: u64,
    pub damaged_qty: u64,
    pub grn_hash: [u8; 32],
    pub invoiced_amount: u64,
    pub invoice_hash: [u8; 32],
    pub status: PoStatus,
    pub dispute_reason: DisputeReason,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum PoStatus {
    Funded,
    GrnRecorded,
    Settled,
    Disputed,
    Refunded,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum DisputeReason {
    None,
    QtyMismatch,
    PriceMismatch,
    SurchargeExceeded,
}

#[event]
pub struct PoCreated {
    pub po_id: u64,
    pub buyer: Pubkey,
    pub supplier: Pubkey,
    pub inspector: Pubkey,
    pub escrow_amount: u64,
}

#[event]
pub struct GrnRecorded {
    pub po_id: u64,
    pub inspector: Pubkey,
    pub received_qty: u64,
    pub damaged_qty: u64,
}

#[event]
pub struct PoSettled {
    pub po_id: u64,
    pub paid_to_supplier: u64,
    pub refunded_to_buyer: u64,
}

#[event]
pub struct DisputeRaised {
    pub po_id: u64,
    pub reason: DisputeReason,
    pub total_invoiced: u64,
}

#[event]
pub struct DisputeResolved {
    pub po_id: u64,
    pub approved_payout_amount: u64,
    pub refunded_to_buyer: u64,
}

#[error_code]
pub enum MatchSettlerError {
    #[msg("Quantity must be greater than zero and damaged cannot exceed received.")]
    InvalidQuantity,
    #[msg("Unit price must be greater than zero.")]
    InvalidPrice,
    #[msg("Tolerance cannot exceed 5000 bps (50%).")]
    InvalidTolerance,
    #[msg("Arithmetic overflow occurred.")]
    MathOverflow,
    #[msg("Purchase order is not in the required status for this action.")]
    InvalidPoStatus,
    #[msg("Insufficient funds in purchase order escrow.")]
    InsufficientEscrow,
    #[msg("Signer is not the designated warehouse inspector.")]
    UnauthorizedInspector,
    #[msg("Signer is not the designated supplier.")]
    UnauthorizedSupplier,
    #[msg("Signer is not the designated buyer.")]
    UnauthorizedBuyer,
}
