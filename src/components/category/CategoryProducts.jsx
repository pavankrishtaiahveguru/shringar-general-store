"use client";

import ShopPageContent from "@/components/shop/ShopPageContent";

export default function CategoryProducts({
  category,
  selectedSubcategory = null,
}) {
  return (
    <section
      id="category-products"
      className="scroll-mt-24 bg-[#FCF8F2] pb-14 pt-5 sm:scroll-mt-32 sm:pb-20 sm:pt-6 lg:pb-24 lg:pt-8"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="mb-9 flex flex-col gap-5 border-b border-[#E5D8C8] pb-7 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              {selectedSubcategory
                ? selectedSubcategory.name.toUpperCase()
                : "CURATED FOR YOU"}
            </p>
            <h2 className="font-product font-medium text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl">
              Explore the{" "}
              <span className="italic text-[#C99524]">Collection</span>
            </h2>
            <p className="mt-3 max-w-xl font-sans text-sm leading-6 text-[#6B5A4E]">
              {category.name}
              {selectedSubcategory ? ` · ${selectedSubcategory.name}` : ""}
            </p>
          </div>
        </div>
        <ShopPageContent
          scope={{
            categoryId: category.id,
            subcategoryId: selectedSubcategory?.id || null,
          }}
        />
      </div>
    </section>
  );
}
