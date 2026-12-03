import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <Link href="/" className="d-flex align-items-center gap-2 text-white text-decoration-none fw-bold fs-5">
          <i className="ri-store-2-fill" style={{ color: "#e89208" }} /> myStore
        </Link>
        <div>
          <h2>Siap melayani pembeli berikutnya.</h2>
          <p className="mt-3 mb-0">
            Masuk untuk mencatat penjualan, mengatur produk, dan melihat laporan toko.
          </p>
        </div>
        <span className="small" style={{ color: "#a68e6a" }}>
          &copy; {new Date().getFullYear()} myStore Web POS
        </span>
      </aside>

      <section className="auth-main">
        <div className="w-100" style={{ maxWidth: 400 }}>
          <h1 className="h3 fw-bold mb-1">Masuk ke akun</h1>
          <p className="text-muted mb-4">Gunakan username dan password dari admin toko.</p>
          <Suspense fallback={<div className="py-3">Memuat...</div>}>
            <LoginForm />
          </Suspense>
          <Link href="/" className="d-inline-block mt-4 small text-muted text-decoration-none">
            <i className="ri-arrow-left-line" /> Kembali ke beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
