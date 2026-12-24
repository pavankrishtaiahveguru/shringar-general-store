"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { FiArrowRight } from "react-icons/fi";
import AuthInput from "@/components/auth/AuthInput";
import AuthShell from "@/components/auth/AuthShell";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { normalizeIndianMobile } from "@/lib/auth";
import { getSafeStorefrontRedirect } from "@/lib/navigation";

export default function GuestShoppingForm() {
  const router = useRouter();
  const reduceMotion = useReducedMotionPreference();
  const { status } = useCustomerAuth();
  const { guest, ready, error: sessionError, enterGuest } = useGuestSession();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [mobileEdited, setMobileEdited] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submissionInProgress = useRef(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/account");
    }
  }, [status, router]);

  const formName = guest && !nameEdited ? guest.name : name;
  const formMobile = guest && !mobileEdited ? guest.mobile : mobile;

  const updateField = (field, value) => {
    if (field === "name") {
      setName(value);
      setNameEdited(true);
    } else {
      setMobile(value);
      setMobileEdited(true);
    }
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInProgress.current) return;

    const normalizedName = formName.trim().replace(/\s+/g, " ");
    const normalizedMobile = normalizeIndianMobile(formMobile);
    const nextErrors = {};
    if (
      normalizedName.length < 2 ||
      normalizedName.length > 120 ||
      !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(normalizedName)
    ) {
      nextErrors.name = "Enter a valid full name.";
    }
    if (!normalizedMobile) {
      nextErrors.mobile = "Enter a valid Indian mobile number.";
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }
    if (sessionError) {
      toast.error(sessionError);
      return;
    }

    submissionInProgress.current = true;
    setSubmitting(true);
    try {
      enterGuest({ name: normalizedName, mobile: normalizedMobile });
      toast.success("You are shopping as a guest.");
      router.push(getSafeStorefrontRedirect(window.location.search));
    } catch (storageError) {
      console.error("Unable to start guest shopping.", storageError);
      toast.error(
        "Unable to save guest details. Please enable session storage.",
      );
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  };

  return (
    <AuthShell imageSrc="/images/about/about.png">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.22 }}
      >
        <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
          SHRINGAR GENERAL STORE
        </p>
        <h1 className="mt-2 font-heading text-4xl leading-tight text-[#21130D] sm:text-5xl">
          Shop as a Guest
        </h1>
        <p className="mt-2 font-heading text-xl italic text-[#C99524] sm:text-2xl">
          No email or OTP required
        </p>
        <p className="mt-4 font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
          Enter your name and mobile number to continue shopping. Your details
          are used to manage your shopping session, process orders, and
          coordinate delivery. When you log out, your{" "}
          <span className="font-semibold text-[#3B2418]">
            guest session and order history access are cleared
          </span>
          . Previous guest orders will no longer appear in your customer
          account. However, the{" "}
          <span className="font-semibold text-[#B58A2A]">
            store administrator can still access your order records
          </span>{" "}
          for order management and support.
        </p>

        {sessionError && (
          <p role="alert" className="mt-4 text-xs leading-5 text-[#A65346]">
            {sessionError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
          <AuthInput
            id="guest-name"
            name="name"
            label="FULL NAME"
            value={formName}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            error={errors.name}
          />
          <AuthInput
            id="guest-mobile"
            name="mobile"
            label="MOBILE NUMBER"
            type="tel"
            value={formMobile}
            onChange={(event) => updateField("mobile", event.target.value)}
            placeholder="+91 98765 43210"
            autoComplete="tel"
            error={errors.mobile}
          />
          <button
            type="submit"
            disabled={!ready || submitting || status === "loading"}
            className="group inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-action bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? "SAVING..." : "CONTINUE AS GUEST"}
            <FiArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </form>

        <p className="mt-6 font-sans text-xs text-[#6B5A4E]">
          Prefer an account?{" "}
          <a
            href="/login"
            className="font-semibold text-[#C99524] underline decoration-[#D9B76A] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
          >
            Log in
          </a>
          {" or "}
          <a
            href="/signup"
            className="font-semibold text-[#C99524] underline decoration-[#D9B76A] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
          >
            sign up
          </a>
        </p>
      </motion.div>
    </AuthShell>
  );
}
