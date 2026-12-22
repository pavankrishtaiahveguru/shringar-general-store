import { TONE_CLASSES, statusLabel, statusTone } from "@/lib/returnExchange";

export default function RequestStatusBadge({ status }) {
  return (
    <span className={`inline-block border px-3 py-1 font-sans text-[10px] font-bold tracking-[0.12em] ${TONE_CLASSES[statusTone(status)]}`}>
      {statusLabel(status).toUpperCase()}
    </span>
  );
}
