import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import s from "./landing.module.css";
import { ProductVisual } from "@/components/produk/ProductVisual";

const FEATURES = [
  {
    icon: "ri-shopping-cart-2-line",
    title: "Kasir yang tidak bikin antre",
    text: "Cari produk, tambah ke keranjang, bayar. Struk siap cetak dalam ukuran 58 mm, 80 mm, atau A4.",
  },
  {
    icon: "ri-box-3-line",
    title: "Produk dan kategori rapi",
    text: "Tambah, ubah, dan cari barang. Kelompokkan per kategori supaya kasir menemukannya sekali lihat.",
  },
  {
    icon: "ri-file-list-3-line",
    title: "Riwayat dan pembatalan",
    text: "Setiap transaksi tercatat lengkap. Salah input? Batalkan lewat fitur void, jejaknya tetap tersimpan.",
  },
  {
    icon: "ri-bar-chart-box-line",
    title: "Laporan siap kirim",
    text: "Rekap penjualan per periode, langsung diunduh sebagai Excel atau PDF.",
  },
];



export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className={s.page}>
      <header className={s.nav}>
        <span className={s.brand}>
          <i className="ri-store-2-fill" /> myStore
        </span>
        <nav className={s.navLinks} aria-label="Navigasi utama">
          <a href="#fitur">Fitur</a>
          <a href="#peran">Peran</a>
          <Link href="/login" className={s.btnSolid}>
            Masuk
          </Link>
        </nav>
      </header>

      <main>
        <section className={s.hero}>
          <div className={s.heroText}>
            <h1>Kasir cepat, stok jelas, laporan siap.</h1>
            <p>
              myStore membantu toko Anda mencatat penjualan, mengatur produk,
              dan melihat hasilnya hari itu juga. Admin dan kasir punya
              tampilan sendiri.
            </p>
            <div className={s.cta}>
              <Link href="/login" className={s.btnSolid}>
                Masuk ke aplikasi
              </Link>
              <a href="#fitur" className={s.btnGhost}>
                Lihat fitur
              </a>
            </div>
          </div>

          <div className={s.showcase} aria-label="Pratinjau katalog produk">
            <div className={s.showcaseTop}>
              <span className={s.showcaseEyebrow}>KATALOG TOKO</span>
              <span className={s.showcaseLive}><i /> INVENTORY LIVE</span>
            </div>
            <div className={s.showcaseFeature}>
              <ProductVisual name="Air Mineral 600ml" category="Minuman" code="BRG-001" />
              <div className={s.showcaseFeatureCaption}>
                <span>PRODUK PILIHAN</span>
                <strong>Everyday essentials.</strong>
              </div>
            </div>
            <div className={s.showcaseMiniGrid}>
              <article>
                <ProductVisual name="Keripik Kentang" category="Makanan Ringan" />
                <span>Snack &amp; bites</span>
              </article>
              <article>
                <ProductVisual name="Beras Premium" category="Kebutuhan Pokok" />
                <span>Daily staples</span>
              </article>
            </div>
            <div className={s.showcaseFoot}>
              <span>MY STORE / PRODUCT OVERVIEW</span>
              <strong>01 — 03</strong>
            </div>
          </div>
        </section>

        <section id="fitur" className={s.features}>
          <h2>Semua yang dipakai di balik meja kasir</h2>
          <ul>
            {FEATURES.map((f) => (
              <li key={f.title}>
                <i className={f.icon} />
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="peran" className={s.roles}>
          <h2>Satu toko, dua peran</h2>
          <div className={s.roleGrid}>
            <article className={s.roleAdmin}>
              <h3>Admin</h3>
              <p>Pemilik atau pengelola toko.</p>
              <ul>
                <li>Kelola produk dan kategori</li>
                <li>Lihat laporan, unduh Excel dan PDF</li>
                <li>Atur akun staf dan reset password</li>
                <li>Batalkan transaksi</li>
              </ul>
            </article>
            <article className={s.roleKasir}>
              <h3>Kasir</h3>
              <p>Staf yang melayani pembeli.</p>
              <ul>
                <li>Catat penjualan dan cetak struk</li>
                <li>Lihat riwayat transaksi</li>
                <li>Pantau ringkasan penjualan sendiri</li>
                <li>Ubah profil pribadi</li>
              </ul>
            </article>
          </div>
        </section>

        <section className={s.final}>
          <h2>Buka toko, buka myStore.</h2>
          <Link href="/login" className={s.btnAmber}>
            Masuk sekarang
          </Link>
        </section>
      </main>

      <footer className={s.footer}>
        <span>&copy; {new Date().getFullYear()} myStore Web POS</span>
        <span>Sistem kasir dan inventori toko</span>
      </footer>
    </div>
  );
}
