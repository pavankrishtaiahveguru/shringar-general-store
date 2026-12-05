"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FiArrowRight } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/apiClient";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionInFlight = useRef(false);

  const submit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current) return;

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      toast.error("Enter your email and password.");
      return;
    }

    submissionInFlight.current = true;
    setIsSubmitting(true);
    try {
      await apiRequest("admin/auth/login", {
        method: "POST",
        body: { email: normalizedEmail, password },
      });
      toast.success("Admin login successful.");
      router.replace("/admin");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Invalid email or password.");
      } else if (error instanceof ApiError && error.status === 403) {
        toast.error("Your admin account is inactive.");
      } else if (error instanceof ApiError && error.status === 429) {
        toast.error("Too many login attempts. Please try again later.");
      } else if (error instanceof ApiError && error.status === 400) {
        toast.error("Please enter a valid email and password.");
      } else {
        toast.error("Unable to sign in right now. Please try again.");
      }
    } finally {
      submissionInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-md border border-[#E5D8C8] bg-[#FCF8F2] p-6 shadow-xl sm:p-8">
        <div className="mb-5 flex h-14 w-14 items-center justify-center border border-[#E5D8C8] bg-[#F5EBDD] p-1.5">
          <Image
            src="/logo/sgs-logo.png"
            alt="Shringar General Store"
            width={56}
            height={56}
            priority
            className="h-full w-full object-contain"
          />
        </div>
        <p className="text-[9px] font-bold tracking-[0.24em] text-[#C99524]">SHRINGAR GENERAL STORE</p>
        <h1 className="mt-2 font-heading text-4xl text-[#21130D]">Admin Sign In</h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5A4E]">Sign in to manage your store.</p>
        <label className="mt-6 block">
          <span className="mb-2 block text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">EMAIL</span>
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email" className="min-h-11 w-full border border-[#E5D8C8] px-3 text-sm outline-none focus:border-[#C99524]" />
        </label>
        <label className="mt-4 block">
          <span className="mb-2 block text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">PASSWORD</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="min-h-11 w-full border border-[#E5D8C8] px-3 text-sm outline-none focus:border-[#C99524]" />
        </label>
        <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="mt-6 flex min-h-12 w-full items-center justify-between bg-[#21130D] px-4 text-[10px] font-bold tracking-[0.16em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-60">
          {isSubmitting ? "SIGNING IN..." : "CONTINUE"}
          {!isSubmitting && <FiArrowRight />}
        </button>
      </form>
    </div>
  );
}
