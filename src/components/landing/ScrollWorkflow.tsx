"use client";

import { useEffect, useRef } from "react";

const steps = [
  {
    number: "01",
    title: "Buat Sesi PO & Katalog",
    description:
      "Siapkan daftar produk beserta harga dan satuan. Tambahkan sesi PO lengkap dengan tanggal tutup dan jadwal kirim agar tiap batch rapi terpisah.",
    side: "left" as const,
  },
  {
    number: "02",
    title: "Tempel Chat WhatsApp",
    description:
      "Salin chat grup maupun chat personal dari pelanggan, lalu tempel langsung ke halaman impor tanpa perlu merapikan format secara manual.",
    side: "right" as const,
  },
  {
    number: "03",
    title: "Verifikasi & Kelola Alias",
    description:
      "Tinjau kecocokan nama produk hasil parsing dan simpan alias untuk singkatan atau salah ketik agar batch berikutnya makin presisi.",
    side: "left" as const,
  },
  {
    number: "04",
    title: "Rekap Produksi & Tagihan",
    description:
      "Lihat total produksi per produk, tandai status pembayaran, dan siapkan teks tagihan siap salin untuk langsung dikirim ke pelanggan.",
    side: "right" as const,
  },
];

export function ScrollWorkflow() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const mobileLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const nativeSupported =
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    const prefersMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

    if (nativeSupported || !prefersMotion) return;

    const update = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height + vh * 0.25;
      const current = vh * 0.72 - rect.top;
      const progress = Math.min(1, Math.max(0, current / total));

      if (pathRef.current) {
        pathRef.current.style.setProperty("--line-offset", String(1 - progress));
      }
      if (mobileLineRef.current) {
        mobileLineRef.current.style.transform = `scaleY(${progress})`;
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      id="alur-kerja"
      ref={sectionRef}
      className="workflow-timeline-scope max-w-6xl mx-auto px-6 sm:px-10 py-24 sm:py-32 scroll-mt-8"
    >
      <header className="max-w-3xl mb-16 sm:mb-24">
        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground leading-[1.06] mb-5">
          Empat langkah dari chat berantakan ke rekap rapi.
        </h2>
        <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-2xl">
          Garis alur bergerak mengikuti scroll Anda untuk memetakan proses pre-order dari persiapan katalog sampai tagihan terkirim.
        </p>
      </header>

      <div className="relative">
        {/* Desktop winding SVG line draw */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 1000"
          preserveAspectRatio="none"
          className="hidden md:block absolute left-1/2 -translate-x-1/2 top-4 bottom-4 w-32 h-[calc(100%-2rem)] pointer-events-none"
        >
          <defs>
            <linearGradient id="rekappo-flow-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="55%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          <path
            d="M 100 0 C 165 130, 35 260, 100 360 C 165 460, 35 610, 100 710 C 165 810, 55 910, 100 1000"
            fill="none"
            stroke="rgba(15, 118, 110, 0.16)"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={pathRef}
            d="M 100 0 C 165 130, 35 260, 100 360 C 165 460, 35 610, 100 710 C 165 810, 55 910, 100 1000"
            fill="none"
            stroke="url(#rekappo-flow-grad)"
            strokeWidth="4.5"
            strokeLinecap="round"
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            className="draw-line-path draw-line-native"
          />
        </svg>

        {/* Mobile vertical line draw */}
        <div aria-hidden="true" className="md:hidden absolute left-3 top-2 bottom-2 w-[3px] rounded-full bg-primary/15 overflow-hidden">
          <div
            ref={mobileLineRef}
            className="w-full h-full bg-gradient-to-b from-primary via-secondary to-accent origin-top"
          />
        </div>

        <ol className="space-y-14 md:space-y-24">
          {steps.map(({ number, title, description, side }) => (
            <li
              key={number}
              className="relative pl-12 md:pl-0 md:grid md:grid-cols-2 md:gap-24 items-start reveal-on-scroll"
            >
              {/* Mobile node dot */}
              <span
                aria-hidden="true"
                className="md:hidden absolute left-[5px] top-3 w-3.5 h-3.5 rounded-full bg-primary ring-4 ring-background"
              />

              {/* Desktop center node */}
              <span
                aria-hidden="true"
                className="hidden md:block absolute left-1/2 top-4 -translate-x-1/2 w-4 h-4 rounded-full bg-primary ring-[6px] ring-background z-10"
              />

              <div
                className={`${
                  side === "right"
                    ? "md:col-start-2 md:text-left"
                    : "md:col-start-1 md:text-right"
                }`}
              >
                <p className="font-display text-5xl sm:text-6xl font-black text-primary/25 leading-none mb-2">
                  {number}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 leading-tight">
                  {title}
                </h3>
                <p
                  className={`text-base sm:text-lg text-muted-foreground leading-relaxed max-w-md ${
                    side === "left" ? "md:ml-auto" : ""
                  }`}
                >
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
