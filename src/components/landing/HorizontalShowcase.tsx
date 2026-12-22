"use client";

import { useEffect, useRef } from "react";

const showcaseItems = [
  {
    number: "01",
    title: "Parser Chat Pintar",
    description:
      "Membaca pesan grup maupun chat personal — mengenali jumlah seperti '2 box', 'x3', hingga variasi gaya tulis pelanggan tanpa template kaku.",
  },
  {
    number: "02",
    title: "Alias Produk Adaptif",
    description:
      "Simpan variasi nama seperti 'brownis' atau 'brs coklat' agar pesanan dengan salah ketik tetap terhubung ke katalog utama Anda.",
  },
  {
    number: "03",
    title: "Rekap Produksi Otomatis",
    description:
      "Seluruh item dijumlahkan per varian seketika, sehingga tim dapur tahu persis berapa yang harus dibuat sebelum batas waktu tutup PO.",
  },
  {
    number: "04",
    title: "Status Pembayaran Jelas",
    description:
      "Tandai setiap pesanan sebagai Belum, DP, atau Lunas. Pantau arus kas masuk tanpa perlu bolak-balik mencari bukti transfer di chat.",
  },
  {
    number: "05",
    title: "Teks Tagihan Siap Salin",
    description:
      "Susunan rincian pesanan dan nominal total otomatis siap disalin lalu dikirim balik ke pelanggan lewat WhatsApp dalam sekali klik.",
  },
  {
    number: "06",
    title: "Arsip Multi Sesi PO",
    description:
      "Pisahkan setiap periode pre-order berdasarkan tanggal tutup dan jadwal kirim. Semua riwayat tetap tertata dan mudah dicari kapan saja.",
  },
];

export function HorizontalShowcase() {
  const containerRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");

    let rafId = 0;

    const update = () => {
      if (!mqDesktop.matches || !mqMotion.matches) {
        track.style.transform = "";
        if (barRef.current) barRef.current.style.transform = "scaleX(0)";
        return;
      }

      const rect = container.getBoundingClientRect();
      const scrollable = container.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const maxTranslate = Math.max(0, track.scrollWidth - window.innerWidth + 96);

      track.style.transform = `translate3d(${-progress * maxTranslate}px, 0, 0)`;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    mqDesktop.addEventListener("change", onScroll);
    mqMotion.addEventListener("change", onScroll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      mqDesktop.removeEventListener("change", onScroll);
      mqMotion.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <section
      id="sorotan"
      ref={containerRef}
      className="relative md:h-[270vh] py-20 md:py-0 scroll-mt-8"
    >
      <div className="md:sticky md:top-0 md:h-screen md:overflow-hidden flex flex-col justify-center">
        <div className="max-w-6xl w-full mx-auto px-6 sm:px-10 mb-10 md:mb-14">
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground leading-[1.06] mb-4 max-w-3xl">
            Satu alur kerja untuk semua kebutuhan PO Anda.
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-xl">
            Terus scroll ke bawah untuk menyusuri kemampuan inti RekapPO secara horizontal.
          </p>
        </div>

        {/* Editorial horizontal strip — NO cards, just bold typography and hairline dividers */}
        <div className="w-full overflow-x-auto md:overflow-visible px-6 sm:px-10 md:pl-[max(2.5rem,calc((100vw-72rem)/2+2.5rem))]">
          <div
            ref={trackRef}
            className="flex flex-col md:flex-row gap-12 md:gap-20 md:w-max will-change-transform"
          >
            {showcaseItems.map((item) => (
              <div
                key={item.number}
                className="w-full md:w-[25rem] lg:w-[28rem] shrink-0 pt-6 border-t-2 border-foreground/20"
              >
                <p className="font-display text-6xl lg:text-7xl font-black text-primary leading-none mb-5">
                  {item.number}
                </p>
                <h3 className="text-2xl lg:text-3xl font-extrabold text-foreground mb-4 leading-tight">
                  {item.title}
                </h3>
                <p className="text-base lg:text-lg text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Minimal progress rule for desktop horizontal scroll */}
        <div className="hidden md:block max-w-6xl w-full mx-auto px-6 sm:px-10 mt-14">
          <div className="h-[2px] w-full bg-foreground/12 overflow-hidden">
            <div
              ref={barRef}
              className="h-full w-full bg-primary origin-left"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
