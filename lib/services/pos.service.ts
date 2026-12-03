import { Prisma } from "@prisma/client";
import { getPosTaxRatePercent } from "@/lib/config/pos";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/services/category.service";
import {
  calculateTransactionTotals,
  roundCurrency,
  roundQuantity,
} from "@/lib/utils/pos-math";
import type { CheckoutInput } from "@/lib/validations/pos";

export interface PosProductDTO {
  id: number;
  code: string;
  name: string;
  category_name: string;
  price: number;
  stock: number;
  unit: string;
}

export interface ReceiptItemDTO {
  product_id: number;
  code: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface ReceiptDTO {
  id: number;
  invoice_number: string;
  transaction_date: string;
  cashier_name: string;
  items: ReceiptItemDTO[];
  subtotal: number;
  discount: number;
  tax_rate: number;
  tax: number;
  grandtotal: number;
  payment: number;
  change: number;
  status: "completed" | "void";
}

interface IdempotencyEntry {
  promise: Promise<ReceiptDTO>;
  createdAt: number;
}

const idempotencyCache = new Map<string, IdempotencyEntry>();
const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000;

function cleanupIdempotencyCache() {
  const now = Date.now();
  for (const [key, entry] of idempotencyCache.entries()) {
    if (now - entry.createdAt > IDEMPOTENCY_TTL_MS) {
      idempotencyCache.delete(key);
    }
  }
}

function getDatePrefixForInvoice(date: Date): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const yyyymmdd = formatter.format(date).replace(/-/g, "");
  return `INV-${yyyymmdd}-`;
}

function isInvoiceUniqueCollision(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }
  if (error.code !== "P2002") {
    return false;
  }
  const target = String(error.meta?.target ?? "");
  return target.includes("invoice_number") || target === "";
}

export async function searchPosProducts(params: {
  query?: string;
  limit?: number;
}): Promise<PosProductDTO[]> {
  const q = params.query?.trim() ?? "";
  const limit = Math.min(Math.max(params.limit ?? 24, 1), 50);

  const rows = await prisma.product.findMany({
    where: {
      is_active: true,
      ...(q
        ? {
            OR: [
              { code: { contains: q } },
              { name: { contains: q } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      code: true,
      name: true,
      price: true,
      stock: true,
      unit: true,
      category: {
        select: { name: true },
      },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: limit,
  });

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    category_name: row.category.name,
    price: Number(row.price),
    stock: Number(row.stock),
    unit: row.unit,
  }));
}

export async function findActiveProductByCode(
  code: string
): Promise<PosProductDTO | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;

  const row = await prisma.product.findFirst({
    where: {
      code: trimmed,
      is_active: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
      price: true,
      stock: true,
      unit: true,
      category: {
        select: { name: true },
      },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category_name: row.category.name,
    price: Number(row.price),
    stock: Number(row.stock),
    unit: row.unit,
  };
}

async function executeCheckoutTransaction(
  userId: number,
  cashierName: string,
  input: CheckoutInput
): Promise<ReceiptDTO> {
  // Gabungkan duplikat product_id dari request agar validasi stok akurat
  const quantityByProduct = new Map<number, number>();
  for (const item of input.items) {
    const qty = roundQuantity(item.quantity);
    if (qty <= 0) {
      throw new ServiceError("Kuantitas item harus lebih dari 0.", 400);
    }
    const existing = quantityByProduct.get(item.product_id) ?? 0;
    quantityByProduct.set(item.product_id, roundQuantity(existing + qty));
  }

  const productIds = Array.from(quantityByProduct.keys());
  const taxRatePercent = getPosTaxRatePercent();
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            code: true,
            name: true,
            price: true,
            stock: true,
            unit: true,
            is_active: true,
          },
        });

        const productMap = new Map(products.map((p) => [p.id, p]));

        const verifiedItems: Array<{
          product: (typeof products)[number];
          quantity: number;
          price: number;
          subtotal: number;
        }> = [];

        for (const [productId, requestedQty] of quantityByProduct.entries()) {
          const product = productMap.get(productId);
          if (!product) {
            throw new ServiceError("Produk tidak ditemukan.", 404);
          }
          if (!product.is_active) {
            throw new ServiceError(
              `Produk "${product.name}" sudah tidak aktif dan tidak dapat dijual.`,
              400
            );
          }

          const availableStock = Number(product.stock);
          if (availableStock <= 0) {
            throw new ServiceError(
              `Stok produk "${product.name}" habis.`,
              400
            );
          }
          if (availableStock < requestedQty) {
            throw new ServiceError(
              `Stok "${product.name}" tidak mencukupi. Stok tersedia: ${availableStock}`,
              400
            );
          }

          const actualPrice = Number(product.price);
          const itemSubtotal = roundCurrency(actualPrice * requestedQty);

          verifiedItems.push({
            product,
            quantity: requestedQty,
            price: actualPrice,
            subtotal: itemSubtotal,
          });
        }

        const rawSubtotal = roundCurrency(
          verifiedItems.reduce((sum, item) => sum + item.subtotal, 0)
        );
        const requestedDiscount = roundCurrency(input.discount);
        if (requestedDiscount < 0) {
          throw new ServiceError("Diskon tidak boleh negatif.", 400);
        }
        if (requestedDiscount > rawSubtotal) {
          throw new ServiceError(
            "Diskon tidak boleh melebihi subtotal transaksi.",
            400
          );
        }

        const totals = calculateTransactionTotals({
          items: verifiedItems.map((i) => ({
            price: i.price,
            quantity: i.quantity,
          })),
          discount: requestedDiscount,
          taxRatePercent,
        });

        const paymentAmount = roundCurrency(input.payment);
        if (paymentAmount < totals.grandtotal) {
          throw new ServiceError("Pembayaran belum mencukupi.", 400);
        }

        const changeAmount = roundCurrency(paymentAmount - totals.grandtotal);
        const now = new Date();
        const invoicePrefix = getDatePrefixForInvoice(now);

        const latestToday = await tx.transaction.findFirst({
          where: {
            invoice_number: {
              startsWith: invoicePrefix,
            },
          },
          orderBy: {
            invoice_number: "desc",
          },
          select: {
            invoice_number: true,
          },
        });

        let nextSequence = 1;
        if (latestToday) {
          const seqPart = latestToday.invoice_number.slice(
            invoicePrefix.length
          );
          const parsedSeq = Number.parseInt(seqPart, 10);
          if (Number.isFinite(parsedSeq) && parsedSeq > 0) {
            nextSequence = parsedSeq + 1;
          }
        }
        const invoiceNumber = `${invoicePrefix}${String(nextSequence).padStart(4, "0")}`;

        // Kurangi stok secara atomik dengan syarat is_active = true dan stock >= quantity
        for (const item of verifiedItems) {
          const decremented = await tx.product.updateMany({
            where: {
              id: item.product.id,
              is_active: true,
              stock: {
                gte: item.quantity.toFixed(2),
              },
            },
            data: {
              stock: {
                decrement: item.quantity.toFixed(2),
              },
            },
          });

          if (decremented.count !== 1) {
            throw new ServiceError(
              `Stok produk "${item.product.name}" tidak mencukupi.`,
              409
            );
          }
        }

        const createdTransaction = await tx.transaction.create({
          data: {
            invoice_number: invoiceNumber,
            user_id: userId,
            transaction_date: now,
            subtotal: totals.subtotal.toFixed(2),
            discount: totals.discount.toFixed(2),
            tax: totals.tax.toFixed(2),
            grandtotal: totals.grandtotal.toFixed(2),
            payment: paymentAmount.toFixed(2),
            change: changeAmount.toFixed(2),
            status: "completed",
            items: {
              create: verifiedItems.map((item) => ({
                product_id: item.product.id,
                price: item.price.toFixed(2),
                quantity: item.quantity.toFixed(2),
                subtotal: item.subtotal.toFixed(2),
              })),
            },
          },
          select: {
            id: true,
            invoice_number: true,
            transaction_date: true,
          },
        });

        return {
          id: createdTransaction.id,
          invoice_number: createdTransaction.invoice_number,
          transaction_date: createdTransaction.transaction_date.toISOString(),
          cashier_name: cashierName,
          items: verifiedItems.map((item) => ({
            product_id: item.product.id,
            code: item.product.code,
            name: item.product.name,
            unit: item.product.unit,
            price: item.price,
            quantity: item.quantity,
            subtotal: item.subtotal,
          })),
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax_rate: totals.taxRate,
          tax: totals.tax,
          grandtotal: totals.grandtotal,
          payment: paymentAmount,
          change: changeAmount,
          status: "completed",
        };
      });
    } catch (error) {
      if (error instanceof ServiceError) {
        throw error;
      }
      if (isInvoiceUniqueCollision(error) && attempt < maxAttempts) {
        continue;
      }
      console.error("Checkout transaction failed:", error);
      throw new ServiceError(
        "Transaksi gagal diproses. Silakan coba lagi.",
        500
      );
    }
  }

  throw new ServiceError(
    "Transaksi gagal diproses. Silakan coba lagi.",
    500
  );
}

export async function processCheckout(
  userId: number,
  cashierName: string,
  input: CheckoutInput
): Promise<ReceiptDTO> {
  if (!input.request_id) {
    return executeCheckoutTransaction(userId, cashierName, input);
  }

  cleanupIdempotencyCache();
  const cacheKey = `${userId}:${input.request_id}`;
  const existing = idempotencyCache.get(cacheKey);
  if (existing) {
    return existing.promise;
  }

  const promise = executeCheckoutTransaction(userId, cashierName, input).catch(
    (err) => {
      // Hapus cache bila transaksi gagal agar kasir bisa memperbaiki dan mencoba ulang
      idempotencyCache.delete(cacheKey);
      throw err;
    }
  );

  idempotencyCache.set(cacheKey, { promise, createdAt: Date.now() });
  return promise;
}
