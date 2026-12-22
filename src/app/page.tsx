import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { ScrollProgressBar } from "@/components/landing/ScrollProgressBar";
import { ScrollWorkflow } from "@/components/landing/ScrollWorkflow";
import { HorizontalShowcase } from "@/components/landing/HorizontalShowcase";
import { StickyCardStack } from "@/components/landing/StickyCardStack";

const faqs = [
  {
    q: "Apakah saya harus memasang aplikasi di HP atau komputer?",
    a: "Tidak. RekapPO berbasis web, sehingga Anda cukup membuka browser dari laptop atau ponsel, masuk ke akun Anda, lalu tempel chat WhatsApp.",
  },
  {
    q: "Format chat WhatsApp seperti apa yang didukung?",
    a: "Anda bisa menempel chat dari grup maupun pesan personal. Sistem mengenali pola jumlah, nama pelanggan, variasi nama produk, catatan kirim, dan kata kunci pembayaran.",
  },
  {
    q: "Bagaimana jika pelanggan sering salah ketik nama produk?",
    a: "Tambahkan variasi nama tersebut ke halaman Alias Produk (misalnya 'brownis' atau 'brs coklat'). Di sesi PO berikutnya, sistem otomatis mengenalinya dengan lebih akurat.",
  },
  {
    q: "Apakah data sesi PO sebelumnya akan hilang saat membuat PO baru?",
    a: "Tidak. Setiap batch pre-order tersimpan sebagai sesi PO terpisah lengkap dengan tanggal tutup dan tanggal kirim, sehingga mudah dibuka kembali kapan saja.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen relative overflow-x-clip">
      <ScrollProgressBar />

      <main>
        {/* Hero — Full-bleed blurred reference background (50% opacity), zero navbar/sidebar */}
        <section
          id="beranda"
          className="relative isolate overflow-hidden"
        >
          {/* Blurred background image layer */}
          <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <Image
              src="/images/hero-bg.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center opacity-50 blur-md scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#ECFEFA]/40 via-[#ECFEFA]/55 to-[#ECFEFA]" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 pt-24 sm:pt-32 pb-20 sm:pb-28">
            <h1 className="text-5xl sm:text-7xl lg:text-[5.25rem] font-black text-foreground leading-[0.98] tracking-[-0.035em] max-w-5xl mb-8">
              Tempel Chat WhatsApp ke{" "}
              <span className="text-primary">RekapPO</span>, Rekap Selesai Seketika.
            </h1>

            <p className="text-lg sm:text-2xl text-foreground/80 leading-relaxed max-w-2xl mb-12 font-medium">
              Kelola bisnis pre-order tanpa lembur menyalin pesanan. Parse otomatis, susun total produksi, dan kirim tagihan rapi dalam hitungan detik.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-16">
              <Link
                href="/register"
                className="glass-btn-primary px-8 py-4 text-base sm:text-lg rounded-xl"
              >
                Mulai Gratis <ArrowRight size={20} aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="glass-btn-secondary px-7 py-4 text-base sm:text-lg rounded-xl"
              >
                Masuk
              </Link>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-10 border-t border-foreground/20">
              <div>
                <dt className="text-sm text-foreground/75 mb-1 font-medium">Parsing pesanan</dt>
                <dd className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                  Otomatis
                </dd>
              </div>
              <div>
                <dt className="text-sm text-foreground/75 mb-1 font-medium">Rekap produksi</dt>
                <dd className="font-display text-2xl sm:text-3xl font-extrabold text-primary">
                  Real-time
                </dd>
              </div>
              <div>
                <dt className="text-sm text-foreground/75 mb-1 font-medium">Format tagihan</dt>
                <dd className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                  Siap Salin
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Scroll Line Draw Workflow */}
        <ScrollWorkflow />

        {/* Scroll-driven Horizontal Showcase (triggered by vertical scroll) */}
        <HorizontalShowcase />

        {/* Pinned Card Stack — header stays locked on top while cards stack */}
        <StickyCardStack />

        {/* FAQ — Clean hairline editorial accordion, zero cards */}
        <section
          id="faq"
          className="max-w-5xl mx-auto px-6 sm:px-10 py-20 sm:py-28 scroll-mt-8"
        >
          <h2 className="text-4xl sm:text-5xl font-extrabold text-foreground leading-[1.08] mb-12">
            Pertanyaan yang sering diajukan.
          </h2>

          <div className="border-t border-foreground/15 divide-y divide-foreground/15 reveal-on-scroll">
            {faqs.map((item) => (
              <details key={item.q} className="group py-6">
                <summary className="list-none flex items-center justify-between gap-6 cursor-pointer font-display font-bold text-foreground text-xl sm:text-2xl">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="w-6 h-6 text-primary shrink-0 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pt-4 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA — Clean typographic close, zero boxed card */}
        <section className="max-w-6xl mx-auto px-6 sm:px-10 py-20 sm:py-28 reveal-on-scroll">
          <div className="border-t-2 border-foreground/15 pt-14 sm:pt-20 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-2xl">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground leading-[1.02] mb-5">
                Siap rekap PO tanpa lembur?
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                Buat akun gratis, masukkan katalog produk pertama Anda, dan mulai impor chat WhatsApp dalam hitungan menit.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 shrink-0">
              <Link href="/register" className="glass-btn-accent px-8 py-4 text-base sm:text-lg rounded-xl">
                Daftar Sekarang <ArrowRight size={20} aria-hidden="true" />
              </Link>
              <Link href="/login" className="glass-btn-secondary px-7 py-4 text-base sm:text-lg rounded-xl">
                Masuk
              </Link>
            </div>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="max-w-6xl mx-auto px-6 sm:px-10 py-10 border-t border-foreground/12 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>
            <strong className="font-display font-bold text-foreground">RekapPO</strong> — Kelola pesanan WhatsApp instan.
          </p>
          <div className="flex items-center gap-6 font-medium">
            <Link href="/login" className="hover:text-primary transition-colors">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-primary transition-colors">
              Daftar
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
