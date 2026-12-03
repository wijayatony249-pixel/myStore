import { Prisma } from "@prisma/client";
import { ROLES, type UserRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import {
  ServiceError,
  type PaginatedResult,
} from "@/lib/services/category.service";
import type { ReceiptDTO } from "@/lib/services/pos.service";

export interface TransactionSummaryDTO {
  id: number;
  invoice_number: string;
  transaction_date: string;
  user_id: number;
  cashier_name: string;
  subtotal: number;
  discount: number;
  tax: number;
  grandtotal: number;
  status: "completed" | "void";
}

export interface TransactionDetailDTO extends ReceiptDTO {
  user_id: number;
  status: "completed" | "void";
  created_at: string;
  updated_at: string;
}

export interface CashierOption {
  id: number;
  name: string;
  username: string;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseJakartaDateStart(dateStr?: string): Date | undefined {
  if (!dateStr || !DATE_REGEX.test(dateStr)) return undefined;
  const date = new Date(`${dateStr}T00:00:00.000+07:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function parseJakartaDateEnd(dateStr?: string): Date | undefined {
  if (!dateStr || !DATE_REGEX.test(dateStr)) return undefined;
  const date = new Date(`${dateStr}T23:59:59.999+07:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function getCashierOptions(): Promise<CashierOption[]> {
  return prisma.user.findMany({
    where: { role: ROLES.KASIR },
    select: {
      id: true,
      name: true,
      username: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function listTransactions(params: {
  currentUserId: number;
  currentUserRole: UserRole;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  cashierId?: number;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<TransactionSummaryDTO>> {
  const pageSize = Math.min(Math.max(params.pageSize ?? 10, 1), 50);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const search = params.search?.trim() ?? "";

  const where: Prisma.TransactionWhereInput = {};

  // Kasir hanya boleh melihat transaksi miliknya sendiri (enforced server-side)
  if (params.currentUserRole !== ROLES.ADMIN) {
    where.user_id = params.currentUserId;
  } else if (params.cashierId && params.cashierId > 0) {
    where.user_id = params.cashierId;
  }

  if (search) {
    where.invoice_number = {
      contains: search,
    };
  }

  const startDate = parseJakartaDateStart(params.dateFrom);
  const endDate = parseJakartaDateEnd(params.dateTo);
  if (startDate || endDate) {
    where.transaction_date = {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {}),
    };
  }

  const totalItems = await prisma.transaction.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.transaction.findMany({
    where,
    select: {
      id: true,
      invoice_number: true,
      transaction_date: true,
      user_id: true,
      subtotal: true,
      discount: true,
      tax: true,
      grandtotal: true,
      status: true,
      user: {
        select: { name: true },
      },
    },
    orderBy: [{ transaction_date: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const items: TransactionSummaryDTO[] = rows.map((row) => ({
    id: row.id,
    invoice_number: row.invoice_number,
    transaction_date: row.transaction_date.toISOString(),
    user_id: row.user_id,
    cashier_name: row.user.name,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    tax: Number(row.tax),
    grandtotal: Number(row.grandtotal),
    status: row.status,
  }));

  return {
    items,
    totalItems,
    totalPages,
    page,
    pageSize,
  };
}

export async function getTransactionDetailForUser(params: {
  transactionId: number;
  currentUserId: number;
  currentUserRole: UserRole;
}): Promise<TransactionDetailDTO> {
  const tx = await prisma.transaction.findUnique({
    where: { id: params.transactionId },
    select: {
      id: true,
      invoice_number: true,
      user_id: true,
      transaction_date: true,
      subtotal: true,
      discount: true,
      tax: true,
      grandtotal: true,
      payment: true,
      change: true,
      status: true,
      created_at: true,
      updated_at: true,
      user: {
        select: { name: true },
      },
      items: {
        select: {
          product_id: true,
          price: true,
          quantity: true,
          subtotal: true,
          product: {
            select: {
              code: true,
              name: true,
              unit: true,
            },
          },
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!tx) {
    throw new ServiceError("Transaksi tidak ditemukan.", 404);
  }

  // Tolak akses jika Kasir mencoba membuka transaksi milik kasir lain
  if (
    params.currentUserRole !== ROLES.ADMIN &&
    tx.user_id !== params.currentUserId
  ) {
    throw new ServiceError(
      "Anda tidak memiliki akses ke transaksi ini.",
      403
    );
  }

  const subtotal = Number(tx.subtotal);
  const discount = Number(tx.discount);
  const tax = Number(tx.tax);
  const taxable = Math.max(0, subtotal - discount);
  const inferredTaxRate =
    taxable > 0 && tax > 0 ? Math.round((tax / taxable) * 10000) / 100 : 0;

  return {
    id: tx.id,
    invoice_number: tx.invoice_number,
    user_id: tx.user_id,
    transaction_date: tx.transaction_date.toISOString(),
    cashier_name: tx.user.name,
    items: tx.items.map((item) => ({
      product_id: item.product_id,
      code: item.product.code,
      name: item.product.name,
      unit: item.product.unit,
      price: Number(item.price),
      quantity: Number(item.quantity),
      subtotal: Number(item.subtotal),
    })),
    subtotal,
    discount,
    tax_rate: inferredTaxRate,
    tax,
    grandtotal: Number(tx.grandtotal),
    payment: Number(tx.payment),
    change: Number(tx.change),
    status: tx.status,
    created_at: tx.created_at.toISOString(),
    updated_at: tx.updated_at.toISOString(),
  };
}

export async function voidTransaction(transactionId: number): Promise<{
  id: number;
  invoice_number: string;
  status: "void";
}> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id: transactionId },
        select: {
          id: true,
          invoice_number: true,
          status: true,
          items: {
            select: {
              product_id: true,
              quantity: true,
            },
          },
        },
      });

      if (!existing) {
        throw new ServiceError("Transaksi tidak ditemukan.", 404);
      }

      if (existing.status === "void") {
        throw new ServiceError("Transaksi sudah dibatalkan.", 409);
      }

      // Atomic conditional update untuk mencegah double void secara konkuren
      const updated = await tx.transaction.updateMany({
        where: {
          id: transactionId,
          status: "completed",
        },
        data: {
          status: "void",
        },
      });

      if (updated.count !== 1) {
        throw new ServiceError("Transaksi sudah dibatalkan.", 409);
      }

      // Kembalikan stok sesuai transaction_items.quantity
      for (const item of existing.items) {
        const restored = await tx.product.updateMany({
          where: { id: item.product_id },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });

        if (restored.count !== 1) {
          throw new ServiceError(
            "Transaksi gagal dibatalkan. Silakan coba lagi.",
            500
          );
        }
      }

      return {
        id: existing.id,
        invoice_number: existing.invoice_number,
        status: "void",
      };
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    console.error("Void transaction failed:", error);
    throw new ServiceError(
      "Transaksi gagal dibatalkan. Silakan coba lagi.",
      500
    );
  }
}
