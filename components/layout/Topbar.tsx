"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { getRoleLabel, ROLES, type UserRole } from "@/lib/auth/roles";

interface TopbarProps {
  userName: string;
  username: string;
  role: UserRole;
  onToggleSidebar: () => void;
}

export function Topbar({
  userName,
  username,
  role,
  onToggleSidebar,
}: TopbarProps) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <header className="app-topbar">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Buka menu navigasi"
        >
          <i className="ri-menu-2-line fs-5" />
        </button>
        <span className="fw-semibold text-secondary d-none d-sm-inline">
          Point of Sale &amp; Manajemen Toko
        </span>
      </div>

      <div className="d-flex align-items-center gap-3">
        <div className="d-flex align-items-center gap-2">
          <div
            className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center fw-bold"
            style={{ width: 36, height: 36 }}
          >
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="d-none d-sm-block lh-sm">
            <div className="fw-semibold text-dark">{userName}</div>
            <div className="small text-muted">
              @{username} &middot;{" "}
              <span
                className={`badge ${
                  role === ROLES.ADMIN
                    ? "bg-primary-subtle text-primary"
                    : "bg-info-subtle text-info"
                }`}
              >
                {getRoleLabel(role)}
              </span>
            </div>
          </div>
        </div>

        <Link
          href="/profil"
          className="btn btn-sm btn-light border"
          title="Profil Saya"
        >
          <i className="ri-user-line" />
        </Link>

        <button
          type="button"
          className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
          onClick={handleLogout}
          disabled={signingOut}
        >
          <i className="ri-logout-box-r-line" />
          <span className="d-none d-md-inline">
            {signingOut ? "Keluar..." : "Keluar"}
          </span>
        </button>
      </div>
    </header>
  );
}
