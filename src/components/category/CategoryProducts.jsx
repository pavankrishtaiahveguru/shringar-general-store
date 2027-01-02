"use client";

import ShopPageContent from "@/components/shop/ShopPageContent";

function NestedEmptyState({ subcategory, nested, onClear }) {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-xl flex-col items-center py-14 text-center sm:py-20"
    >
      <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
        COMING SOON
      </p>
      <h3 className="mt-3 font-heading text-3xl text-[#21130D] sm:text-4xl">
        No {nested.name} yet
      </h3>
      <p className="mt-3 max-w-md font-sans text-sm leading-7 text-[#6B5A4E]">
        We are adding new pieces to this style. Meanwhile, explore everything
        in {subcategory.name}.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-7 inline-flex h-12 items-center bg-[#21130D] px-6 font-sans text-[9px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-colors hover:bg-[#C99524] hover:text-[#21130D]"
      >
        VIEW ALL {subcategory.name.toUpperCase()}
      </button>
    </div>
  );
}

export default function CategoryProducts({
  category,
  selectedSubcategory = null,
  selectedNestedSubcategory = null,
  onClearNested = null,
  sectionRef,
}) {
  const heading = selectedNestedSubcategory || selectedSubcategory;
  return (
    <section
      ref={sectionRef}
      id="category-products"
      className="scroll-mt-24 bg-[#FCF8F2] pb-14 pt-5 sm:scroll-mt-32 sm:pb-20 sm:pt-6 lg:pb-24 lg:pt-8"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="mb-9 flex flex-col gap-5 border-b border-[#E5D8C8] pb-7 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              {heading ? heading.name.toUpperCase() : "CURATED FOR YOU"}
            </p>
            <h2 className="font-product font-medium text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl">
              Explore the{" "}
              <span className="italic text-[#C99524]">Collection</span>
            </h2>
            <p className="mt-3 max-w-xl font-sans text-sm leading-6 text-[#6B5A4E]">
              {category.name}
              {selectedSubcategory ? ` · ${selectedSubcategory.name}` : ""}
              {selectedNestedSubcategory
                ? ` · ${selectedNestedSubcategory.name}`
                : ""}
            </p>
          </div>
        </div>
        <ShopPageContent
          scope={{
            categoryId: category.id,
            subcategoryId: selectedSubcategory?.id || null,
            nestedSubcategoryId: selectedNestedSubcategory?.id || null,
          }}
          emptyState={
            selectedNestedSubcategory && selectedSubcategory && onClearNested ? (
              <NestedEmptyState
                subcategory={selectedSubcategory}
                nested={selectedNestedSubcategory}
                onClear={onClearNested}
              />
            ) : null
          }
        />
      </div>
    </section>
  );
}
