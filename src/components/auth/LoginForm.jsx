"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { FiArrowRight } from "react-icons/fi";
import AccountNotFound from "@/components/auth/AccountNotFound";
import AuthInput from "@/components/auth/AuthInput";
import AuthShell from "@/components/auth/AuthShell";
import OtpVerification from "@/components/auth/OtpVerification";
import {
  isValidEmail,
  normalizeEmail,
} from "@/lib/auth";
import { apiRequest, ApiError } from "@/lib/apiClient";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { getSafeStorefrontRedirect } from "@/lib/navigation";

export default function LoginForm() {
  const router = useRouter();
  const { checkSession } = useCustomerAuth();
  const { guest, ready: guestReady, logoutGuest } = useGuestSession();
  const reduceMotion = useReducedMotionPreference();
  const [view, setView] = useState("email");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const sendingOtpRef = useRef(false);

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    if (sendingOtpRef.current) return;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      setEmailError("Enter your email address.");
      toast.error("Enter your email address.");
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setEmailError("Enter a valid email address.");
      toast.error("Enter a valid email address.");
      return;
    }

    sendingOtpRef.current = true;
    setIsSendingOtp(true);
    try {
      await apiRequest("auth/send-otp", {
        method: "POST",
        body: { email: normalizedEmail, purpose: "login" },
      });
      setEmail(normalizedEmail);
      setEmailError("");
      setChallenge({ email: normalizedEmail, purpose: "login" });
      setView("otp");
      toast.info("Verification code sent to your email.");
    } catch (error) {
      setEmail(normalizedEmail);
      setEmailError("");
      if (error instanceof ApiError && error.status === 404) {
        setView("notFound");
      }
      toast.error(error.message || "Unable to send the verification code.");
    } finally {
      sendingOtpRef.current = false;
      setIsSendingOtp(false);
    }
  };

  const handleResend = async () => {
    if (!challenge) return;
    try {
      await apiRequest("auth/send-otp", {
        method: "POST",
        body: { email: challenge.email, purpose: "login" },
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
        body: { email: challenge.email, otp: code, purpose: "login" },
      });
      await checkSession();
      toast.success("Welcome back!");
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
    setView("email");
  };

  return (
    <AuthShell imageSrc="/images/about/about.png">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22 }}
        >
          {view === "email" && (
            <div>
              <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                SHRINGAR GENERAL STORE
              </p>
              <h1 className="mt-2 font-heading text-4xl leading-tight text-[#21130D] sm:text-5xl">
                Welcome Back
              </h1>
              <p className="mt-1 font-heading text-xl italic text-[#C99524] sm:text-2xl">
                Continue your shopping journey
              </p>
              <p className="mt-4 font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
                Enter your email address and we&apos;ll send you a one-time
                verification code (OTP) to help you sign in.
              </p>
              {guestReady && guest && (
                <div className="mt-4 rounded-control border border-[#E5D8C8] bg-[#F5EBDD]/70 p-4 text-xs leading-5 text-[#6B5A4E]">
                  Shopping as{" "}
                  <strong className="text-[#21130D]">{guest.name}</strong>
                  {guest.mobile ? ` (${guest.mobile})` : ""}. Signing in will
                  not merge guest orders into your customer account.
                  <div className="mt-2">
                    <Link
                      href="/account"
                      className="font-semibold text-[#8B681B] underline underline-offset-2"
                    >
                      View guest account and orders
                    </Link>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleEmailSubmit}
                noValidate
                className="mt-7 space-y-5"
              >
                <AuthInput
                  id="login-email"
                  name="email"
                  label="EMAIL ADDRESS"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError("");
                  }}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  error={emailError}
                />
                <button
                  type="submit"
                  disabled={isSendingOtp}
                  aria-busy={isSendingOtp}
                  className="group inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-action bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-65"
                >
                  {isSendingOtp ? "SENDING OTP..." : "SEND OTP"}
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

              <p className="mt-6 font-sans text-xs text-[#6B5A4E]">
                Don&apos;t have an account?{" "}
                <Link
                  href="/signup"
                  onClick={(event) => {
                    // Keep the ?redirect= destination across login <-> sign up.
                    event.preventDefault();
                    router.push(`/signup${window.location.search}`);
                  }}
                  className="font-semibold text-[#C99524] underline decoration-[#D9B76A] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  Create one
                </Link>
              </p>
            </div>
          )}

          {view === "otp" && challenge && (
            <OtpVerification
              email={challenge.email}
              actionLabel="VERIFY & SIGN IN"
              onVerify={handleVerify}
              onResend={handleResend}
              onChangeEmail={handleChangeEmail}
            />
          )}

          {view === "notFound" && (
            <AccountNotFound onTryAnotherEmail={handleChangeEmail} />
          )}
        </motion.div>
      </AnimatePresence>
      {guest && (
        <p className="mt-6 border-t border-[#E5D8C8] pt-4 font-sans text-xs text-[#6B5A4E]">
          Shopping as <strong className="text-[#21130D]">{guest.name}</strong>.{" "}
          <button
            type="button"
            onClick={async () => {
              try {
                await logoutGuest();
                toast.success("Guest shopping details cleared.");
              } catch (logoutError) {
                toast.error(logoutError.message || "Unable to end guest mode.");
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
