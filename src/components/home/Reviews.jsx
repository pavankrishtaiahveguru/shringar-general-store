"use client";

import { motion } from "framer-motion";
import { FiArrowLeft, FiArrowRight, FiCheckCircle, FiStar } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiRequest, ApiError } from "@/lib/apiClient";
import { createRefresher, startVisiblePolling, withTimeout } from "@/lib/refresh";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { fetchGuestOrders } from "@/lib/guestOrders";
import AdminModal from "@/components/admin/common/AdminModal";
import { Field, Input, Select, Textarea } from "@/components/admin/common/AdminFormControls";

const EMPTY_SUMMARY = {
  average_rating: 0,
  review_count: 0,
  rating_distribution: {},
};

function Stars({ rating, interactive = false, onChange }) {
  return (
    <div className="flex items-center gap-1" role={interactive ? "radiogroup" : "img"} aria-label={`Rated ${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role={interactive ? "radio" : undefined}
          aria-checked={interactive ? star === rating : undefined}
          disabled={!interactive}
          onClick={interactive ? () => onChange(star) : undefined}
          className={interactive ? "disabled:cursor-default" : ""}
        >
          <FiStar aria-hidden="true" className={`h-4 w-4 ${star <= rating ? "fill-[#C99524] text-[#C99524]" : "text-[#C9C1B8]"}`} />
        </button>
      ))}
    </div>
  );
}

function getInitials(name) {
  return String(name || "Customer")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getReviewableProducts(order) {
  if (
    !["PAID", "PARTIALLY_REFUNDED"].includes(order?.payment_status) ||
    ["CANCELLED", "RETURNED"].includes(order?.shipping_status)
  ) {
    return [];
  }
  const seen = new Set();
  return (order.items || []).filter((item) => {
    if (!item.product_id || seen.has(item.product_id)) return false;
    seen.add(item.product_id);
    return true;
  });
}

export default function Reviews() {
  const shouldReduceMotion = useReducedMotionPreference();
  const router = useRouter();
  const { status: authStatus, customer } = useCustomerAuth();
  const {
    guest,
    ready: guestReady,
    orderAccessEntries,
  } = useGuestSession();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [modal, setModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    order_id: "",
    product_id: "",
    rating: 0,
    title: "",
    comment: "",
  });

  const loadReviews = useCallback(
    async ({ signal } = {}) => {
      setReviewsError("");
      try {
        const response = await withTimeout(
          (requestSignal) =>
            apiRequest("reviews", { cache: "no-store", signal: requestSignal }),
          { signal },
        );
        setReviews(response.data.reviews || []);
        setSummary(response.data.summary || EMPTY_SUMMARY);
      } catch (error) {
        if (!signal?.aborted) {
          setReviewsError(
            error instanceof ApiError
              ? error.message
              : "Unable to load customer reviews.",
          );
        }
      } finally {
        if (!signal?.aborted) setIsLoadingReviews(false);
      }
    },
    [],
  );

  const refresherRef = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    const refresher = createRefresher(() =>
      loadReviews({ signal: controller.signal }),
    );
    refresherRef.current = refresher;

    const initialLoad = window.setTimeout(refresher.run, 0);
    const stopPolling = startVisiblePolling(refresher.run, 30_000);

    return () => {
      controller.abort();
      window.clearTimeout(initialLoad);
      stopPolling();
    };
  }, [loadReviews]);

  const openReviewForm = async () => {
    if (authStatus === "loading" || !guestReady) return;
    if (authStatus !== "authenticated" && !guest) {
      router.push("/login?redirect=%2F%23reviews");
      return;
    }
    setIsLoadingProducts(true);
    try {
      let orders;
      if (authStatus === "authenticated") {
        const response = await apiRequest("customer/orders");
        orders = (response.data?.orders || []).map((order) => ({
          ...order,
          accessToken: null,
        }));
      } else {
        const accessResults = await fetchGuestOrders(orderAccessEntries);
        const failedRequests = accessResults.filter((entry) => entry.error);
        if (failedRequests.length) {
          toast.error(
            `${failedRequests.length} saved guest order${failedRequests.length === 1 ? "" : "s"} could not be verified.`,
          );
        }
        orders = accessResults
          .filter((entry) => entry.order)
          .map(({ order, token }) => ({ ...order, accessToken: token }));
      }

      const reviewableOrders = orders.filter(
        (order) => getReviewableProducts(order).length > 0,
      );
      if (!reviewableOrders.length) {
        toast.error(
          "No paid orders with reviewable products were found in this session.",
        );
        return;
      }
      const firstOrder = reviewableOrders[0];
      const firstProduct = getReviewableProducts(firstOrder)[0];
      setEligibleOrders(reviewableOrders);
      setForm({
        order_id: firstOrder.id,
        product_id: firstProduct.product_id,
        rating: 0,
        title: "",
        comment: "",
      });
      setFormError("");
      setModal(true);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Unable to load products.",
      );
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const reviewerName =
      authStatus === "authenticated" ? customer?.name : guest?.name;
    if (!reviewerName?.trim()) {
      setFormError("Add your name to your customer account before reviewing.");
      return;
    }
    const selectedOrder = eligibleOrders.find(
      (order) => order.id === form.order_id,
    );
    if (!selectedOrder) {
      setFormError("Select a purchased order to review.");
      return;
    }
    if (
      !getReviewableProducts(selectedOrder).some(
        (item) => item.product_id === form.product_id,
      )
    ) {
      setFormError("Select a product from the purchased order.");
      return;
    }
    if (!form.rating) {
      setFormError("Choose a star rating.");
      return;
    }
    if (!form.title.trim()) {
      setFormError("Review title is required.");
      return;
    }
    if (!form.comment.trim()) {
      setFormError("Review description is required.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);
    try {
      const reviewBody = {
        order_id: form.order_id,
        product_id: form.product_id,
        rating: form.rating,
        title: form.title,
        comment: form.comment,
      };
      if (authStatus === "authenticated") {
        await apiRequest("reviews", { method: "POST", body: reviewBody });
      } else {
        await apiRequest("reviews/guest", {
          method: "POST",
          headers: { "x-guest-order-token": selectedOrder.accessToken },
          body: reviewBody,
        });
      }
      toast.success("Thank you! Your review is awaiting approval.");
      setModal(false);
      setForm({
        order_id: "",
        product_id: "",
        rating: 0,
        title: "",
        comment: "",
      });
      setFormError("");
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status >= 400 && error.status < 500
          ? error.message
          : "Unable to submit the review.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const reviewsPerView = 3;
  const maxIndex = Math.max(0, Math.ceil(reviews.length / reviewsPerView) - 1);
  const visibleIndex = Math.min(currentIndex, maxIndex);
  const visibleReviews = reviews.slice(
    visibleIndex * reviewsPerView,
    visibleIndex * reviewsPerView + reviewsPerView,
  );
  const ratingDistribution = summary.rating_distribution || {};
  const averageRating = Number(summary.average_rating) || 0;
  const refreshReviewList = () => {
    setIsLoadingReviews(true);
    refresherRef.current?.refresh();
  };
  const selectedOrder = eligibleOrders.find(
    (order) => order.id === form.order_id,
  );
  const selectedProducts = selectedOrder
    ? getReviewableProducts(selectedOrder)
    : [];

  return (
    <section
      id="reviews"
      className="w-full overflow-hidden bg-[#FCF8F2] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px]">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={
            shouldReduceMotion ? undefined : { opacity: 1, y: 0 }
          }
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.6, ease: "easeOut" }}
          className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-px w-8 bg-[#C99524]" />
              <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                CUSTOMER LOVE
              </p>
              <span className="h-px w-8 bg-[#C99524]" />
            </div>
            <h2 className="font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl">
              What Our
              <br />
              <span className="italic text-[#C99524]">Customers Say</span>
            </h2>
            <p className="mt-4 max-w-xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
              Real experiences from customers who shop with Shringar General
              Store.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:border-l sm:border-[#E5D8C8] sm:pl-6">
            <div className="text-left sm:text-right">
              <p className="font-heading text-3xl leading-none text-[#21130D]">
                {isLoadingReviews && !summary.review_count
                  ? "—"
                  : averageRating.toFixed(1)}
              </p>
              <div className="mt-2 flex sm:justify-end">
                <Stars rating={Math.round(averageRating)} />
              </div>
              <p className="mt-1 font-sans text-[9px] tracking-wide text-[#9A8B7E]">
                {summary.review_count} CUSTOMER REVIEWS
              </p>
            </div>
            <button
              type="button"
              onClick={openReviewForm}
              disabled={
                isLoadingProducts ||
                authStatus === "loading" ||
                !guestReady
              }
              className="min-h-11 rounded-lg border border-[#C99524] px-4 text-[9px] font-bold tracking-[0.14em] text-[#21130D] transition hover:bg-[#C99524] disabled:opacity-60"
            >
              {isLoadingProducts ? "LOADING..." : "WRITE A REVIEW"}
            </button>
          </div>
        </motion.div>

        <div className="mt-8 grid gap-2 rounded-2xl border border-[#E5D8C8] bg-white p-5 sm:mt-10 sm:max-w-md sm:p-6">
          <h3 className="mb-2 font-sans text-[9px] font-bold tracking-[0.2em] text-[#6B5A4E]">
            STAR DISTRIBUTION
          </h3>
          {[5, 4, 3, 2, 1].map((rating) => {
            const count = Number(ratingDistribution[rating]) || 0;
            const percentage = summary.review_count
              ? (count / summary.review_count) * 100
              : 0;

            return (
              <div
                key={rating}
                className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-3"
              >
                <span className="font-sans text-xs text-[#6B5A4E]">
                  {rating} star
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-[#F0E9E1]">
                  <span
                    className="block h-full rounded-full bg-[#C99524] transition-[width] duration-500 motion-reduce:transition-none"
                    style={{ width: `${percentage}%` }}
                  />
                </span>
                <span className="text-right font-sans text-xs text-[#9A8B7E]">
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        {reviewsError && reviews.length > 0 && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5D8C8] bg-white p-4 text-sm text-[#6B5A4E]"
          >
            <span>Could not refresh reviews. Showing the latest available results.</span>
            <button
              type="button"
              onClick={refreshReviewList}
              className="rounded-lg border border-[#C99524] px-4 py-2 text-xs font-bold text-[#21130D]"
            >
              RETRY
            </button>
          </div>
        )}

        {isLoadingReviews ? (
          <div
            aria-label="Loading customer reviews"
            aria-busy="true"
            className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-5"
          >
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="min-h-64 animate-pulse rounded-[20px] border border-[#E5D8C8] bg-white p-6 motion-reduce:animate-none"
              >
                <div className="h-4 w-24 rounded bg-[#F0E9E1]" />
                <div className="mt-6 h-5 w-3/4 rounded bg-[#F0E9E1]" />
                <div className="mt-4 h-3 w-full rounded bg-[#F0E9E1]" />
                <div className="mt-2 h-3 w-5/6 rounded bg-[#F0E9E1]" />
                <div className="mt-10 border-t border-[#E5D8C8] pt-4">
                  <div className="h-4 w-28 rounded bg-[#F0E9E1]" />
                </div>
              </div>
            ))}
          </div>
        ) : reviewsError && reviews.length === 0 ? (
          <div
            role="alert"
            className="mt-8 rounded-[20px] border border-[#E5D8C8] bg-white px-6 py-12 text-center"
          >
            <p className="font-heading text-2xl text-[#21130D]">
              Reviews are temporarily unavailable.
            </p>
            <p className="mt-2 font-sans text-sm text-[#6B5A4E]">
              {reviewsError}
            </p>
            <button
              type="button"
              onClick={refreshReviewList}
              className="mt-5 min-h-11 rounded-lg border border-[#C99524] px-5 text-[10px] font-bold tracking-[0.14em]"
            >
              TRY AGAIN
            </button>
          </div>
        ) : visibleReviews.length ? (
          <div className="mt-8 sm:mt-12">
            <div className="-mx-5 overflow-x-auto overscroll-x-contain px-5 pb-4 snap-x snap-mandatory scrollbar-none sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0">
              <div className="flex w-max flex-nowrap gap-4 lg:grid lg:w-full lg:grid-cols-3 lg:gap-5">
                {visibleReviews.map((review) => (
                  <motion.article
                    key={review.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    whileInView={
                      shouldReduceMotion ? undefined : { opacity: 1, y: 0 }
                    }
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.4,
                      ease: "easeOut",
                    }}
                    className="group relative flex w-[86vw] shrink-0 snap-start flex-col rounded-[20px] border border-[#E5D8C8] bg-white p-6 shadow-[0_10px_35px_rgba(33,19,13,0.06)] sm:w-[calc((100vw-5rem)/2)] sm:p-7 lg:w-auto lg:p-8"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-6 top-4 font-heading text-[88px] leading-none text-[#C99524]/20"
                    >
                      “
                    </span>
                    <div className="relative z-10">
                      <Stars rating={review.rating} />
                      <h3 className="mt-5 font-heading text-xl font-medium leading-tight text-[#21130D] sm:text-2xl">
                        {review.title}
                      </h3>
                      <p className="mt-3 font-sans text-sm leading-7 text-[#6B5A4E]">
                        “{review.comment}”
                      </p>
                    </div>
                    <div className="mt-6 flex flex-wrap items-end justify-between gap-x-3 gap-y-3 border-t border-[#E5D8C8] pt-4">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C99524]/20 bg-[#F5EBDD] font-heading text-sm text-[#8A6A25]">
                          {getInitials(review.customer_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-semibold text-[#21130D]">
                            {review.customer_name}
                          </p>
                          {review.verified && (
                            <p className="mt-1 flex items-center gap-1 text-[10px] text-[#8A6A25]">
                              <FiCheckCircle aria-hidden="true" /> Verified
                              Customer
                            </p>
                          )}
                        </div>
                      </div>
                      <p className="ml-auto shrink-0 font-sans text-[10px] text-[#9A8B7E]">
                        {formatDate(review.created_at)}
                      </p>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 rounded-[20px] border border-[#E5D8C8] bg-white px-6 py-12 text-center">
            <p className="font-heading text-2xl text-[#21130D]">
              Be the first to share your experience.
            </p>
            <button
              type="button"
              onClick={openReviewForm}
              className="mt-5 min-h-11 rounded-lg border border-[#C99524] px-5 text-[10px] font-bold tracking-[0.14em]"
            >
              WRITE A REVIEW
            </button>
          </div>
        )}

        {!isLoadingReviews && reviews.length > reviewsPerView && (
          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {Array.from({ length: maxIndex + 1 }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Show review group ${index + 1}`}
                  aria-current={visibleIndex === index ? "true" : undefined}
                  className={`h-1.5 rounded-full ${
                    visibleIndex === index
                      ? "w-8 bg-[#C99524]"
                      : "w-2 bg-[#D8CBBE]"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => Math.max(prev - 1, 0))
                }
                disabled={visibleIndex === 0}
                aria-label="Previous reviews"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D8C8] disabled:opacity-40"
              >
                <FiArrowLeft />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => Math.min(prev + 1, maxIndex))
                }
                disabled={visibleIndex === maxIndex}
                aria-label="Next reviews"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D8C8] disabled:opacity-40"
              >
                <FiArrowRight />
              </button>
            </div>
          </div>
        )}
      </div>

      <AdminModal
        open={modal}
        title="Write a Review"
        onClose={() => {
          if (!isSubmitting) {
            setModal(false);
            setFormError("");
          }
        }}
        size="max-w-xl"
      >
        <form onSubmit={submitReview} className="p-5 sm:p-6">
          <Field label="Customer Name" required>
            <Input
              required
              value={authStatus === "authenticated" ? customer?.name || "" : guest?.name || ""}
              readOnly
            />
          </Field>
          <Field label="Purchased Order" required className="mt-4">
            <Select
              required
              value={form.order_id}
              onChange={(event) => {
                const nextOrder = eligibleOrders.find(
                  (order) => order.id === event.target.value,
                );
                setForm({
                  ...form,
                  order_id: event.target.value,
                  product_id: nextOrder
                    ? getReviewableProducts(nextOrder)[0]?.product_id || ""
                    : "",
                });
                setFormError("");
              }}
            >
              <option value="">Select order</option>
              {eligibleOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.order_number || order.id} · {formatDate(order.created_at)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product" required className="mt-4">
            <Select
              required
              value={form.product_id}
              onChange={(event) => {
                setForm({ ...form, product_id: event.target.value });
                setFormError("");
              }}
            >
              <option value="">Select product</option>
              {selectedProducts.map((item) => (
                <option key={item.product_id} value={item.product_id}>
                  {item.product_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Rating" required className="mt-4">
            <Stars
              rating={form.rating}
              interactive
              onChange={(rating) => {
                setForm({ ...form, rating });
                setFormError("");
              }}
            />
          </Field>
          <Field label="Review Title" required className="mt-4">
            <Input
              required
              maxLength={160}
              value={form.title}
              onChange={(event) => {
                setForm({ ...form, title: event.target.value });
                setFormError("");
              }}
            />
          </Field>
          <Field label="Your Review" required className="mt-4">
            <Textarea
              required
              maxLength={3000}
              value={form.comment}
              onChange={(event) => {
                setForm({ ...form, comment: event.target.value });
                setFormError("");
              }}
            />
          </Field>
          {formError && (
            <p role="alert" className="mt-4 text-sm text-[#9A5147]">
              {formError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setModal(false);
                setFormError("");
              }}
              disabled={isSubmitting}
              className="min-h-11 rounded-lg border border-[#E5D8C8] px-4 text-xs font-bold"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 rounded-lg bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50"
            >
              {isSubmitting ? "SUBMITTING..." : "SUBMIT REVIEW"}
            </button>
          </div>
        </form>
      </AdminModal>
    </section>
  );
}
