import { forbidden, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { ROLES, type UserRole } from "@/lib/auth/roles";

export type AuthenticatedUser = Session["user"];

/**
 * Mengambil session aktif di Server Component.
 * Mengarahkan ke /login jika belum terautentikasi.
 */
export async function requireSession(): Promise<AuthenticatedUser> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session.user;
}

/**
 * Memastikan pengguna memiliki salah satu role yang diizinkan di Server Component.
 * Mengembalikan HTTP 403 (forbidden) jika role tidak sesuai.
 */
export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireSession();
  if (!allowedRoles.includes(user.role)) {
    forbidden();
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  return requireRole([ROLES.ADMIN]);
}

/**
 * Validasi session & role di dalam Server Action.
 * Mengembalikan error terstruktur tanpa membocorkan detail sensitif.
 */
export async function requireActionRole(
  allowedRoles: readonly UserRole[]
): Promise<
  | { authorized: true; user: AuthenticatedUser }
  | { authorized: false; error: string; status: 401 | 403 }
> {
  const session = await auth();
  if (!session?.user) {
    return {
      authorized: false,
      error: "Sesi berakhir. Silakan login kembali.",
      status: 401,
    };
  }
  if (!allowedRoles.includes(session.user.role)) {
    return {
      authorized: false,
      error: "Akses ditolak. Anda tidak memiliki izin untuk tindakan ini.",
      status: 403,
    };
  }
  return { authorized: true, user: session.user };
}

/**
 * Validasi session & role di dalam Route Handler (API).
 * Mengembalikan response 401/403 jika tidak memenuhi syarat.
 */
export async function authorizeApiRequest(
  allowedRoles?: readonly UserRole[]
): Promise<
  | { authorized: true; user: AuthenticatedUser }
  | { authorized: false; response: NextResponse }
> {
  const session = await auth();

  if (!session?.user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Autentikasi diperlukan." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Akses ditolak. Anda tidak memiliki izin." },
        { status: 403 }
      ),
    };
  }

  return { authorized: true, user: session.user };
}
