"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CategoryDTO, PaginatedResult } from "@/lib/services/category.service";
import { formatDateTime } from "@/lib/utils/format";
import { categorySchema } from "@/lib/validations/category";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";

interface CategoryManagerProps {
  initialData: PaginatedResult<CategoryDTO>;
  initialSearch: string;
}

export function CategoryManager({
  initialData,
  initialSearch,
}: CategoryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryDTO | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<CategoryDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(search: string, page: number) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/kategori?${query}` : "/kategori");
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
    setCategoryName("");
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(item: CategoryDTO) {
    setEditingItem(item);
    setCategoryName(item.name);
    setFormError(null);
    setIsFormOpen(true);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = categorySchema.safeParse({ name: categoryName });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Nama kategori tidak valid.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = editingItem
        ? `/api/kategori/${editingItem.id}`
        : "/api/kategori";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: parsed.data.name }),
      });

      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan kategori.");
        setIsSubmitting(false);
        return;
      }

      setIsFormOpen(false);
      setIsSubmitting(false);
      setFeedback({
        type: "success",
        message:
          payload.message ??
          (editingItem
            ? "Kategori berhasil diperbarui."
            : "Kategori berhasil ditambahkan."),
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/kategori/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus kategori.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Kategori berhasil dihapus.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setDeleteError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Kategori</h1>
          <p className="text-muted mb-0 small">
            Kelola daftar kategori produk toko
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary d-flex align-items-center gap-1"
          onClick={openCreateModal}
        >
          <i className="ri-add-line" />
          <span>Tambah Kategori</span>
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
                  placeholder="Cari nama kategori..."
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
              <div className="text-muted small">Memuat data kategori...</div>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="ri-price-tag-3-line fs-1 d-block mb-2 opacity-50" />
              <div className="fw-medium">
                {initialSearch
                  ? "Kategori tidak ditemukan."
                  : "Belum ada kategori."}
              </div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>No</th>
                    <th>Nama Kategori</th>
                    <th>Dibuat</th>
                    <th>Diperbarui</th>
                    <th className="text-end" style={{ width: 160 }}>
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
                        <td className="text-muted small">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="text-muted small">
                          {formatDateTime(item.updated_at)}
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => openEditModal(item)}
                              title="Edit kategori"
                            >
                              <i className="ri-edit-line me-1" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingItem(item);
                              }}
                              title="Hapus kategori"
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

      {/* Modal Tambah / Edit Kategori */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Kategori" : "Tambah Kategori"}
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
            <div className="mb-0">
              <label htmlFor="categoryName" className="form-label fw-medium">
                Nama Kategori <span className="text-danger">*</span>
              </label>
              <input
                id="categoryName"
                type="text"
                className="form-control"
                placeholder="Contoh: Minuman"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                maxLength={100}
                disabled={isSubmitting}
                autoFocus
                required
              />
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

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Hapus Kategori"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus kategori "${deletingItem.name}"?`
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
