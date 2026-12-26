import { test } from "node:test";
import assert from "node:assert/strict";
import { buildContactMessage, readContactValues, validateContact } from "../src/lib/contactMessage.js";
import { whatsappUrl } from "../src/lib/whatsapp.js";

const valid = { name: "Asha", phone: "+91 98765 43210", email: "", subject: "shipping", message: "Hi" };

test("empty form reports every required field and not email", () => {
  const values = readContactValues(new FormData());
  assert.deepEqual(Object.keys(validateContact(values)), ["name", "phone", "subject", "message"]);
});

test("whitespace-only values count as empty", () => {
  const data = new FormData();
  data.set("name", "   ");
  data.set("message", "\n\n");
  const errors = validateContact(readContactValues(data));
  assert.ok(errors.name && errors.message);
});

test("accepts common Indian mobile formats", () => {
  for (const phone of ["9876543210", "+91 98765 43210", "+91-98765-43210", "919876543210", "09876543210", "(+91) 98765 43210"]) {
    assert.equal(validateContact({ ...valid, phone }).phone, undefined, phone);
  }
});

test("rejects invalid phone numbers", () => {
  for (const phone of ["12345", "1234567890", "98765432101", "98765abcde", "++919876543210"]) {
    assert.ok(validateContact({ ...valid, phone }).phone, phone);
  }
});

test("email is optional but checked when given", () => {
  assert.deepEqual(validateContact(valid), {});
  assert.ok(validateContact({ ...valid, email: "asha@" }).email);
  assert.deepEqual(validateContact({ ...valid, email: "asha@example.com" }), {});
  assert.doesNotMatch(buildContactMessage(valid), /Email:/);
  assert.match(buildContactMessage({ ...valid, email: "asha@example.com" }), /\nEmail: asha@example\.com\n/);
});

test("link goes to the store number and encoding round-trips", () => {
  const message = buildContactMessage({ ...valid, name: "आशा & co", message: "50% off? #1 + a=b\nsecond line 🙂" });
  const url = whatsappUrl(message);
  assert.ok(url.startsWith("https://wa.me/919739438339?text="));
  assert.doesNotMatch(url.split("?text=")[1], /[ &#+=\n]/);
  assert.equal(new URL(url).searchParams.get("text"), message);
  assert.match(message, /\nSubject: Shipping & Delivery\n/);
});
