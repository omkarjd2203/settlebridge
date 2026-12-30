import { test } from "node:test";
import assert from "node:assert/strict";
import { inputPaise } from "../app/amountInput";

test("UI money parser accepts exact plain and properly formatted rupees", () => {
  for (const [s, n] of [["₹4,000", 400000], ["1,00,000.10", 10000010], ["1,000,000", 100000000], ["0.01", 1], ["  ₹ 20.25 ", 2025]] as const)
    assert.equal(inputPaise(s), n, s);
});
test("UI money parser does not guess malformed or unsafe values", () => {
  for (const s of ["1,2,3", "1,00", "4.000", "-2", "1e4", "₹₹400", "400 INR", "1,00,00,000", "4 000", "forty", "0"])
    assert.equal(inputPaise(s), 0, s);
});

test("mixed rupee prefixes and precise limits are handled without rounding", () => {
  for (const [s,n] of [["Rs. 333.34",33334],["INR 333.33",33333],["₹0.01",1],["₹99,99,999.99",999999999]] as const)
    assert.equal(inputPaise(s),n,s);
  for (const s of ["Rs. 333.335", "INR 1,00,00,000", "Rs -5", "INR ₹20", "INR 1,2,3"])
    assert.equal(inputPaise(s),0,s);
});
