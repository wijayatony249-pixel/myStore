"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginSchema } from "@/lib/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Username dan password wajib diisi."
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        username: parsed.data.username,
        password: parsed.data.password,
        redirect: false,
      });

      if (!result || result.error) {
        setErrorMessage("Username atau password salah.");
        setIsLoading(false);
        return;
      }

      const rawCallback = searchParams.get("callbackUrl");
      const safeRedirect =
        rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
          ? rawCallback
          : "/dashboard";

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan saat masuk. Silakan coba lagi.");
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {errorMessage && (
        <div
          className="alert alert-danger d-flex align-items-center gap-2 py-2"
          role="alert"
        >
          <i className="ri-error-warning-line fs-5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mb-3">
        <label htmlFor="username" className="form-label fw-medium">
          Username
        </label>
        <div className="input-group">
          <span className="input-group-text bg-light">
            <i className="ri-user-3-line text-muted" />
          </span>
          <input
            id="username"
            name="username"
            type="text"
            className="form-control"
            placeholder="Masukkan username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            disabled={isLoading}
            required
          />
        </div>
      </div>

      <div className="mb-4">
        <label htmlFor="password" className="form-label fw-medium">
          Password
        </label>
        <div className="input-group">
          <span className="input-group-text bg-light">
            <i className="ri-lock-2-line text-muted" />
          </span>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            className="form-control"
            placeholder="Masukkan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={isLoading}
            required
          />
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setShowPassword((prev) => !prev)}
            tabIndex={-1}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          >
            <i className={showPassword ? "ri-eye-off-line" : "ri-eye-line"} />
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-primary w-100 py-2 fw-semibold"
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <span
              className="spinner-border spinner-border-sm me-2"
              role="status"
              aria-hidden="true"
            />
            Memproses...
          </>
        ) : (
          <>
            <i className="ri-login-box-line me-1" />
            Masuk
          </>
        )}
      </button>
    </form>
  );
}
