"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { FiArrowRight } from "react-icons/fi";
import AuthInput from "@/components/auth/AuthInput";
import AuthShell from "@/components/auth/AuthShell";
import OtpVerification from "@/components/auth/OtpVerification";
import {
  createMockOtpChallenge,
  findMockUserByEmail,
  isValidEmail,
  normalizeEmail,
  normalizeIndianMobile,
  saveMockUser,
  setAuthenticatedUser,
  verifyMockOtp,
} from "@/lib/auth";

const initialDetails = {
  name: "",
  email: "",
  mobile: "",
};

export default function SignupForm() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState("details");
  const [details, setDetails] = useState(initialDetails);
  const [errors, setErrors] = useState({});
  const [challenge, setChallenge] = useState(null);

  const updateDetail = (field, value) => {
    setDetails((currentDetails) => ({ ...currentDetails, [field]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [field]: "" }));
  };

  const handleContinue = (event) => {
    event.preventDefault();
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

    if (findMockUserByEmail(email)) {
      const duplicateEmailError =
        "An account with this email already exists. Sign in instead.";
      setErrors({ email: duplicateEmailError });
      toast.error(duplicateEmailError);
      return;
    }

    const user = {
      id: `demo-user-${Date.now()}`,
      name,
      email,
      mobile,
    };
    setDetails((currentDetails) => ({ ...currentDetails, name, email, mobile }));
    setErrors({});
    setChallenge(
      createMockOtpChallenge({
        email,
        purpose: "signup",
        user,
      }),
    );
    setStep("otp");
    toast.success("Verification code sent to your email.");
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
      saveMockUser(challenge.user);
      setAuthenticatedUser(challenge.user);
    } catch {
      toast.error("We couldn’t create your account. Please try again.");
      return false;
    }

    toast.success("Account created successfully");
    router.push("/account");
    return true;
  };

  const handleChangeEmail = () => {
    setChallenge(null);
    setStep("details");
  };

  return (
    <AuthShell>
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
                  className="group mt-2 inline-flex min-h-12 w-full items-center justify-between gap-3 bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  CONTINUE
                  <FiArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
              </form>

              <p className="mt-5 font-sans text-xs text-[#6B5A4E]">
                Already have an account?{" "}
                <Link
                  href="/login"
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
    </AuthShell>
  );
}
