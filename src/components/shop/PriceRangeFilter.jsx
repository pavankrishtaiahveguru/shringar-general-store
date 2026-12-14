"use client";



function clamp(value, lower, upper) {
  return Math.min(Math.max(value, lower), upper);
}

function formatPrice(value) {
  return Number(value).toLocaleString("en-IN");
}

const RANGE_CLASS =
  "pointer-events-none absolute inset-x-0 top-1/2 z-20 h-9 w-full -translate-y-1/2 appearance-none bg-transparent outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#C99524] [&::-moz-range-thumb]:bg-[#FCF8F2] [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#C99524] [&::-webkit-slider-thumb]:bg-[#FCF8F2] [&::-webkit-slider-thumb]:shadow-sm";

export default function PriceRangeFilter({
  boundMin,
  boundMax,
  minValue,
  maxValue,
  onChange,
}) {
  const hasBounds =
    Number.isFinite(boundMin) &&
    Number.isFinite(boundMax) &&
    boundMax > boundMin;
  const currentMin = Number.isFinite(minValue) ? minValue : boundMin;
  const currentMax = Number.isFinite(maxValue) ? maxValue : boundMax;

  if (!hasBounds) {
    return (
      <p className="font-sans text-xs leading-5 text-[#8F7D70]">
        Price range is loading.
      </p>
    );
  }

  const range = boundMax - boundMin;
  const step = range > 200 ? Math.round(range / 100) : 1;
  const leftPercent = ((currentMin - boundMin) / range) * 100;
  const rightPercent = 100 - ((currentMax - boundMin) / range) * 100;

  const emitMin = (value) => {
    const next = clamp(value, boundMin, currentMax);
    onChange({
      minPrice: next <= boundMin ? null : next,
      maxPrice: maxValue,
    });
  };

  const emitMax = (value) => {
    const next = clamp(value, currentMin, boundMax);
    onChange({
      minPrice: minValue,
      maxPrice: next >= boundMax ? null : next,
    });
  };

  const commitMinInput = (event) => {
    const input = event.target;
    const parsed = Number(input.value);
    const next = Number.isFinite(parsed)
      ? clamp(parsed, boundMin, currentMax)
      : currentMin;
    input.value = String(Math.round(next));
    emitMin(next);
  };

  const commitMaxInput = (event) => {
    const input = event.target;
    const parsed = Number(input.value);
    const next = Number.isFinite(parsed)
      ? clamp(parsed, currentMin, boundMax)
      : currentMax;
    input.value = String(Math.round(next));
    emitMax(next);
  };

  return (
    <div>
      <div className="relative h-9">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#E5D8C8]"
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#C99524]"
          style={{ left: `${leftPercent}%`, right: `${rightPercent}%` }}
        />
        <input
          type="range"
          min={boundMin}
          max={boundMax}
          step={step}
          value={Math.round(currentMin)}
          onChange={(event) => emitMin(Number(event.target.value))}
          aria-label="Minimum price"
          className={RANGE_CLASS}
        />
        <input
          type="range"
          min={boundMin}
          max={boundMax}
          step={step}
          value={Math.round(currentMax)}
          onChange={(event) => emitMax(Number(event.target.value))}
          aria-label="Maximum price"
          className={RANGE_CLASS}
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-3 focus-within:border-[#C99524] focus-within:ring-2 focus-within:ring-[#C99524]/30">
          <span aria-hidden="true" className="font-sans text-xs text-[#8F7D70]">
            ₹
          </span>
          <span className="sr-only">Minimum price</span>
          <input
            key={`min-${boundMin}-${boundMax}-${Math.round(currentMin)}`}
            type="number"
            inputMode="numeric"
            min={boundMin}
            max={boundMax}
            defaultValue={Math.round(currentMin)}
            onBlur={commitMinInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            className="w-full min-w-0 bg-transparent font-sans text-sm text-[#21130D] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </label>
        <span aria-hidden="true" className="h-px w-3 bg-[#C9B7A4]" />
        <label className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-3 focus-within:border-[#C99524] focus-within:ring-2 focus-within:ring-[#C99524]/30">
          <span aria-hidden="true" className="font-sans text-xs text-[#8F7D70]">
            ₹
          </span>
          <span className="sr-only">Maximum price</span>
          <input
            key={`max-${boundMin}-${boundMax}-${Math.round(currentMax)}`}
            type="number"
            inputMode="numeric"
            min={boundMin}
            max={boundMax}
            defaultValue={Math.round(currentMax)}
            onBlur={commitMaxInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            className="w-full min-w-0 bg-transparent font-sans text-sm text-[#21130D] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </label>
      </div>
      <p className="mt-2 font-sans text-[10px] tracking-[0.08em] text-[#8F7D70]">
        ₹{formatPrice(boundMin)} — ₹{formatPrice(boundMax)}
      </p>
    </div>
  );
}
