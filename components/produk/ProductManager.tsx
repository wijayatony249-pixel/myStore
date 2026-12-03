"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type {
  CategoryOption,
  PaginatedResult,
} from "@/lib/services/category.service";
import type { ProductDTO } from "@/lib/services/product.service";
import { formatNumber, formatRupiah, getStockStatus } from "@/lib/utils/format";
import { productSchema } from "@/lib/validations/product";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";
import { ProductVisual } from "@/components/produk/ProductVisual";

interface ProductManagerProps {
  initialData: PaginatedResult<ProductDTO>;
  categories: CategoryOption[];
  initialSearch: string;
  initialCategoryId: number;
}

interface ProductFormState {
  category_id: string;
  code: string;
  name: string;
  price: string;
  stock: string;
  unit: string;
  is_active: boolean;
}

export function ProductManager({
  initialData,
  categories,
  initialSearch,
  initialCategoryId,
}: ProductManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState(
    initialCategoryId > 0 ? String(initialCategoryId) : ""
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductDTO | null>(null);
  const [formState, setFormState] = useState<ProductFormState>({
    category_id: categories[0] ? String(categories[0].id) : "",
    code: "",
    name: "",
    price: "",
    stock: "0",
    unit: "pcs",
    is_active: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<ProductDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(
    search: string,
    category: string,
    page: number
  ) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/produk?${query}` : "/produk");
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithParams(searchInput, categoryFilter, 1);
  }

  function handleCategoryChange(nextCategory: string) {
    setCategoryFilter(nextCategory);
    navigateWithParams(searchInput, nextCategory, 1);
  }

  function handleResetFilters() {
    setSearchInput("");
    setCategoryFilter("");
    navigateWithParams("", "", 1);
  }

  function openCreateModal() {
    setEditingItem(null);
    setFormState({
      category_id: categories[0] ? String(categories[0].id) : "",
      code: "",
      name: "",
      price: "",
      stock: "0",
      unit: "pcs",
      is_active: true,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(item: ProductDTO) {
    setEditingItem(item);
    setFormState({
      category_id: String(item.category_id),
      code: item.code,
      name: item.name,
      price: String(item.price),
      stock: String(item.stock),
      unit: item.unit,
      is_active: item.is_active,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = productSchema.safeParse({
      category_id: formState.category_id,
      code: formState.code,
      name: formState.name,
      price: formState.price,
      stock: formState.stock,
      unit: formState.unit,
      is_active: formState.is_active,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data produk tidak valid."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = editingItem
        ? `/api/produk/${editingItem.id}`
        : "/api/produk";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan produk.");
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
            ? "Produk berhasil diperbarui."
            : "Produk berhasil ditambahkan."),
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
      const response = await fetch(`/api/produk/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus produk.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Produk berhasil dihapus.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setDeleteError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsDeleting(false);
    }
  }

  const hasActiveFilter = Boolean(initialSearch || initialCategoryId > 0);

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Katalog Produk</h1>
          <p className="text-muted mb-0 small">
            Kelola master data produk, harga, stok, dan status ketersediaan
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary d-flex align-items-center gap-1"
          onClick={openCreateModal}
          disabled={categories.length === 0}
          title={
            categories.length === 0
              ? "Tambahkan kategori terlebih dahulu"
              : "Tambah produk baru"
          }
        >
          <i className="ri-add-line" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {categories.length === 0 && (
        <div className="alert alert-warning d-flex align-items-center gap-2 mb-0">
          <i className="ri-information-line fs-5" />
          <span>
            Belum ada kategori. Silakan buat kategori terlebih dahulu sebelum
            menambahkan produk.
          </span>
        </div>
      )}

      <AlertBanner
        type={feedback?.type ?? "success"}
        message={feedback?.message ?? null}
        onDismiss={() => setFeedback(null)}
      />

      <div className="card">
        <div className="card-header">
          <form
            onSubmit={handleFilterSubmit}
            className="row g-2 align-items-center"
          >
            <div className="col-12 col-md-4">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light">
                  <i className="ri-search-line text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Cari kode atau nama produk..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>

            <div className="col-12 col-sm-6 col-md-3">
              <select
                className="form-select form-select-sm"
                aria-label="Filter kategori"
                value={categoryFilter}
                onChange={(e) => handleCategoryChange(e.target.value)}
                disabled={isPending}
              >
                <option value="">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-auto d-flex gap-2">
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isPending}
              >
                Cari
              </button>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn btn-sm btn-light border"
                  onClick={handleResetFilters}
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
              <div className="text-muted small">Memuat data produk...</div>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="ri-box-3-line fs-1 d-block mb-2 opacity-50" />
              <div className="fw-medium">
                {hasActiveFilter
                  ? "Produk tidak ditemukan."
                  : "Belum ada produk."}
              </div>
            </div>
          ) : (
            <div className="product-card-grid">
              {initialData.items.map((item) => {
                const stockStatus = getStockStatus(item.stock);
                return (
                  <article className="product-management-card" key={item.id}>
                    <ProductVisual
                      name={item.name}
                      category={item.category_name}
                      code={item.code}
                    />
                    <div className="product-management-content">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div className="min-w-0">
                          <span className="product-category-label">{item.category_name}</span>
                          <h3 className="product-card-title">{item.name}</h3>
                        </div>
                        {item.is_active ? (
                          <span className="badge rounded-pill bg-success-subtle text-success">Aktif</span>
                        ) : (
                          <span className="badge rounded-pill bg-secondary-subtle text-secondary">Nonaktif</span>
                        )}
                      </div>
                      <div className="product-card-price">{formatRupiah(item.price)}</div>
                      <div className="product-card-meta">
                        <span><i className="ri-stack-line" /> {formatNumber(item.stock)} {item.unit}</span>
                        <span className={`badge ${stockStatus.badgeClass}`}>{stockStatus.label}</span>
                      </div>
                      <div className="product-card-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => openEditModal(item)}
                          title="Edit produk"
                        >
                          <i className="ri-edit-line me-1" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingItem(item);
                          }}
                          title="Hapus produk"
                        >
                          <i className="ri-delete-bin-line me-1" /> Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <Pagination
            currentPage={initialData.page}
            totalPages={initialData.totalPages}
            totalItems={initialData.totalItems}
            pageSize={initialData.pageSize}
            onPageChange={(nextPage) =>
              navigateWithParams(
                initialSearch,
                initialCategoryId > 0 ? String(initialCategoryId) : "",
                nextPage
              )
            }
            disabled={isPending}
          />
        </div>
      </div>

      {/* Modal Tambah / Edit Produk */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Produk" : "Tambah Produk"}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="modal-body">
            {formError && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="ri-error-warning-line me-1" />
                {formError}
              </div>
            )}

            <div className="row g-3">
              <div className="col-md-6">
                <label htmlFor="productCode" className="form-label fw-medium">
                  Kode Produk <span className="text-danger">*</span>
                </label>
                <input
                  id="productCode"
                  type="text"
                  className="form-control"
                  placeholder="Contoh: BRG-001"
                  value={formState.code}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, code: e.target.value }))
                  }
                  maxLength={50}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="productCategory"
                  className="form-label fw-medium"
                >
                  Kategori <span className="text-danger">*</span>
                </label>
                <select
                  id="productCategory"
                  className="form-select"
                  value={formState.category_id}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      category_id: e.target.value,
                    }))
                  }
                  disabled={isSubmitting}
                  required
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12">
                <label htmlFor="productName" className="form-label fw-medium">
                  Nama Produk <span className="text-danger">*</span>
                </label>
                <input
                  id="productName"
                  type="text"
                  className="form-control"
                  placeholder="Contoh: Kopi Susu Botol 250ml"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  maxLength={150}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="productPrice" className="form-label fw-medium">
                  Harga (Rp) <span className="text-danger">*</span>
                </label>
                <input
                  id="productPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  placeholder="0"
                  value={formState.price}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, price: e.target.value }))
                  }
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="productStock" className="form-label fw-medium">
                  Stok <span className="text-danger">*</span>
                </label>
                <input
                  id="productStock"
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  placeholder="0"
                  value={formState.stock}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, stock: e.target.value }))
                  }
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="productUnit" className="form-label fw-medium">
                  Satuan <span className="text-danger">*</span>
                </label>
                <input
                  id="productUnit"
                  type="text"
                  list="productUnitOptions"
                  className="form-control"
                  placeholder="pcs / kg / liter / box"
                  value={formState.unit}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, unit: e.target.value }))
                  }
                  maxLength={30}
                  disabled={isSubmitting}
                  required
                />
                <datalist id="productUnitOptions">
                  <option value="pcs" />
                  <option value="kg" />
                  <option value="liter" />
                  <option value="box" />
                  <option value="pack" />
                </datalist>
              </div>

              <div className="col-md-6">
                <label htmlFor="productStatus" className="form-label fw-medium">
                  Status
                </label>
                <select
                  id="productStatus"
                  className="form-select"
                  value={formState.is_active ? "active" : "inactive"}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      is_active: e.target.value === "active",
                    }))
                  }
                  disabled={isSubmitting}
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </div>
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

      {/* Modal Konfirmasi Hapus / Nonaktifkan Produk */}
      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Hapus Produk"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus produk "${deletingItem.name}" (${deletingItem.code})? Jika produk sudah memiliki riwayat transaksi, produk akan dinonaktifkan.`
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
