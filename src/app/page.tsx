import { ArrowRight, CheckCircle, Zap, Shield } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="fixed w-full bg-white/80 backdrop-blur-md border-b border-border z-50">
        <nav className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-2xl font-bold text-primary">RekapPO</div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="font-semibold text-foreground hover:text-primary">Masuk</Link>
            <Link href="/register" className="bg-accent text-white px-6 py-2 rounded-lg font-semibold hover:bg-accent/90">Daftar</Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 container mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-6xl font-bold mb-8 leading-tight">
            Tempel Chat WhatsApp, <br />
            <span className="text-primary">Dapatkan Rekap Instan.</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-12">
            Kelola bisnis pre-order Anda tanpa ribet. Parse pesanan otomatis, buat tagihan, dan pantau produksi dalam hitungan detik.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/register" className="bg-primary text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-primary/90 flex items-center gap-2">
              Mulai Sekarang <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-12">
            <Feature 
              icon={<Zap className="text-primary" />}
              title="Parsing Otomatis"
              description="Tempel chat grup atau personal, sistem otomatis mengenali pesanan dan produk."
            />
            <Feature 
              icon={<CheckCircle className="text-primary" />}
              title="Rekap Produksi"
              description="Hasilkan total produksi harian tanpa perlu hitung manual."
            />
            <Feature 
              icon={<Shield className="text-primary" />}
              title="Tagihan Rapi"
              description="Status bayar jelas, kirim teks tagihan siap salin untuk pelanggan."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function Feature({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-8 bg-background rounded-2xl border border-border">
      <div className="mb-4">{icon}</div>
      <h3 className="text-xl font-bold mb-2 text-foreground">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
