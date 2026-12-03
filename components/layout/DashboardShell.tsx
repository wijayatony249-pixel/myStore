"use client";

import { useState } from "react";
import type { UserRole } from "@/lib/auth/roles";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface DashboardShellProps {
  user: {
    userId: number;
    name: string;
    username: string;
    role: UserRole;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="layout-wrapper">
      <Sidebar
        role={user.role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-content-wrapper">
        <Topbar
          userName={user.name}
          username={user.username}
          role={user.role}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
        <main className="page-content">{children}</main>
        <footer className="app-footer d-flex justify-content-between flex-wrap gap-2">
          <span>&copy; {new Date().getFullYear()} myStore Web POS</span>
          <span>Sistem Kasir &amp; Inventori Toko</span>
        </footer>
      </div>
    </div>
  );
}
