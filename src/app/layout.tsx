import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RekapPO — Kelola Pesanan WhatsApp Instan",
  description: "Tempel chat WhatsApp pesanan, dapatkan rekap produksi dan tagihan dalam hitungan detik.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
