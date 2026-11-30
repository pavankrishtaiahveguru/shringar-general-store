import Link from "next/link";
import { FiArrowLeft, FiShoppingBag } from "react-icons/fi";

export default function CategoryEmptyState() {
  return (
    <div
      role="status"
      className="mx-auto flex max-w-2xl flex-col items-center py-14 text-center sm:py-20"
    >
      <div className="flex h-20 w-20 items-center justify-center border border-[#D9C9B8] bg-[#F5EBDD]">
        <FiShoppingBag className="h-8 w-8 text-[#C99524]" />
      </div>
      <div className="mt-7 flex items-center gap-3">
        <span className="h-px w-8 bg-[#C99524]" />
        <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
          A COLLECTION IN THE MAKING
        </p>
        <span className="h-px w-8 bg-[#C99524]" />
      </div>
      <h3 className="mt-4 font-heading text-3xl text-[#21130D] sm:text-4xl">
        No products available yet
      </h3>
      <p className="mt-3 max-w-md font-sans text-sm leading-7 text-[#6B5A4E]">
        New pieces are being added to this collection. Please check back soon.
      </p>
      <Link
        href="/#categories"
        className="mt-7 inline-flex h-12 items-center gap-3 bg-[#21130D] px-6 font-sans text-[9px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-colors hover:bg-[#C99524] hover:text-[#21130D]"
      >
        <FiArrowLeft className="h-4 w-4" />
        BACK TO COLLECTIONS
      </Link>
    </div>
  );
}
