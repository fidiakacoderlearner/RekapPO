"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    await authClient.signUp.email({
      email,
      password,
      name,
      callbackURL: "/dashboard"
    }, {
      onError: (ctx) => {
        setError(ctx.error.message || "Gagal mendaftar. Silakan coba lagi.");
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full glass-panel-strong p-7 sm:p-9">
        <Link href="/" className="inline-block text-sm font-bold text-primary mb-5 hover:underline">
          ← RekapPO
        </Link>
        <h1 className="text-3xl font-bold mb-2 text-foreground">Daftar RekapPO</h1>
        <p className="text-muted-foreground mb-8">Mulai kelola PO Anda dengan mudah.</p>
        
        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label htmlFor="register-name" className="block text-sm font-semibold mb-2 text-foreground">Nama Lengkap</label>
            <input
              id="register-name"
              type="text"
              className="glass-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="register-email" className="block text-sm font-semibold mb-2 text-foreground">Email</label>
            <input
              id="register-email"
              type="email"
              className="glass-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="register-password" className="block text-sm font-semibold mb-2 text-foreground">Password</label>
            <input
              id="register-password"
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
          <SubmitButton label="Daftar" />
        </form>
        
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Sudah punya akun? <Link href="/login" className="text-primary font-bold hover:underline">Masuk</Link>
        </p>
      </div>
    </div>
  );
}
