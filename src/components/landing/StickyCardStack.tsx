"use client";

import { useEffect, useRef } from "react";

const stackedBenefits = [
  {
    index: "01",
    title: "Rekap ratusan baris chat dalam hitungan detik",
    description:
      "Menyalin satu per satu pesanan dari grup WhatsApp ke spreadsheet biasanya memakan waktu 1–2 jam per batch. RekapPO mengubah teks mentah menjadi daftar terstruktur seketika.",
    stat: "10×",
    statLabel: "lebih cepat dari rekap manual",
    surface: "bg-white text-foreground border-slate-200",
    mutedText: "text-slate-600",
    statColor: "text-primary",
  },
  {
    index: "02",
    title: "Kurangi risiko salah hitung & pesanan terlewat",
    description:
      "Sistem otomatis mencocokkan nama produk dengan katalog serta alias, menandai keyakinan hasil parsing, dan menjumlahkan total produksi agar tidak ada item yang kurang dimasak.",
    stat: "3 level",
    statLabel: "indikator keyakinan matching",
    surface: "bg-[#E6FAF6] text-[#0F3D3A] border-[#99E6D8]",
    mutedText: "text-[#2B5B57]",
    statColor: "text-[#0F766E]",
  },
  {
    index: "03",
    title: "Pantau siapa yang belum bayar, DP, atau lunas",
    description:
      "Setiap pesanan memiliki status pembayaran yang jelas dengan ikon dan label kontras tinggi, lengkap dengan ringkasan total omzet sesi PO sehingga arus kas tetap terkendali.",
    stat: "100%",
    statLabel: "status bayar terlihat sekilas",
    surface: "bg-[#FFF3E8] text-[#431407] border-[#FCD3B1]",
    mutedText: "text-[#7C2D12]",
    statColor: "text-[#C2410C]",
  },
  {
    index: "04",
    title: "Cocok untuk kuliner, bakery, catering, & jastip",
    description:
      "Kelola banyak sesi PO berbeda—dari batch mingguan hingga edisi musiman seperti Lebaran—langsung dari browser laptop maupun ponsel tanpa instalasi tambahan.",
    stat: "0 install",
    statLabel: "cukup buka dari browser",
    surface: "bg-[#11423F] text-white border-[#0B2E2C]",
    mutedText: "text-teal-100",
    statColor: "text-[#5EEAD4]",
  },
];

export function StickyCardStack() {
  const containerRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const count = stackedBenefits.length;

    let rafId = 0;

    const update = () => {
      if (!mqDesktop.matches || !mqMotion.matches) {
        cardRefs.current.forEach((el) => {
          if (!el) return;
          el.style.transform = "";
          el.style.opacity = "";
        });
        return;
      }

      const rect = container.getBoundingClientRect();
      const scrollable = container.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const globalProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const segments = count - 1;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;

        if (idx === 0) {
          // Base card settles slightly back as subsequent cards arrive
          const bury = Math.min(1, globalProgress * segments);
          const scale = 1 - bury * 0.04;
          const y = -bury * 10;
          el.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
          el.style.opacity = "1";
          return;
        }

        const start = (idx - 1) / segments;
        const end = idx / segments;
        const local = Math.min(1, Math.max(0, (globalProgress - start) / (end - start)));
        // Smooth ease-out cubic so card lands crisply over the previous card
        const eased = 1 - Math.pow(1 - local, 3);

        // Slide up from below to stack cleanly on top of previous card
        const slideOffset = (1 - eased) * 115; // vh-like percentage of stage
        const stackStep = idx * 14; // small offset so top edge stacks visibly
        const afterProgress = Math.min(
          1,
          Math.max(0, (globalProgress - end) / Math.max(0.001, 1 - end))
        );
        const settleScale = 1 - afterProgress * 0.03 * (count - 1 - idx) * 0.5;

        el.style.transform = `translate3d(0, calc(${slideOffset}% + ${stackStep}px), 0) scale(${settleScale})`;
        el.style.opacity = local > 0 ? "1" : "0";
      });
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
      id="manfaat"
      ref={containerRef}
      className="relative md:h-[310vh] py-20 md:py-0 scroll-mt-0"
    >
      {/* Entire header + card stage stays pinned at top while vertical scroll advances the deck */}
      <div className="md:sticky md:top-0 md:h-screen md:overflow-hidden flex flex-col justify-center">
        <div className="max-w-6xl w-full mx-auto px-6 sm:px-10">
          <header className="max-w-3xl mb-10 md:mb-12">
            <h2 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-foreground leading-[1.05] mb-4">
              Mengapa penjual pre-order beralih ke RekapPO.
            </h2>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              Scroll untuk menumpuk setiap kartu keunggulan tepat di bawah judul ini.
            </p>
          </header>

          {/* Card Stack Stage */}
          <div className="space-y-6 md:space-y-0 md:relative md:h-[22rem] lg:h-[23rem]">
            {stackedBenefits.map((item, idx) => (
              <article
                key={item.index}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{ zIndex: idx + 1 }}
                className={`md:absolute md:inset-x-0 md:top-0 rounded-3xl border shadow-[0_20px_50px_rgba(15,23,42,0.14)] md:will-change-transform ${item.surface}`}
              >
                <div className="p-7 sm:p-10 lg:p-12 grid sm:grid-cols-[1fr_auto] gap-6 sm:gap-10 items-center min-h-[16rem] md:min-h-[19rem]">
                  <div>
                    <p className={`font-display text-sm font-black tracking-wide mb-3 ${item.statColor}`}>
                      {item.index}
                    </p>
                    <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight mb-4">
                      {item.title}
                    </h3>
                    <p className={`text-base sm:text-lg leading-relaxed max-w-2xl ${item.mutedText}`}>
                      {item.description}
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className={`font-display text-5xl sm:text-6xl lg:text-7xl font-black leading-none mb-2 ${item.statColor}`}>
                      {item.stat}
                    </p>
                    <p className={`text-sm ${item.mutedText}`}>
                      {item.statLabel}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
