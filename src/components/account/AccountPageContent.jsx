"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import {
  FiArrowLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiEdit2,
  FiHeart,
  FiHelpCircle,
  FiLogOut,
  FiMapPin,
  FiPackage,
  FiRotateCcw,
  FiShoppingBag,
  FiUser,
  FiX,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import {
  ApiError,
  apiRequest,
} from "@/lib/apiClient";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { normalizeIndianMobile } from "@/lib/auth";
import OrderTimeline from "@/components/orders/OrderTimeline";
import { deriveTracking, orderStatusLabel } from "@/lib/orderTracking";
import DownloadInvoiceButton from "@/components/orders/DownloadInvoiceButton";
import { fetchGuestOrders } from "@/lib/guestOrders";
import ReturnRequestsPanel from "@/components/returns/ReturnRequestsPanel";

const navigationItems = [
  { id: "profile", label: "Profile", mobileLabel: "Profile", icon: FiUser },
  {
    id: "orders",
    label: "My Orders",
    mobileLabel: "Orders",
    compactLabel: "Orders",
    icon: FiPackage,
  },
  {
    id: "returns",
    label: "Returns & Exchanges",
    mobileLabel: "Returns & Exchanges",
    compactLabel: "Returns",
    icon: FiRotateCcw,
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
    id: "support",
    label: "Help & Support",
    mobileLabel: "Help & Support",
    compactLabel: "Support",
    icon: FiHelpCircle,
  },
  { id: "logout", label: "Logout", mobileLabel: "Logout", icon: FiLogOut },
];

const orderStatusClasses = {
  Delivered: "border-[#C6D9C6] bg-[#EFF6EE] text-[#456B43]",
  Processing: "border-[#E6D5A9] bg-[#FBF5E6] text-[#8B681B]",
  Cancelled: "border-[#E6C7C2] bg-[#FBF0EE] text-[#9A5147]",
};

const emptyAddress = {
  label: "Home",
  recipient_name: "",
  mobile: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  is_default: false,
};

function formatPrice(price) {
  const amount = Number(price);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString("en-IN")}` : "—";
}

function formatStatus(status) {
  return String(status || "Pending")
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatOrderDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
}

function validateAddress(address) {
  const recipientName = address.recipient_name.trim().replace(/\s+/g, " ");
  if (
    recipientName.length < 2 ||
    recipientName.length > 120 ||
    !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(recipientName)
  ) {
    return "Enter a valid recipient name.";
  }
  if (!normalizeIndianMobile(address.mobile)) {
    return "Enter a valid Indian mobile number.";
  }
  if (address.address_line_1.trim().length < 3) {
    return "Enter a delivery address.";
  }
  if ((address.address_line_2 || "").trim().length > 500) {
    return "Address line 2 is too long.";
  }
  if (
    address.city.trim().length < 2 ||
    address.city.trim().length > 100 ||
    address.state.trim().length < 2 ||
    address.state.trim().length > 100
  ) {
    return "Enter a valid city and state.";
  }
  if (!/^\d{6}$/.test(address.postal_code.trim())) {
    return "Enter a valid 6-digit pincode.";
  }
  return "";
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function AccountPanel({ children, className = "" }) {
  return (
    <section
      className={`rounded-card border border-[#E5D8C8] bg-[#FCF8F2] p-5 shadow-[0_8px_24px_rgba(74,46,24,0.04)] sm:p-7 lg:p-8 ${className}`}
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

function OutlineButton({
  children,
  onClick,
  type = "button",
  className = "",
  disabled = false,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-action border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors duration-300 hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

function AccountDashboardContent() {
  const router = useRouter();
  const {
    status: authStatus,
    customer: authCustomer,
    error: authError,
    checkSession,
    logout: logoutSession,
  } = useCustomerAuth();
  const {
    guest,
    ready: guestReady,
    error: guestSessionError,
    orderAccessEntries,
    logoutGuest,
  } = useGuestSession();
  const reduceMotion = useReducedMotionPreference();
  const { cartItems, cartCount, subtotal, clearCart } = useCart();
  const { wishlistItems, clearWishlist } = useWishlist();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [authState, setAuthState] = useState("AUTHENTICATION_LOADING");
  const [activeSection, setActiveSection] = useState("profile");
  const [mobileSection, setMobileSection] = useState(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("section") === "returns") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveSection("returns");
      setMobileSection("returns");
    }
  }, []);
  const [profileDraft, setProfileDraft] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [addressDraft, setAddressDraft] = useState(emptyAddress);
  const [addressError, setAddressError] = useState("");
  const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [orderDetailsLoading, setOrderDetailsLoading] = useState(false);
  const [orderDetailsError, setOrderDetailsError] = useState("");
  const isLoggingOut = useRef(false);
  const profileSubmissionInProgress = useRef(false);
  const addressSubmissionInProgress = useRef(false);
  const orderDetailsRequestVersion = useRef(0);
  const orderDetailsTrigger = useRef(null);
  const orderDialogRef = useRef(null);
  const previousAccountMode = useRef(null);
  const isGuestMode =
    authStatus !== "authenticated" && guestReady && Boolean(guest);
  const accountMode =
    authStatus === "loading" || !guestReady
      ? "loading"
      : authStatus === "authenticated"
      ? "customer"
      : isGuestMode
        ? "guest"
        : authStatus === "error"
          ? "error"
          : "unauthenticated";

  useEffect(() => {
    if (previousAccountMode.current === accountMode) return;
    previousAccountMode.current = accountMode;
    setIsEditingProfile(false);
    setProfileDraft(null);
    setIsAddressFormOpen(false);
    setEditingAddressId(null);
    setAddressError("");
    setSelectedOrderId(null);
    setOrderDetails(null);
    orderDetailsRequestVersion.current += 1;
  }, [accountMode]);

  useEffect(() => {
    let active = true;

    const loadAccount = async () => {
      if (accountMode === "loading") {
        setAuthState("AUTHENTICATION_LOADING");
        setIsLoading(true);
        return;
      }
      if (accountMode === "unauthenticated") {
        if (isLoggingOut.current) {
          setAuthState("NOT_AUTHENTICATED");
          setProfile(null);
          setOrders([]);
          setAddresses([]);
          setIsLoading(false);
          return;
        }
        setAuthState("NOT_AUTHENTICATED");
        setProfile(null);
        setOrders([]);
        setAddresses([]);
        router.replace("/login?redirect=%2Faccount");
        setIsLoading(false);
        return;
      }
      if (accountMode === "error") {
        setAuthState("AUTHENTICATION_ERROR");
        setProfile(null);
        setOrders([]);
        setAddresses([]);
        setIsLoading(false);
        setLoadError(authError || "Unable to check your account session.");
        return;
      }

      setAuthState("AUTHENTICATION_LOADING");
      setIsLoading(true);
      setLoadError("");
      setOrdersError("");
      setSelectedOrderId(null);
      setOrderDetails(null);
      setProfile(null);
      setOrders([]);
      setAddresses([]);

      if (accountMode === "guest") {
        setAuthState("GUEST");
        setProfile({
          name: guest.name,
          email: guest.email || "",
          phone: guest.mobile,
        });

        try {
          const guestOrderResults = await fetchGuestOrders(orderAccessEntries);
          if (!active) return;

          setOrders(
            guestOrderResults
              .filter(({ order }) => order)
              .map(({ order, token }) => ({
                id: order.order_number || order.id,
                orderId: order.id,
                orderNumber: order.order_number,
                date: formatOrderDate(order.created_at),
                amount: Number(order.total_amount || 0),
                status: orderStatusLabel(order.shipping_status, order.payment_status),
                paymentStatus: formatStatus(order.payment_status),
                items: Array.isArray(order.items) ? order.items : [],
                guestOrderDetails: order,
                guestOrderToken: token,
              })),
          );
          const firstOrderError = guestOrderResults.find(({ error }) => error)?.error;
          setOrdersError(
            firstOrderError
              ? firstOrderError.message || "Some guest orders could not be loaded."
              : "",
          );
        } catch (error) {
          if (!active) return;
          setOrdersError(error.message || "Unable to load guest orders.");
        } finally {
          if (active) setIsLoading(false);
        }
        return;
      }

      try {
        const profileResult = await apiRequest("customer/profile");
        if (!active) return;

        const customer = profileResult.data?.customer || authCustomer;
        setAuthState("AUTHENTICATED");
        setProfile({
          name: customer.name,
          email: customer.email,
          phone: customer.phone || customer.mobile,
          account_status: customer.account_status,
        });

        const [ordersResult, addressesResult] = await Promise.all([
          apiRequest("customer/orders"),
          apiRequest("customer/addresses"),
        ]);
        if (!active) return;

        setOrders(
          (ordersResult.data?.orders || []).map((order) => {
            const status = orderStatusLabel(order.shipping_status, order.payment_status);
            const items = Array.isArray(order.items) ? order.items : [];
            return {
              id: order.order_number || order.id,
              orderId: order.id,
              orderNumber: order.order_number,
              date: formatOrderDate(order.created_at),
              amount: Number(order.total_amount || 0),
              status,
              paymentStatus: formatStatus(order.payment_status),
              items,
            };
          }),
        );
        setAddresses(addressesResult.data?.addresses || []);
        setLoadError("");
      } catch (error) {
        if (!active) return;
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await checkSession();
          setAuthState("NOT_AUTHENTICATED");
          setProfile(null);
          setOrders([]);
          setAddresses([]);
          if (!(guestReady && guest)) {
            router.replace("/login?redirect=%2Faccount");
          }
          return;
        }
        setLoadError(error.message || "Unable to load account data.");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadAccount();
    return () => {
      active = false;
    };
  }, [
    accountMode,
    authStatus,
    authCustomer,
    authError,
    checkSession,
    guest,
    guestReady,
    orderAccessEntries,
    router,
  ]);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (profileSubmissionInProgress.current) return;
    profileSubmissionInProgress.current = true;
    setIsSavingProfile(true);
    try {
      const result = await apiRequest("customer/profile", {
        method: "PATCH",
        body: {
          name: profileDraft.name,
          mobile: profileDraft.phone.replace(/\D/g, ""),
        },
      });
      const customer = result.data?.customer;
      const updatedProfile = {
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        account_status: customer.account_status,
      };
      setProfile(updatedProfile);
      setProfileDraft(null);
      setIsEditingProfile(false);
      toast.success("Profile updated successfully.");
    } catch (error) {
      toast.error(error.message || "Unable to update your profile.");
    } finally {
      profileSubmissionInProgress.current = false;
      setIsSavingProfile(false);
    }
  };

  const openNewAddressForm = () => {
    setEditingAddressId(null);
    setAddressDraft({
      ...emptyAddress,
      recipient_name: profile.name,
      mobile: profile.phone || "",
      is_default: addresses.length === 0,
    });
    setAddressError("");
    setIsAddressFormOpen(true);
  };

  const openEditAddressForm = (address) => {
    setEditingAddressId(address.id);
    setAddressDraft({
      ...emptyAddress,
      ...address,
      address_line_2: address.address_line_2 || "",
    });
    setAddressError("");
    setIsAddressFormOpen(true);
  };

  const handleAddressSave = async (event) => {
    event.preventDefault();
    if (addressSubmissionInProgress.current) return;
    const validationError = validateAddress(addressDraft);
    if (validationError) {
      setAddressError(validationError);
      return;
    }

    addressSubmissionInProgress.current = true;
    setIsSavingAddress(true);
    setAddressError("");
    try {
      const response = await apiRequest(
        editingAddressId
          ? `customer/addresses/${editingAddressId}`
          : "customer/addresses",
        {
          method: editingAddressId ? "PATCH" : "POST",
          body: {
            ...addressDraft,
            recipient_name: addressDraft.recipient_name.trim().replace(/\s+/g, " "),
            mobile: normalizeIndianMobile(addressDraft.mobile),
            address_line_1: addressDraft.address_line_1.trim(),
            address_line_2: addressDraft.address_line_2.trim() || null,
            city: addressDraft.city.trim(),
            state: addressDraft.state.trim(),
            postal_code: addressDraft.postal_code.trim(),
          },
        },
      );
      const savedAddress = response.data?.address;
      if (!savedAddress?.id) {
        throw new ApiError("The saved address was not returned by the server.");
      }
      setAddresses((currentAddresses) =>
        [
          ...currentAddresses
            .filter((address) => address.id !== savedAddress.id)
            .map((address) => ({
              ...address,
              is_default: savedAddress.is_default ? false : address.is_default,
            })),
          savedAddress,
        ].sort((left, right) => Number(right.is_default) - Number(left.is_default)),
      );
      setAddressDraft({ ...emptyAddress, ...savedAddress });
      setEditingAddressId(null);
      setIsAddressFormOpen(false);
      toast.success(editingAddressId ? "Address updated." : "Address added.");
    } catch (error) {
      setAddressError(error.message || "Unable to save the address.");
    } finally {
      addressSubmissionInProgress.current = false;
      setIsSavingAddress(false);
    }
  };

  const showOrderDetails = async (order, trigger) => {
    if (!order) return;
    orderDetailsTrigger.current = trigger;
    setSelectedOrderId(order.orderId);
    setOrderDetails(null);
    setOrderDetailsError("");
    const requestVersion = ++orderDetailsRequestVersion.current;

    if (isGuestMode) {
      if (!order.guestOrderDetails) {
        setOrderDetailsError("Verified order details are unavailable.");
        setOrderDetailsLoading(false);
        return;
      }
      setOrderDetails(order.guestOrderDetails);
      setOrderDetailsLoading(false);
      return;
    }

    setOrderDetailsLoading(true);
    try {
      const response = await apiRequest(
        `customer/orders/${encodeURIComponent(order.orderId)}`,
      );
      if (requestVersion !== orderDetailsRequestVersion.current) return;
      const fetchedOrder = response.data?.order;
      if (!fetchedOrder) {
        throw new ApiError("Order details were not returned by the server.");
      }
      setOrderDetails(fetchedOrder);
    } catch (error) {
      if (requestVersion === orderDetailsRequestVersion.current) {
        setOrderDetailsError(error.message || "Unable to load order details.");
      }
    } finally {
      if (requestVersion === orderDetailsRequestVersion.current) {
        setOrderDetailsLoading(false);
      }
    }
  };

  const closeOrderDetails = useCallback(() => {
    orderDetailsRequestVersion.current += 1;
    setSelectedOrderId(null);
    setOrderDetails(null);
    setOrderDetailsLoading(false);
    setOrderDetailsError("");
    orderDetailsTrigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!selectedOrderId) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeOrderDetails();
    };
    window.addEventListener("keydown", handleKeyDown);
    orderDialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedOrderId, closeOrderDetails]);

  const handleLogout = async () => {
    if (isGuestMode) {
      try {
        isLoggingOut.current = true;
        await logoutGuest();
        setProfile(null);
        setOrders([]);
        setAddresses([]);
        setProfileDraft(null);
        setIsEditingProfile(false);
        setSelectedOrderId(null);
        setOrderDetails(null);
        setOrderDetailsLoading(false);
        setOrderDetailsError("");
        orderDetailsRequestVersion.current += 1;
        setAddressDraft(emptyAddress);
        setAddressError("");
        setIsAddressFormOpen(false);
        setEditingAddressId(null);
        setOrdersError("");
        setLoadError("");
        toast.success("Guest session ended.");
        router.push("/");
        router.refresh();
      } catch (error) {
        isLoggingOut.current = false;
        toast.error(error.message || "Unable to exit guest mode.");
      }
      return;
    }

    try {
      isLoggingOut.current = true;
      await logoutSession();
      clearCart();
      clearWishlist();
      setProfile(null);
      setOrders([]);
      setAddresses([]);
      toast.success("Signed out successfully");
      router.push("/");
      router.refresh();
    } catch (error) {
      isLoggingOut.current = false;
      toast.error(error.message || "Unable to sign out. Please try again.");
    }
  };

  if (isLoading || authState === "AUTHENTICATION_LOADING") {
    return (
      <main
        aria-busy="true"
        aria-label="Loading account"
        className="viewport-min-h-60 bg-[#FCF8F2] px-5 py-10 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className={`mb-6 h-24 rounded-card bg-[#F5EBDD] ${reduceMotion ? "" : "animate-pulse"}`} />
          <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className={`h-64 rounded-card bg-[#F5EBDD] ${reduceMotion ? "" : "animate-pulse"}`} />
            <div className={`h-80 rounded-card bg-[#F5EBDD] ${reduceMotion ? "" : "animate-pulse"}`} />
          </div>
          <span className="sr-only">Loading account details...</span>
        </div>
      </main>
    );
  }

  if (authState === "NOT_AUTHENTICATED") {
    return null;
  }

  if (loadError || !profile) {
    return (
      <main className="flex min-h-[60dvh] items-center justify-center bg-[#FCF8F2] px-5">
        <div className="max-w-md text-center">
          <p className="font-heading text-2xl text-[#21130D]">Unable to load your account</p>
          <p className="mt-2 font-sans text-sm text-[#6B5A4E]">
            {loadError || "Please sign in again."}
          </p>
          <OutlineButton
            onClick={() => window.location.reload()}
            className="mt-5"
          >
            TRY AGAIN
          </OutlineButton>
        </div>
      </main>
    );
  }

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((namePart) => namePart[0])
    .join("")
    .toUpperCase();
  const displayedSection = mobileSection || activeSection;
  const selectedOrder = orders.find(
    (order) => order.orderId === selectedOrderId,
  );

  return (
    <>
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
              const label =
                item.id === "logout" && isGuestMode
                  ? "Exit Guest Mode"
                  : item.label;
              const mobileLabel =
                item.id === "logout" && isGuestMode
                  ? "Exit Guest Mode"
                  : item.mobileLabel || label;
              const compactLabel =
                item.id === "logout" && isGuestMode
                  ? "Exit Guest Mode"
                  : item.compactLabel || mobileLabel;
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
                    <span className="md:hidden">{mobileLabel}</span>
                    <span className="hidden md:inline lg:hidden">
                      {compactLabel}
                    </span>
                    <span className="hidden lg:inline">{label}</span>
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
                isGuestMode ? (
                  <span className="rounded-full border border-[#D9B76A] bg-white px-3 py-1 font-sans text-[9px] font-bold tracking-[0.16em] text-[#8B681B]">
                    GUEST ACCOUNT
                  </span>
                ) : !isEditingProfile && (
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
                        className="mt-2 h-11 w-full rounded-control border border-[#E5D8C8] bg-white px-3 font-sans text-sm font-normal tracking-normal text-[#21130D] outline-none transition-colors focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                      />
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  <OutlineButton
                    type="submit"
                    disabled={isSavingProfile}
                    className="border-[#21130D] bg-[#21130D] text-[#FCF8F2] hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
                  >
                    {isSavingProfile ? "SAVING..." : "SAVE CHANGES"}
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
                    {profile.email || "Not collected"}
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
            {isGuestMode && (
              <p className="mt-5 border-t border-[#E5D8C8] pt-4 font-sans text-xs leading-5 text-[#6B5A4E]">
                Guest details belong to this browser session and cannot be edited
                here. Sign in with email OTP to manage a customer profile.
              </p>
            )}
            {isGuestMode && guestSessionError && (
              <p role="alert" className="mt-3 font-sans text-xs text-[#A65346]">
                {guestSessionError}
              </p>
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
            {ordersError && (
              <p
                role="alert"
                className="mb-4 rounded-control border border-[#E6C7C2] bg-white p-3 font-sans text-xs leading-5 text-[#9A5147]"
              >
                {ordersError}
              </p>
            )}
            <div className="divide-y divide-[#E5D8C8]">
              {orders.length === 0 ? (
                <p className="py-4 font-sans text-xs leading-5 text-[#6B5A4E]">
                  You have no orders yet.
                </p>
              ) : orders.map((order) => (
                <article key={order.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-[#21130D]">
                        ORDER #{order.orderNumber || order.id}
                      </p>
                      <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
                        {order.date}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`border px-2.5 py-1 font-sans text-[8px] font-bold tracking-[0.12em] ${
                          orderStatusClasses[order.status] ||
                          "border-[#E5D8C8] bg-[#F5EBDD] text-[#6B5A4E]"
                        }`}
                      >
                        {order.status.toUpperCase()}
                      </span>
                      <span className="border border-[#E5D8C8] bg-white px-2.5 py-1 font-sans text-[8px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                        {order.paymentStatus.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                    {order.items.map((item, index) => (
                      <div
                        key={`${item.product_id || item.product_name}-${item.variant_id || item.variant_name || index}`}
                        className="flex items-start gap-3 py-3"
                      >
                        {item.product_image ? (
                          <Image
                            src={item.product_image}
                            alt={item.product_name || "Ordered product"}
                            width={56}
                            height={56}
                            unoptimized={isRemoteImage(item.product_image)}
                            className="h-14 w-14 shrink-0 rounded-control border border-[#E5D8C8] object-cover"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="h-14 w-14 shrink-0 rounded-control bg-[#F5EBDD]"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-heading text-base leading-tight text-[#21130D]">
                            {item.product_name || "Order item"}
                          </p>
                          {item.variant_name && (
                            <p className="mt-1 font-sans text-xs text-[#6B5A4E]">
                              {item.variant_name}
                            </p>
                          )}
                          <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
                            Qty {item.quantity} · {formatPrice(item.unit_price)} each
                          </p>
                        </div>
                        <span className="shrink-0 font-sans text-xs font-semibold text-[#6B5A4E]">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="font-sans text-sm font-semibold text-[#6B5A4E]">
                      Total {formatPrice(order.amount)}
                    </p>
                    <Link
                      href={`/track-order/${order.orderId}`}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-action bg-[#21130D] px-5 font-sans text-[10px] font-bold tracking-[0.16em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] sm:ml-auto sm:w-auto"
                    >
                      TRACK ORDER
                    </Link>
                    <OutlineButton
                      onClick={(event) => showOrderDetails(order, event.currentTarget)}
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

          {displayedSection === "returns" && (
            <ReturnRequestsPanel isGuest={isGuestMode} />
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
                        {product.image && (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            unoptimized={isRemoteImage(product.image)}
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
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
                className="mt-5 inline-flex min-h-11 w-full items-center justify-between rounded-action border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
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
              action={
                !isGuestMode && (
                  <OutlineButton
                    onClick={openNewAddressForm}
                    disabled={addresses.length >= 3 && !isAddressFormOpen}
                  >
                    <FiArrowRight className="h-3.5 w-3.5" />
                    ADD ADDRESS
                  </OutlineButton>
                )
              }
            />
            {isGuestMode ? (
              <p className="font-sans text-xs leading-5 text-[#6B5A4E]">
                Guest checkout does not include a saved address book. Delivery
                addresses are stored with verified guest orders and can be viewed
                in their order details.
              </p>
            ) : (
              <>
                <p className="mb-4 font-sans text-[10px] text-[#9A8B7E]">
                  {addresses.length} of 3 saved addresses
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {addresses.length === 0 ? (
                    <p className="font-sans text-xs leading-5 text-[#6B5A4E]">
                      No saved addresses.
                    </p>
                  ) : addresses.map((address) => (
                    <article
                      key={address.id}
                      className="rounded-control border border-[#E5D8C8] bg-[#F5EBDD]/60 p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 font-sans text-[9px] font-bold tracking-[0.18em] text-[#C99524]">
                          <FiMapPin className="h-3.5 w-3.5" />
                          {(address.label || "Address").toUpperCase()}
                        </span>
                        <div className="flex items-center gap-3">
                          {address.is_default && (
                            <span className="rounded-full bg-[#E8D6A9] px-2.5 py-1 font-sans text-[8px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                              DEFAULT
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditAddressForm(address)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-action px-2 font-sans text-[9px] font-bold tracking-[0.14em] text-[#6B5A4E] transition-colors hover:bg-white hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                          >
                            <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
                            EDIT
                          </button>
                        </div>
                      </div>
                      <p className="mt-4 font-heading text-lg text-[#21130D]">
                        {address.recipient_name}
                      </p>
                      <p className="mt-1 font-sans text-xs leading-5 text-[#6B5A4E]">
                        {address.address_line_1}
                        {address.address_line_2 ? (
                          <>
                            <br />
                            {address.address_line_2}
                          </>
                        ) : null}
                        <br />
                        {[address.city, address.state, address.postal_code].filter(Boolean).join(", ")}
                        <br />
                        {address.country}
                      </p>
                    </article>
                  ))}
                </div>
              </>
            )}
            {!isGuestMode && isAddressFormOpen && (
              <form
                onSubmit={handleAddressSave}
                noValidate
                className="mt-6 rounded-card border border-[#E5D8C8] bg-[#F5EBDD]/50 p-4 sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-heading text-xl text-[#21130D]">
                      {editingAddressId ? "Edit address" : "Add a new address"}
                    </h3>
                    <p className="mt-1 font-sans text-xs leading-5 text-[#6B5A4E]">
                      This address can be selected for your next order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddressFormOpen(false);
                      setEditingAddressId(null);
                      setAddressError("");
                    }}
                    aria-label="Close address form"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6B5A4E] transition-colors hover:bg-white hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C99524]"
                  >
                    <FiX aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    ["recipient_name", "Full name", "text", 120],
                    ["mobile", "Mobile number", "tel", 16],
                    ["address_line_1", "Address line 1", "text", 500],
                    ["address_line_2", "Address line 2 / landmark", "text", 500],
                    ["city", "City", "text", 100],
                    ["state", "State", "text", 100],
                    ["postal_code", "Pincode", "text", 6],
                    ["country", "Country", "text", 100],
                  ].map(([field, label, type, maxLength]) => (
                    <label
                      key={field}
                      htmlFor={`account-address-${field}`}
                      className={`block font-sans text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E] ${
                        field.startsWith("address_line") ? "sm:col-span-2" : ""
                      }`}
                    >
                      {label.toUpperCase()}
                      <input
                        id={`account-address-${field}`}
                        name={field}
                        type={type}
                        maxLength={maxLength}
                        inputMode={field === "postal_code" ? "numeric" : undefined}
                        autoComplete={
                          field === "postal_code"
                            ? "postal-code"
                            : field === "recipient_name"
                              ? "name"
                              : field === "mobile"
                                ? "tel"
                                : undefined
                        }
                        required={field !== "address_line_2"}
                        value={addressDraft[field] || ""}
                        onChange={(event) => {
                          const value =
                            field === "postal_code"
                              ? event.target.value.replace(/\D/g, "")
                              : event.target.value;
                          setAddressDraft((current) => ({
                            ...current,
                            [field]: value,
                          }));
                          setAddressError("");
                        }}
                        className="mt-2 h-11 w-full rounded-control border border-[#E5D8C8] bg-white px-3 font-sans text-sm font-normal tracking-normal text-[#21130D] outline-none transition-colors focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                      />
                    </label>
                  ))}
                  <label
                    htmlFor="account-address-label"
                    className="block font-sans text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]"
                  >
                    ADDRESS LABEL
                    <select
                      id="account-address-label"
                      value={addressDraft.label}
                      onChange={(event) =>
                        setAddressDraft((current) => ({
                          ...current,
                          label: event.target.value,
                        }))
                      }
                      className="mt-2 h-11 w-full rounded-control border border-[#E5D8C8] bg-white px-3 font-sans text-sm font-normal tracking-normal text-[#21130D] outline-none transition-colors focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                    >
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label className="flex min-h-11 items-center gap-3 self-end rounded-control border border-[#E5D8C8] bg-white px-3 font-sans text-xs text-[#6B5A4E]">
                    <input
                      type="checkbox"
                      checked={Boolean(addressDraft.is_default)}
                      onChange={(event) =>
                        setAddressDraft((current) => ({
                          ...current,
                          is_default: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                    />
                    Set as default address
                  </label>
                </div>
                {addressError && (
                  <p role="alert" className="mt-4 font-sans text-xs text-[#A65346]">
                    {addressError}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <OutlineButton
                    type="submit"
                    disabled={isSavingAddress}
                    className="border-[#21130D] bg-[#21130D] text-[#FCF8F2] hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
                  >
                    {isSavingAddress ? "SAVING..." : "SAVE ADDRESS"}
                  </OutlineButton>
                  <OutlineButton
                    onClick={() => {
                      setIsAddressFormOpen(false);
                      setEditingAddressId(null);
                      setAddressError("");
                    }}
                    disabled={isSavingAddress}
                  >
                    CANCEL
                  </OutlineButton>
                </div>
              </form>
            )}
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
                className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 rounded-action bg-[#21130D] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                CONTACT US
                <FiArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 rounded-action border border-[#D9C9B8] px-4 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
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
    {selectedOrderId && (
      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-[#21130D]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeOrderDetails();
        }}
      >
        <section
          ref={orderDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-order-dialog-title"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const focusable = event.currentTarget.querySelectorAll(
              'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
            );
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
          className="viewport-max-h-90 w-full overflow-y-auto rounded-t-overlay bg-[#FCF8F2] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.28)] outline-none sm:max-w-2xl sm:rounded-overlay sm:p-7"
        >
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#E5D8C8] pb-4">
            <div className="min-w-0">
              <p className="font-sans text-[9px] font-bold tracking-[0.22em] text-[#C99524]">
                ORDER DETAILS
              </p>
              <h2
                id="account-order-dialog-title"
                className="mt-1 break-words font-heading text-2xl text-[#21130D]"
              >
                {orderDetails?.order_number || "Your order"}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeOrderDetails}
              aria-label="Close order details"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5D8C8] text-[#6B5A4E] transition-colors hover:bg-[#F5EBDD] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C99524]"
            >
              <FiX aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          {orderDetailsLoading ? (
            <div
              aria-live="polite"
              className={`h-48 rounded-card bg-[#F5EBDD] ${reduceMotion ? "" : "animate-pulse"}`}
            >
              <span className="sr-only">Loading order details...</span>
            </div>
          ) : orderDetailsError ? (
            <div className="py-6 text-center">
              <p role="alert" className="font-sans text-sm text-[#A65346]">
                {orderDetailsError}
              </p>
              <OutlineButton
                onClick={() =>
                  showOrderDetails(selectedOrder, orderDetailsTrigger.current)
                }
                className="mt-4"
              >
                TRY AGAIN
              </OutlineButton>
            </div>
          ) : orderDetails ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["ORDER STATUS", (() => {
                    const derived = deriveTracking({
                      shippingStatus: orderDetails.shipping_status,
                      paymentStatus: orderDetails.payment_status,
                      timeline: orderDetails.timeline,
                      trackingEvents: orderDetails.tracking_events,
                      shipment: orderDetails.shipment,
                    });
                    return (
                      <>
                        {derived.currentEmoji && (
                          <span aria-hidden="true" className="mr-1.5">{derived.currentEmoji}</span>
                        )}
                        {derived.headline}
                      </>
                    );
                  })()],
                  ["PAYMENT STATUS", orderDetails.payment_status],
                  ["ORDER TOTAL", formatPrice(orderDetails.total_amount)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-control border border-[#E5D8C8] bg-white p-3"
                  >
                    <p className="font-sans text-[8px] font-bold tracking-[0.16em] text-[#9A8B7E]">
                      {label}
                    </p>
                    <p className="mt-1 font-sans text-sm font-semibold text-[#21130D]">
                      {label === "ORDER STATUS" || label === "ORDER TOTAL" ? value : formatStatus(value)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Items in this order
                </h3>
                <div className="mt-2 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                  {(orderDetails.items || []).map((item, index) => (
                    <div
                      key={`${item.product_id || item.product_name}-${index}`}
                      className="flex items-start gap-3 py-3"
                    >
                      {item.product_image ? (
                        <Image
                          src={item.product_image}
                          alt={item.product_name || "Ordered product"}
                          width={64}
                          height={64}
                          unoptimized={isRemoteImage(item.product_image)}
                          className="h-16 w-16 shrink-0 rounded-control border border-[#E5D8C8] object-cover"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="h-16 w-16 shrink-0 rounded-control bg-[#F5EBDD]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="type-name text-base text-[#21130D]">
                          {item.product_name}
                        </p>
                        {item.variant_name && (
                          <p className="mt-1 font-sans text-xs text-[#6B5A4E]">
                            {item.variant_name}
                          </p>
                        )}
                        <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
                          Quantity: {item.quantity} · {formatPrice(item.unit_price)} each
                        </p>
                      </div>
                      <span className="shrink-0 font-sans text-sm font-semibold text-[#21130D]">
                        {formatPrice(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {orderDetails.shipping_address && (
                <div className="mt-5 rounded-control bg-[#F5EBDD]/70 p-4">
                  <h3 className="font-sans text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">
                    DELIVERY ADDRESS
                  </h3>
                  <p className="mt-2 font-sans text-xs leading-5 text-[#21130D]">
                    {[
                      orderDetails.shipping_address.recipient_name,
                      orderDetails.shipping_address.address_line_1,
                      orderDetails.shipping_address.address_line_2,
                      orderDetails.shipping_address.city,
                      orderDetails.shipping_address.state,
                      orderDetails.shipping_address.postal_code,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              )}
              <OrderTimeline
                orderId={orderDetails.id}
                timeline={orderDetails.timeline}
                trackingEvents={orderDetails.tracking_events}
                shipment={orderDetails.shipment}
                currentStatus={orderDetails.shipping_status}
                paymentStatus={orderDetails.payment_status}
                carrier={orderDetails.shipping_carrier}
                serviceName={orderDetails.shipping_service_name}
              />
              <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                {orderDetails.shipping_status === "DELIVERED" && (
                  <Link
                    href={`/return-exchange?order=${encodeURIComponent(orderDetails.order_number || selectedOrder?.orderNumber || "")}`}
                    className="inline-flex min-h-11 w-full items-center justify-center border border-[#21130D] px-5 font-sans text-[11px] font-bold tracking-[0.14em] text-[#21130D] transition-colors hover:bg-[#F5EBDD] sm:w-auto"
                  >
                    RETURN / EXCHANGE
                  </Link>
                )}
                <DownloadInvoiceButton
                  orderId={orderDetails.id || selectedOrder?.orderId}
                  orderNumber={orderDetails.order_number || selectedOrder?.orderNumber}
                  paymentStatus={orderDetails.payment_status}
                  shippingStatus={orderDetails.shipping_status}
                  accountType={isGuestMode ? "guest" : "customer"}
                  guestToken={selectedOrder?.guestOrderToken}
                  className="w-full sm:w-auto"
                />
              </div>
            </>
          ) : null}
        </section>
      </div>
    )}
    </>
  );
}

export default function AccountPageContent() {
  return <AccountDashboardContent />;
}
