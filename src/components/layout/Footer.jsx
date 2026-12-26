import Image from "next/image";
import ScrollLink from "@/components/common/ScrollLink";

import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";

import {
  FiMapPin,
  FiPhone,
  FiMail,
  FiClock,
  FiArrowUpRight,
} from "react-icons/fi";
import DevelopedByStaffArc from "../common/DevelopedByStaffArc";
import { useCategories } from "@/context/CategoriesContext";

const companyLinks = [
  {
    name: "Track Order",
    href: "/track-order",
  },
  {
    name: "About Us",
    href: "/about",
  },
  {
    name: "Contact Us",
    href: "/contact",
  },
  {
    name: "FAQs",
    href: "/faq",
  },
  {
    name: "Shipping & Delivery",
    href: "/faq?category=Shipping%20%26%20Delivery",
  },
  {
    name: "Returns & Exchanges",
    href: "/faq?category=Returns%20%26%20Exchanges",
  },
];

export default function Footer() {
  const { categories, status: categoriesStatus } = useCategories();

  return (
    <footer className="bg-[#21130D] text-[#F5EBDD]">
      {/* Brand Statement */}
      <div className="border-b border-[#C99524]/20">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <div className="mb-5 flex items-center gap-3">
                <span className="h-px w-12 bg-[#C99524]" />

                <span className="font-sans text-[10px] font-semibold tracking-[0.35em] text-[#D9B76A]">
                  ESTABLISHED IN 1989
                </span>
              </div>

              <h2 className="max-w-[700px] font-heading text-4xl leading-[0.95] tracking-[-0.02em] text-[#FCF8F2] sm:text-5xl lg:text-6xl">
                Tradition, elegance
                <br />
                <span className="italic text-[#D9B76A]">
                  &amp; everyday essentials.
                </span>
              </h2>
            </div>

            <p className="max-w-[470px] font-sans text-sm leading-7 text-[#C9B9AA] lg:ml-auto">
              A trusted family-owned store serving Kamareddy since 1989. From
              beautiful imitation jewellery to everyday essentials, discover
              quality products for every occasion.
            </p>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <ScrollLink
              href="/"
              className="inline-flex items-center gap-3"
              aria-label="Shringar General Store"
            >
              <Image
                src="/logo/sgs-logo.png"
                alt="Shringar General Store"
                width={62}
                height={62}
                className="h-18 w-18 object-contain"
              />

              <div>
                <div className="font-heading text-3xl leading-none text-[#FCF8F2]">
                  Shringar
                </div>

                <div className="mt-1 flex items-center gap-2">
                  <span className="h-px w-4 bg-[#C99524]" />

                  <span className="font-sans text-[8px] font-semibold tracking-[0.32em] text-[#D9B76A]">
                    GENERAL STORE
                  </span>

                  <span className="h-px w-4 bg-[#C99524]" />
                </div>
              </div>
            </ScrollLink>

            <p className="mt-6 max-w-[330px] font-sans text-sm leading-7 text-[#B9A99C]">
              Bringing trusted shopping from our family store to your doorstep
              with quality, care and tradition.
            </p>

            {/* Social Media */}
            <div className="mt-7 flex flex-col items-start gap-3">
              <a
                href="https://www.instagram.com/shringar.fancy.costumes/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open @shringar.fancy.costumes Instagram profile"
                className="group inline-flex min-h-10 items-center gap-3 whitespace-nowrap font-sans text-sm text-[#D9B76A] transition-colors duration-300 hover:text-[#F5EBDD]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#C99524]/30 text-[#D9B76A] transition-all duration-300 group-hover:border-[#C99524] group-hover:bg-[#C99524] group-hover:text-[#21130D]">
                  <FaInstagram className="h-4 w-4" />
                </span>
                <span>@shringar.fancy.costumes</span>
              </a>

              <div className="flex items-center gap-3">
                <a
                  href="https://www.instagram.com/shringar.1989/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open @shringar.1989 Instagram profile"
                  className="flex h-10 w-10 items-center justify-center border border-[#C99524]/30 text-[#D9B76A] transition-all duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
                >
                  <FaInstagram className="h-4 w-4" />
                </a>

                <a
                  href="https://www.instagram.com/shringar.jewellery.kmr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open @shringar.jewellery.kmr Instagram profile"
                  className="flex h-10 w-10 items-center justify-center border border-[#C99524]/30 text-[#D9B76A] transition-all duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
                >
                  <FaInstagram className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h3 className="mb-6 font-sans text-[11px] font-bold tracking-[0.25em] text-[#D9B76A]">
              SHOP
            </h3>

            <ul className="space-y-3">
              {categories.map((category) => (
                <li key={category.id}>
                  <ScrollLink
                    href={`/category/${category.slug}`}
                    className="group inline-flex items-center gap-2 font-sans text-sm text-[#C9B9AA] transition-colors hover:text-[#F5EBDD]"
                  >
                    <span className="h-px w-0 bg-[#C99524] transition-all duration-300 group-hover:w-4" />
                    <span className="type-name">{category.name}</span>
                  </ScrollLink>
                </li>
              ))}
              {categories.length === 0 && (
                <li
                  role={
                    categoriesStatus === "error" ? "alert" : "status"
                  }
                  className="font-sans text-sm text-[#C9B9AA]"
                >
                  {categoriesStatus === "loading"
                    ? "Loading collections..."
                    : categoriesStatus === "error"
                      ? "Collections are unavailable right now."
                      : "No active collections are available."}
                </li>
              )}
            </ul>
          </div>

          {/* Information */}
          <div>
            <h3 className="mb-6 font-sans text-[11px] font-bold tracking-[0.25em] text-[#D9B76A]">
              INFORMATION
            </h3>

            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <ScrollLink
                    href={link.href}
                    className="group inline-flex items-center gap-2 font-sans text-sm text-[#C9B9AA] transition-colors hover:text-[#F5EBDD]"
                  >
                    <span className="h-px w-0 bg-[#C99524] transition-all duration-300 group-hover:w-4" />
                    {link.name}
                  </ScrollLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-6 font-sans text-[11px] font-bold tracking-[0.25em] text-[#D9B76A]">
              VISIT US
            </h3>

            <div className="space-y-5">
              {/* Address */}
              <div className="flex gap-3">
                <FiMapPin className="mt-1 h-4 w-4 shrink-0 text-[#C99524]" />

                <p className="font-sans text-sm leading-6 text-[#C9B9AA]">
                  Kamareddy, Telangana
                  <br />
                  India
                </p>
              </div>

              {/* Phone */}
              <div className="flex gap-3">
                <FiPhone className="mt-1 h-4 w-4 shrink-0 text-[#C99524]" />

                <a
                  href="tel:+919739438339"
                  className="font-sans text-sm text-[#C9B9AA] transition-colors hover:text-[#F5EBDD]"
                >
                  +91 97394 38339
                </a>
              </div>

              {/* Email */}
              <div className="flex gap-3">
                <FiMail className="mt-1 h-4 w-4 shrink-0 text-[#C99524]" />

                <a
                  href="mailto:info@shringargeneralstore.com"
                  className="break-all font-sans text-sm text-[#C9B9AA] transition-colors hover:text-[#F5EBDD]"
                >
                  info@shringargeneralstore.com
                </a>
              </div>

              {/* Business Hours */}
              <div className="flex gap-3">
                <FiClock className="mt-1 h-4 w-4 shrink-0 text-[#C99524]" />

                <div className="font-sans text-sm leading-6 text-[#C9B9AA]">
                  <p>Mon – Sat: 10:00 AM – 8:30 PM</p>
                  <p>Sunday: 12:00 PM – 7:30 PM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#C99524]/20 bg-[#180E09]">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-5 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <p className="font-sans text-[10px] tracking-[0.08em] text-[#8F7D70]">
            © {new Date().getFullYear()} Shringar General Store. All rights
            reserved.
          </p>

          <DevelopedByStaffArc />

          <div className="flex flex-wrap gap-5">
            <ScrollLink
              href="/privacy-policy"
              className="font-sans text-[10px] text-[#8F7D70] transition-colors hover:text-[#D9B76A]"
            >
              Privacy Policy
            </ScrollLink>

            <ScrollLink
              href="/terms"
              className="font-sans text-[10px] text-[#8F7D70] transition-colors hover:text-[#D9B76A]"
            >
              Terms &amp; Conditions
            </ScrollLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
