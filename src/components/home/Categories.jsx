import Image from "next/image";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

const categories = [
  {
    id: 1,
    name: "Imitation Jewellery",
    eyebrow: "01 · JEWELLERY",
    description: "Timeless pieces for every occasion.",
    image: "/images/product.png",
    href: "/category/imitation-jewellery",
  },
  {
    id: 2,
    name: "Baby Cradles",
    eyebrow: "02 · BABY CARE",
    description: "Comfort and care for your little ones.",
    image: "/images/product.png",
    href: "/category/baby-cradles",
  },
  {
    id: 3,
    name: "Fancy Costumes",
    eyebrow: "03 · COSTUMES",
    description: "Beautiful styles for every celebration.",
    image: "/images/product.png",
    href: "/category/fancy-costumes",
  },
  {
    id: 4,
    name: "Cosmetics",
    eyebrow: "04 · BEAUTY",
    description: "Everyday beauty, beautifully curated.",
    image: "/images/product.png",
    href: "/category/cosmetics",
  },
  {
    id: 5,
    name: "General Store",
    eyebrow: "05 · ESSENTIALS",
    description: "Everyday essentials for every home.",
    image: "/images/product.png",
    href: "/category/general-store",
  },
  {
    id: 6,
    name: "Glass Bangles",
    eyebrow: "06 · BANGLES",
    description: "Traditional beauty in every colour.",
    image: "/images/product.png",
    href: "/category/glass-bangles",
  },
];

export default function Categories() {
  return (
    <section id="categories" className="bg-[#FCF8F2] py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="mb-4 flex items-center gap-4">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.35em] text-[#C99524]">
                SHOP BY CATEGORY
              </span>
            </div>

            <h2 className="max-w-[650px] font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl">
              Something beautiful
              <br />
              <span className="italic text-[#C99524]">for everyone.</span>
            </h2>
          </div>

          <p className="max-w-[360px] font-sans text-xs leading-6 text-[#6B5A4E] lg:text-right">
            Explore our carefully selected collections, from timeless imitation
            jewellery to everyday essentials for your home and family.
          </p>
        </div>

        {/* Category Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className="group relative overflow-hidden bg-[#F5EBDD]"
            >
              {/* Image */}
              <div className="relative aspect-[4/3.5] overflow-hidden sm:aspect-[4/3.4]">
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#21130D]/90 via-[#21130D]/15 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />

                {/* Number */}
                <div className="absolute left-3 top-3 sm:left-5 sm:top-5">
                  <span className="font-heading text-base italic text-[#F5EBDD]/80 sm:text-lg">
                    {String(category.id).padStart(2, "0")}
                  </span>
                </div>

                {/* Arrow */}
                <div className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center border border-[#F5EBDD]/40 text-[#F5EBDD] transition-all duration-300 group-hover:border-[#C99524] group-hover:bg-[#C99524] group-hover:text-[#21130D] sm:right-5 sm:top-5 sm:h-9 sm:w-9">
                  <FiArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 lg:p-6">
                  <p className="mb-1.5 font-sans text-[7px] font-bold tracking-[0.25em] text-[#D9B76A] sm:text-[8px]">
                    {category.eyebrow}
                  </p>

                  <h3 className="font-heading text-xl leading-[0.95] text-[#FCF8F2] sm:text-2xl lg:text-3xl">
                    {category.name}
                  </h3>

                  <p className="mt-2 hidden max-w-[240px] font-sans text-[10px] leading-4 text-[#F5EBDD]/70 sm:block">
                    {category.description}
                  </p>

                  <div className="mt-3 flex items-center gap-2.5">
                    <span className="h-px w-6 bg-[#C99524] transition-all duration-500 group-hover:w-10" />

                    <span className="font-sans text-[8px] font-bold tracking-[0.18em] text-[#F5EBDD]">
                      EXPLORE
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom Statement */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 text-center sm:mt-10">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-[#E5D8C8]" />
            <span className="h-1.5 w-1.5 rotate-45 border border-[#C99524]" />
            <span className="h-px w-10 bg-[#E5D8C8]" />
          </div>

          <p className="font-heading text-lg italic text-[#9A8B7E] sm:text-xl">
            Curated with tradition. Chosen with care.
          </p>
        </div>
      </div>
    </section>
  );
}
