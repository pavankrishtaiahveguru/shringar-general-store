"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { FiArrowRight } from "react-icons/fi";
import AuthInput from "@/components/auth/AuthInput";
import AuthShell from "@/components/auth/AuthShell";
import OtpVerification from "@/components/auth/OtpVerification";
import {
  isValidEmail,
  normalizeEmail,
  normalizeIndianMobile,
} from "@/lib/auth";
import { apiRequest } from "@/lib/apiClient";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { getSafeStorefrontRedirect } from "@/lib/navigation";

const initialDetails = {
  name: "",
  email: "",
  mobile: "",
};

export default function SignupForm() {
  const router = useRouter();
  const { checkSession } = useCustomerAuth();
  const { guest, exitGuest } = useGuestSession();
  const reduceMotion = useReducedMotionPreference();
  const [step, setStep] = useState("details");
  const [details, setDetails] = useState(initialDetails);
  const [errors, setErrors] = useState({});
  const [challenge, setChallenge] = useState(null);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const creatingAccountRef = useRef(false);

  const updateDetail = (field, value) => {
    setDetails((currentDetails) => ({ ...currentDetails, [field]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [field]: "" }));
  };

  const handleContinue = async (event) => {
    event.preventDefault();
    if (creatingAccountRef.current) return;
    const name = details.name.trim().replace(/\s+/g, " ");
    const email = normalizeEmail(details.email);
    const mobile = normalizeIndianMobile(details.mobile);
    const nextErrors = {};

    if (
      name.length < 2 ||
      !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name)
    ) {
      nextErrors.name = "Enter your full name.";
    }
    if (!email) {
      nextErrors.email = "Enter your email address.";
    } else if (!isValidEmail(email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!mobile) {
      nextErrors.mobile = "Enter a valid Indian mobile number.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    creatingAccountRef.current = true;
    setIsCreatingAccount(true);
    try {
      await apiRequest("auth/signup", {
        method: "POST",
        body: { name, email, mobile },
      });
      setDetails((currentDetails) => ({ ...currentDetails, name, email, mobile }));
      setErrors({});
      setChallenge({ email, purpose: "signup" });
      setStep("otp");
      toast.success("Verification code sent to your email.");
    } catch (error) {
      toast.error(error.message || "Unable to create the account.");
    } finally {
      creatingAccountRef.current = false;
      setIsCreatingAccount(false);
    }
  };

  const handleResend = async () => {
    if (!challenge) return;
    try {
      await apiRequest("auth/signup", {
        method: "POST",
        body: { name: details.name, email: challenge.email, mobile: details.mobile },
      });
      toast.success("A new verification code was sent to your email.");
      return true;
    } catch (error) {
      toast.error(error.message || "Unable to resend the verification code.");
      return false;
    }
  };

  const handleVerify = async (code) => {
    if (!challenge) return false;
    try {
      await apiRequest("auth/verify-otp", {
        method: "POST",
        body: { email: challenge.email, otp: code, purpose: "signup" },
      });
      await checkSession();
      if (guest) {
        try {
          exitGuest();
        } catch (storageError) {
          console.error("Unable to clear guest details after sign up.", storageError);
          toast.error("Your account is ready, but guest details could not be cleared.");
        }
      }
      toast.success("Account created successfully");
      router.push(getSafeStorefrontRedirect(window.location.search, "/account"));
      router.refresh();
      return true;
    } catch (error) {
      toast.error(error.message || "Invalid verification code. Please try again.");
      return false;
    }
  };

  const handleChangeEmail = () => {
    setChallenge(null);
    setStep("details");
  };

  return (
    <AuthShell imageSrc="/images/about/about.png">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22 }}
        >
          {step === "details" && (
            <div>
              <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                SHRINGAR GENERAL STORE
              </p>
              <h1 className="mt-2 font-heading text-4xl leading-tight text-[#21130D] sm:text-5xl">
                Create Your Account
              </h1>
              <p className="mt-1 font-heading text-xl italic text-[#C99524] sm:text-2xl">
                Start your Shringar journey
              </p>
              <p className="mt-4 font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
                Create an account to shop your favourite collections, track
                orders and more.
              </p>

              <form
                onSubmit={handleContinue}
                noValidate
                className="mt-6 space-y-4"
              >
                <AuthInput
                  id="signup-name"
                  name="name"
                  label="FULL NAME"
                  value={details.name}
                  onChange={(event) => updateDetail("name", event.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  error={errors.name}
                />
                <AuthInput
                  id="signup-email"
                  name="email"
                  label="EMAIL ADDRESS"
                  type="email"
                  value={details.email}
                  onChange={(event) =>
                    updateDetail("email", event.target.value)
                  }
                  placeholder="Enter your email address"
                  autoComplete="email"
                  error={errors.email}
                />
                <AuthInput
                  id="signup-mobile"
                  name="mobile"
                  label="MOBILE NUMBER"
                  type="tel"
                  value={details.mobile}
                  onChange={(event) =>
                    updateDetail("mobile", event.target.value)
                  }
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                  error={errors.mobile}
                />
                <button
                  type="submit"
                  disabled={isCreatingAccount}
                  aria-busy={isCreatingAccount}
                  className="group mt-2 inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-action bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-65"
                >
                  {isCreatingAccount ? "SENDING VERIFICATION..." : "CONTINUE"}
                  <FiArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
              </form>

              <div className="mt-6">
                <div className="relative flex items-center justify-center">
                  <span className="h-px flex-1 bg-[#E5D8C8]" />
                  <span className="px-3 font-sans text-[9px] font-semibold tracking-[0.16em] text-[#9A8B7E]">
                    OR
                  </span>
                  <span className="h-px flex-1 bg-[#E5D8C8]" />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/guest${window.location.search}`)
                  }
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-between rounded-action border border-[#C99524] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#F5EBDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  CONTINUE AS GUEST
                  <FiArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-5 font-sans text-xs text-[#6B5A4E]">
                Already have an account?{" "}
                <Link
                  href="/login"
                  onClick={(event) => {
                    // Keep the ?redirect= destination across login <-> sign up.
                    event.preventDefault();
                    router.push(`/login${window.location.search}`);
                  }}
                  className="font-semibold text-[#C99524] underline decoration-[#D9B76A] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  Sign in
                </Link>
              </p>
            </div>
          )}

          {step === "otp" && challenge && (
            <OtpVerification
              email={challenge.email}
              actionLabel="VERIFY & CREATE ACCOUNT"
              onVerify={handleVerify}
              onResend={handleResend}
              onChangeEmail={handleChangeEmail}
            />
          )}
        </motion.div>
      </AnimatePresence>
      {guest && (
        <p className="mt-6 border-t border-[#E5D8C8] pt-4 font-sans text-xs text-[#6B5A4E]">
          Shopping as <strong className="text-[#21130D]">{guest.name}</strong>.{" "}
          <button
            type="button"
            onClick={() => {
              try {
                exitGuest();
                toast.success("Guest shopping details cleared.");
              } catch (storageError) {
                console.error("Unable to exit guest shopping.", storageError);
                toast.error("Unable to clear guest shopping details.");
              }
            }}
            className="font-semibold text-[#A65346] underline underline-offset-2"
          >
            Exit guest mode
          </button>
        </p>
      )}
    </AuthShell>
  );
}
