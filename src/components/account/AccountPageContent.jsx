"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiBell,
  FiEdit2,
  FiHeart,
  FiHelpCircle,
  FiLogOut,
  FiMapPin,
  FiPackage,
  FiSettings,
  FiShoppingBag,
  FiUser,
  FiX,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import {
  clearAuthenticatedUser,
  getAuthenticatedUserSnapshot,
  getServerAuthenticatedUserSnapshot,
  subscribeToAuthenticatedUser,
} from "@/lib/auth";

const navigationItems = [
  { id: "profile", label: "Profile", mobileLabel: "Profile", icon: FiUser },
  {
    id: "orders",
    label: "My Orders",
    mobileLabel: "Orders",
    compactLabel: "Orders",
    icon: FiPackage,
  },
  { id: "wishlist", label: "Wishlist", mobileLabel: "Wishlist", icon: FiHeart },
  { id: "cart", label: "Cart", mobileLabel: "Cart", icon: FiShoppingBag },
  {
    id: "addresses",
    label: "Saved Addresses",
    mobileLabel: "Saved Addresses",
    compactLabel: "Addresses",
    icon: FiMapPin,
  },
  {
    id: "settings",
    label: "Account Settings",
    mobileLabel: "Account Settings",
    compactLabel: "Settings",
    icon: FiSettings,
  },
  {
    id: "support",
    label: "Help & Support",
    mobileLabel: "Help & Support",
    compactLabel: "Support",
    icon: FiHelpCircle,
  },
  { id: "logout", label: "Logout", mobileLabel: "Logout", icon: FiLogOut },
];

const initialSettings = [
  { id: "email", label: "Email Notifications", enabled: true },
  { id: "orders", label: "Order Updates", enabled: true },
  { id: "marketing", label: "Marketing Communications", enabled: false },
];

const orderStatusClasses = {
  Delivered: "border-[#C6D9C6] bg-[#EFF6EE] text-[#456B43]",
  Processing: "border-[#E6D5A9] bg-[#FBF5E6] text-[#8B681B]",
  Cancelled: "border-[#E6C7C2] bg-[#FBF0EE] text-[#9A5147]",
};

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function AccountPanel({ children, className = "" }) {
  return (
    <section
      className={`border border-[#E5D8C8] bg-[#FCF8F2] p-5 sm:p-7 lg:p-8 ${className}`}
    >
      {children}
    </section>
  );
}

function PanelHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#E5D8C8] pb-5">
      <div>
        <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
          {eyebrow}
        </p>
        <h2 className="font-heading text-2xl leading-tight text-[#21130D] sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-xl font-sans text-xs leading-5 text-[#6B5A4E] sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function OutlineButton({ children, onClick, type = "button", className = "" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-2 border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors duration-300 hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] ${className}`}
    >
      {children}
    </button>
  );
}

export default function AccountPageContent({
  profile: initialProfile,
  orders,
  addresses,
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { cartItems, cartCount, subtotal } = useCart();
  const { wishlistItems } = useWishlist();
  const authenticatedUser = useSyncExternalStore(
    subscribeToAuthenticatedUser,
    getAuthenticatedUserSnapshot,
    getServerAuthenticatedUserSnapshot,
  );
  const [activeSection, setActiveSection] = useState("profile");
  const [mobileSection, setMobileSection] = useState(null);
  const [profileOverride, setProfileOverride] = useState(null);
  const [profileDraft, setProfileDraft] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [settings, setSettings] = useState(initialSettings);

  const authenticatedProfile = useMemo(
    () => ({
      ...initialProfile,
      name: authenticatedUser?.name || initialProfile.name,
      email: authenticatedUser?.email || initialProfile.email,
      phone: authenticatedUser?.mobile || initialProfile.phone,
    }),
    [authenticatedUser, initialProfile],
  );
  const profile = profileOverride || authenticatedProfile;

  const handleProfileSave = (event) => {
    event.preventDefault();
    setProfileOverride(profileDraft);
    setIsEditingProfile(false);
    toast.success("Profile updated", {
      description: "Your demo profile details have been saved.",
    });
  };

  const toggleSetting = (setting) => {
    const enabled = !setting.enabled;
    setSettings((currentSettings) =>
      currentSettings.map((currentSetting) =>
        currentSetting.id === setting.id
          ? { ...currentSetting, enabled }
          : currentSetting,
      ),
    );
    toast.success("Settings updated", {
      description: `${setting.label} ${enabled ? "enabled" : "disabled"}.`,
    });
  };

  const handleLogout = () => {
    try {
      clearAuthenticatedUser();
    } catch {
      toast.error("Unable to sign out. Please try again.");
      return;
    }

    toast.success("Signed out successfully");
    router.push("/login");
  };

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((namePart) => namePart[0])
    .join("")
    .toUpperCase();
  const displayedSection = mobileSection || activeSection;

  return (
    <main className="min-h-[100dvh] bg-[#FCF8F2] text-[#21130D]">
      <section className="hidden border-b border-[#E5D8C8] bg-[#F5EBDD] md:block">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeOut" }}
          className="mx-auto max-w-[1600px] px-5 py-10 text-center sm:px-8 sm:py-12 lg:px-12"
        >
          <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.35em] text-[#C99524] sm:text-[10px]">
            SHRINGAR GENERAL STORE
          </p>
          <h1 className="font-heading text-4xl leading-none tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl">
            My Account
          </h1>
          <p className="mt-2 font-heading text-2xl italic text-[#C99524] sm:text-3xl">
            Your Shopping Journey
          </p>
          <p className="mx-auto mt-3 max-w-xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
            Manage your profile, orders, wishlist and shopping preferences from
            one place.
          </p>
        </motion.div>
      </section>

      <div className="mx-auto grid w-full min-w-0 max-w-[1600px] gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:px-12 lg:py-12">
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
          className={`h-fit min-w-0 border border-[#E5D8C8] bg-[#FCF8F2] p-4 sm:p-5 lg:sticky lg:top-24 ${
            mobileSection ? "hidden md:block" : ""
          }`}
        >
          <p className="mb-4 px-2 font-sans text-[9px] font-bold tracking-[0.3em] text-[#9A8B7E]">
            MY ACCOUNT
          </p>
          <nav
            aria-label="Account sections"
            className="min-w-0 pb-1 scrollbar-none md:overflow-x-auto lg:overflow-visible lg:pb-0"
          >
            <div className="flex w-full flex-col gap-1 md:w-max md:flex-row lg:w-full lg:flex-col">
              {navigationItems.map((item, index) => {
              const Icon = item.icon;
              const isActive =
                item.id !== "logout" &&
                (mobileSection
                  ? mobileSection === item.id
                  : activeSection === item.id);

              return (
                <motion.div
                  key={item.id}
                  className="w-full shrink-0 md:w-auto lg:w-full"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.25,
                    delay: reduceMotion ? 0 : index * 0.035,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (item.id === "logout") {
                        handleLogout();
                        return;
                      }

                      setActiveSection(item.id);
                      if (
                        window.matchMedia("(max-width: 767px)").matches
                      ) {
                        setMobileSection(item.id);
                      } else {
                        setMobileSection(null);
                      }
                    }}
                    aria-pressed={isActive}
                    className={`flex min-h-11 w-full shrink-0 items-center gap-2 border px-3 font-sans text-xs font-semibold transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] md:w-auto lg:w-full lg:gap-3 ${
                      isActive
                        ? "border-[#D9B76A] bg-[#F5EBDD] text-[#21130D]"
                        : "border-transparent text-[#6B5A4E] hover:border-[#E5D8C8] hover:text-[#C99524]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#C99524]" />
                    <span className="md:hidden">{item.mobileLabel || item.label}</span>
                    <span className="hidden md:inline lg:hidden">
                      {item.compactLabel || item.mobileLabel || item.label}
                    </span>
                    <span className="hidden lg:inline">{item.label}</span>
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rotate-45 bg-[#C99524]" />
                    )}
                  </button>
                </motion.div>
              );
              })}
            </div>
          </nav>
          <div className="mt-5 hidden border-t border-[#E5D8C8] px-2 pt-4 lg:block">
            <p className="font-sans text-[9px] font-bold tracking-[0.18em] text-[#9A8B7E]">
              HERE TO HELP
            </p>
            <Link
              href="/contact"
              className="mt-2 inline-flex items-center gap-2 font-sans text-xs font-semibold text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              Contact our team <FiArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.aside>

        <div
          className={`min-w-0 ${mobileSection ? "" : "hidden md:block"}`}
        >
          {mobileSection && (
            <button
              type="button"
              onClick={() => setMobileSection(null)}
              className="mb-4 inline-flex min-h-11 items-center gap-2 font-sans text-xs font-semibold text-[#6B5A4E] transition-colors hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] md:hidden"
              aria-label="Back to account menu"
            >
              <FiArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={displayedSection}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reduceMotion ? 0 : 0.25 }}
              className="min-w-0"
            >
          {displayedSection === "profile" && (
          <AccountPanel>
            <PanelHeading
              eyebrow="PROFILE"
              title="Personal information"
              description="Your details for a more personal Shringar experience."
              action={
                !isEditingProfile && (
                  <OutlineButton
                    onClick={() => {
                      setProfileDraft(profile);
                      setIsEditingProfile(true);
                    }}
                  >
                    <FiEdit2 className="h-3.5 w-3.5" />
                    EDIT PROFILE
                  </OutlineButton>
                )
              }
            />

            {isEditingProfile ? (
              <form onSubmit={handleProfileSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { id: "name", label: "Full name", type: "text" },
                    { id: "email", label: "Email address", type: "email" },
                    { id: "phone", label: "Phone number", type: "tel" },
                  ].map((field) => (
                    <label
                      key={field.id}
                      htmlFor={`profile-${field.id}`}
                      className="block font-sans text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]"
                    >
                      {field.label.toUpperCase()}
                      <input
                        id={`profile-${field.id}`}
                        name={field.id}
                        type={field.type}
                        required
                        value={profileDraft[field.id]}
                        onChange={(event) =>
                          setProfileDraft((currentProfile) => ({
                            ...currentProfile,
                            [field.id]: event.target.value,
                          }))
                        }
                        className="mt-2 h-11 w-full border border-[#E5D8C8] bg-white px-3 font-sans text-sm font-normal tracking-normal text-[#21130D] outline-none transition-colors focus:border-[#C99524]"
                      />
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  <OutlineButton type="submit" className="border-[#21130D] bg-[#21130D] text-[#FCF8F2] hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]">
                    SAVE CHANGES
                  </OutlineButton>
                  <OutlineButton
                    onClick={() => {
                      setProfileDraft(null);
                      setIsEditingProfile(false);
                    }}
                  >
                    <FiX className="h-3.5 w-3.5" />
                    CANCEL
                  </OutlineButton>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div
                  aria-label={`${profile.name} profile initials`}
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#C99524] bg-[#F5EBDD] font-heading text-xl text-[#21130D]"
                >
                  {initials}
                </div>
                <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="font-sans text-[9px] font-bold tracking-[0.16em] text-[#9A8B7E]">
                      FULL NAME
                    </p>
                    <p className="mt-1 break-words font-heading text-xl text-[#21130D]">
                      {profile.name}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-[9px] font-bold tracking-[0.16em] text-[#9A8B7E]">
                      EMAIL ADDRESS
                    </p>
                    <p className="mt-1 break-all font-sans text-sm text-[#6B5A4E]">
                      {profile.email}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-[9px] font-bold tracking-[0.16em] text-[#9A8B7E]">
                      PHONE NUMBER
                    </p>
                    <p className="mt-1 font-sans text-sm text-[#6B5A4E]">
                      {profile.phone}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </AccountPanel>
          )}

          {displayedSection === "orders" && (
          <AccountPanel>
            <PanelHeading
              eyebrow="ORDER HISTORY"
              title="Recent Orders"
              description="A little look back at the pieces you have chosen."
            />
            <div className="divide-y divide-[#E5D8C8]">
              {orders.map((order) => (
                <article key={order.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-[#21130D]">
                        ORDER #{order.id}
                      </p>
                      <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
                        {order.date}
                      </p>
                    </div>
                    <span
                      className={`border px-2.5 py-1 font-sans text-[8px] font-bold tracking-[0.12em] ${
                        orderStatusClasses[order.status] ||
                        "border-[#E5D8C8] bg-[#F5EBDD] text-[#6B5A4E]"
                      }`}
                    >
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                      <p className="break-words font-heading text-lg leading-tight text-[#21130D] sm:text-xl">
                        {order.product}
                      </p>
                      <p className="mt-1 font-sans text-sm font-semibold text-[#6B5A4E]">
                        {formatPrice(order.amount)}
                      </p>
                    </div>
                    <OutlineButton
                      onClick={() =>
                        toast.info(
                          "Order details will be available once order history is connected.",
                        )
                      }
                      className="w-full sm:w-auto"
                    >
                      VIEW ORDER
                      <FiArrowRight className="h-3.5 w-3.5" />
                    </OutlineButton>
                  </div>
                </article>
              ))}
            </div>
          </AccountPanel>
          )}

          {displayedSection === "wishlist" && (
            <AccountPanel>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                    YOUR COLLECTION
                  </p>
                  <h2 className="font-heading text-2xl text-[#21130D]">
                    Wishlist
                  </h2>
                </div>
                <FiHeart className="h-5 w-5 shrink-0 text-[#C99524]" />
              </div>
              <p className="mt-4 font-sans text-sm text-[#6B5A4E]">
                {wishlistItems.length}{" "}
                {wishlistItems.length === 1 ? "saved item" : "saved items"}
              </p>
              {wishlistItems.length > 0 ? (
                <div className="mt-4 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                  {wishlistItems.slice(0, 3).map((product) => (
                    <Link
                      key={product.id}
                      href={product.href || `/product/${product.slug}`}
                      className="flex items-center gap-3 py-3 transition-colors hover:text-[#C99524]"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-[#F5EBDD]">
                        <Image
                          src={product.image || "/images/product.png"}
                          alt={product.name}
                          fill
                          unoptimized={isRemoteImage(product.image)}
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <span className="min-w-0 flex-1 truncate font-heading text-base text-[#21130D]">
                        {product.name}
                      </span>
                      <span className="shrink-0 font-sans text-xs font-semibold text-[#6B5A4E]">
                        {formatPrice(product.price)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-4 border-y border-[#E5D8C8] py-4 font-sans text-xs leading-5 text-[#6B5A4E]">
                  Your saved pieces will appear here.
                </p>
              )}
              <Link
                href="/wishlist"
                className="mt-5 inline-flex min-h-11 w-full items-center justify-between border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
              >
                VIEW WISHLIST
                <FiArrowRight className="h-4 w-4" />
              </Link>
            </AccountPanel>
          )}

          {displayedSection === "cart" && (
            <AccountPanel>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                    READY WHEN YOU ARE
                  </p>
                  <h2 className="font-heading text-2xl text-[#21130D]">Cart</h2>
                </div>
                <FiShoppingBag className="h-5 w-5 shrink-0 text-[#C99524]" />
              </div>
              <p className="mt-4 font-sans text-sm text-[#6B5A4E]">
                {cartCount} {cartCount === 1 ? "item" : "items"}
              </p>
              {cartItems.length > 0 ? (
                <div className="mt-4 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                  {cartItems.slice(0, 3).map((item) => (
                    <div
                      key={`${item.id}-${item.variant || "default"}`}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-heading text-base text-[#21130D]">
                          {item.name}
                        </p>
                        <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
                          Qty {item.quantity}
                          {item.variant ? ` · ${item.variant}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-sans text-xs font-semibold text-[#6B5A4E]">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 border-y border-[#E5D8C8] py-4 font-sans text-xs leading-5 text-[#6B5A4E]">
                  Your cart is ready for something beautiful.
                </p>
              )}
              <div className="mt-4 flex items-center justify-between border-b border-[#E5D8C8] pb-3 font-sans text-xs">
                <span className="text-[#6B5A4E]">Subtotal</span>
                <span className="font-bold text-[#21130D]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <Link
                href="/cart"
                className="mt-5 inline-flex min-h-11 w-full items-center justify-between border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
              >
                VIEW CART
                <FiArrowRight className="h-4 w-4" />
              </Link>
            </AccountPanel>
          )}

          {displayedSection === "addresses" && (
          <AccountPanel>
            <PanelHeading
              eyebrow="DELIVERY DETAILS"
              title="Saved Addresses"
              description="Your preferred places for receiving Shringar orders."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((address) => (
                <article
                  key={address.id}
                  className="border border-[#E5D8C8] bg-[#F5EBDD]/60 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 font-sans text-[9px] font-bold tracking-[0.18em] text-[#C99524]">
                      <FiMapPin className="h-3.5 w-3.5" />
                      {address.label.toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        toast.info(
                          "Address editing will be available once account services are connected.",
                        )
                      }
                      className="font-sans text-[9px] font-bold tracking-[0.14em] text-[#6B5A4E] transition-colors hover:text-[#C99524]"
                    >
                      EDIT
                    </button>
                  </div>
                  <p className="mt-4 font-heading text-lg text-[#21130D]">
                    {address.name}
                  </p>
                  <p className="mt-1 font-sans text-xs leading-5 text-[#6B5A4E]">
                    {address.address}
                    <br />
                    {address.region}
                    <br />
                    {address.country}
                  </p>
                </article>
              ))}
            </div>
            <OutlineButton
              onClick={() =>
                toast.info(
                  "Address management will be available once account services are connected.",
                )
              }
              className="mt-4 w-full sm:w-auto"
            >
              ADD NEW ADDRESS
              <FiArrowRight className="h-3.5 w-3.5" />
            </OutlineButton>
          </AccountPanel>
          )}

          {displayedSection === "settings" && (
          <AccountPanel>
            <PanelHeading
              eyebrow="YOUR PREFERENCES"
              title="Account Settings"
              description="Choose the updates you would like to receive from us."
            />
            <div className="divide-y divide-[#E5D8C8]">
              {settings.map((setting) => (
                <div
                  key={setting.id}
                  className="flex min-h-16 items-center justify-between gap-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <FiBell className="h-4 w-4 shrink-0 text-[#C99524]" />
                    <span className="font-sans text-xs font-medium text-[#21130D]">
                      {setting.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={setting.enabled}
                    aria-label={setting.label}
                    onClick={() => toggleSetting(setting)}
                    className={`relative h-6 w-11 shrink-0 border transition-colors duration-300 ${
                      setting.enabled
                        ? "border-[#C99524] bg-[#C99524]"
                        : "border-[#C9C1B8] bg-[#E8E2DA]"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 bg-white transition-transform duration-300 ${
                        setting.enabled ? "translate-x-[22px]" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </AccountPanel>
          )}

          {displayedSection === "support" && (
          <AccountPanel>
            <PanelHeading
              eyebrow="WE ARE HERE FOR YOU"
              title="Help & Support"
              description="Need help with your order? Our team is here to help you with orders, delivery, returns and general questions."
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 bg-[#21130D] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D]"
              >
                CONTACT US
                <FiArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
              >
                FAQ
                <FiArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </AccountPanel>
          )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
