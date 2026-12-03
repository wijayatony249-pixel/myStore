import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { PaginatedResult } from "@/lib/services/category.service";
import { roundCurrency, roundQuantity } from "@/lib/utils/pos-math";
import {
  resolveReportRange,
  type ReportFilterInput,
  type ResolvedReportRange,
} from "@/lib/validations/report";

export interface ReportSummaryDTO {
  transactionCount: number;
  subtotal: number;
  discount: number;
  tax: number;
  grandtotal: number;
}

export interface ReportTransactionRowDTO {
  id: number;
  invoice_number: string;
  transaction_date: string;
  cashier_name: string;
  subtotal: number;
  discount: number;
  tax: number;
  grandtotal: number;
}

export interface ProductReportRowDTO {
  product_id: number;
  code: string;
  name: string;
  category_name: string;
  qty_sold: number;
  revenue: number;
}

export interface CategoryReportRowDTO {
  category_id: number;
  category_name: string;
  qty_sold: number;
  revenue: number;
}

export interface CashierReportRowDTO {
  user_id: number;
  name: string;
  username: string;
  transaction_count: number;
  subtotal: number;
  discount: number;
  tax: number;
  grandtotal: number;
}

export interface SalesReportData {
  range: {
    period: ResolvedReportRange["period"];
    periodLabel: string;
    startDateStr: string;
    endDateStr: string;
  };
  summary: ReportSummaryDTO;
  transactions: PaginatedResult<ReportTransactionRowDTO>;
  byProduct: ProductReportRowDTO[];
  byCategory: CategoryReportRowDTO[];
  byCashier: CashierReportRowDTO[];
}

export interface SalesReportExportData {
  range: SalesReportData["range"];
  generatedAt: string;
  summary: ReportSummaryDTO;
  byProduct: ProductReportRowDTO[];
  byCategory: CategoryReportRowDTO[];
  byCashier: CashierReportRowDTO[];
}

function buildValidTransactionWhere(
  range: ResolvedReportRange
): Prisma.TransactionWhereInput {
  return {
    status: "completed",
    transaction_date: {
      gte: range.startUtc,
      lte: range.endUtc,
    },
  };
}

async function getAggregatedBreakdowns(where: Prisma.TransactionWhereInput): Promise<{
  summary: ReportSummaryDTO;
  byProduct: ProductReportRowDTO[];
  byCategory: CategoryReportRowDTO[];
  byCashier: CashierReportRowDTO[];
}> {
  const [summaryAgg, productGroups, cashierGroups] = await Promise.all([
    prisma.transaction.aggregate({
      where,
      _count: { _all: true },
      _sum: {
        subtotal: true,
        discount: true,
        tax: true,
        grandtotal: true,
      },
    }),
    prisma.transactionItem.groupBy({
      by: ["product_id"],
      where: {
        transaction: where,
      },
      _sum: {
        quantity: true,
        subtotal: true,
      },
    }),
    prisma.transaction.groupBy({
      by: ["user_id"],
      where,
      _count: { _all: true },
      _sum: {
        subtotal: true,
        discount: true,
        tax: true,
        grandtotal: true,
      },
    }),
  ]);

  const summary: ReportSummaryDTO = {
    transactionCount: summaryAgg._count._all,
    subtotal: roundCurrency(Number(summaryAgg._sum.subtotal ?? 0)),
    discount: roundCurrency(Number(summaryAgg._sum.discount ?? 0)),
    tax: roundCurrency(Number(summaryAgg._sum.tax ?? 0)),
    grandtotal: roundCurrency(Number(summaryAgg._sum.grandtotal ?? 0)),
  };

  const productIds = productGroups.map((g) => g.product_id);
  const userIds = cashierGroups.map((g) => g.user_id);

  const [products, users] = await Promise.all([
    productIds.length > 0
      ? prisma.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            code: true,
            name: true,
            category: {
              select: { id: true, name: true },
            },
          },
        })
      : Promise.resolve([]),
    userIds.length > 0
      ? prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, username: true },
        })
      : Promise.resolve([]),
  ]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  const categoryAccumulator = new Map<
    number,
    { category_id: number; category_name: string; qty_sold: number; revenue: number }
  >();

  const byProduct: ProductReportRowDTO[] = productGroups
    .map((group) => {
      const product = productMap.get(group.product_id);
      const qtySold = roundQuantity(Number(group._sum.quantity ?? 0));
      const revenue = roundCurrency(Number(group._sum.subtotal ?? 0));
      const categoryId = product?.category.id ?? 0;
      const categoryName = product?.category.name ?? "Tanpa Kategori";

      const prevCategory = categoryAccumulator.get(categoryId);
      if (prevCategory) {
        prevCategory.qty_sold = roundQuantity(prevCategory.qty_sold + qtySold);
        prevCategory.revenue = roundCurrency(prevCategory.revenue + revenue);
      } else {
        categoryAccumulator.set(categoryId, {
          category_id: categoryId,
          category_name: categoryName,
          qty_sold: qtySold,
          revenue,
        });
      }

      return {
        product_id: group.product_id,
        code: product?.code ?? "-",
        name: product?.name ?? "Produk Tidak Diketahui",
        category_name: categoryName,
        qty_sold: qtySold,
        revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const byCategory: CategoryReportRowDTO[] = Array.from(
    categoryAccumulator.values()
  ).sort((a, b) => b.revenue - a.revenue);

  const byCashier: CashierReportRowDTO[] = cashierGroups
    .map((group) => {
      const user = userMap.get(group.user_id);
      return {
        user_id: group.user_id,
        name: user?.name ?? "Pengguna Tidak Diketahui",
        username: user?.username ?? "-",
        transaction_count: group._count._all,
        subtotal: roundCurrency(Number(group._sum.subtotal ?? 0)),
        discount: roundCurrency(Number(group._sum.discount ?? 0)),
        tax: roundCurrency(Number(group._sum.tax ?? 0)),
        grandtotal: roundCurrency(Number(group._sum.grandtotal ?? 0)),
      };
    })
    .sort((a, b) => b.grandtotal - a.grandtotal);

  return {
    summary,
    byProduct,
    byCategory,
    byCashier,
  };
}

export async function getSalesReport(
  filter: ReportFilterInput
): Promise<SalesReportData> {
  const range = resolveReportRange(filter);
  const where = buildValidTransactionWhere(range);

  const [breakdowns, totalItems] = await Promise.all([
    getAggregatedBreakdowns(where),
    prisma.transaction.count({ where }),
  ]);

  const pageSize = filter.pageSize;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(filter.page, totalPages);

  const rows =
    totalItems > 0
      ? await prisma.transaction.findMany({
          where,
          select: {
            id: true,
            invoice_number: true,
            transaction_date: true,
            subtotal: true,
            discount: true,
            tax: true,
            grandtotal: true,
            user: {
              select: { name: true },
            },
          },
          orderBy: [{ transaction_date: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        })
      : [];

  return {
    range: {
      period: range.period,
      periodLabel: range.periodLabel,
      startDateStr: range.startDateStr,
      endDateStr: range.endDateStr,
    },
    summary: breakdowns.summary,
    transactions: {
      items: rows.map((row) => ({
        id: row.id,
        invoice_number: row.invoice_number,
        transaction_date: row.transaction_date.toISOString(),
        cashier_name: row.user.name,
        subtotal: Number(row.subtotal),
        discount: Number(row.discount),
        tax: Number(row.tax),
        grandtotal: Number(row.grandtotal),
      })),
      totalItems,
      totalPages,
      page,
      pageSize,
    },
    byProduct: breakdowns.byProduct,
    byCategory: breakdowns.byCategory,
    byCashier: breakdowns.byCashier,
  };
}

export async function getSalesReportForExport(
  filter: ReportFilterInput
): Promise<SalesReportExportData> {
  const range = resolveReportRange(filter);
  const where = buildValidTransactionWhere(range);
  const breakdowns = await getAggregatedBreakdowns(where);

  return {
    range: {
      period: range.period,
      periodLabel: range.periodLabel,
      startDateStr: range.startDateStr,
      endDateStr: range.endDateStr,
    },
    generatedAt: new Date().toISOString(),
    summary: breakdowns.summary,
    byProduct: breakdowns.byProduct,
    byCategory: breakdowns.byCategory,
    byCashier: breakdowns.byCashier,
  };
}
