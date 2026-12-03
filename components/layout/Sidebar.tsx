"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROLES, type UserRole } from "@/lib/auth/roles";

interface SidebarProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  href: string;
  icon: string;
  roles: readonly UserRole[];
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const MENU_SECTIONS: MenuSection[] = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: "ri-dashboard-2-line",
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
      {
        label: "Kasir",
        href: "/kasir",
        icon: "ri-shopping-cart-2-line",
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
  {
    title: "Data Master",
    items: [
      {
        label: "Kategori",
        href: "/kategori",
        icon: "ri-price-tag-3-line",
        roles: [ROLES.ADMIN],
      },
      {
        label: "Produk",
        href: "/produk",
        icon: "ri-box-3-line",
        roles: [ROLES.ADMIN],
      },
    ],
  },
  {
    title: "Transaksi",
    items: [
      {
        label: "Riwayat Transaksi",
        href: "/transaksi",
        icon: "ri-file-list-3-line",
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
  {
    title: "Laporan",
    items: [
      {
        label: "Laporan Penjualan",
        href: "/laporan",
        icon: "ri-bar-chart-box-line",
        roles: [ROLES.ADMIN],
      },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      {
        label: "Pengguna",
        href: "/pengguna",
        icon: "ri-team-line",
        roles: [ROLES.ADMIN],
      },
      {
        label: "Profil Saya",
        href: "/profil",
        icon: "ri-user-settings-line",
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
];

export function Sidebar({ role, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "show" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`app-sidebar ${isOpen ? "open" : ""}`}>
        <Link href="/dashboard" className="sidebar-brand" onClick={onClose}>
          <div className="d-flex align-items-center gap-2">
            <i className="ri-store-2-fill fs-4" />
            <span className="sidebar-brand-title">myStore POS</span>
          </div>
          <button
            type="button"
            className="btn btn-link text-white p-0 d-lg-none"
            onClick={onClose}
            aria-label="Tutup menu"
          >
            <i className="ri-close-line fs-4" />
          </button>
        </Link>

        <nav className="sidebar-scroll" aria-label="Menu Navigasi">
          {MENU_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) =>
              item.roles.includes(role)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="mb-2">
                <div className="sidebar-menu-title">{section.title}</div>
                {visibleItems.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`sidebar-nav-link ${isActive ? "active" : ""}`}
                      onClick={onClose}
                    >
                      <i className={item.icon} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
