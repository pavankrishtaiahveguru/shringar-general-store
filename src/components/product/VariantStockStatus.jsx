import { describeStock, stockMessage } from "@/utils/variantSelection";

const STYLES = {
  in_stock: "text-[#3F7A4B]",
  low_stock: "text-[#A86310]",
  out_of_stock: "text-[#A6423B]",
};

export default function VariantStockStatus({
  item,
  audience = "customer",
  className = "",
}) {
  const { status } = describeStock(item);

  return (
    <p
      role="status"
      aria-live="polite"
      data-status={status}
      className={`font-sans text-xs font-semibold ${STYLES[status]} ${className}`}
    >
      {stockMessage(item, audience)}
    </p>
  );
}
