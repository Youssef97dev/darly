"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, setAuthToken, setAuthUser } from "../../lib/api";
import DarlyLogo from "../../components/DarlyLogo";
import { Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });

      setAuthToken(data.token);
      if (data.user) setAuthUser(data.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail("demo@darly.com");
    setPassword("password123");
    setError("");
    setLoading(true);

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: { email: "demo@darly.com", password: "password123" },
      });

      setAuthToken(data.token);
      if (data.user) setAuthUser(data.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50/70">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-8 shadow-card space-y-6">
        <div>
          <Link
            href="/"
            className="text-[11px] uppercase tracking-wider font-bold text-slate-400 hover:text-slate-600 mb-4 block"
          >
            &larr; Back to Darly
          </Link>
          <div className="flex items-center gap-2 mb-2">
            <DarlyLogo />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sign in to Darly OS
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage properties, inventory, calendar and bookings
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-800 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              placeholder="manager@example.com"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.01] disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Sign In to Workspace"}
          </button>
        </form>

        <div className="pt-2">
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full bg-slate-50 border border-slate-200 text-slate-800 py-3 text-xs font-semibold rounded-xl hover:bg-slate-100 shadow-xs transition-colors flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />
            <span>1-Click Demo Login (demo@darly.com)</span>
          </button>
        </div>

        <div className="text-center text-xs text-slate-500">
          Need a manager account?{" "}
          <Link
            href="/register"
            className="text-slate-900 font-semibold underline underline-offset-2"
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
