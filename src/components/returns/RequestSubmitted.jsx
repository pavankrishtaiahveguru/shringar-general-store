import Link from "next/link";
import {
  APPROVAL_LABELS,
  CATEGORY_LABELS,
  ISSUE_LABELS,
  formatDateTime,
  formatSubmittedDate,
  emailNotice,
  formatSubmittedTime,
} from "@/lib/returnExchange";
import { primaryButton, secondaryButton } from "@/components/returns/formParts";

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="flex flex-wrap justify-between gap-2 border-t border-[#E5D8C8] py-2 first:border-t-0">
      <dt className="text-[#6B5A4E]">{label}</dt>
      <dd className="text-right font-semibold text-[#21130D]">{children}</dd>
    </div>
  );
}

// Confirmation shown right after a request is accepted. Every value comes from
// the server's response; dates are the database's, shown in Indian time.
export default function RequestSubmitted({ request, contact = "" }) {
  return (
    <section aria-live="polite" className="text-center">
      <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">REQUEST SUBMITTED</p>
      <h2 className="mt-3 font-heading text-3xl sm:text-4xl">{request.reference}</h2>
      <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-6 text-[#6B5A4E]">
        Your request has been received and is pending approval. Nothing is approved automatically; our team reviews every request manually.
      </p>
      <dl className="mx-auto mt-6 max-w-md rounded-control border border-[#E5D8C8] bg-[#FCF8F2] p-4 text-left font-sans text-sm">
        <Row label="Request number">{request.reference}</Row>
        <Row label="Order number">{request.order_number}</Row>
        <Row label="Request type">{CATEGORY_LABELS[request.category] || (request.type === "EXCHANGE" ? "Exchange" : "Return")}</Row>
        <Row label="Issue">{ISSUE_LABELS[request.issue_type]}</Row>
        <Row label="Submitted on">{formatSubmittedDate(request.requested_at)}</Row>
        <Row label="Submitted at">{formatSubmittedTime(request.requested_at)}</Row>
        <Row label="Status">{APPROVAL_LABELS[request.approval_state] || "Pending approval"}</Row>
        <Row label="Decision expected by">{request.admin_approval_deadline ? formatDateTime(request.admin_approval_deadline) : null}</Row>
      </dl>
      <p className="mx-auto mt-4 max-w-md font-sans text-xs leading-5 text-[#6B5A4E]">{emailNotice(contact)}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/account?section=returns" className={primaryButton}>VIEW IN PROFILE</Link>
        <Link href="/" className={secondaryButton}>CONTINUE SHOPPING</Link>
      </div>
    </section>
  );
}
