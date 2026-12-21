"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { 
  User, 
  Mail, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff
} from "lucide-react";
import api from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState<"form" | "verify">("form");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    const cleanUsername = username.trim();
    const cleanPassword = password.trim();
    const cleanConfirmPassword = confirmPassword.trim();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address (e.g. name@domain.com).");
      return;
    }

    if (!cleanUsername) {
      setError("Please enter a username.");
      return;
    }

    if (!cleanPassword) {
      setError("Please enter a password.");
      return;
    }

    if (cleanPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (cleanPassword !== cleanConfirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setIsLoading(true);

    try {
      // Check if email is already registered
      const checkResponse = await api.post("/auth/check-email", {
        email: cleanEmail,
      });

      if (checkResponse.data?.registered === true) {
        setError("Email is already registered. Please use a different email or log in.");
        setIsLoading(false);
        return;
      }

      // Send verification code
      const sendResponse = await api.post("/auth/send-verification-code", {
        email: cleanEmail,
      });

      if (sendResponse.data?.sent) {
        setStep("verify");
        setSuccess("A verification code has been sent to your email address.");
      } else {
        setError("Failed to send verification code. Please try again.");
      }
    } catch (err: any) {
      if (err?.response?.data?.registered === true || err?.response?.status === 409) {
        setError("Email is already registered. Please use a different email or log in.");
      } else {
        setError(err?.message || "Failed to send verification code. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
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
      const response = await api.post("/auth/register", {
        email: email.trim(),
        username: username.trim(),
        password: password.trim(),
        code: cleanCode,
      });

      if (response.data?.registered) {
        setSuccess("Account created successfully! Redirecting to login...");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      } else {
        setError(response.data?.message || "Registration failed. Please try again.");
      }
    } catch (err: any) {
      if (err?.response?.data?.registered === true || err?.response?.status === 409) {
        setError("Email is already registered. Please use a different email or log in.");
      } else {
        setError(err?.response?.data?.message || "Registration failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join TradeOxx AI and start your investment journey"
    >
      <form onSubmit={step === "form" ? handleSendCode : handleVerifyAndRegister} className="space-y-4">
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

        {step === "form" ? (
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

            {/* Username section */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-brand-textSecondary uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-textMuted">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#0A1024]/80 border border-white/10 rounded-xl text-white placeholder-brand-textMuted/60 text-sm focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-all"
                />
              </div>
            </div>

            {/* Password section */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-brand-textSecondary uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-textMuted">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-11 py-3 bg-[#0A1024]/80 border border-white/10 rounded-xl text-white placeholder-brand-textMuted/60 text-sm focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-brand-textMuted hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Confirm Password section */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-brand-textSecondary uppercase tracking-wider">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-textMuted">
                  <Lock size={18} />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-11 py-3 bg-[#0A1024]/80 border border-white/10 rounded-xl text-white placeholder-brand-textMuted/60 text-sm focus:outline-none focus:border-brand-cyan focus:ring-1 focus:ring-brand-cyan transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-brand-textMuted hover:text-white transition-colors"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Send Verification Code button */}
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

            {/* Verify & Register button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan shadow-lg shadow-brand-blue/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-6 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Verify & Register</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </>
        )}

        {/* Links */}
        <div className="pt-4 border-t border-white/5 text-center flex flex-col gap-3">
          <p className="text-xs text-brand-textMuted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-brand-cyan font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 text-xs text-brand-textSecondary hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to website</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
