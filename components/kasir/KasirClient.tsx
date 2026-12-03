"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { PosProductDTO, ReceiptDTO } from "@/lib/services/pos.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";
import {
  calculateTransactionTotals,
  roundCurrency,
  roundQuantity,
} from "@/lib/utils/pos-math";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ReceiptModal } from "./ReceiptModal";
import { ProductVisual } from "@/components/produk/ProductVisual";

interface KasirClientProps {
  initialProducts: PosProductDTO[];
  taxRatePercent: number;
}

interface CartItem {
  product_id: number;
  code: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  quantity: number;
  quantityText: string;
}

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function KasirClient({
  initialProducts,
  taxRatePercent,
}: KasirClientProps) {
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Pencarian produk & barcode
  const [products, setProducts] = useState<PosProductDTO[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isScanningBarcode, setIsScanningBarcode] = useState(false);

  // Keranjang & pembayaran
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState("0");
  const [paymentInput, setPaymentInput] = useState("");
  const [requestId, setRequestId] = useState<string>(() => generateRequestId());

  // Status UI
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptDTO | null>(null);

  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  async function fetchProducts(query: string) {
    setIsSearching(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/kasir/produk?${params.toString()}`);
      if (!response.ok) return;
      const payload = (await response.json()) as { items?: PosProductDTO[] };
      if (Array.isArray(payload.items)) {
        setProducts(payload.items);
      }
    } finally {
      setIsSearching(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchProducts(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  function addProductToCart(product: PosProductDTO) {
    setFeedback(null);

    if (product.stock <= 0) {
      setFeedback({
        type: "danger",
        message: `Stok produk "${product.name}" habis.`,
      });
      return;
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product_id === product.id
      );

      if (existingIndex === -1) {
        const initialQty =
          product.stock < 1 ? roundQuantity(product.stock) : 1;
        return [
          ...prev,
          {
            product_id: product.id,
            code: product.code,
            name: product.name,
            unit: product.unit,
            price: product.price,
            stock: product.stock,
            quantity: initialQty,
            quantityText: String(initialQty),
          },
        ];
      }

      const current = prev[existingIndex];
      const nextQty = roundQuantity(current.quantity + 1);
      if (nextQty > product.stock) {
        setFeedback({
          type: "danger",
          message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(product.stock)}`,
        });
        return prev;
      }

      const updated = [...prev];
      updated[existingIndex] = {
        ...current,
        price: product.price,
        stock: product.stock,
        quantity: nextQty,
        quantityText: String(nextQty),
      };
      return updated;
    });
  }

  async function handleBarcodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = barcodeInput.trim();
    if (!code || isScanningBarcode) return;

    setFeedback(null);
    setIsScanningBarcode(true);
    try {
      const params = new URLSearchParams({ q: code, exact: "1" });
      const response = await fetch(`/api/kasir/produk?${params.toString()}`);
      const payload = (await response.json()) as {
        product?: PosProductDTO;
        error?: string;
      };

      if (!response.ok || !payload.product) {
        setFeedback({
          type: "danger",
          message:
            payload.error ?? "Produk dengan kode tersebut tidak ditemukan.",
        });
        return;
      }

      addProductToCart(payload.product);
      setBarcodeInput("");
    } catch {
      setFeedback({
        type: "danger",
        message: "Gagal mencari kode produk. Silakan coba lagi.",
      });
    } finally {
      setIsScanningBarcode(false);
      barcodeInputRef.current?.focus();
    }
  }

  function handleQuantityInputChange(productId: number, rawText: string) {
    setFeedback(null);
    const normalizedText = rawText.replace(",", ".");
    const parsed = Number(normalizedText);

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        if (normalizedText === "" || normalizedText.endsWith(".")) {
          return { ...item, quantityText: rawText };
        }
        if (!Number.isFinite(parsed) || parsed <= 0) {
          setFeedback({
            type: "danger",
            message: "Kuantitas harus lebih dari 0.",
          });
          return { ...item, quantityText: rawText };
        }
        const nextQty = roundQuantity(parsed);
        if (nextQty > item.stock) {
          setFeedback({
            type: "danger",
            message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(item.stock)}`,
          });
          return item;
        }
        return { ...item, quantity: nextQty, quantityText: rawText };
      })
    );
  }

  function handleQuantityInputBlur(productId: number) {
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId
          ? { ...item, quantityText: String(item.quantity) }
          : item
      )
    );
  }

  function updateCartQuantity(productId: number, rawNextQty: number) {
    setFeedback(null);
    if (!Number.isFinite(rawNextQty)) return;

    const nextQty = roundQuantity(rawNextQty);
    if (nextQty <= 0) {
      setFeedback({
        type: "danger",
        message: "Kuantitas harus lebih dari 0.",
      });
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        if (nextQty > item.stock) {
          setFeedback({
            type: "danger",
            message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(item.stock)}`,
          });
          return item;
        }
        return {
          ...item,
          quantity: nextQty,
          quantityText: String(nextQty),
        };
      })
    );
  }

  function stepCartQuantity(productId: number, delta: number) {
    const target = cart.find((item) => item.product_id === productId);
    if (!target) return;
    const nextQty = roundQuantity(target.quantity + delta);
    if (nextQty <= 0) {
      removeCartItem(productId);
      return;
    }
    updateCartQuantity(productId, nextQty);
  }

  function removeCartItem(productId: number) {
    setFeedback(null);
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  }

  function resetTransactionState() {
    setCart([]);
    setDiscountInput("0");
    setPaymentInput("");
    setRequestId(generateRequestId());
    setIsResetModalOpen(false);
  }

  const parsedDiscount = useMemo(() => {
    const num = Number(discountInput);
    if (!Number.isFinite(num) || num < 0) return 0;
    return roundCurrency(num);
  }, [discountInput]);

  const totals = useMemo(
    () =>
      calculateTransactionTotals({
        items: cart.map((item) => ({
          price: item.price,
          quantity: item.quantity,
        })),
        discount: parsedDiscount,
        taxRatePercent,
      }),
    [cart, parsedDiscount, taxRatePercent]
  );

  const parsedPayment = useMemo(() => {
    if (paymentInput.trim() === "") return 0;
    const num = Number(paymentInput);
    if (!Number.isFinite(num) || num < 0) return 0;
    return roundCurrency(num);
  }, [paymentInput]);

  const isDiscountValid =
    Number.isFinite(Number(discountInput || "0")) &&
    Number(discountInput || "0") >= 0 &&
    Number(discountInput || "0") <= totals.subtotal;

  const isPaymentSufficient =
    cart.length > 0 && parsedPayment >= totals.grandtotal;
  const changeAmount = isPaymentSufficient
    ? roundCurrency(parsedPayment - totals.grandtotal)
    : 0;

  const canPay =
    cart.length > 0 &&
    isDiscountValid &&
    isPaymentSufficient &&
    !isSubmitting;

  async function handleCheckout(event?: FormEvent) {
    event?.preventDefault();
    if (!canPay) return;

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/kasir/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
          discount: parsedDiscount,
          payment: parsedPayment,
          request_id: requestId,
        }),
      });

      const payload = (await response.json()) as {
        data?: ReceiptDTO;
        message?: string;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        setFeedback({
          type: "danger",
          message:
            payload.error ?? "Transaksi gagal diproses. Silakan coba lagi.",
        });
        setIsSubmitting(false);
        return;
      }

      setReceipt(payload.data);
      resetTransactionState();
      setFeedback({
        type: "success",
        message: `Transaksi Berhasil (${payload.data.invoice_number})`,
      });
      await fetchProducts(searchQuery);
    } catch {
      setFeedback({
        type: "danger",
        message: "Transaksi gagal diproses. Silakan coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleNewTransaction() {
    setReceipt(null);
    setFeedback(null);
    setTimeout(() => {
      barcodeInputRef.current?.focus();
    }, 50);
  }

  return (
    <>
      <div className="kasir-workspace d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h1 className="h4 fw-bold mb-1">Kasir / Transaksi Baru</h1>
            <p className="text-muted mb-0 small">
              Cari produk atau scan kode barcode untuk menambahkan ke keranjang
            </p>
          </div>
        </div>

        <AlertBanner
          type={feedback?.type ?? "success"}
          message={feedback?.message ?? null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="row g-3 align-items-start">
          {/* KOLOM KIRI: SCAN BARCODE & DAFTAR PRODUK */}
          <div className="col-12 col-lg-7">
            <div className="card">
              <div className="card-header d-flex flex-column gap-2">
                <form onSubmit={handleBarcodeSubmit}>
                  <label
                    htmlFor="barcodeInput"
                    className="form-label small fw-semibold mb-1"
                  >
                    Scan Barcode / Input Kode Produk (Enter)
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light">
                      <i className="ri-barcode-line text-primary" />
                    </span>
                    <input
                      ref={barcodeInputRef}
                      id="barcodeInput"
                      type="text"
                      className="form-control"
                      placeholder="Scan / masukkan kode produk lalu tekan Enter..."
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      disabled={isScanningBarcode || isSubmitting}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={
                        isScanningBarcode ||
                        isSubmitting ||
                        !barcodeInput.trim()
                      }
                    >
                      {isScanningBarcode ? "Mencari..." : "Tambah"}
                    </button>
                  </div>
                </form>

                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light">
                    <i className="ri-search-line text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Cari berdasarkan kode atau nama produk..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void fetchProducts(searchQuery);
                      }
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setSearchQuery("")}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="card-body">
                {isSearching ? (
                  <div className="text-center py-5">
                    <div
                      className="spinner-border text-primary mb-2"
                      role="status"
                    />
                    <div className="text-muted small">Mencari produk...</div>
                  </div>
                ) : products.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="ri-box-3-line fs-1 d-block mb-2 opacity-50" />
                    <div className="fw-medium">
                      {searchQuery
                        ? "Produk tidak ditemukan."
                        : "Belum ada produk aktif yang tersedia."}
                    </div>
                  </div>
                ) : (
                  <div className="row g-2">
                    {products.map((product) => {
                      const isOutOfStock = product.stock <= 0;
                      return (
                        <div
                          key={product.id}
                          className="col-12 col-sm-6 col-xl-4"
                        >
                          <button
                            type="button"
                            className={`card pos-product-card h-100 w-100 text-start border transition ${
                              isOutOfStock
                                ? "bg-light opacity-75"
                                : "bg-white border-secondary-subtle"
                            }`}
                            onClick={() => addProductToCart(product)}
                            disabled={isOutOfStock || isSubmitting}
                          >
                            <ProductVisual
                              name={product.name}
                              category={product.category_name}
                              code={product.code}
                              compact
                            />
                            <div className="pos-product-details">
                            <div className="d-flex justify-content-end align-items-start gap-2 mb-1 w-100">
                              <span
                                className={`badge ${
                                  isOutOfStock
                                    ? "bg-danger-subtle text-danger"
                                    : product.stock <= 10
                                    ? "bg-warning-subtle text-warning-emphasis"
                                    : "bg-success-subtle text-success"
                                }`}
                              >
                                Stok: {formatNumber(product.stock)}
                              </span>
                            </div>
                            <div className="fw-semibold text-dark mb-1">
                              {product.name}
                            </div>
                            <div className="small text-muted mb-2">
                              {product.category_name}
                            </div>
                            <div className="mt-auto fw-bold text-primary">
                              {formatRupiah(product.price)}{" "}
                              <span className="fw-normal text-muted small">
                                / {product.unit}
                              </span>
                            </div>
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: KERANJANG & PEMBAYARAN */}
          <div className="col-12 col-lg-5">
            <form onSubmit={handleCheckout} className="card kasir-checkout-paper">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h2 className="h6 fw-bold mb-0">
                  <i className="ri-shopping-cart-2-line me-1 text-primary" />
                  Keranjang ({cart.length} item)
                </h2>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => setIsResetModalOpen(true)}
                  disabled={cart.length === 0 || isSubmitting}
                >
                  <i className="ri-delete-bin-line me-1" />
                  Reset Keranjang
                </button>
              </div>

              <div className="card-body d-flex flex-column gap-3">
                {cart.length === 0 ? (
                  <div className="text-center py-4 text-muted border rounded bg-light bg-opacity-50">
                    <i className="ri-shopping-basket-2-line fs-2 d-block mb-1 opacity-50" />
                    <span className="small">
                      Keranjang masih kosong. Pilih produk di sebelah kiri.
                    </span>
                  </div>
                ) : (
                  <div
                    className="d-flex flex-column gap-2 overflow-auto"
                    style={{ maxHeight: 320 }}
                  >
                    {cart.map((item) => {
                      const itemSubtotal = roundCurrency(
                        item.price * item.quantity
                      );
                      return (
                        <div
                          key={item.product_id}
                          className="border rounded p-2 bg-light bg-opacity-50 cart-line-item"
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div>
                              <div className="fw-semibold text-dark">
                                {item.name}
                              </div>
                              <div className="small text-muted">
                                {formatRupiah(item.price)} / {item.unit} &middot;
                                Stok: {formatNumber(item.stock)}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0"
                              onClick={() => removeCartItem(item.product_id)}
                              disabled={isSubmitting}
                              title="Hapus item"
                            >
                              <i className="ri-close-circle-line fs-5" />
                            </button>
                          </div>

                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <div
                              className="input-group input-group-sm"
                              style={{ width: 145 }}
                            >
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() =>
                                  stepCartQuantity(item.product_id, -1)
                                }
                                disabled={isSubmitting}
                              >
                                -
                              </button>
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                max={item.stock}
                                className="form-control text-center"
                                aria-label={`Kuantitas ${item.name}`}
                                value={item.quantityText}
                                onChange={(e) =>
                                  handleQuantityInputChange(
                                    item.product_id,
                                    e.target.value
                                  )
                                }
                                onBlur={() =>
                                  handleQuantityInputBlur(item.product_id)
                                }
                                disabled={isSubmitting}
                              />
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() =>
                                  stepCartQuantity(item.product_id, 1)
                                }
                                disabled={
                                  isSubmitting || item.quantity >= item.stock
                                }
                              >
                                +
                              </button>
                            </div>

                            <div className="fw-bold text-dark">
                              {formatRupiah(itemSubtotal)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <hr className="my-1" />

                <div className="d-flex flex-column gap-2">
                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Subtotal</span>
                    <span className="fw-semibold">
                      {formatRupiah(totals.subtotal)}
                    </span>
                  </div>

                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <label
                      htmlFor="discountInput"
                      className="text-muted mb-0 text-nowrap"
                    >
                      Diskon (Rp)
                    </label>
                    <input
                      id="discountInput"
                      type="number"
                      min={0}
                      step="any"
                      className={`form-control form-control-sm text-end ${
                        !isDiscountValid ? "is-invalid" : ""
                      }`}
                      style={{ maxWidth: 160 }}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      disabled={cart.length === 0 || isSubmitting}
                    />
                  </div>
                  {!isDiscountValid && (
                    <div className="text-danger small text-end">
                      Diskon harus bernilai 0 sampai{" "}
                      {formatRupiah(totals.subtotal)}.
                    </div>
                  )}

                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Pajak ({taxRatePercent}%)</span>
                    <span className="fw-semibold">
                      {formatRupiah(totals.tax)}
                    </span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center pt-2 border-top receipt-total-row">
                    <span className="fw-bold fs-6">Grand Total</span>
                    <span className="fw-bold fs-5 text-primary">
                      {formatRupiah(totals.grandtotal)}
                    </span>
                  </div>
                </div>

                <div className="bg-light rounded p-3 d-flex flex-column gap-2 kasir-payment-paper">
                  <div>
                    <label
                      htmlFor="paymentInput"
                      className="form-label fw-semibold mb-1"
                    >
                      Uang Diterima (Rp)
                    </label>
                    <input
                      id="paymentInput"
                      type="number"
                      min={0}
                      step="any"
                      className="form-control form-control-lg text-end fw-bold"
                      placeholder="0"
                      value={paymentInput}
                      onChange={(e) => setPaymentInput(e.target.value)}
                      disabled={cart.length === 0 || isSubmitting}
                    />
                  </div>

                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted">Kembalian</span>
                    <span className="fw-bold fs-6 text-success">
                      {formatRupiah(changeAmount)}
                    </span>
                  </div>

                  {cart.length > 0 &&
                    paymentInput !== "" &&
                    !isPaymentSufficient && (
                      <div className="text-danger small fw-medium">
                        <i className="ri-error-warning-line me-1" />
                        Pembayaran belum mencukupi.
                      </div>
                    )}
                </div>

                <button
                  type="submit"
                  className="btn btn-success btn-lg w-100 fw-bold"
                  disabled={!canPay}
                >
                  {isSubmitting ? (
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
                      <i className="ri-bank-card-line me-1" />
                      BAYAR
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Reset Keranjang"
        message="Yakin ingin mengosongkan keranjang?"
        confirmLabel="Ya, Kosongkan"
        confirmVariant="danger"
        onConfirm={resetTransactionState}
        onClose={() => setIsResetModalOpen(false)}
      />

      <ReceiptModal
        receipt={receipt}
        onNewTransaction={handleNewTransaction}
      />
    </>
  );
}
