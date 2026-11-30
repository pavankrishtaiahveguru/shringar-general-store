export default function CategoryIntroduction({ category }) {
  return (
    <section className="mx-auto w-full max-w-[1600px] px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-10 lg:px-12">
      <div className="max-w-3xl">
        <div className="mb-4 flex items-center gap-3">
          <span className="h-px w-10 bg-[#C99524]" />
          <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
            {category.eyebrow || "THE SHRINGAR COLLECTION"}
          </p>
        </div>
        <h2 className="font-heading text-3xl leading-tight tracking-[-0.03em] text-[#21130D] sm:text-4xl">
          Discover {category.name}
        </h2>
        <p className="mt-3 max-w-2xl font-sans text-sm leading-7 text-[#6B5A4E] sm:text-base">
          {category.description}
        </p>
      </div>
    </section>
  );
}
