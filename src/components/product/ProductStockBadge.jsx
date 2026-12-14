const stockBadgeStyles = {
  low_stock: "text-[#A86310]",
  out_of_stock: "text-[#A6423B]",
};

const stockBadgeLabels = {
  low_stock: "LOW STOCK",
  out_of_stock: "OUT OF STOCK",
};

export default function ProductStockBadge({ status, className = "" }) {
  if (!status || !stockBadgeLabels[status]) return null;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex shrink-0 items-center whitespace-nowrap font-sans text-[9px] font-bold tracking-[0.08em] sm:text-[10px] ${stockBadgeStyles[status]} ${className}`}
    >
      {stockBadgeLabels[status]}
    </span>
  );
}
