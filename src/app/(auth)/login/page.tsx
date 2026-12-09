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
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-border">
        <h1 className="text-3xl font-bold mb-2">Masuk ke RekapPO</h1>
        <p className="text-muted-foreground mb-8">Selamat datang kembali, Penjual!</p>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold mb-2">Email</label>
            <input 
              type="email" 
              className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2">Password</label>
            <input 
              type="password" 
              className="w-full p-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-destructive text-sm font-medium">{error}</p>}
          <SubmitButton label="Masuk" />
        </form>
        
        <p className="mt-8 text-center text-sm">
          Belum punya akun? <Link href="/register" className="text-primary font-bold hover:underline">Daftar sekarang</Link>
        </p>
      </div>
    </div>
  );
}
