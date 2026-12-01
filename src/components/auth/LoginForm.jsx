"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { FiArrowRight } from "react-icons/fi";
import AccountNotFound from "@/components/auth/AccountNotFound";
import AuthInput from "@/components/auth/AuthInput";
import AuthShell from "@/components/auth/AuthShell";
import OtpVerification from "@/components/auth/OtpVerification";
import {
  createMockOtpChallenge,
  findMockUserByEmail,
  isValidEmail,
  normalizeEmail,
  setAuthenticatedUser,
  verifyMockOtp,
} from "@/lib/auth";

export default function LoginForm() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [view, setView] = useState("email");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [challenge, setChallenge] = useState(null);

  const handleEmailSubmit = (event) => {
    event.preventDefault();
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

    const user = findMockUserByEmail(normalizedEmail);
    if (!user) {
      setEmail(normalizedEmail);
      setEmailError("");
      setView("notFound");
      toast.error("Email not found", {
        description: "Create an account to continue shopping.",
      });
      return;
    }

    setEmail(normalizedEmail);
    setEmailError("");
    setChallenge(
      createMockOtpChallenge({
        email: normalizedEmail,
        purpose: "login",
        user,
      }),
    );
    setView("otp");
    toast.info("Verification code sent to your email.");
  };

  const handleResend = () => {
    if (!challenge) return;

    setChallenge(
      createMockOtpChallenge({
        email: challenge.email,
        purpose: challenge.purpose,
        user: challenge.user,
      }),
    );
    toast.success("A new verification code was sent to your email.");
  };

  const handleVerify = (code) => {
    if (!verifyMockOtp(challenge, code)) {
      toast.error("Invalid verification code. Please try again.");
      return false;
    }

    try {
      setAuthenticatedUser(challenge.user);
    } catch {
      toast.error("We couldn’t complete sign in. Please try again.");
      return false;
    }

    toast.success("Welcome back!");
    router.push("/account");
    return true;
  };

  const handleChangeEmail = () => {
    setChallenge(null);
    setView("email");
  };

  return (
    <AuthShell>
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
                  className="group inline-flex min-h-12 w-full items-center justify-between gap-3 bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  SEND OTP
                  <FiArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
              </form>

              <p className="mt-6 font-sans text-xs text-[#6B5A4E]">
                Don&apos;t have an account?{" "}
                <Link
                  href="/signup"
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
    </AuthShell>
  );
}
