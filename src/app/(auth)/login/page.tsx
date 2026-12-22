"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    await authClient.signIn.email({
      email,
      password,
      callbackURL: "/dashboard"
    }, {
      onError: (ctx) => {
        setError(ctx.error.message || "Email atau password salah.");
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full glass-panel-strong p-7 sm:p-9">
        <Link href="/" className="inline-block text-sm font-bold text-primary mb-5 hover:underline">
          ← RekapPO
        </Link>
        <h1 className="text-3xl font-bold mb-2 text-foreground">Masuk ke RekapPO</h1>
        <p className="text-muted-foreground mb-8">Selamat datang kembali, Penjual!</p>
        
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold mb-2 text-foreground">Email</label>
            <input
              id="login-email"
              type="email"
              className="glass-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold mb-2 text-foreground">Password</label>
            <input
              id="login-password"
              type="password"
              className="glass-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm font-medium bg-red-50/85 border border-red-200/80 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <SubmitButton label="Masuk" />
        </form>
        
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Belum punya akun? <Link href="/register" className="text-primary font-bold hover:underline">Daftar sekarang</Link>
        </p>
      </div>
    </div>
  );
}
