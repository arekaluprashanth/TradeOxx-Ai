"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Mail, Lock, AlertCircle, CheckCircle2, Loader2, ArrowLeft, ArrowRight } from "lucide-react";
import api from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<"email" | "verify">("email");
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address (e.g. name@domain.com).");
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.post("/auth/forgot-password", {
        email: cleanEmail,
      });

      if (response.data?.userRegistered !== false) {
        setStep("verify");
        setSuccess("A verification code has been sent to your email address.");
      } else {
        setError("Email is not registered. Please register first.");
      }
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.data?.userRegistered === false) {
        setError("Email is not registered. Please register first.");
      } else {
        setError(err?.message || "Failed to send verification code. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanCode = verificationCode.trim();

    if (!cleanCode) {
      setError("Please enter the verification code.");
      return;
    }

    setIsLoading(true);

    try {
      await api.post("/auth/verify-reset-code", {
        email,
        code: cleanCode,
      });

      setSuccess("Verification code verified successfully. Redirecting to reset password...");
      setTimeout(() => {
        router.push("/reset-password");
      }, 1200);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid or expired verification code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email to receive a verification code"
    >
      <form onSubmit={step === "email" ? handleSendCode : handleVerifyCode} className="space-y-4">
        {/* Error notification */}
        {error && (
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in">
            <AlertCircle size={18} className="shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Success notification */}
        {success && (
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm animate-in fade-in">
            <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {step === "email" ? (
          <>
            {/* Email ID section */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-brand-textSecondary uppercase tracking-wider">
                Email ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-textMuted">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#0A1024]/80 border border-white/10 rounded-xl text-white placeholder-brand-textMuted/60 text-sm focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-all"
                />
              </div>
            </div>

            {/* Send Code button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan shadow-lg shadow-brand-blue/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-6 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Sending Code...</span>
                </>
              ) : (
                <>
                  <span>Send Verification Code</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </>
        ) : (
          <>
            {/* Verification Code section */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-brand-textSecondary uppercase tracking-wider">
                Verification Code
              </label>
              <p className="text-xs text-brand-textMuted">
                A code has been sent to <span className="text-brand-cyan font-medium">{email}</span>
              </p>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-textMuted">
                  <Lock size={18} />
                </div>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="••••••"
                  autoComplete="one-time-code"
                  required
                  maxLength="6"
                  className="w-full pl-10 pr-4 py-3 bg-[#0A1024]/80 border border-white/10 rounded-xl text-white placeholder-brand-textMuted/60 text-sm focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-all"
                />
              </div>
            </div>

            {/* Verify button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan shadow-lg shadow-brand-blue/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-6 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify Code</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </>
        )}

        {/* Links */}
        <div className="pt-4 border-t border-white/5 text-center flex flex-col gap-3">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-1.5 text-xs text-brand-textSecondary hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to login</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
