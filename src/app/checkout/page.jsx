"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCreditCard,
  FiEdit2,
  FiMapPin,
  FiPackage,
  FiPlus,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { apiRequest, ApiError } from "@/lib/apiClient";
import { normalizeIndianMobile } from "@/lib/auth";

function formatPrice(value) {
  if (value == null || value === "") return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return "—";
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function isValidPrice(value) {
  return (
    value != null &&
    value !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0
  );
}

function quotesMatch(left, right) {
  if (
    !left ||
    !right ||
    left.coupon?.code !== right.coupon?.code ||
    left.selectedDeliveryService !== right.selectedDeliveryService ||
    left.shippingCarrier !== right.shippingCarrier ||
    left.shippingServiceName !== right.shippingServiceName ||
    left.deliveryMethod !== right.deliveryMethod ||
    (left.shipmentWeightGrams ?? null) !==
      (right.shipmentWeightGrams ?? null) ||
    !["subtotal", "discount", "shipping", "tax", "total"].every(
      (key) => Number(left[key]) === Number(right[key]),
    ) ||
    left.items?.length !== right.items?.length
  ) {
    return false;
  }
  return left.items.every((item, index) => {
    const refreshedItem = right.items[index];
    return (
      item.productId === refreshedItem.productId &&
      item.variantId === refreshedItem.variantId &&
      item.quantity === refreshedItem.quantity &&
      Number(item.unitPrice) === Number(refreshedItem.unitPrice) &&
      Number(item.lineTotal) === Number(refreshedItem.lineTotal)
    );
  });
}

function getQuoteValidationError(quote, expectedItems) {
  if (!quote || typeof quote !== "object") {
    return "The checkout service did not return a quote. Please retry.";
  }
  if (!Array.isArray(quote.deliveryOptions)) {
    return "The checkout service did not return verifiable delivery options. Please retry or contact support.";
  }
  if (
    !Array.isArray(quote.items) ||
    quote.items.length !== expectedItems.length ||
    quote.deliveryOptions.length !== 4
  ) {
    return "The checkout service returned incomplete order or delivery details. Please retry.";
  }
  const amounts = ["subtotal", "discount", "tax"];
  const hasSelection = typeof quote?.selectedDeliveryService === "string";
  if (hasSelection) amounts.push("shipping", "total");
  const valid =
    quote.deliveryOptions.every(
      (option) =>
        option &&
        typeof option.service === "string" &&
        typeof option.carrier_name === "string" &&
        typeof option.service_name === "string" &&
        typeof option.available === "boolean" &&
        (option.available
          ? isValidPrice(option.amount)
          : typeof option.reason === "string" && option.reason.length > 0),
    ) &&
    new Set(quote.deliveryOptions.map((option) => option.service)).size === 4 &&
    DELIVERY_SERVICE_OPTIONS.every((service) =>
      quote.deliveryOptions.some((option) => option.service === service.service),
    ) &&
    amounts.every(
      (key) =>
        (typeof quote[key] === "string" || typeof quote[key] === "number") &&
        Number.isFinite(Number(quote[key])) &&
        Number(quote[key]) >= 0,
    ) &&
    quote.items.every(
      (item, index) =>
        item &&
        typeof item.productId === "string" &&
        item.productId ===
          (expectedItems[index].productId || expectedItems[index].id) &&
        (item.variantId || null) === (expectedItems[index].variantId || null) &&
        typeof item.name === "string" &&
        item.quantity === expectedItems[index].quantity &&
        (typeof item.unitPrice === "string" ||
          typeof item.unitPrice === "number") &&
        (typeof item.lineTotal === "string" ||
          typeof item.lineTotal === "number") &&
        Number.isFinite(Number(item.unitPrice)) &&
        Number(item.unitPrice) >= 0 &&
        Number.isFinite(Number(item.lineTotal)) &&
        Number(item.lineTotal) >= 0,
    ) &&
    (hasSelection
      ? quote.deliveryOptions.some(
          (option) =>
            option.service === quote.selectedDeliveryService &&
            option.available &&
            option.carrier === quote.shippingCarrier &&
            option.service_name === quote.shippingServiceName &&
            option.delivery_method === quote.deliveryMethod &&
            Number(option.amount) === Number(quote.shipping),
        ) &&
        quote.shippingService === quote.selectedDeliveryService
      : quote.shipping === null &&
        quote.total === null &&
        quote.shippingCarrier === null &&
        quote.shippingServiceName === null &&
        quote.shippingService === null &&
        quote.deliveryMethod === null) &&
    (!hasSelection ||
      (typeof quote.quoteExpiresAt === "string" &&
        Number.isFinite(new Date(quote.quoteExpiresAt).getTime()) &&
        new Date(quote.quoteExpiresAt).getTime() > Date.now()));
  return valid
    ? null
    : "The checkout service returned incomplete or invalid order details. Please retry.";
}

function createDirectCheckoutItem(product, selection) {
  if (
    !product ||
    typeof product !== "object" ||
    product.slug !== selection.slug ||
    !product.id ||
    !product.name ||
    product.active === false
  ) {
    throw new Error("This product could not be verified. Please retry.");
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const activeVariants = variants.filter((variant) => variant.active !== false);
  const variant = selection.variantId
    ? activeVariants.find(
        (candidate) => String(candidate.id) === selection.variantId,
      )
    : null;
  if (selection.variantId && !variant) {
    throw new Error("The selected product variant is unavailable.");
  }
  if (!selection.variantId && activeVariants.length > 0) {
    throw new Error("Select a product variant before continuing to checkout.");
  }

  const unitPrice = Number(variant?.price ?? product.price);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error("The product price is unavailable. Please retry.");
  }

  const variantName = variant
    ? variant.variant_name || variant.size || null
    : null;
  const images = Array.isArray(product.images) ? product.images : [];
  const image =
    product.image ||
    images.find((entry) => entry?.is_primary)?.image_url ||
    images[0]?.image_url ||
    null;

  return {
    id: `${product.slug}:${variant?.id || "default"}`,
    productId: product.id,
    slug: product.slug,
    variant: variantName,
    variantId: variant?.id || null,
    variantName,
    quantity: selection.quantity,
    name: product.name,
    sku: variant?.sku || product.sku || null,
    image,
    price: unitPrice,
    weight: product.weight ?? null,
    weightUnit: product.weight_unit ?? null,
  };
}

function isValidOrderPaymentResponse(data, quoteTotal) {
  const orderTotalPaise = Math.round(Number(data?.order?.total) * 100);
  return Boolean(
    typeof data?.order?.id === "string" &&
      data.order.id &&
      typeof data.order.order_number === "string" &&
      isValidPrice(data.order.total) &&
      Number(data.order.total) > 0 &&
      Number(data.order.total) === Number(quoteTotal) &&
      typeof data?.razorpay?.keyId === "string" &&
      data.razorpay.keyId &&
      typeof data.razorpay.orderId === "string" &&
      data.razorpay.orderId &&
      data.razorpay.currency === "INR" &&
      Number.isInteger(data.razorpay.amount) &&
      data.razorpay.amount === orderTotalPaise,
  );
}

function getCheckoutErrorMessage(error) {
  const details = Array.isArray(error?.errors)
    ? error.errors
        .map((item) => {
          const itemName = [
            item.product_name || item.product_slug || "A cart item",
            item.variant_name ? `(${item.variant_name})` : "",
          ]
            .filter(Boolean)
            .join(" ");
          if (item.code === "OUT_OF_STOCK") {
            return `${itemName} is out of stock.`;
          }
          if (item.code === "INSUFFICIENT_STOCK") {
            return `Only ${item.available_quantity} of ${itemName} are available.`;
          }
          if (item.code === "PRODUCT_UNAVAILABLE") {
            return `${itemName} is no longer available.`;
          }
          if (item.code === "VARIANT_UNAVAILABLE") {
            return `The selected variant for ${itemName} is no longer available.`;
          }
          return item.message || null;
        })
        .filter(Boolean)
    : [];
  return details.length
    ? details.join(" ")
    : error?.message || "Unable to complete checkout.";
}

function getQuoteFailureMessage(error, guestCheckout) {
  if (error instanceof ApiError && error.status === 401 && !guestCheckout) {
    return "Your customer session expired. Sign in again before checking delivery options.";
  }
  if (error instanceof ApiError && error.status === 0) {
    return "The checkout service could not be reached. Check your connection and retry.";
  }
  if (
    error instanceof ApiError &&
    error.status === 502 &&
    /checkout service (?:did not return|returned)/i.test(error.message)
  ) {
    return error.message;
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "Checkout pricing is temporarily unavailable. Please retry.";
  }
  return getCheckoutErrorMessage(error);
}

function getCheckoutLoginUrl() {
  const redirect = `${window.location.pathname}${window.location.search}`;
  return `/login?redirect=${encodeURIComponent(redirect)}`;
}

let razorpayScriptPromise;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => {
      if (window.Razorpay) {
        resolve(true);
      } else {
        script.remove();
        reject(new Error("Razorpay Checkout could not be initialized."));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Razorpay Checkout could not be loaded."));
    };
    document.body.appendChild(script);
  });
  razorpayScriptPromise.catch(() => {
    razorpayScriptPromise = null;
  });
  return razorpayScriptPromise;
}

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
  is_default: true,
};

const DELIVERY_SERVICE_OPTIONS = [
  {
    service: "DELHIVERY_SURFACE",
    carrier_name: "Delhivery One",
    service_name: "Surface",
  },
  {
    service: "DTDC_SURFACE",
    carrier_name: "DTDC",
    service_name: "Surface",
  },
  {
    service: "DTDC_AIR",
    carrier_name: "DTDC",
    service_name: "Air",
  },
  {
    service: "RAPIDO_LOCAL",
    carrier_name: "Rapido",
    service_name: "Local Kamareddy Delivery",
  },
];

const DELIVERY_SERVICE_FAILURE_MESSAGES = {
  DELHIVERY_SURFACE:
    "A Delhivery rate could not be verified. Live rate support is not configured.",
  DTDC_SURFACE:
    "DTDC Surface rates cannot be verified until its official API and credentials are configured.",
  DTDC_AIR:
    "DTDC Air rates cannot be verified until its official API and credentials are configured.",
  RAPIDO_LOCAL:
    "Rapido availability and product prices could not be verified. Retry the quote.",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, clearCart } = useCart();
  const [checkoutSelectionReady, setCheckoutSelectionReady] = useState(false);
  const [checkoutSelectionMode, setCheckoutSelectionMode] = useState(false);
  const [checkoutSelection, setCheckoutSelection] = useState(null);
  const [checkoutSelectionError, setCheckoutSelectionError] = useState("");
  const [directProductState, setDirectProductState] = useState(null);
  const [directProductRetryVersion, setDirectProductRetryVersion] = useState(0);
  const directProductKey = checkoutSelection
    ? `${checkoutSelection.slug}:${checkoutSelection.variantId || "default"}`
    : null;
  const directProduct =
    directProductState?.key === directProductKey &&
    directProductState.status === "loaded"
      ? directProductState.product
      : null;
  const directProductError =
    directProductState?.key === directProductKey &&
    directProductState.status === "error"
      ? directProductState.error
      : "";
  const directProductLoading =
    checkoutSelectionMode &&
    Boolean(checkoutSelection) &&
    !directProduct &&
    !directProductError;
  const checkoutItems = useMemo(() => {
    if (!checkoutSelectionMode) return cartItems;
    return directProduct ? [directProduct] : [];
  }, [cartItems, checkoutSelectionMode, directProduct]);
  const isDirectPurchase = checkoutSelectionMode;
  const { status: authStatus, customer, checkSession } = useCustomerAuth();
  const {
    guest,
    checkoutToken,
    ready: guestReady,
    error: guestSessionError,
    getOrCreateCheckoutToken,
    rememberOrderToken,
    clearCheckoutToken,
  } = useGuestSession();
  const isGuest = authStatus !== "authenticated" && guestReady && Boolean(guest);
  const guestName =
    typeof guest?.name === "string"
      ? guest.name.trim().replace(/\s+/g, " ")
      : "";
  const guestMobile =
    typeof guest?.mobile === "string"
      ? normalizeIndianMobile(guest.mobile)
      : "";
  const [addresses, setAddresses] = useState([]);
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  const [addressLoadError, setAddressLoadError] = useState("");
  const [addressLoadRetryVersion, setAddressLoadRetryVersion] = useState(0);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [newAddress, setNewAddress] = useState(emptyAddress);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [selectedDeliveryService, setSelectedDeliveryService] = useState(null);
  const [quoteResult, setQuoteResult] = useState(null);
  const [quoteFailure, setQuoteFailure] = useState(null);
  const [quoteRetryVersion, setQuoteRetryVersion] = useState(0);
  const [quoteExpired, setQuoteExpired] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [paymentReviewRequired, setPaymentReviewRequired] = useState(false);
  const paymentInProgress = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const isDirect = params.get("purchase") === "buy-now";
      setCheckoutSelectionMode(isDirect);
      if (isDirect) {
        const slug = params.get("slug")?.trim() || "";
        const variantId = params.get("variant_id") || null;
        const quantity = Number(params.get("quantity"));
        if (
          !slug ||
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          (variantId &&
            !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(variantId))
        ) {
          setCheckoutSelectionError(
            "The Buy Now selection is invalid. Return to the product page and try again.",
          );
        } else {
          setCheckoutSelection({ slug, variantId, quantity });
        }
      }
      setCheckoutSelectionReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (
      !checkoutSelectionReady ||
      !checkoutSelectionMode ||
      !checkoutSelection ||
      !directProductKey
    ) {
      return undefined;
    }

    let active = true;
    apiRequest(
      `products/slug/${encodeURIComponent(checkoutSelection.slug)}`,
      { cache: "no-store" },
    )
      .then((response) => {
        if (!active) return;
        const product = createDirectCheckoutItem(
          response.data?.product,
          checkoutSelection,
        );
        setDirectProductState({
          key: directProductKey,
          status: "loaded",
          product,
          error: "",
        });
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof ApiError && error.status === 404
            ? "This product could not be found or is no longer available."
            : error instanceof ApiError && [401, 403].includes(error.status)
              ? "The product service could not authorize this request. Refresh and retry."
              : error instanceof ApiError && error.status >= 500
                ? "The product service is temporarily unavailable. Please retry."
                : error.message ||
                  "Unable to load this product. Please check your connection and retry.";
        console.error("Unable to load the Buy Now product.", {
          status: error?.status || 0,
        });
        setDirectProductState({
          key: directProductKey,
          status: "error",
          product: null,
          error: message,
        });
      });

    return () => {
      active = false;
    };
  }, [
    checkoutSelectionReady,
    checkoutSelectionMode,
    checkoutSelection,
    directProductKey,
    directProductRetryVersion,
  ]);

  const guestIdentityErrors = useMemo(() => {
    if (!isGuest) return {};
    const errors = {};
    if (
      guestName.length < 2 ||
      guestName.length > 120 ||
      !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(guestName)
    ) {
      errors.name = "Enter a valid full name.";
    }
    if (!guestMobile) {
      errors.mobile = "Enter a valid Indian mobile number.";
    }
    return errors;
  }, [isGuest, guestName, guestMobile]);

  const addressErrors = useMemo(() => {
    if (!isGuest && !showAddressForm) return {};
    const errors = {};
    if (!isGuest) {
      const name = (newAddress.recipient_name || "").trim();
      if (
        name.length < 2 ||
        name.length > 120 ||
        !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name)
      ) {
        errors.recipient_name = "Enter a valid full name.";
      }
      if (!normalizeIndianMobile(newAddress.mobile)) {
        errors.mobile = "Enter a valid Indian mobile number.";
      }
    }
    if ((newAddress.address_line_1 || "").trim().length < 3) {
      errors.address_line_1 = "Enter a delivery address.";
    }
    if ((newAddress.address_line_2 || "").trim().length > 500) {
      errors.address_line_2 = "Address line is too long.";
    }
    if ((newAddress.city || "").trim().length < 2) {
      errors.city = "Enter a city.";
    }
    if ((newAddress.state || "").trim().length < 2) {
      errors.state = "Enter a state.";
    }
    if (!/^\d{6}$/.test((newAddress.postal_code || "").trim())) {
      errors.postal_code = "Enter a valid 6-digit pincode.";
    }
    return errors;
  }, [isGuest, newAddress, showAddressForm]);

  const guestCheckout = authStatus !== "authenticated" && isGuest;
  const hasValidGuestIdentity =
    Object.keys(guestIdentityErrors).length === 0;
  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) || null;
  const addressesLoading =
    authStatus === "authenticated" && !addressesLoaded;
  const activeDeliveryPincode =
    !isGuest && selectedAddressId && !showAddressForm
      ? selectedAddress?.postal_code || ""
      : newAddress.postal_code || "";
  const hasValidDeliveryPincode = /^\d{6}$/.test(
    activeDeliveryPincode.trim(),
  );
  const quoteRequestReady =
    checkoutSelectionReady &&
    !checkoutSelectionError &&
    authStatus !== "loading" &&
    checkoutItems.length > 0 &&
    (authStatus === "authenticated"
      ? Boolean(
          (selectedAddressId && !showAddressForm) ||
            (showAddressForm && hasValidDeliveryPincode),
        )
      : guestCheckout && hasValidGuestIdentity && hasValidDeliveryPincode);
  const guestQuoteRequest = useMemo(() => {
    const items = checkoutItems.map((item) => ({
      slug: item.slug,
      variant: item.variant,
      variant_id: item.variantId || null,
      quantity: item.quantity,
    }));
    const body = {
      items,
      coupon_code: appliedCouponCode || undefined,
      guest_access_token: checkoutToken || undefined,
      guest: { name: guestName, mobile: guestMobile },
      delivery_pincode: newAddress.postal_code.trim(),
      delivery_service: selectedDeliveryService || undefined,
    };
    return {
      path: "guest/checkout/quote",
      body,
      retryVersion: quoteRetryVersion,
    };
  }, [
    checkoutItems,
    appliedCouponCode,
    guestName,
    guestMobile,
    checkoutToken,
    newAddress.postal_code,
    selectedDeliveryService,
    quoteRetryVersion,
  ]);
  const customerQuoteRequest = useMemo(() => {
    const items = checkoutItems.map((item) => ({
      slug: item.slug,
      variant: item.variant,
      variant_id: item.variantId || null,
      quantity: item.quantity,
    }));
    const body = {
      items,
      coupon_code: appliedCouponCode || undefined,
      ...(selectedAddressId && !showAddressForm
        ? { address_id: selectedAddressId }
        : {
            address: {
              ...newAddress,
              recipient_name: newAddress.recipient_name || customer?.name,
              mobile:
                normalizeIndianMobile(
                  newAddress.mobile || customer?.mobile || "",
                ) ||
                newAddress.mobile ||
                customer?.mobile ||
                "",
            },
          }),
      ...(selectedAddressId &&
      !showAddressForm &&
      selectedAddress?.postal_code
        ? { delivery_pincode: selectedAddress.postal_code }
        : {}),
      delivery_service: selectedDeliveryService || undefined,
    };
    return {
      path: "customer/checkout/quote",
      body,
      retryVersion: quoteRetryVersion,
    };
  }, [
    checkoutItems,
    appliedCouponCode,
    newAddress,
    selectedAddressId,
    showAddressForm,
    customer,
    selectedAddress,
    selectedDeliveryService,
    quoteRetryVersion,
  ]);
  const quoteRequest = guestCheckout ? guestQuoteRequest : customerQuoteRequest;
  const quote =
    quoteResult?.request === quoteRequest ? quoteResult.value : null;
  const quoteError =
    quoteFailure?.request === quoteRequest ? quoteFailure.message : "";
  const loadingQuote = quoteRequestReady && !quote && !quoteError;

  useEffect(() => {
    if (authStatus === "loading") return;
    if (authStatus !== "authenticated" && (!guestReady || !guest)) {
      router.replace(getCheckoutLoginUrl());
    }
  }, [authStatus, guestReady, guest, router]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let active = true;
    apiRequest("customer/addresses")
      .then((response) => {
        if (!active) return;
        const result = response.data?.addresses || [];
        setAddresses(result);
        setSelectedAddressId(result.find((address) => address.is_default)?.id || result[0]?.id || "");
        setShowAddressForm(result.length === 0);
        setNewAddress((current) => ({
          ...emptyAddress,
          ...current,
          recipient_name: current.recipient_name || customer?.name || "",
          mobile: current.mobile || customer?.mobile || "",
          is_default: result.length === 0,
        }));
      })
      .catch((error) => {
        if (active) {
          setAddressLoadError(error.message || "Unable to load addresses.");
        }
      })
      .finally(() => {
        if (active) setAddressesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [authStatus, addressLoadRetryVersion, customer?.mobile, customer?.name]);

  useEffect(() => {
    if (!quoteRequestReady) return;

    let active = true;
    apiRequest(
      quoteRequest.path,
      { method: "POST", body: quoteRequest.body },
    )
      .then((response) => {
        if (!active) return;
        const nextQuote = response.data?.quote;
        const quoteValidationError = getQuoteValidationError(
          nextQuote,
          checkoutItems,
        );
        if (quoteValidationError) {
          throw new ApiError(quoteValidationError, 502);
        }
        setQuoteExpired(false);
        setQuoteResult({ request: quoteRequest, value: nextQuote });
        if (
          selectedDeliveryService &&
          nextQuote.selectedDeliveryService !== selectedDeliveryService
        ) {
          setSelectedDeliveryService(null);
        }
      })
      .catch((error) => {
        if (active) {
          setQuoteFailure({
            request: quoteRequest,
            message: getQuoteFailureMessage(error, guestCheckout),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [
    quoteRequest,
    quoteRequestReady,
    checkoutItems,
    selectedDeliveryService,
    guestCheckout,
  ]);

  useEffect(() => {
    if (!quote?.quoteExpiresAt) return undefined;
    const expiresIn = new Date(quote.quoteExpiresAt).getTime() - Date.now();
    const timer = window.setTimeout(
      () => {
        setQuoteExpired(true);
        setQuoteRetryVersion((version) => version + 1);
      },
      Math.max(expiresIn, 0) + 1,
    );
    return () => window.clearTimeout(timer);
  }, [quote?.quoteExpiresAt]);

  const quoteIsExpired = !quote?.quoteExpiresAt || quoteExpired;

  const canPay = useMemo(
    () =>
      Boolean(
        quote &&
          quote.selectedDeliveryService &&
          !quoteIsExpired &&
          Number(quote.total) > 0 &&
          currentStep === 2 &&
          (isGuest ||
            (selectedAddressId && !showAddressForm) ||
            showAddressForm) &&
          !addressesLoading &&
          !addressLoadError &&
          !loadingQuote &&
          !quoteError &&
          !processing &&
          !paymentReviewRequired &&
          Object.keys(guestIdentityErrors).length === 0 &&
          Object.keys(addressErrors).length === 0 &&
          (!isGuest || !guestSessionError),
      ),
    [
      quote,
      quoteIsExpired,
      quoteError,
      isGuest,
      guestSessionError,
      guestIdentityErrors,
      addressErrors,
      currentStep,
      addressesLoading,
      addressLoadError,
      selectedAddressId,
      showAddressForm,
      loadingQuote,
      processing,
      paymentReviewRequired,
    ],
  );
  const quoteAmount = (value) =>
    quote?.selectedDeliveryService && !quoteIsExpired
      ? formatPrice(value)
      : quoteError
        ? "Awaiting a valid quote"
        : quote
          ? "Select a delivery option"
          : "Awaiting a valid quote";
  const hasSavedPrices = checkoutItems.every((item) => isValidPrice(item.price));
  const estimatedSubtotal = hasSavedPrices
    ? checkoutItems.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0,
      )
    : null;
  const addressFields = isGuest
    ? [
        ["address_line_1", "Address line"],
        ["address_line_2", "Landmark / address line 2"],
        ["city", "City"],
        ["state", "State"],
        ["postal_code", "Pincode"],
      ]
    : [
        ["recipient_name", "Full name"],
        ["mobile", "Phone"],
        ["label", "Address label"],
        ["address_line_1", "Address line"],
        ["address_line_2", "Landmark / address line 2"],
        ["city", "City"],
        ["state", "State"],
        ["postal_code", "Pincode"],
      ];

  const canContinueToReview = Boolean(
    quote &&
      quote.selectedDeliveryService &&
      !quoteIsExpired &&
      Number(quote.total) > 0 &&
      !loadingQuote &&
      !quoteError &&
      !processing &&
      !savingAddress &&
      !paymentReviewRequired &&
      (isGuest
        ? hasValidGuestIdentity &&
          !guestSessionError &&
          Object.keys(addressErrors).length === 0
        : selectedAddressId && !showAddressForm
          ? !addressesLoading && !addressLoadError
          : showAddressForm &&
            !addressesLoading &&
            !addressLoadError &&
            Object.keys(addressErrors).length === 0),
  );

  const saveAddress = async () => {
    if (Object.keys(addressErrors).length > 0) {
      setLoadError("Complete the required address fields before saving.");
      return;
    }
    try {
      setSavingAddress(true);
      setLoadError("");
      const response = await apiRequest(
        editingAddressId
          ? `customer/addresses/${editingAddressId}`
          : "customer/addresses",
        {
        method: editingAddressId ? "PATCH" : "POST",
        body: {
          ...newAddress,
          mobile:
            normalizeIndianMobile(newAddress.mobile || "") ||
            newAddress.mobile,
        },
        },
      );
      const address = response.data?.address;
      setAddresses((current) =>
        [
          address,
          ...current.filter((savedAddress) => savedAddress.id !== address.id),
        ].sort((left, right) => Number(right.is_default) - Number(left.is_default)),
      );
      setSelectedAddressId(address.id);
      setShowAddressForm(false);
      setEditingAddressId(null);
      setNewAddress({ ...emptyAddress, ...address });
      setQuoteResult(null);
      toast.success(editingAddressId ? "Address updated." : "Address added.");
    } catch (error) {
      setLoadError(error.message || "Unable to save address.");
      toast.error(error.message || "Unable to save address.");
    } finally {
      setSavingAddress(false);
    }
  };

  const pay = async () => {
    if (!canPay || paymentInProgress.current) return;
    const guestCheckout = authStatus !== "authenticated" && isGuest;
    if (
      guestCheckout &&
      (Object.keys(guestIdentityErrors).length > 0 ||
        Object.keys(addressErrors).length > 0)
    ) {
      setLoadError("Complete the required guest and delivery details before paying.");
      return;
    }
    paymentInProgress.current = true;
    setProcessing(true);
    setLoadError("");
    try {
      if (!guestCheckout) await checkSession();
      const quoteResponse = await apiRequest(quoteRequest.path, {
        method: "POST",
        body: quoteRequest.body,
      });
      const refreshedQuote = quoteResponse.data?.quote;
      const quoteValidationError = getQuoteValidationError(
        refreshedQuote,
        checkoutItems,
      );
      if (quoteValidationError) {
        throw new ApiError(quoteValidationError, 502);
      }
      setQuoteExpired(false);
      setQuoteResult({ request: quoteRequest, value: refreshedQuote });
      if (
        selectedDeliveryService &&
        refreshedQuote.selectedDeliveryService !== selectedDeliveryService
      ) {
        setSelectedDeliveryService(null);
      }
      if (!quotesMatch(quote, refreshedQuote)) {
        toast.info("Your checkout totals were refreshed. Review them before paying.");
        paymentInProgress.current = false;
        setProcessing(false);
        return;
      }
      const guestAccessToken = guestCheckout
        ? getOrCreateCheckoutToken()
        : null;
      const body = {
        items: checkoutItems.map((item) => ({
          slug: item.slug,
          variant: item.variant,
          variant_id: item.variantId || null,
          quantity: item.quantity,
        })),
        coupon_code: appliedCouponCode || undefined,
        delivery_service: selectedDeliveryService,
        ...(guestCheckout
          ? {
              guest: { name: guestName, mobile: guestMobile },
              guest_access_token: guestAccessToken,
              address: {
                ...newAddress,
                recipient_name: guestName,
                mobile: guestMobile,
              },
            }
          : selectedAddressId && !showAddressForm
          ? { address_id: selectedAddressId }
          : {
              address: {
                ...newAddress,
                recipient_name: newAddress.recipient_name || customer?.name,
                mobile:
                  normalizeIndianMobile(newAddress.mobile || customer?.mobile) ||
                  newAddress.mobile ||
                  customer?.mobile,
              },
            }),
      };
      const response = await apiRequest(
        guestCheckout ? "guest/orders" : "customer/orders",
        {
          method: "POST",
          body,
        },
      );
      const { order, razorpay } = response.data;
      if (Number(order?.total) !== Number(refreshedQuote.total)) {
        setQuoteRetryVersion((version) => version + 1);
        throw new ApiError(
          "The order total changed. Your checkout quote has been refreshed; review it before paying.",
          409,
        );
      }
      if (!isValidOrderPaymentResponse(response.data, refreshedQuote.total)) {
        throw new ApiError(
          "Payment could not be initialized because the order response was incomplete.",
        );
      }
      await loadRazorpayScript();
      if (guestCheckout) {
        rememberOrderToken(order.id, guestAccessToken);
      }
      const options = {
        key: razorpay.keyId,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: "Shringar General Store",
        description: `Order ${order.order_number}`,
        order_id: razorpay.orderId,
        prefill: guestCheckout
          ? { name: guestName, contact: guestMobile }
          : {
              name: customer?.name,
              email: customer?.email,
              contact: customer?.mobile,
            },
        theme: { color: "#21130D" },
        handler: async (payment) => {
          try {
            const verification = await apiRequest(
              guestCheckout
                ? "guest/payments/razorpay/verify"
                : "payments/razorpay/verify",
              {
                method: "POST",
                ...(guestCheckout
                  ? { headers: { "x-guest-order-token": guestAccessToken } }
                  : {}),
                body: {
                  razorpay_order_id: payment.razorpay_order_id,
                  razorpay_payment_id: payment.razorpay_payment_id,
                  razorpay_signature: payment.razorpay_signature,
                },
              },
            );
            const verifiedOrder = verification.data?.order;
            if (verifiedOrder?.payment_status !== "PAID") {
              const reconciliationRequired =
                verifiedOrder?.payment_status === "RECONCILIATION_REQUIRED";
              if (reconciliationRequired) setPaymentReviewRequired(true);
              throw new ApiError(
                reconciliationRequired
                  ? "Payment was received but needs manual review. Your cart has been kept."
                  : "Payment has not been confirmed. Your cart has been kept.",
                409,
              );
            }
            if (!isDirectPurchase) clearCart();
            if (guestCheckout) clearCheckoutToken();
            router.push(
              `/order-confirmation/${verification.data.order.id}${
                guestCheckout ? "?guest=1" : ""
              }`,
            );
          } catch (error) {
            toast.error(error.message || "Payment verification failed.");
            paymentInProgress.current = false;
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            paymentInProgress.current = false;
            setProcessing(false);
            toast.info("Payment cancelled. You can retry when ready.");
          },
        },
      };
      const checkout = new window.Razorpay(options);
      checkout.on("payment.failed", (response) => {
        paymentInProgress.current = false;
        setProcessing(false);
        toast.error(
          response.error?.description || "Payment failed. Please try again.",
        );
      });
      checkout.open();
    } catch (error) {
      if (
        guestCheckout &&
        error instanceof ApiError &&
        error.status === 409 &&
        /guest checkout session expired|guest order token is already assigned|guest order session is no longer active/i.test(
          error.message,
        )
      ) {
        clearCheckoutToken();
      }
      if (!isGuest && error instanceof ApiError && error.status === 401) {
        paymentInProgress.current = false;
        setProcessing(false);
        router.replace(getCheckoutLoginUrl());
        return;
      }
      const message = getCheckoutErrorMessage(error);
      toast.error(message);
      setLoadError(message);
      paymentInProgress.current = false;
      setProcessing(false);
    }
  };

  if (
    !checkoutSelectionReady ||
    authStatus === "loading" ||
    (authStatus !== "authenticated" && !guestReady)
  ) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] p-8 text-center">
        Checking your account...
      </main>
    );
  }

  if (checkoutSelectionError) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] px-5 py-16 text-center">
        <h1 className="font-heading text-4xl text-[#21130D]">
          Unable to start checkout
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-[#A6423B]" role="alert">
          {checkoutSelectionError}
        </p>
        <button
          type="button"
          onClick={() => router.push("/products")}
          className="mt-6 bg-[#21130D] px-6 py-3 text-xs font-bold text-white"
        >
          CONTINUE SHOPPING
        </button>
      </main>
    );
  }

  if (directProductLoading) {
    return (
      <main
        className="min-h-[60dvh] bg-[#FCF8F2] px-5 py-16 text-center"
        aria-live="polite"
      >
        <h1 className="font-heading text-4xl text-[#21130D]">
          Loading product details
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-[#6B5A4E]">
          Verifying the selected product, variant, price, and availability.
        </p>
      </main>
    );
  }

  if (directProductError) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] px-5 py-16 text-center">
        <h1 className="font-heading text-4xl text-[#21130D]">
          Unable to load product
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-[#A6423B]" role="alert">
          {directProductError}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDirectProductState({
                key: directProductKey,
                status: "loading",
                product: null,
                error: "",
              });
              setDirectProductRetryVersion((version) => version + 1)
            }}
            className="bg-[#21130D] px-6 py-3 text-xs font-bold text-white"
          >
            RETRY
          </button>
          <button
            type="button"
            onClick={() => router.push("/products")}
            className="border border-[#D9C9B8] px-6 py-3 text-xs font-bold"
          >
            CONTINUE SHOPPING
          </button>
        </div>
      </main>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] px-5 py-16 text-center">
        <h1 className="font-heading text-4xl text-[#21130D]">
          {isDirectPurchase ? "No product selected" : "Your cart is empty"}
        </h1>
        <button
          type="button"
          onClick={() => router.push("/products")}
          className="mt-6 bg-[#21130D] px-6 py-3 text-xs font-bold text-white"
        >
          CONTINUE SHOPPING
        </button>
      </main>
    );
  }

  const deliveryAddress = isGuest
    ? {
        ...newAddress,
        recipient_name: guestName,
        mobile: guestMobile || guest?.mobile,
      }
    : showAddressForm
      ? newAddress
      : selectedAddress;

  return (
    <main className="min-h-dvh bg-[#FCF8F2] text-[#21130D]">
      <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <button
          type="button"
          onClick={() =>
            router.push(
              isDirectPurchase && checkoutSelection?.slug
                ? `/product/${encodeURIComponent(checkoutSelection.slug)}`
                : "/cart",
            )
          }
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold"
        >
          <FiArrowLeft /> {isDirectPurchase ? "Back to product" : "Back to cart"}
        </button>
        <h1 className="mb-6 font-heading text-3xl sm:text-4xl">Checkout</h1>
        <ol
          aria-label="Checkout progress"
          className="mb-8 grid grid-cols-2 overflow-hidden rounded-card border border-[#E5D8C8] bg-white"
        >
          {[
            { number: 1, title: "Delivery address" },
            { number: 2, title: "Review & payment" },
          ].map((step) => (
            <li
              key={step.number}
              aria-current={currentStep === step.number ? "step" : undefined}
              className={`flex items-center gap-3 p-4 text-xs sm:p-5 ${
                currentStep === step.number
                  ? "bg-[#F5EBDD] text-[#21130D]"
                  : "text-[#8D7D70]"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  currentStep === step.number
                    ? "border-[#C99524] bg-[#C99524] text-white"
                    : "border-[#D9C9B8]"
                }`}
              >
                {currentStep > step.number ? <FiCheck /> : step.number}
              </span>
              <span>
                <span className="block text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                  STEP {step.number}
                </span>
                <span className="mt-1 block font-semibold">{step.title}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {currentStep === 1 ? (
              <section className="rounded-card border border-[#E5D8C8] p-5 sm:p-7">
                <div className="mb-5 flex items-center gap-3">
                  <FiMapPin className="text-[#C99524]" />
                  <div>
                    <p className="text-[9px] font-bold tracking-[0.18em] text-[#C99524]">
                      STEP 1
                    </p>
                    <h2 className="font-heading text-2xl">Delivery address</h2>
                  </div>
                </div>

                {isGuest && (
                  <div className="mb-5 grid gap-3 rounded-control border border-[#E5D8C8] bg-[#F5EBDD] p-4 text-sm sm:grid-cols-2">
                    <p>
                      <span className="block text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                        DELIVERY CONTACT
                      </span>
                      <span className="mt-1 block font-semibold">{guestName}</span>
                      {guestIdentityErrors.name && (
                        <span role="alert" className="mt-1 block text-xs text-[#A65346]">
                          {guestIdentityErrors.name}
                        </span>
                      )}
                    </p>
                    <p>
                      <span className="block text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                        MOBILE NUMBER
                      </span>
                      <span className="mt-1 block font-semibold">
                        {guestMobile || guest.mobile}
                      </span>
                      {guestIdentityErrors.mobile && (
                        <span role="alert" className="mt-1 block text-xs text-[#A65346]">
                          {guestIdentityErrors.mobile}
                        </span>
                      )}
                    </p>
                  </div>
                )}

                {addressesLoading && !isGuest && (
                  <p className="mb-4 text-sm text-[#6B5A4E]" aria-live="polite">
                    Loading your saved addresses...
                  </p>
                )}
                {addressLoadError && !isGuest && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-control border border-[#E7C8C2] bg-[#FBF0EE] p-3 text-sm text-[#A65346]">
                    <p role="alert">{addressLoadError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setAddressesLoaded(false);
                        setAddressLoadError("");
                        setAddressLoadRetryVersion((version) => version + 1);
                      }}
                      className="font-bold underline"
                    >
                      RETRY
                    </button>
                  </div>
                )}

                {!isGuest &&
                  addresses.map((address) => (
                    <div
                      key={address.id}
                      className={`mb-3 flex items-start justify-between gap-3 rounded-control border p-4 ${
                        selectedAddressId === address.id && !showAddressForm
                          ? "border-[#C99524] bg-[#F5EBDD]"
                          : "border-[#E5D8C8]"
                      }`}
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer gap-3">
                        <input
                          type="radio"
                          name="address"
                          checked={
                            selectedAddressId === address.id && !showAddressForm
                          }
                          onChange={() => {
                            setSelectedAddressId(address.id);
                            setShowAddressForm(false);
                            setEditingAddressId(null);
                          }}
                          className="mt-1 accent-[#C99524]"
                        />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-heading text-lg">
                              {address.recipient_name}
                            </span>
                            <span className="rounded-full border border-[#D9C9B8] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em]">
                              {address.label || "Home"}
                            </span>
                            {address.is_default && (
                              <span className="text-[9px] font-bold tracking-[0.1em] text-[#8B681B]">
                                PRIMARY
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-[#6B5A4E]">
                            {address.mobile}
                            <br />
                            {address.address_line_1}
                            {address.address_line_2
                              ? `, ${address.address_line_2}`
                              : ""}
                            <br />
                            {address.city}, {address.state} {address.postal_code}
                          </span>
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(address.id);
                          setEditingAddressId(address.id);
                          setNewAddress({
                            ...emptyAddress,
                            ...address,
                            address_line_2: address.address_line_2 || "",
                            is_default: Boolean(address.is_default),
                          });
                          setShowAddressForm(true);
                        }}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1 px-2 text-[9px] font-bold tracking-[0.1em] text-[#6B5A4E] hover:text-[#C99524]"
                        aria-label={`Edit ${address.label || "saved"} address`}
                      >
                        <FiEdit2 /> EDIT
                      </button>
                    </div>
                  ))}

                {!isGuest && addresses.length >= 3 && !showAddressForm && (
                  <p className="mb-4 text-xs text-[#6B5A4E]">
                    You can save up to 3 addresses. Edit an existing address to
                    replace its details.
                  </p>
                )}
                {!isGuest &&
                  !showAddressForm &&
                  !addressesLoading &&
                  addresses.length < 3 &&
                  !addressLoadError && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId("");
                        setEditingAddressId(null);
                        setNewAddress({
                          ...emptyAddress,
                          recipient_name: customer?.name || "",
                          mobile: customer?.mobile || "",
                          is_default: addresses.length === 0,
                        });
                        setShowAddressForm(true);
                      }}
                      className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-action border border-[#D9C9B8] px-4 py-3 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                    >
                      <FiPlus /> ADD NEW ADDRESS
                    </button>
                  )}

                {(showAddressForm || isGuest) && (
                  <div className="mt-5 border-t border-[#E5D8C8] pt-5">
                    {!isGuest && (
                      <p className="mb-4 font-heading text-xl">
                        {editingAddressId ? "Edit address" : "Add a new address"}
                      </p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {addressFields.map(([field, label]) => (
                        <label key={field} className="text-xs font-bold">
                          {label.toUpperCase()}
                          {field === "label" ? (
                            <select
                              value={newAddress.label || "Home"}
                              onChange={(event) =>
                                setNewAddress((current) => ({
                                  ...current,
                                  label: event.target.value,
                                }))
                              }
                              className="mt-2 h-11 w-full rounded-control border border-[#E5D8C8] bg-white px-3 font-normal outline-none focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                            >
                              {["Home", "Work", "Other"].map((labelOption) => (
                                <option key={labelOption} value={labelOption}>
                                  {labelOption}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={field === "mobile" ? "tel" : "text"}
                              inputMode={
                                field === "mobile" || field === "postal_code"
                                  ? "numeric"
                                  : undefined
                              }
                              autoComplete={
                                field === "recipient_name"
                                  ? "name"
                                  : field === "mobile"
                                    ? "tel"
                                    : field === "postal_code"
                                      ? "postal-code"
                                      : undefined
                              }
                              value={newAddress[field] || ""}
                              onChange={(event) => {
                                setNewAddress((current) => ({
                                  ...current,
                                  [field]: event.target.value,
                                }));
                                setLoadError("");
                              }}
                              aria-invalid={Boolean(addressErrors[field])}
                              className={`mt-2 h-11 w-full rounded-control border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/30 ${
                                addressErrors[field]
                                  ? "border-[#A65346]"
                                  : "border-[#E5D8C8]"
                              }`}
                            />
                          )}
                          {addressErrors[field] && (
                            <span
                              role="alert"
                              className="mt-1 block font-normal text-[#A65346]"
                            >
                              {addressErrors[field]}
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                    {!isGuest && (
                      <>
                        <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs text-[#6B5A4E]">
                          <input
                            type="checkbox"
                            checked={Boolean(newAddress.is_default)}
                            onChange={(event) =>
                              setNewAddress((current) => ({
                                ...current,
                                is_default: event.target.checked,
                              }))
                            }
                            className="accent-[#C99524]"
                          />
                          Set as primary address
                        </label>
                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={saveAddress}
                            disabled={savingAddress || Object.keys(addressErrors).length > 0}
                            className="min-h-12 rounded-action bg-[#21130D] px-5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {savingAddress
                              ? "SAVING..."
                              : editingAddressId
                                ? "SAVE CHANGES"
                                : "SAVE ADDRESS"}
                          </button>
                          {addresses.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddressForm(false);
                                setEditingAddressId(null);
                                setLoadError("");
                              }}
                              className="min-h-12 rounded-action border border-[#D9C9B8] px-5 text-xs font-bold"
                            >
                              CANCEL
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {loadError && (
                  <p className="mt-4 text-sm text-[#A65346]" role="alert">
                    {loadError}
                  </p>
                )}
                {isGuest && !guestSessionError && (
                  <p className="mt-4 text-xs text-[#6B5A4E]">
                    Your guest delivery details are used only for this order.
                  </p>
                )}
                {isGuest && guestSessionError && (
                  <p className="mt-4 text-sm text-[#A65346]" role="alert">
                    {guestSessionError}
                  </p>
                )}
              </section>
            ) : (
              <>
                <section className="rounded-card border border-[#E5D8C8] p-5 sm:p-7">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <FiMapPin className="text-[#C99524]" />
                      <div>
                        <p className="text-[9px] font-bold tracking-[0.18em] text-[#C99524]">
                          STEP 2
                        </p>
                        <h2 className="font-heading text-2xl">Review your order</h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="min-h-10 rounded-action border border-[#D9C9B8] px-3 text-[9px] font-bold tracking-[0.1em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                    >
                      CHANGE ADDRESS
                    </button>
                  </div>
                  {deliveryAddress ? (
                    <div className="grid gap-4 rounded-control border border-[#E5D8C8] bg-white p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                          DELIVER TO
                        </p>
                        <p className="mt-1 font-semibold">
                          {deliveryAddress.recipient_name}
                        </p>
                        <p className="mt-1 text-xs text-[#6B5A4E]">
                          {deliveryAddress.mobile}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                          SHIPPING ADDRESS
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">
                          {deliveryAddress.address_line_1}
                          {deliveryAddress.address_line_2
                            ? `, ${deliveryAddress.address_line_2}`
                            : ""}
                          <br />
                          {deliveryAddress.city}, {deliveryAddress.state}{" "}
                          {deliveryAddress.postal_code}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#A65346]" role="alert">
                      Select a valid delivery address before continuing.
                    </p>
                  )}
                  <div className="mt-6">
                    <div className="mb-3 flex items-center gap-2">
                      <FiPackage className="text-[#C99524]" />
                      <h3 className="font-heading text-xl">Items in your order</h3>
                    </div>
                    <div className="divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                      {checkoutItems.map((cartItem, index) => {
                        const quotedItem = quote?.items[index];
                        const itemName =
                          cartItem.name || quotedItem?.name || cartItem.slug;
                        const itemSku = cartItem.sku || quotedItem?.sku;
                        const variantName =
                          cartItem.variantName ||
                          quotedItem?.variantName ||
                          cartItem.variant;
                        const unitPrice = quotedItem?.unitPrice ?? cartItem.price;
                        const lineTotal =
                          quotedItem?.lineTotal ??
                          (isValidPrice(unitPrice)
                            ? Number(unitPrice) * cartItem.quantity
                            : null);
                        return (
                          <div
                            key={`${cartItem.id}-${cartItem.variantId || "default"}`}
                            className="flex items-start justify-between gap-4 py-4"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold">{itemName}</p>
                              {variantName && (
                                <p className="mt-1 text-xs text-[#6B5A4E]">
                                  Variant: {variantName}
                                </p>
                              )}
                              {itemSku && (
                                <p className="mt-1 text-[10px] text-[#9A8B7E]">
                                  SKU: {itemSku}
                                </p>
                              )}
                              <p className="mt-1 text-xs text-[#6B5A4E]">
                                Qty {cartItem.quantity} ·{" "}
                                {isValidPrice(unitPrice)
                                  ? `${formatPrice(unitPrice)} each`
                                  : "Price being confirmed"}
                              </p>
                            </div>
                            <p className="shrink-0 text-right text-sm font-semibold">
                              {lineTotal == null
                                ? "—"
                                : formatPrice(lineTotal)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="rounded-card border border-[#E5D8C8] p-5 sm:p-7">
                  <div className="mb-4 flex items-center gap-3">
                    <FiCreditCard className="text-[#C99524]" />
                    <h2 className="font-heading text-2xl">Secure payment</h2>
                  </div>
                  <p className="text-sm leading-6 text-[#6B5A4E]">
                    Payment is securely completed through Razorpay after your
                    order and latest delivery quote are validated.{" "}
                    {isDirectPurchase
                      ? "Your existing cart is left untouched."
                      : "Your cart is cleared only after our server confirms payment."}
                  </p>
                  <p className="mt-3 text-xs font-semibold text-[#8B681B]">
                    Payment method: Razorpay · Currency: INR
                  </p>
                </section>
              </>
            )}
          </div>

          <aside className="h-fit rounded-card border border-[#E5D8C8] p-5 lg:sticky lg:top-24 sm:p-7">
            <h2 className="font-heading text-2xl">Order summary</h2>
            <div className="mt-5 space-y-3">
              {checkoutItems.map((cartItem, index) => {
                const quotedItem = quote?.items[index];
                const itemName =
                  cartItem.name || quotedItem?.name || cartItem.slug;
                const itemSku = cartItem.sku || quotedItem?.sku;
                const variantName =
                  cartItem.variantName ||
                  quotedItem?.variantName ||
                  cartItem.variant;
                const unitPrice = quotedItem?.unitPrice ?? cartItem.price;
                const lineTotal =
                  quotedItem?.lineTotal ??
                  (isValidPrice(unitPrice)
                    ? Number(unitPrice) * cartItem.quantity
                    : null);
                return (
                  <div
                    key={`${cartItem.id}-${cartItem.variantId || "default"}`}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {cartItem.image && (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-control bg-[#F5EBDD]">
                          <Image
                            src={cartItem.image}
                            alt={itemName}
                            fill
                            sizes="56px"
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}
                      <span className="min-w-0 text-[#6B5A4E]">
                        <span className="block">
                          {itemName}
                          {variantName ? ` · ${variantName}` : ""}
                          {" "}× {cartItem.quantity}
                        </span>
                        {itemSku && (
                          <span className="mt-1 block text-[10px]">
                            SKU: {itemSku}
                          </span>
                        )}
                        <span className="mt-1 block text-xs">
                          {isValidPrice(unitPrice)
                            ? `${formatPrice(unitPrice)} each`
                            : "Product price unavailable"}
                        </span>
                      </span>
                    </div>
                    <span className="shrink-0 text-right font-semibold">
                      {lineTotal == null
                        ? "—"
                        : formatPrice(lineTotal)}
                      {!quote && lineTotal != null && (
                        <span className="mt-1 block text-[10px] font-normal text-[#9A8B7E]">
                          estimate
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
              <div className="border-t border-[#E5D8C8] pt-4">
                <div className="flex justify-between text-sm">
                  <span>{quote ? "Subtotal" : "Estimated subtotal"}</span>
                  <span>
                    {quote
                      ? formatPrice(quote.subtotal)
                      : formatPrice(estimatedSubtotal)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>Discount</span>
                  <span>
                    {quote
                      ? `-${formatPrice(quote.discount)}`
                      : appliedCouponCode
                        ? quoteError
                          ? "Unable to validate"
                          : "Awaiting quote"
                        : formatPrice(0)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>Shipping</span>
                  <span>
                    {quote?.selectedDeliveryService && !quoteIsExpired
                      ? Number(quote.shipping) === 0
                        ? "FREE"
                        : formatPrice(quote.shipping)
                      : loadingQuote
                        ? "Updating quote..."
                        : quoteError
                          ? "Quote unavailable"
                        : quote
                          ? "Choose delivery option"
                          : hasValidDeliveryPincode
                            ? "Awaiting quote"
                            : "Enter pincode"}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-xs text-[#6B5A4E]">
                  <span>Selected delivery service</span>
                  <span className="text-right">
                    {quote?.selectedDeliveryService && !quoteIsExpired
                      ? `${quote.shippingCarrier} · ${quote.shippingServiceName}`
                      : selectedDeliveryService
                        ? quoteError
                          ? "Not verified"
                          : "Refreshing quote..."
                        : "Not selected"}
                  </span>
                </div>
                <fieldset
                  className="mt-4 space-y-2"
                  aria-describedby="delivery-service-help"
                >
                  <legend className="mb-2 text-sm font-semibold">
                    Delivery options
                  </legend>
                  {DELIVERY_SERVICE_OPTIONS.map((service) => {
                    const quoteOption = quote?.deliveryOptions?.find(
                      (option) => option.service === service.service,
                    );
                    const available = Boolean(quoteOption?.available);
                    const unavailableMessage = quoteOption?.reason ||
                      (quoteError
                        ? DELIVERY_SERVICE_FAILURE_MESSAGES[service.service]
                        : !quote
                          ? hasValidDeliveryPincode
                            ? "Checking availability..."
                            : "Enter a delivery pincode to check."
                          : "This service is unavailable for this delivery.");
                    const priceOrStatus = available
                      ? formatPrice(quoteOption.amount)
                      : loadingQuote
                        ? "Checking..."
                        : quoteError
                          ? "Not verified"
                        : quote
                          ? "Unavailable"
                          : "—";
                    return (
                      <label
                        key={service.service}
                        className={`flex items-start gap-3 rounded-control border p-3 transition ${
                          available
                            ? "cursor-pointer border-[#E5D8C8] hover:border-[#C99524]"
                            : "cursor-not-allowed border-[#E5D8C8] bg-[#F7F2EC] opacity-75"
                        } ${
                          selectedDeliveryService === service.service
                            ? "border-[#C99524] bg-[#FFF9E8] ring-1 ring-[#C99524]"
                            : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="delivery-service"
                          value={service.service}
                          checked={
                            selectedDeliveryService === service.service
                          }
                          disabled={!available || loadingQuote || !quote}
                          onChange={() => {
                            if (!available) return;
                            setQuoteFailure(null);
                            setSelectedDeliveryService(service.service);
                          }}
                          className="mt-1 accent-[#9A6A13]"
                          aria-label={`${service.carrier_name}, ${service.service_name}`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3 text-sm font-semibold">
                            <span>{service.carrier_name}</span>
                            <span className="shrink-0 text-right">
                              {priceOrStatus}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs text-[#6B5A4E]">
                            {service.service_name}
                          </span>
                          {!available && (
                            <span className="mt-1 block text-xs leading-4 text-[#8A6256]">
                              {unavailableMessage}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                  <p
                    id="delivery-service-help"
                    className="text-[11px] leading-4 text-[#6B5A4E]"
                  >
                    Select one available service to get a fresh checkout total.
                    The server verifies its price before payment.
                  </p>
                </fieldset>
                <div className="mt-4 flex justify-between border-t border-[#E5D8C8] pt-4 text-lg font-bold">
                  <span>Total</span>
                  <span>{quoteAmount(quote?.total)}</span>
                </div>
              </div>
            </div>
            {quote && isValidPrice(quote.total) && Number(quote.total) <= 0 && (
              <p className="mt-4 text-xs text-[#A65346]" role="alert">
                The order total must be greater than zero to continue.
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <input
                value={couponCode}
                onChange={(event) => setCouponCode(event.target.value)}
                placeholder="COUPON CODE"
                className="h-11 min-w-0 flex-1 rounded-control border border-[#E5D8C8] px-3 text-xs outline-none focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
              />
              <button
                type="button"
                onClick={() => {
                  const nextCouponCode = couponCode.trim().toUpperCase();
                  setCouponCode(nextCouponCode);
                  setAppliedCouponCode(nextCouponCode);
                  setLoadError("");
                }}
                className="rounded-action border border-[#C99524] px-3 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                APPLY
              </button>
              {appliedCouponCode && (
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode("");
                    setAppliedCouponCode("");
                    setLoadError("");
                  }}
                  className="rounded-action border border-[#E5D8C8] px-3 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  REMOVE
                </button>
              )}
            </div>
            {appliedCouponCode && quote?.coupon?.code && (
              <p className="mt-2 text-xs text-[#6B5A4E]" role="status">
                Coupon {quote.coupon.code} applied.
              </p>
            )}
            {loadingQuote && (
              <p className="mt-4 text-xs text-[#6B5A4E]" aria-live="polite">
                Refreshing your checkout total...
              </p>
            )}
            {quoteError && (
              <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#A65346]">
                <p role="alert">{quoteError}</p>
                <button
                  type="button"
                  onClick={() => setQuoteRetryVersion((version) => version + 1)}
                  disabled={loadingQuote}
                  className="shrink-0 font-bold underline disabled:opacity-50"
                >
                  RETRY
                </button>
              </div>
            )}
            {loadError && currentStep === 2 && (
              <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#A65346]">
                <p role="alert">{loadError}</p>
                {!paymentReviewRequired && (
                  <button
                    type="button"
                    onClick={pay}
                    disabled={!canPay || processing}
                    className="shrink-0 font-bold underline disabled:opacity-50"
                  >
                    RETRY ORDER
                  </button>
                )}
              </div>
            )}
            {currentStep === 1 ? (
              <button
                type="button"
                onClick={() => {
                  if (canContinueToReview) {
                    setLoadError("");
                    setCurrentStep(2);
                  }
                }}
                disabled={!canContinueToReview}
                className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 bg-[#21130D] px-5 text-[10px] font-bold tracking-[0.16em] text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                REVIEW ORDER <FiArrowRight />
              </button>
            ) : (
              <button
                type="button"
                onClick={pay}
                disabled={!canPay}
                className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 bg-[#21130D] px-5 text-[10px] font-bold tracking-[0.16em] text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiCheck />{" "}
                {processing ? "PROCESSING..." : "PLACE ORDER & PAY"}
              </button>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
