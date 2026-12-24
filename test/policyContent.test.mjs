import assert from "node:assert/strict";
import test from "node:test";
import {
  SECTION_DEFS,
  buildPolicySections,
  describePolicyChanges,
  isValidDate,
  parseInline,
  parseMarkdown,
  ruleFacts,
  slotForHeading,
  splitPolicyText,
  validatePolicyDraft,
} from "../src/lib/policyContent.js";

// The text of the live published policy (version 1).
const V1_TEXT = `## Shringar General Store – Return & Exchange Policy

We want you to be happy with your purchase. If you receive a damaged, defective or incorrect product, please contact us through our Return & Exchange portal.

### Return Eligibility
- Products must be unused and in their original condition.
- Return requests are subject to product eligibility and inspection.

### Exchange Policy
- Exchanges are subject to product availability.

### Refund Policy
- Eligible refunds are processed after the returned product is received and approved.

### Return Shipping
- Return pickup availability depends on the delivery location and courier service.

### How to Request a Return or Exchange
1. Visit the Return / Exchange page.
2. Enter your order number and registered phone number or email.

For assistance, contact Shringar General Store through the official store contact channels.`;
const V1_EXCLUSIONS = "- Used or damaged products due to customer handling.\n- Products outside the applicable return or exchange window.";
const policy = { version: 1, policy_text: V1_TEXT, excluded_notes: V1_EXCLUSIONS, return_window_days: 7, exchange_window_days: 7, published_at: "2026-12-22T08:19:17.410Z" };

const flat = (sections) =>
  JSON.stringify(sections.map((s) => [s.facts, s.blocks]));

test("the nine customer sections exist in the required order", () => {
  assert.deepEqual(buildPolicySections(policy).map((s) => s.title), [
    "Return & Exchange Overview", "Wrong or Damaged Products", "Customer-Initiated Returns", "Exchange Policy",
    "Refund Policy", "Return Shipping", "Exclusions", "How to Request a Return or Exchange", "Policy Version",
  ]);
  assert.equal(new Set(SECTION_DEFS.map((s) => s.id)).size, 9);
});

test("raw Markdown syntax never reaches the rendered content", () => {
  const out = flat(buildPolicySections(policy));
  assert.ok(!/(^|[^\w])#{1,6}\s/.test(out.replace(/\\n/g, "\n")), "no heading markers");
  assert.ok(!out.includes("**") && !out.includes("##"));
  const blocks = parseMarkdown("### Heading\n- one\n- two\n\n1. a\n2. b\n\nPlain **bold** text");
  assert.deepEqual(blocks.map((b) => b.type), ["heading", "ul", "ol", "p"]);
  assert.deepEqual(blocks[1].items, ["one", "two"]);
  assert.deepEqual(blocks[2].items, ["a", "b"]);
});

test("existing v1 content lands in the matching sections; the document title is dropped", () => {
  const by = splitPolicyText(V1_TEXT);
  assert.ok(by.overview[0].text.startsWith("We want you to be happy"));
  assert.ok(!JSON.stringify(by).includes("Return & Exchange Policy"), "title heading dropped");
  assert.equal(by["customer-returns"][0].items.length, 2);
  assert.equal(by.exchanges[0].items.length, 1);
  assert.equal(by.refunds[0].items.length, 1);
  assert.equal(by["return-shipping"][0].items.length, 1);
  assert.equal(by["how-to-request"][0].type, "ol");
  const sections = buildPolicySections(policy);
  assert.equal(sections.find((s) => s.id === "exclusions").blocks[0].items.length, 2, "exclusions become bullets");
});

test("heading mapping is not fooled by shared words", () => {
  assert.equal(slotForHeading("How to Request a Return or Exchange"), "how-to-request");
  assert.equal(slotForHeading("Return Shipping"), "return-shipping");
  assert.equal(slotForHeading("Refund Policy"), "refunds");
  assert.equal(slotForHeading("Exchange Policy"), "exchanges");
  assert.equal(slotForHeading("Return Eligibility"), "customer-returns");
  assert.equal(slotForHeading("Wrong or damaged items"), "wrong-or-damaged");
  assert.equal(slotForHeading("Something else"), "overview");
});

test("policy text is rendered as data only: HTML is stripped and unsafe links are dropped", () => {
  const parts = parseInline("A <script>x()</script> [bad](javascript:alert(1)) [ok](/return) [web](https://example.com) <img src=x onerror=y()>");
  assert.ok(parts.every((p) => !/[<>]/.test(p.text)));
  assert.deepEqual(parts.filter((p) => p.href).map((p) => p.href), ["/return", "https://example.com"]);
  assert.ok(!parts.some((p) => /javascript:/i.test(p.href || "")));
});

test("verified rules state exactly what the backend enforces and invent nothing", () => {
  const facts = ruleFacts(policy);
  const all = Object.values(facts).flat().join(" ");
  assert.match(facts["wrong-or-damaged"].join(" "), /48 hours of the actual delivery/);
  assert.match(facts["wrong-or-damaged"].join(" "), /pays the applicable return transportation/);
  assert.match(facts["wrong-or-damaged"].join(" "), /No return transportation charge is deducted/);
  assert.match(facts["customer-returns"].join(" "), /within 7 days of delivery/);
  assert.match(facts["customer-returns"].join(" "), /24 hours/);
  assert.match(facts["customer-returns"].join(" "), /never approved or rejected automatically/);
  assert.match(facts["customer-returns"].join(" "), /actual return courier charge/);
  assert.match(facts.exchanges.join(" "), /within 7 days/);
  assert.match(facts.exchanges.join(" "), /same product, the same variant and the same quantity/);
  assert.match(facts.refunds.join(" "), /Original outbound delivery charges are not refunded/);
  assert.match(facts.refunds.join(" "), /minus the recorded customer-paid return transportation/);
  assert.doesNotMatch(all, /₹|Rs\.?\s?\d|restocking|business days|within \d+ (business )?days of (approval|refund)/i, "no invented fees or refund timelines");
});

test("windows come from the policy and are omitted when none is set", () => {
  const none = ruleFacts({ ...policy, return_window_days: null, exchange_window_days: null });
  assert.ok(!/within \d+ days? of delivery/.test(none.overview.join(" ")));
  assert.match(ruleFacts({ ...policy, return_window_days: 1 })["customer-returns"].join(" "), /within 1 day of delivery/);
  assert.match(ruleFacts({ ...policy, return_window_days: 14 })["customer-returns"].join(" "), /within 14 days of delivery/);
});

test("version date is shown only when valid", () => {
  assert.equal(isValidDate("2026-12-22T08:19:17.410Z"), true);
  for (const bad of [null, undefined, "", "not a date", "0"]) assert.equal(isValidDate(bad), false);
});

test("editor validation: numeric windows, required fields for publishing", () => {
  const ok = { policy_text: "Text", return_window_days: "7", exchange_window_days: "7", excluded_notes: "" };
  assert.deepEqual(validatePolicyDraft(ok, { forPublish: true }), {});
  for (const bad of ["0", "-1", "366", "1.5", "abc", "7e1"]) {
    assert.ok(validatePolicyDraft({ ...ok, return_window_days: bad }).return_window_days, `rejects ${bad}`);
    assert.ok(validatePolicyDraft({ ...ok, exchange_window_days: bad }).exchange_window_days, `rejects ${bad}`);
  }
  // a draft may leave things blank; publishing may not
  const blank = { policy_text: "", return_window_days: "", exchange_window_days: "", excluded_notes: "" };
  assert.deepEqual(validatePolicyDraft(blank), {});
  const required = validatePolicyDraft(blank, { forPublish: true });
  assert.ok(required.return_window_days && required.exchange_window_days && required.policy_text);
  assert.ok(validatePolicyDraft({ ...ok, policy_text: "x".repeat(10001) }).policy_text);
});

test("publish confirmation lists the important changes", () => {
  const published = { return_window_days: 7, exchange_window_days: 7, policy_text: "A\nB", excluded_notes: "- x" };
  assert.deepEqual(describePolicyChanges(published, { return_window_days: "7", exchange_window_days: "7", policy_text: "A\nB", excluded_notes: "- x" }), []);
  const changes = describePolicyChanges(published, { return_window_days: "10", exchange_window_days: "7", policy_text: "A\nC\nD", excluded_notes: "" });
  assert.ok(changes.some((c) => /Return window: 7 days → 10 days/.test(c)));
  assert.ok(changes.some((c) => /Policy introduction and terms changed \(2 lines added, 1 removed\)/.test(c)));
  assert.ok(changes.some((c) => /Exclusions changed/.test(c)));
  assert.ok(!changes.some((c) => /Exchange window/.test(c)));
});

test("version history status mirrors the server: current, superseded or draft", async () => {
  const { policyStatus } = await import("../src/lib/policyContent.js");
  assert.equal(policyStatus({ is_published: true, published_at: "2026-12-22T00:00:00Z" }), "PUBLISHED");
  assert.equal(policyStatus({ is_published: false, published_at: "2026-12-22T00:00:00Z" }), "SUPERSEDED");
  assert.equal(policyStatus({ is_published: false, published_at: null }), "DRAFT");
  assert.equal(policyStatus({ status: "SUPERSEDED", is_published: false }), "SUPERSEDED");
});
