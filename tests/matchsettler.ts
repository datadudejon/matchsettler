import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Matchsettler } from "../target/types/matchsettler";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
} from "@solana/spl-token";
import { assert } from "chai";

describe("matchsettler", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Matchsettler as Program<Matchsettler>;
  const buyer = provider.wallet as anchor.Wallet;
  const supplier = anchor.web3.Keypair.generate();
  const inspector = anchor.web3.Keypair.generate();

  let mint: anchor.web3.PublicKey;
  let buyerAta: anchor.web3.PublicKey;
  let supplierAta: anchor.web3.PublicKey;

  before(async () => {
    mint = await createMint(
      provider.connection,
      buyer.payer,
      buyer.publicKey,
      null,
      6
    );

    const buyerTokenAccount = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      buyer.payer,
      mint,
      buyer.publicKey
    );
    buyerAta = buyerTokenAccount.address;

    const supplierTokenAccount = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      buyer.payer,
      mint,
      supplier.publicKey
    );
    supplierAta = supplierTokenAccount.address;

    await mintTo(
      provider.connection,
      buyer.payer,
      mint,
      buyerAta,
      buyer.payer,
      10_000_000_000 // 10,000 USDC (6 decimals)
    );
  });

  it("Auto-settles a matching 3-way PO / GRN / Invoice", async () => {
    const poId = new anchor.BN(1001);
    const unitPrice = new anchor.BN(10_000_000); // $10
    const orderedQty = new anchor.BN(100);
    const toleranceBps = 200; // 2%
    const maxSurcharge = new anchor.BN(50_000_000); // $50

    const [poPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("po"),
        buyer.publicKey.toBuffer(),
        poId.toArrayLike(Buffer, "le", 8),
      ],
      program.programId
    );

    const vault = anchor.utils.token.associatedAddress({
      mint,
      owner: poPda,
    });

    await program.methods
      .createPo(
        poId,
        supplier.publicKey,
        inspector.publicKey,
        unitPrice,
        orderedQty,
        toleranceBps,
        maxSurcharge
      )
      .accounts({
        buyer: buyer.publicKey,
        mint,
        buyerTokenAccount: buyerAta,
        purchaseOrder: poPda,
        vault,
      })
      .rpc();

    const grnHash = Array.from(Buffer.alloc(32, 1));
    await program.methods
      .recordGrn(new anchor.BN(100), new anchor.BN(0), grnHash)
      .accounts({
        inspector: inspector.publicKey,
        purchaseOrder: poPda,
      })
      .signers([inspector])
      .rpc();

    const invoiceHash = Array.from(Buffer.alloc(32, 2));
    await program.methods
      .submitInvoiceAndSettle(
        new anchor.BN(100),
        unitPrice,
        new anchor.BN(25_000_000), // $25 surcharge (< $50 max)
        invoiceHash
      )
      .accounts({
        supplier: supplier.publicKey,
        purchaseOrder: poPda,
        vault,
        supplierTokenAccount: supplierAta,
        buyerTokenAccount: buyerAta,
      })
      .signers([supplier])
      .rpc();

    const poAccount = await program.account.purchaseOrder.fetch(poPda);
    assert.ok("settled" in poAccount.status);

    const supplierBalance = await getAccount(provider.connection, supplierAta);
    assert.equal(Number(supplierBalance.amount), 1_025_000_000);
  });

  it("Flags Disputed on quantity mismatch and resolves partial payout", async () => {
    const poId = new anchor.BN(1002);
    const unitPrice = new anchor.BN(10_000_000); // $10
    const orderedQty = new anchor.BN(100);
    const toleranceBps = 200; // 2%
    const maxSurcharge = new anchor.BN(50_000_000); // $50

    const [poPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("po"),
        buyer.publicKey.toBuffer(),
        poId.toArrayLike(Buffer, "le", 8),
      ],
      program.programId
    );

    const vault = anchor.utils.token.associatedAddress({
      mint,
      owner: poPda,
    });

    await program.methods
      .createPo(
        poId,
        supplier.publicKey,
        inspector.publicKey,
        unitPrice,
        orderedQty,
        toleranceBps,
        maxSurcharge
      )
      .accounts({
        buyer: buyer.publicKey,
        mint,
        buyerTokenAccount: buyerAta,
        purchaseOrder: poPda,
        vault,
      })
      .rpc();

    // Only 90 received (10% short, exceeds 2% tolerance)
    const grnHash = Array.from(Buffer.alloc(32, 3));
    await program.methods
      .recordGrn(new anchor.BN(90), new anchor.BN(0), grnHash)
      .accounts({
        inspector: inspector.publicKey,
        purchaseOrder: poPda,
      })
      .signers([inspector])
      .rpc();

    const invoiceHash = Array.from(Buffer.alloc(32, 4));
    await program.methods
      .submitInvoiceAndSettle(
        new anchor.BN(100),
        unitPrice,
        new anchor.BN(0),
        invoiceHash
      )
      .accounts({
        supplier: supplier.publicKey,
        purchaseOrder: poPda,
        vault,
        supplierTokenAccount: supplierAta,
        buyerTokenAccount: buyerAta,
      })
      .signers([supplier])
      .rpc();

    let poAccount = await program.account.purchaseOrder.fetch(poPda);
    assert.ok("disputed" in poAccount.status);
    assert.ok("qtyMismatch" in poAccount.disputeReason);

    // Buyer resolves for 90 * $10 = $900
    await program.methods
      .resolveDispute(new anchor.BN(900_000_000))
      .accounts({
        buyer: buyer.publicKey,
        purchaseOrder: poPda,
        vault,
        supplierTokenAccount: supplierAta,
        buyerTokenAccount: buyerAta,
      })
      .rpc();

    poAccount = await program.account.purchaseOrder.fetch(poPda);
    assert.ok("settled" in poAccount.status);
  });
});
