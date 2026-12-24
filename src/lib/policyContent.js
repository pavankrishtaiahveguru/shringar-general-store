// Policy content model shared by the public Return Policy page and the admin
// editor preview. Policy text is stored as Markdown; this module turns it into
// a plain data structure (never HTML) so React renders it as ordinary elements.
// Only a small, safe Markdown subset is understood and no raw HTML is ever
// interpreted, so a policy can never inject markup or script.

export const CLAIM_WINDOW_HOURS = 48; // fixed by the backend (rules.WRONG_DAMAGED_WINDOW_HOURS)
export const ADMIN_TARGET_HOURS = 24; // admin decision target for customer returns; never automatic

export const SECTION_DEFS = [
  { id: "overview", title: "Return & Exchange Overview" },
  { id: "wrong-or-damaged", title: "Wrong or Damaged Products" },
  { id: "customer-returns", title: "Customer-Initiated Returns" },
  { id: "exchanges", title: "Exchange Policy" },
  { id: "refunds", title: "Refund Policy" },
  { id: "return-shipping", title: "Return Shipping" },
  { id: "exclusions", title: "Exclusions" },
  { id: "how-to-request", title: "How to Request a Return or Exchange" },
  { id: "policy-version", title: "Policy Version" },
];

/* ------------------------------ inline parsing ----------------------------- */

const SAFE_LINK = /^(https?:\/\/|\/(?!\/)|mailto:|tel:)/i;

// Returns an array of { text, bold?, italic?, href? }. Unmatched markers are
// dropped so raw Markdown punctuation never reaches the customer.
export function parseInline(source) {
  const out = [];
  const text = String(source ?? "");
  const pattern = /\[([^\]]+)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|`([^`]+)`/g;
  let last = 0;
  let match;
  const push = (value, extra) => {
    const clean = value.replace(/<[^>]*>/g, "").replace(/[*_`]+/g, "");
    if (clean) out.push({ text: clean, ...extra });
  };
  while ((match = pattern.exec(text))) {
    if (match.index > last) push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      if (SAFE_LINK.test(match[2])) push(match[1], { href: match[2] });
      else push(match[1]);
    } else if (match[3] !== undefined || match[4] !== undefined) push(match[3] ?? match[4], { bold: true });
    else if (match[5] !== undefined || match[6] !== undefined) push(match[5] ?? match[6], { italic: true });
    else push(match[7]);
    last = pattern.lastIndex;
  }
  if (last < text.length) push(text.slice(last));
  return out;
}

export function inlineToPlain(source) {
  return parseInline(source).map((part) => part.text).join("");
}

/* ------------------------------ block parsing ------------------------------ */

// Blocks: { type: "heading", level, text } | { type: "p", text } |
// { type: "ul"|"ol", items: [text] } | { type: "note", text } | { type: "hr" }
export function parseMarkdown(source) {
  const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let list = null;
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    let m;
    if ((m = line.match(/^(#{1,6})\s+(.*?)\s*#*$/))) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: m[1].length, text: m[2] });
    } else if (/^([-*_])(\s*\1){2,}$/.test(line)) {
      flushParagraph();
      flushList();
      blocks.push({ type: "hr" });
    } else if ((m = line.match(/^[-*+•]\s+(.*)$/))) {
      flushParagraph();
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = line.match(/^(\d+)[.)]\s+(.*)$/))) {
      flushParagraph();
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(m[2]);
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushParagraph();
      flushList();
      const previous = blocks[blocks.length - 1];
      if (previous && previous.type === "note") previous.text += ` ${m[1]}`;
      else blocks.push({ type: "note", text: m[1] });
    } else if (list && /^\s/.test(raw) && list.items.length) {
      list.items[list.items.length - 1] += ` ${line}`; // wrapped list item
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}

/* ----------------------------- section assembly ---------------------------- */

// Maps a heading written by the admin to one of the fixed customer sections.
// Order matters: "How to request a return or exchange" and "Return shipping"
// contain words that belong to other sections.
export function slotForHeading(heading) {
  const h = inlineToPlain(heading).toLowerCase();
  if (/how to|request a return|requesting/.test(h)) return "how-to-request";
  if (/refund/.test(h)) return "refunds";
  if (/shipping|pickup|pick-up|transport|courier/.test(h)) return "return-shipping";
  if (/exclu|non-?return|not eligible|ineligible/.test(h)) return "exclusions";
  if (/exchange/.test(h)) return "exchanges";
  if (/wrong|damag|defect/.test(h)) return "wrong-or-damaged";
  if (/return|eligib/.test(h)) return "customer-returns";
  if (/version/.test(h)) return "policy-version";
  return "overview";
}

// Splits policy text into { intro, bySlot } blocks. A single leading heading
// that outranks every other heading is the document title and is dropped,
// because the page already has its own heading.
export function splitPolicyText(source) {
  let blocks = parseMarkdown(source);
  const headings = blocks.filter((b) => b.type === "heading");
  if (headings.length && blocks[0] === headings[0]) {
    const top = Math.min(...headings.map((h) => h.level));
    if (headings[0].level === top && headings.filter((h) => h.level === top).length === 1 && headings.length > 1) {
      blocks = blocks.slice(1);
    } else if (headings.length === 1) {
      blocks = blocks.slice(1);
    }
  }
  const bySlot = {};
  const add = (slot, block) => {
    (bySlot[slot] ||= []).push(block);
  };
  let current = "overview";
  const sectionLevel = Math.min(...[...blocks.filter((b) => b.type === "heading").map((b) => b.level), 6]);
  for (const block of blocks) {
    if (block.type === "heading" && block.level <= sectionLevel + 0) {
      current = slotForHeading(block.text);
      continue; // the fixed section title replaces the admin's heading
    }
    if (block.type === "heading") {
      add(current, block); // sub-headings stay inside their section
      continue;
    }
    add(current, block);
  }
  return bySlot;
}

/* --------------------------- verified rules (facts) ------------------------ */

const days = (n) => `${n} day${n === 1 ? "" : "s"}`;

// These sentences restate what the backend enforces. Windows come from the
// published policy; nothing else (fees, timelines, exceptions) is invented.
export function ruleFacts(policy) {
  const ret = policy?.return_window_days || null;
  const exc = policy?.exchange_window_days || null;
  return {
    overview: [
      "Every return, exchange and wrong or damaged item request is reviewed manually by our team. Nothing is approved or rejected automatically.",
      `Wrong or damaged items: report within ${CLAIM_WINDOW_HOURS} hours of delivery.`,
      ret ? `Customer returns: request within ${days(ret)} of delivery.` : null,
      exc ? `Exchanges: request within ${days(exc)} of delivery.` : null,
      "Each window is counted from the delivery time recorded for your order.",
    ].filter(Boolean),
    "wrong-or-damaged": [
      `Report a wrong, damaged or defective item within ${CLAIM_WINDOW_HOURS} hours of the actual delivery time.`,
      "Every claim is reviewed manually by our team. A claim that was submitted in time can still be approved or rejected after the 48 hours have passed.",
      "Shringar General Store pays the applicable return transportation for approved claims.",
      "No return transportation charge is deducted from the refund of an approved wrong or damaged item claim.",
    ],
    "customer-returns": [
      ret ? `Request a return within ${days(ret)} of delivery.` : "Return requests are accepted as set out in this policy.",
      `Every return request needs manual approval. Our target is to decide within ${ADMIN_TARGET_HOURS} hours of submission. This is a target only; a request is never approved or rejected automatically, and we may still decide after it.`,
      "For customer-initiated returns, the customer pays the actual return courier charge.",
      "We record the actual charge from the courier's bill before the refund is calculated. We never assume a default or estimated transport fee.",
    ],
    exchanges: [
      exc ? `Request an exchange within ${days(exc)} of delivery.` : "Exchange requests are accepted as set out in this policy.",
      "Exchanges are subject to product availability and manual approval.",
      "The returned product must be received and inspected before the replacement is sent.",
      "A replacement is the same product, the same variant and the same quantity. An exchange is a replacement, not a refund.",
    ],
    refunds: [
      "Eligible refunds are processed after approval and the required return and inspection steps are complete.",
      "Customer-initiated return: refund = eligible item value, minus the item's share of any order discount, minus the recorded customer-paid return transportation.",
      "Wrong or damaged item claims: no return transportation is deducted.",
      "Original outbound delivery charges are not refunded.",
      "Refunds are made to the original payment method where supported. Bank and payment provider processing times may vary.",
    ],
    "return-shipping": [
      "Wrong or damaged items: Shringar General Store pays the applicable return transportation.",
      "Customer-initiated returns: the customer pays the actual recorded return transportation.",
    ],
  };
}

export const REQUEST_STEPS_FALLBACK = [
  "Open the Return or Exchange page.",
  "Enter your order number and the phone number or email used for the order.",
  "Select the product, quantity and reason.",
  "Submit the request. You will receive a request number and an email confirmation.",
];

export function isValidDate(value) {
  if (!value) return false;
  const t = new Date(value).getTime();
  return Number.isFinite(t) && t > Date.UTC(2020, 0, 1); // rejects epoch-like placeholders
}

// Builds the nine customer sections: { id, title, facts, blocks, extra }.
export function buildPolicySections(policy) {
  const facts = ruleFacts(policy);
  const text = splitPolicyText(policy?.policy_text || "");
  const exclusions = parseMarkdown(policy?.excluded_notes || "");
  return SECTION_DEFS.map((def) => {
    let blocks = text[def.id] || [];
    if (def.id === "exclusions") blocks = [...exclusions, ...blocks];
    if (def.id === "how-to-request" && !blocks.length) blocks = [{ type: "ol", items: REQUEST_STEPS_FALLBACK }];
    return { ...def, facts: facts[def.id] || [], blocks };
  });
}

/* ---------------------------- editor: validation --------------------------- */

const wholeDays = (value) => /^\d+$/.test(String(value).trim());

export function validatePolicyDraft(draft, { forPublish = false } = {}) {
  const errors = {};
  const check = (key, label) => {
    const raw = String(draft[key] ?? "").trim();
    if (raw === "") {
      if (forPublish) errors[key] = `${label} is required to publish.`;
      return;
    }
    if (!wholeDays(raw)) errors[key] = `${label} must be a whole number of days.`;
    else if (Number(raw) < 1 || Number(raw) > 365) errors[key] = `${label} must be between 1 and 365 days.`;
  };
  check("return_window_days", "Return window");
  check("exchange_window_days", "Exchange window");
  const text = String(draft.policy_text ?? "").trim();
  if (forPublish && !text) errors.policy_text = "Policy introduction and terms are required to publish.";
  if (text.length > 10000) errors.policy_text = "Policy text can be at most 10,000 characters.";
  if (String(draft.excluded_notes ?? "").length > 5000) errors.excluded_notes = "Exclusions can be at most 5,000 characters.";
  return errors;
}

/* ------------------------------ editor: diffing ---------------------------- */

const norm = (v) => (v === null || v === undefined ? "" : String(v).trim());

function lineSet(text) {
  return new Set(String(text ?? "").split("\n").map((l) => l.trim()).filter(Boolean));
}

function textChange(label, before, after) {
  if (norm(before) === norm(after)) return null;
  const a = lineSet(before);
  const b = lineSet(after);
  const added = [...b].filter((l) => !a.has(l)).length;
  const removed = [...a].filter((l) => !b.has(l)).length;
  return `${label} changed (${added} line${added === 1 ? "" : "s"} added, ${removed} removed).`;
}

// Human-readable list of what publishing would change for customers.
export function describePolicyChanges(published, draft) {
  const changes = [];
  const win = (label, before, after) => {
    if (norm(before) === norm(after)) return;
    const f = (v) => (norm(v) === "" ? "not set" : `${norm(v)} days`);
    changes.push(`${label}: ${f(before)} → ${f(after)}.`);
  };
  win("Return window", published?.return_window_days, draft.return_window_days);
  win("Exchange window", published?.exchange_window_days, draft.exchange_window_days);
  const t1 = textChange("Policy introduction and terms", published?.policy_text, draft.policy_text);
  const t2 = textChange("Exclusions", published?.excluded_notes, draft.excluded_notes);
  if (t1) changes.push(t1);
  if (t2) changes.push(t2);
  return changes;
}

/* ------------------------------ version history ---------------------------- */

export const POLICY_STATUS = {
  PUBLISHED: { label: "Current (published)", tone: "bg-[#EEF7EF] text-[#1F5F2B] border-[#BFD8C4]" },
  SUPERSEDED: { label: "Superseded", tone: "bg-white text-[#6B5A4E] border-[#D8D2CA]" },
  DRAFT: { label: "Draft (never published)", tone: "bg-[#FBF5E3] text-[#8A6A12] border-[#E8D7A8]" },
};

// Mirrors the server: current = is_published, superseded = published once and
// replaced since, draft = saved but never published.
export function policyStatus(row) {
  if (row?.status && POLICY_STATUS[row.status]) return row.status;
  if (row?.is_published) return "PUBLISHED";
  return row?.published_at ? "SUPERSEDED" : "DRAFT";
}
