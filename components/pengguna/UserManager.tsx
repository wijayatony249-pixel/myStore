"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getRoleLabel, ROLES, type UserRole } from "@/lib/auth/roles";
import type { PaginatedResult } from "@/lib/services/category.service";
import type { UserDTO } from "@/lib/services/user.service";
import { formatDateTime } from "@/lib/utils/format";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
} from "@/lib/validations/user";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";

interface UserManagerProps {
  initialData: PaginatedResult<UserDTO>;
  initialSearch: string;
}

interface UserFormState {
  name: string;
  username: string;
  password: string;
  role: UserRole;
}

export function UserManager({ initialData, initialSearch }: UserManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form Add/Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UserDTO | null>(null);
  const [formState, setFormState] = useState<UserFormState>({
    name: "",
    username: "",
    password: "",
    role: ROLES.KASIR,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset Password modal state
  const [resetTarget, setResetTarget] = useState<UserDTO | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<UserDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(search: string, page: number) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/pengguna?${query}` : "/pengguna");
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithParams(searchInput, 1);
  }

  function handleResetSearch() {
    setSearchInput("");
    navigateWithParams("", 1);
  }

  function openCreateModal() {
    setEditingItem(null);
    setFormState({
      name: "",
      username: "",
      password: "",
      role: ROLES.KASIR,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(item: UserDTO) {
    setEditingItem(item);
    setFormState({
      name: item.name,
      username: item.username,
      password: "",
      role: item.role,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function openResetPasswordModal(item: UserDTO) {
    setResetTarget(item);
    setNewPassword("");
    setConfirmPassword("");
    setResetError(null);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (editingItem) {
      const parsed = updateUserSchema.safeParse({
        name: formState.name,
        username: formState.username,
        role: formState.role,
      });
      if (!parsed.success) {
        setFormError(
          parsed.error.issues[0]?.message ?? "Data pengguna tidak valid."
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const response = await fetch(`/api/pengguna/${editingItem.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        const payload = (await response.json()) as {
          message?: string;
          error?: string;
        };

        if (!response.ok) {
          setFormError(payload.error ?? "Gagal memperbarui pengguna.");
          setIsSubmitting(false);
          return;
        }

        setIsFormOpen(false);
        setIsSubmitting(false);
        setFeedback({
          type: "success",
          message: payload.message ?? "Pengguna berhasil diperbarui.",
        });
        startTransition(() => router.refresh());
      } catch {
        setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
        setIsSubmitting(false);
      }
      return;
    }

    const parsed = createUserSchema.safeParse(formState);
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data pengguna tidak valid."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/pengguna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menambahkan pengguna.");
        setIsSubmitting(false);
        return;
      }

      setIsFormOpen(false);
      setIsSubmitting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Pengguna berhasil ditambahkan.",
      });
      startTransition(() => router.refresh());
    } catch {
      setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  }

  async function handleResetPasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) return;
    setResetError(null);

    const parsed = resetPasswordSchema.safeParse({
      password: newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setResetError(
        parsed.error.issues[0]?.message ?? "Password baru tidak valid."
      );
      return;
    }

    setIsResetting(true);
    try {
      const response = await fetch(
        `/api/pengguna/${resetTarget.id}/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        }
      );
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setResetError(payload.error ?? "Gagal mereset password.");
        setIsResetting(false);
        return;
      }

      setResetTarget(null);
      setIsResetting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Password berhasil direset.",
      });
      startTransition(() => router.refresh());
    } catch {
      setResetError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsResetting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/pengguna/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus pengguna.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Pengguna berhasil dihapus.",
      });
      startTransition(() => router.refresh());
    } catch {
      setDeleteError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Pengguna</h1>
          <p className="text-muted mb-0 small">
            Kelola akun Admin dan Kasir serta pengaturan ulang password
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary d-flex align-items-center gap-1"
          onClick={openCreateModal}
        >
          <i className="ri-user-add-line" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      <AlertBanner
        type={feedback?.type ?? "success"}
        message={feedback?.message ?? null}
        onDismiss={() => setFeedback(null)}
      />

      <div className="card">
        <div className="card-header">
          <form
            onSubmit={handleSearchSubmit}
            className="row g-2 align-items-center"
          >
            <div className="col-12 col-sm-6 col-md-4">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light">
                  <i className="ri-search-line text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Cari nama atau username..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>
            <div className="col-auto d-flex gap-2">
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isPending}
              >
                Cari
              </button>
              {initialSearch && (
                <button
                  type="button"
                  className="btn btn-sm btn-light border"
                  onClick={handleResetSearch}
                  disabled={isPending}
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card-body">
          {isPending ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-2" role="status" />
              <div className="text-muted small">Memuat data pengguna...</div>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="ri-team-line fs-1 d-block mb-2 opacity-50" />
              <div className="fw-medium">
                {initialSearch
                  ? "Pengguna tidak ditemukan."
                  : "Belum ada pengguna."}
              </div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>No</th>
                    <th>Nama</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Dibuat</th>
                    <th>Diperbarui</th>
                    <th className="text-end" style={{ width: 270 }}>
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {initialData.items.map((item, idx) => {
                    const rowNumber =
                      (initialData.page - 1) * initialData.pageSize + idx + 1;
                    return (
                      <tr key={item.id}>
                        <td>{rowNumber}</td>
                        <td className="fw-medium">{item.name}</td>
                        <td>
                          <code>@{item.username}</code>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              item.role === ROLES.ADMIN
                                ? "bg-primary-subtle text-primary"
                                : "bg-info-subtle text-info"
                            }`}
                          >
                            {getRoleLabel(item.role)}
                          </span>
                        </td>
                        <td className="text-muted small">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="text-muted small">
                          {formatDateTime(item.updated_at)}
                        </td>
                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => openEditModal(item)}
                            >
                              <i className="ri-edit-line me-1" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-warning"
                              onClick={() => openResetPasswordModal(item)}
                            >
                              <i className="ri-key-2-line me-1" />
                              Reset Password
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingItem(item);
                              }}
                            >
                              <i className="ri-delete-bin-line me-1" />
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            currentPage={initialData.page}
            totalPages={initialData.totalPages}
            totalItems={initialData.totalItems}
            pageSize={initialData.pageSize}
            onPageChange={(nextPage) =>
              navigateWithParams(initialSearch, nextPage)
            }
            disabled={isPending}
          />
        </div>
      </div>

      {/* Modal Tambah / Edit Pengguna */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Pengguna" : "Tambah Pengguna"}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="modal-body">
            {formError && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="ri-error-warning-line me-1" />
                {formError}
              </div>
            )}

            <div className="mb-3">
              <label htmlFor="userName" className="form-label fw-medium">
                Nama <span className="text-danger">*</span>
              </label>
              <input
                id="userName"
                type="text"
                className="form-control"
                placeholder="Masukkan nama lengkap"
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                maxLength={100}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="userUsername" className="form-label fw-medium">
                Username <span className="text-danger">*</span>
              </label>
              <input
                id="userUsername"
                type="text"
                className="form-control"
                placeholder="Minimal 3 karakter (huruf/angka/._-)"
                value={formState.username}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    username: e.target.value,
                  }))
                }
                maxLength={50}
                disabled={isSubmitting}
                required
              />
            </div>

            {!editingItem && (
              <div className="mb-3">
                <label htmlFor="userPassword" className="form-label fw-medium">
                  Password <span className="text-danger">*</span>
                </label>
                <input
                  id="userPassword"
                  type="password"
                  className="form-control"
                  placeholder="Minimal 6 karakter"
                  value={formState.password}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  disabled={isSubmitting}
                  required
                />
              </div>
            )}

            <div className="mb-0">
              <label htmlFor="userRole" className="form-label fw-medium">
                Role <span className="text-danger">*</span>
              </label>
              <select
                id="userRole"
                className="form-select"
                value={String(formState.role)}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    role: Number(e.target.value) === ROLES.ADMIN
                      ? ROLES.ADMIN
                      : ROLES.KASIR,
                  }))
                }
                disabled={isSubmitting}
              >
                <option value={ROLES.ADMIN}>Admin</option>
                <option value={ROLES.KASIR}>Kasir</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-light border"
              onClick={() => setIsFormOpen(false)}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Modal Reset Password */}
      <ModalShell
        isOpen={Boolean(resetTarget)}
        title={`Reset Password — ${resetTarget?.name ?? ""}`}
        onClose={() => !isResetting && setResetTarget(null)}
      >
        <form onSubmit={handleResetPasswordSubmit} noValidate>
          <div className="modal-body">
            {resetError && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="ri-error-warning-line me-1" />
                {resetError}
              </div>
            )}
            <p className="text-muted small mb-3">
              Masukkan password baru untuk akun{" "}
              <strong>@{resetTarget?.username}</strong>. Password akan disimpan
              dalam bentuk hash yang aman.
            </p>
            <div className="mb-3">
              <label htmlFor="resetNewPass" className="form-label fw-medium">
                Password Baru <span className="text-danger">*</span>
              </label>
              <input
                id="resetNewPass"
                type="password"
                className="form-control"
                placeholder="Minimal 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isResetting}
                autoFocus
                required
              />
            </div>
            <div className="mb-0">
              <label
                htmlFor="resetConfirmPass"
                className="form-label fw-medium"
              >
                Konfirmasi Password Baru <span className="text-danger">*</span>
              </label>
              <input
                id="resetConfirmPass"
                type="password"
                className="form-control"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isResetting}
                required
              />
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-light border"
              onClick={() => setResetTarget(null)}
              disabled={isResetting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-warning"
              disabled={isResetting}
            >
              {isResetting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Menyimpan...
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Modal Konfirmasi Hapus Pengguna */}
      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Hapus Pengguna"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus pengguna "${deletingItem.name}" (@${deletingItem.username})?`
            : ""
        }
        confirmLabel="Hapus"
        confirmVariant="danger"
        isLoading={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => !isDeleting && setDeletingItem(null)}
      />
    </div>
  );
}
