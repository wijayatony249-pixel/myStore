import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "remixicon/fonts/remixicon.css";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "myStore — Kasir dan manajemen toko",
  description:
    "Aplikasi kasir (POS) untuk toko: transaksi cepat, stok produk, riwayat, dan laporan penjualan dalam satu tempat.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
