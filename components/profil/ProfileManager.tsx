"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getRoleLabel, type UserRole } from "@/lib/auth/roles";
import type { OwnProfileDTO } from "@/lib/services/user.service";
import {
  updateOwnProfileSchema,
  changeOwnPasswordSchema,
} from "@/lib/validations/user";
import { AlertBanner } from "@/components/ui/AlertBanner";

interface ProfileManagerProps {
  profile: OwnProfileDTO;
}

export function ProfileManager({ profile }: ProfileManagerProps) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileFeedback(null);

    const parsed = updateOwnProfileSchema.safeParse({ name, username });
    if (!parsed.success) {
      setProfileFeedback({
        type: "danger",
        message: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
      });
      return;
    }

    setIsProfileSubmitting(true);
    try {
      const response = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        data?: OwnProfileDTO;
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setProfileFeedback({
          type: "danger",
          message: payload.error ?? "Terjadi kesalahan. Silakan coba lagi.",
        });
        return;
      }

      if (payload.data) {
        setName(payload.data.name);
        setUsername(payload.data.username);
      }
      setProfileFeedback({
        type: "success",
        message: payload.message ?? "Profil berhasil diperbarui.",
      });
      router.refresh();
    } catch {
      setProfileFeedback({
        type: "danger",
        message: "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setIsProfileSubmitting(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordFeedback(null);

    const parsed = changeOwnPasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordFeedback({
        type: "danger",
        message:
          parsed.error.issues[0]?.message ?? "Data password tidak valid.",
      });
      return;
    }

    setIsPasswordSubmitting(true);
    try {
      const response = await fetch("/api/profil/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setPasswordFeedback({
          type: "danger",
          message: payload.error ?? "Terjadi kesalahan. Silakan coba lagi.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        message: payload.message ?? "Password berhasil diperbarui.",
      });
    } catch {
      setPasswordFeedback({
        type: "danger",
        message: "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setIsPasswordSubmitting(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <h1 className="h4 fw-bold mb-0">Profil Saya</h1>

      <div className="card border-0 shadow-sm" style={{ maxWidth: 720 }}>
        <div className="card-header bg-transparent">
          <h2 className="h6 fw-bold mb-0">Informasi Profil</h2>
        </div>
        <div className="card-body">
          {profileFeedback ? (
            <AlertBanner
              type={profileFeedback.type}
              message={profileFeedback.message}
              onDismiss={() => setProfileFeedback(null)}
            />
          ) : null}
          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-name">
                Nama
              </label>
              <input
                id="profile-name"
                className="form-control"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                disabled={isProfileSubmitting}
              />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-username">
                Username
              </label>
              <input
                id="profile-username"
                className="form-control"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                maxLength={50}
                disabled={isProfileSubmitting}
              />
            </div>
            <div className="mb-4">
              <label className="form-label">Role</label>
              <div>
                <span className="badge bg-primary-subtle text-primary">
                  {getRoleLabel(profile.role as UserRole)}
                </span>
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isProfileSubmitting}
            >
              {isProfileSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm" style={{ maxWidth: 720 }}>
        <div className="card-header bg-transparent">
          <h2 className="h6 fw-bold mb-0">Ganti Password</h2>
        </div>
        <div className="card-body">
          {passwordFeedback ? (
            <AlertBanner
              type={passwordFeedback.type}
              message={passwordFeedback.message}
              onDismiss={() => setPasswordFeedback(null)}
            />
          ) : null}
          <form onSubmit={handlePasswordSubmit} noValidate>
            <PasswordField
              id="current-password"
              label="Password Saat Ini"
              value={currentPassword}
              onChange={setCurrentPassword}
              show={showPasswords}
              disabled={isPasswordSubmitting}
            />
            <PasswordField
              id="new-password"
              label="Password Baru"
              value={newPassword}
              onChange={setNewPassword}
              show={showPasswords}
              disabled={isPasswordSubmitting}
            />
            <PasswordField
              id="confirm-password"
              label="Konfirmasi Password Baru"
              value={confirmPassword}
              onChange={setConfirmPassword}
              show={showPasswords}
              disabled={isPasswordSubmitting}
            />
            <div className="d-flex align-items-center justify-content-between gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setShowPasswords((value) => !value)}
              >
                <i
                  className={
                    showPasswords ? "ri-eye-off-line me-1" : "ri-eye-line me-1"
                  }
                />
                {showPasswords ? "Sembunyikan" : "Tampilkan"}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isPasswordSubmitting}
              >
                {isPasswordSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Password"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  disabled: boolean;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  disabled,
}: PasswordFieldProps) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={show ? "text" : "password"}
        className="form-control"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={
          id === "current-password" ? "current-password" : "new-password"
        }
        maxLength={100}
        disabled={disabled}
      />
    </div>
  );
}
