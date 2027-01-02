import Image from "next/image";
import { FiImage } from "react-icons/fi";
import { describeStock, getVariantValue } from "@/utils/variantSelection";

// `mainOption` is the parent product shown as the first, default choice. It has
// no variant ID, so choosing it selects null. Its fields mirror a variant's, and
// `name` (the product name) is its label.
export default function VariantSelector({
  variants,
  selectedId,
  onSelect,
  mainOption,
  basePrice,
}) {
  const options = mainOption
    ? [{ ...mainOption, id: null, variant_name: mainOption.name }, ...variants]
    : variants;

  return (
    <div className="flex flex-wrap gap-3">
      {options.map((variant) => {
        const value = getVariantValue(variant);
        const selected = variant.id === (selectedId ?? null);
        const soldOut = describeStock(variant).status === "out_of_stock";
        const price = variant.price ?? basePrice;

        return (
          <button
            key={variant.id ?? "main"}
            type="button"
            onClick={() => onSelect(variant.id)}
            aria-pressed={selected}
            aria-label={soldOut ? `${value}, out of stock` : value}
            title={value}
            className="group flex w-16 flex-col items-center gap-1.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:w-[76px]"
          >
            <span
              className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border bg-white transition-all duration-200 ${
                selected
                  ? "border-[#C99524] ring-1 ring-[#C99524]"
                  : "border-[#E5D8C8] group-hover:border-[#C99524]"
              }`}
            >
              {/* Only the option's own image is ever shown here. */}
              {variant.image_url ? (
                <Image
                  src={variant.image_url}
                  alt=""
                  fill
                  sizes="80px"
                  unoptimized
                  className={`object-cover ${soldOut ? "opacity-40" : ""}`}
                />
              ) : (
                <FiImage aria-hidden="true" className="h-5 w-5 text-[#CDBBA5]" />
              )}
            </span>
            <span
              className={`line-clamp-3 w-full break-words text-center font-sans text-xs ${
                soldOut ? "text-[#9A8B7E] line-through" : "text-[#21130D]"
              }`}
            >
              {value}
            </span>
            {price != null && (
              <span className="font-sans text-[10px] text-[#6B5A4E]">
                ₹{Number(price).toLocaleString("en-IN")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
