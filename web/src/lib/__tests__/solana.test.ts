import test from "node:test";
import assert from "node:assert/strict";
import { evaluateThreeWayMatch } from "../solana.ts";

test("auto-settles when PO, GRN, and Invoice match within tolerance", () => {
  const res = evaluateThreeWayMatch({
    orderedQty: 100,
    unitPrice: 20,
    toleranceBps: 200, // 2%
    maxSurcharge: 60,
    receivedQty: 100,
    damagedQty: 0,
    invoicedQty: 100,
    invoicedUnitPrice: 20,
    surchargeAmount: 45,
  });

  assert.equal(res.matched, true);
  assert.equal(res.status, "Settled");
  assert.equal(res.disputeReason, "None");
  assert.equal(res.recommendedPayout, 2045);
  assert.equal(res.refundAmount, 15);
});

test("flags QtyMismatch when invoiced qty exceeds accepted qty beyond tolerance", () => {
  const res = evaluateThreeWayMatch({
    orderedQty: 100,
    unitPrice: 20,
    toleranceBps: 200,
    maxSurcharge: 60,
    receivedQty: 95,
    damagedQty: 5, // 90 accepted
    invoicedQty: 100,
    invoicedUnitPrice: 20,
    surchargeAmount: 0,
  });

  assert.equal(res.matched, false);
  assert.equal(res.status, "Disputed");
  assert.equal(res.disputeReason, "QtyMismatch");
  assert.equal(res.acceptedQty, 90);
  assert.equal(res.recommendedPayout, 1800);
});

test("flags SurchargeExceeded when freight surcharge exceeds max_surcharge", () => {
  const res = evaluateThreeWayMatch({
    orderedQty: 100,
    unitPrice: 20,
    toleranceBps: 200,
    maxSurcharge: 50,
    receivedQty: 100,
    damagedQty: 0,
    invoicedQty: 100,
    invoicedUnitPrice: 20,
    surchargeAmount: 90,
  });

  assert.equal(res.matched, false);
  assert.equal(res.status, "Disputed");
  assert.equal(res.disputeReason, "SurchargeExceeded");
});
