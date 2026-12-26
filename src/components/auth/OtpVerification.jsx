"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FiArrowLeft, FiArrowRight, FiMail } from "react-icons/fi";

const OTP_LENGTH = 6;
const RESEND_DELAY = 42;

function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function OtpVerification({
  email,
  actionLabel,
  onVerify,
  onResend,
  onChangeEmail,
  heading = "Verify Your Email",
  description = "Enter the 6-digit code sent to your email address.",
  contactLabel = "EMAIL",
}) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [secondsLeft, setSecondsLeft] = useState(RESEND_DELAY);
  const [hasError, setHasError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (secondsLeft === 0) return undefined;

    const timer = window.setTimeout(
      () => setSecondsLeft((seconds) => Math.max(0, seconds - 1)),
      1000,
    );

    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const updateDigits = (startIndex, value) => {
    const incomingDigits = value.replace(/\D/g, "").slice(0, OTP_LENGTH - startIndex);
    if (!incomingDigits) return;

    setDigits((currentDigits) => {
      const nextDigits = [...currentDigits];
      incomingDigits.split("").forEach((digit, offset) => {
        nextDigits[startIndex + offset] = digit;
      });
      return nextDigits;
    });
    setHasError(false);
    inputRefs.current[Math.min(startIndex + incomingDigits.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isVerifying) return;
    const code = digits.join("");

    if (!/^\d{6}$/.test(code)) {
      setHasError(true);
      toast.error("Enter the complete 6-digit verification code.");
      return;
    }

    setIsVerifying(true);
    try {
      const isVerified = await onVerify(code);
      setHasError(!isVerified);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (isResending) return;
    setIsResending(true);
    try {
      const sent = await onResend();
      if (sent === false) return;
      setDigits(Array(OTP_LENGTH).fill(""));
      setHasError(false);
      setSecondsLeft(RESEND_DELAY);
      inputRefs.current[0]?.focus();
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onChangeEmail}
        className="mb-6 inline-flex min-h-10 items-center gap-2 font-sans text-xs font-semibold text-[#6B5A4E] transition-colors hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
      >
        <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back
      </button>

      <div       className="mb-5 flex h-11 w-11 items-center justify-center rounded-control border border-[#D9B76A] bg-[#F5EBDD] text-[#C99524]">
        <FiMail aria-hidden="true" className="h-5 w-5" />
      </div>
      <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
        SHRINGAR GENERAL STORE
      </p>
      <h1 className="mt-2 font-heading text-3xl leading-tight text-[#21130D] sm:text-4xl">
        {heading}
      </h1>
      <p className="mt-2 font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
        {description}
      </p>

      <div className="mt-5 flex min-w-0 items-center gap-2 border-y border-[#E5D8C8] py-3">
        <FiMail
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[#C99524]"
        />
        <p className="min-w-0 break-all font-sans text-xs font-semibold text-[#21130D]">
          {email}
        </p>
        <span className="ml-auto shrink-0 font-sans text-[8px] font-bold tracking-[0.14em] text-[#9A8B7E]">
          {contactLabel}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="mt-6">
          <legend className="mb-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#6B5A4E]">
            VERIFICATION CODE
          </legend>
          <div className="grid max-w-sm grid-cols-6 gap-2 sm:gap-3">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                aria-label={`OTP digit ${index + 1} of ${OTP_LENGTH}`}
                aria-invalid={hasError}
                aria-describedby={hasError ? "otp-error" : "otp-hint"}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, "");
                  if (value) {
                    updateDigits(index, value);
                  } else {
                    setDigits((currentDigits) =>
                      currentDigits.map((currentDigit, currentIndex) =>
                        currentIndex === index ? "" : currentDigit,
                      ),
                    );
                    setHasError(false);
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Backspace") {
                    event.preventDefault();
                    setDigits((currentDigits) =>
                      currentDigits.map((currentDigit, currentIndex) => {
                        if (currentIndex === index && currentDigit) return "";
                        if (index > 0 && currentIndex === index - 1) return "";
                        return currentDigit;
                      }),
                    );
                    if (!digit && index > 0) inputRefs.current[index - 1]?.focus();
                    setHasError(false);
                  } else if (event.key === "ArrowLeft" && index > 0) {
                    event.preventDefault();
                    inputRefs.current[index - 1]?.focus();
                  } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
                    event.preventDefault();
                    inputRefs.current[index + 1]?.focus();
                  }
                }}
                onPaste={(event) => {
                  const pastedCode = event.clipboardData
                    .getData("text")
                    .replace(/\D/g, "");
                  if (!pastedCode) return;
                  event.preventDefault();
                  setDigits(
                    Array.from({ length: OTP_LENGTH }, (_, digitIndex) =>
                      pastedCode[digitIndex] || "",
                    ),
                  );
                  setHasError(false);
                  inputRefs.current[
                    Math.min(pastedCode.length, OTP_LENGTH - 1)
                  ]?.focus();
                }}
                className={`h-12 min-w-0 w-full rounded-control border bg-white text-center font-heading text-xl text-[#21130D] outline-none transition-colors focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30 sm:h-14 sm:text-2xl ${
                  hasError ? "border-[#A65346]" : "border-[#E5D8C8]"
                }`}
              />
            ))}
          </div>
          {hasError ? (
            <p
              id="otp-error"
              role="alert"
              className="mt-2 font-sans text-[11px] leading-5 text-[#A65346]"
            >
              Enter a complete code and check that it is correct.
            </p>
          ) : (
            <p
              id="otp-hint"
              className="mt-2 font-sans text-[10px] leading-5 text-[#9A8B7E]"
            >
              The verification code is valid for 10 minutes.
            </p>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={isVerifying}
          aria-busy={isVerifying}
          className="group mt-6 inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-action bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.17em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-65"
        >
          {isVerifying ? "VERIFYING..." : actionLabel}
          <FiArrowRight
            aria-hidden="true"
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
          />
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 font-sans text-xs">
        <p className="text-[#6B5A4E]" aria-live="polite">
          {secondsLeft > 0 ? (
            <>
              Resend OTP in{" "}
              <span className="font-semibold tabular-nums text-[#21130D]">
                {formatCountdown(secondsLeft)}
              </span>
            </>
          ) : (
            "Didn’t receive the code?"
          )}
        </p>
        <button
          type="button"
          onClick={handleResend}
          disabled={secondsLeft > 0 || isResending}
          className="min-h-10 font-semibold text-[#C99524] underline decoration-[#D9B76A] underline-offset-4 transition-colors hover:text-[#21130D] disabled:cursor-not-allowed disabled:text-[#9A8B7E] disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
        >
          {isResending ? "Sending..." : "Resend OTP"}
        </button>
      </div>

      <button
        type="button"
        onClick={onChangeEmail}
        className="mt-3 min-h-10 font-sans text-xs font-semibold text-[#6B5A4E] transition-colors hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
      >
        Change email
      </button>
    </div>
  );
}
