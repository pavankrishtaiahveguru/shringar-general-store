"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

function isValidQuote(quote, expectedItems) {
  const amounts = ["subtotal", "discount", "shipping", "tax", "total"];
  return Boolean(
    quote &&
      Array.isArray(quote.items) &&
      quote.items.length === expectedItems.length &&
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
      ),
  );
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

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, clearCart } = useCart();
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
  const [quoteResult, setQuoteResult] = useState(null);
  const [quoteFailure, setQuoteFailure] = useState(null);
  const [quoteRetryVersion, setQuoteRetryVersion] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [paymentReviewRequired, setPaymentReviewRequired] = useState(false);
  const paymentInProgress = useRef(false);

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
  const hasValidDeliveryPincode = /^\d{6}$/.test(
    (newAddress.postal_code || "").trim(),
  );
  const quoteRequestReady =
    authStatus !== "loading" &&
    cartItems.length > 0 &&
    (authStatus === "authenticated"
      ? Boolean(
          (selectedAddressId && !showAddressForm) ||
            (showAddressForm && hasValidDeliveryPincode),
        )
      : guestCheckout && hasValidGuestIdentity && hasValidDeliveryPincode);
  const guestQuoteRequest = useMemo(() => {
    const items = cartItems.map((item) => ({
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
    };
    return {
      path: "guest/checkout/quote",
      body,
      retryVersion: quoteRetryVersion,
    };
  }, [
    cartItems,
    appliedCouponCode,
    guestName,
    guestMobile,
    checkoutToken,
    newAddress.postal_code,
    quoteRetryVersion,
  ]);
  const customerQuoteRequest = useMemo(() => {
    const items = cartItems.map((item) => ({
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
    };
    return {
      path: "customer/checkout/quote",
      body,
      retryVersion: quoteRetryVersion,
    };
  }, [
    cartItems,
    appliedCouponCode,
    newAddress,
    selectedAddressId,
    showAddressForm,
    customer,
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
      router.replace("/login?redirect=%2Fcheckout");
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
        if (!isValidQuote(nextQuote, cartItems)) {
          throw new ApiError("The checkout quote is incomplete. Please retry.");
        }
        setQuoteResult({ request: quoteRequest, value: nextQuote });
      })
      .catch((error) => {
        if (active) {
          setQuoteFailure({
            request: quoteRequest,
            message: error.message || "Unable to calculate checkout.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [quoteRequest, quoteRequestReady, cartItems]);

  const canPay = useMemo(
    () =>
      Boolean(
        quote &&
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
    quote ? formatPrice(value) : loadingQuote ? "Calculating..." : "—";
  const hasSavedPrices = cartItems.every((item) => isValidPrice(item.price));
  const estimatedSubtotal = hasSavedPrices
    ? cartItems.reduce(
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
      if (!isValidQuote(refreshedQuote, cartItems)) {
        throw new ApiError("The refreshed checkout quote is incomplete. Please retry.");
      }
      setQuoteResult({ request: quoteRequest, value: refreshedQuote });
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
        items: cartItems.map((item) => ({
          slug: item.slug,
          variant: item.variant,
          variant_id: item.variantId || null,
          quantity: item.quantity,
        })),
        coupon_code: appliedCouponCode || undefined,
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
            clearCart();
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
        router.replace("/login?redirect=%2Fcheckout");
        return;
      }
      toast.error(error.message || "Unable to create the order.");
      setLoadError(error.message || "Unable to create the order.");
      paymentInProgress.current = false;
      setProcessing(false);
    }
  };

  if (
    authStatus === "loading" ||
    (authStatus !== "authenticated" && !guestReady)
  ) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] p-8 text-center">
        Checking your account...
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-[60dvh] bg-[#FCF8F2] px-5 py-16 text-center">
        <h1 className="font-heading text-4xl text-[#21130D]">Your cart is empty</h1>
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
          onClick={() => router.push("/cart")}
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold"
        >
          <FiArrowLeft /> Back to cart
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
                      {cartItems.map((cartItem, index) => {
                        const quotedItem = quote?.items[index];
                        const unitPrice = quotedItem?.unitPrice ?? cartItem.price;
                        const lineTotal =
                          quotedItem?.lineTotal ??
                          (isValidPrice(unitPrice)
                            ? Number(unitPrice) * cartItem.quantity
                            : null);
                        return (
                          <div
                            key={`${cartItem.id}-${cartItem.variant || "default"}`}
                            className="flex items-start justify-between gap-4 py-4"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold">{cartItem.name}</p>
                              {(cartItem.variantName || cartItem.variant) && (
                                <p className="mt-1 text-xs text-[#6B5A4E]">
                                  Variant: {cartItem.variantName || cartItem.variant}
                                </p>
                              )}
                              {cartItem.sku && (
                                <p className="mt-1 text-[10px] text-[#9A8B7E]">
                                  SKU: {cartItem.sku}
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
                    order and latest delivery quote are validated. Your cart is
                    cleared only after our server confirms payment.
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
              {cartItems.map((cartItem, index) => {
                const quotedItem = quote?.items[index];
                const unitPrice = quotedItem?.unitPrice ?? cartItem.price;
                const lineTotal =
                  quotedItem?.lineTotal ??
                  (isValidPrice(unitPrice)
                    ? Number(unitPrice) * cartItem.quantity
                    : null);
                return (
                  <div
                    key={`${cartItem.id}-${cartItem.variant || "default"}`}
                    className="flex justify-between gap-4 text-sm"
                  >
                    <span className="min-w-0 text-[#6B5A4E]">
                      <span className="block">
                        {cartItem.name}
                        {cartItem.variantName ? ` · ${cartItem.variantName}` : ""}
                        {" "}× {cartItem.quantity}
                      </span>
                      <span className="mt-1 block text-xs">
                        {isValidPrice(unitPrice)
                          ? `${formatPrice(unitPrice)} each`
                          : loadingQuote
                            ? "Confirming price..."
                            : "Price unavailable"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right font-semibold">
                      {lineTotal == null
                        ? loadingQuote
                          ? "Calculating..."
                          : "—"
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
                      : loadingQuote
                        ? "Calculating..."
                        : formatPrice(estimatedSubtotal)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>Discount</span>
                  <span>
                    {quote
                      ? `-${formatPrice(quote.discount)}`
                      : appliedCouponCode
                        ? loadingQuote
                          ? "Validating..."
                          : "—"
                        : "—"}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>Shipping</span>
                  <span>
                    {quote
                      ? Number(quote.shipping) === 0
                        ? "FREE"
                        : formatPrice(quote.shipping)
                      : loadingQuote
                        ? "Calculating..."
                        : hasValidDeliveryPincode
                          ? "Awaiting quote"
                          : "Enter pincode"}
                  </span>
                </div>
                <div className="mt-4 flex justify-between border-t border-[#E5D8C8] pt-4 text-lg font-bold">
                  <span>Total</span>
                  <span>{quoteAmount(quote?.total)}</span>
                </div>
              </div>
            </div>
            {quote && Number(quote.total) <= 0 && (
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
