import { prisma } from "@/lib/prisma";
import { LOW_STOCK_THRESHOLD } from "@/lib/utils/format";

const TZ_OFFSET = "+07:00"; // Asia/Jakarta

function todayRange(now: Date): { start: Date; end: Date } {
  const jakartaStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return {
    start: new Date(`${jakartaStr}T00:00:00.000${TZ_OFFSET}`),
    end: new Date(`${jakartaStr}T23:59:59.999${TZ_OFFSET}`),
  };
}

function dateRangeNDays(now: Date, days: number): { start: Date; end: Date } {
  const jakartaStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const todayUtc = new Date(`${jakartaStr}T23:59:59.999${TZ_OFFSET}`);
  const startStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000));
  const startUtc = new Date(`${startStr}T00:00:00.000${TZ_OFFSET}`);
  return { start: startUtc, end: todayUtc };
}

export interface DailyChartPoint {
  dateStr: string; // "YYYY-MM-DD"
  total: number;
  count: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  productCode: string;
  unit: string;
  totalQty: number;
  totalRevenue: number;
}

export interface LowStockProduct {
  id: number;
  code: string;
  name: string;
  stock: number;
  unit: string;
  categoryName: string;
}

export interface AdminDashboardData {
  todaySales: number;
  todayTransactionCount: number;
  totalActiveProducts: number;
  lowStockCount: number;
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  chart7: DailyChartPoint[];
  chart30: DailyChartPoint[];
}

export interface CashierDashboardData {
  todaySales: number;
  todayTransactionCount: number;
}

/** Fill zeros for dates that have no transactions */
function fillChartGaps(
  raw: {
    dateKey: string;
    total: string | number;
    count: string | number;
  }[],
  start: Date,
  end: Date
): DailyChartPoint[] {
  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const map = new Map<string, { total: number; count: number }>();

  for (const row of raw) {
    map.set(row.dateKey, {
      total: Number(row.total),
      count: Number(row.count),
    });
  }

  const result: DailyChartPoint[] = [];
  const cursor = new Date(start);
  // Normalize cursor to Jakarta midnight
  while (cursor <= end) {
    const dateStr = dateFormatter.format(cursor);
    const data = map.get(dateStr) ?? { total: 0, count: 0 };
    result.push({ dateStr, total: data.total, count: data.count });
    cursor.setTime(cursor.getTime() + 24 * 60 * 60 * 1000);
  }

  return result;
}

export async function getAdminDashboardData(
  now: Date = new Date()
): Promise<AdminDashboardData> {
  const { start: todayStart, end: todayEnd } = todayRange(now);
  const range7 = dateRangeNDays(now, 7);
  const range30 = dateRangeNDays(now, 30);

  const [
    todayAgg,
    totalActiveProducts,
    lowStockCount,
    lowStockProducts,
    topItemsRaw,
    chart7Raw,
    chart30Raw,
  ] = await Promise.all([
    // 1. Today's completed sales aggregate
    prisma.transaction.aggregate({
      where: {
        status: "completed",
        transaction_date: { gte: todayStart, lte: todayEnd },
      },
      _sum: { grandtotal: true },
      _count: { id: true },
    }),

    // 2. Total active products
    prisma.product.count({ where: { is_active: true } }),

    // 3. Low stock count
    prisma.product.count({
      where: { is_active: true, stock: { lte: LOW_STOCK_THRESHOLD } },
    }),

    // 4. Low stock product list (top 10 by stock asc)
    prisma.product.findMany({
      where: { is_active: true, stock: { lte: LOW_STOCK_THRESHOLD } },
      orderBy: { stock: "asc" },
      take: 10,
      select: {
        id: true,
        code: true,
        name: true,
        stock: true,
        unit: true,
        category: { select: { name: true } },
      },
    }),

    // 5. Top 5 products, ranked by quantity and valued using item price snapshots
    prisma.$queryRaw<
      Array<{
        product_id: number;
        totalQty: string | number;
        totalRevenue: string | number;
      }>
    >`
      SELECT
        ti.product_id AS product_id,
        SUM(ti.quantity) AS totalQty,
        SUM(ti.quantity * ti.price) AS totalRevenue
      FROM transaction_items ti
      INNER JOIN transactions t ON t.id = ti.transaction_id
      WHERE t.status = 'completed'
        AND t.transaction_date >= ${range30.start}
        AND t.transaction_date <= ${range30.end}
      GROUP BY ti.product_id
      ORDER BY totalQty DESC
      LIMIT 5
    `,

    // 6. Chart 7 days, grouped by database date
    prisma.$queryRaw<
      Array<{ dateKey: string; total: string | number; count: string | number }>
    >`
      SELECT
        DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR)) AS dateKey,
        SUM(grandtotal) AS total,
        COUNT(*) AS count
      FROM transactions
      WHERE status = 'completed'
        AND transaction_date >= ${range7.start}
        AND transaction_date <= ${range7.end}
      GROUP BY DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR))
      ORDER BY DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR)) ASC
    `,

    // 7. Chart 30 days, grouped by database date
    prisma.$queryRaw<
      Array<{ dateKey: string; total: string | number; count: string | number }>
    >`
      SELECT
        DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR)) AS dateKey,
        SUM(grandtotal) AS total,
        COUNT(*) AS count
      FROM transactions
      WHERE status = 'completed'
        AND transaction_date >= ${range30.start}
        AND transaction_date <= ${range30.end}
      GROUP BY DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR))
      ORDER BY DATE(DATE_ADD(transaction_date, INTERVAL 7 HOUR)) ASC
    `,
  ]);

  // Resolve top products (fetch product details)
  const productIds = topItemsRaw.map((i) => Number(i.product_id));
  const productsMap =
    productIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, code: true, name: true, unit: true },
        }).then((rows) => new Map(rows.map((r) => [r.id, r])))
      : new Map<number, { id: number; code: string; name: string; unit: string }>();

  const topProducts: TopProduct[] = topItemsRaw.map((item) => {
    const productId = Number(item.product_id);
    const p = productsMap.get(productId);
    return {
      productId,
      productName: p?.name ?? "(produk dihapus)",
      productCode: p?.code ?? "-",
      unit: p?.unit ?? "-",
      totalQty: Number(item.totalQty ?? 0),
      totalRevenue: Number(item.totalRevenue ?? 0),
    };
  });

  const lowStockMapped: LowStockProduct[] = lowStockProducts.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    stock: Number(p.stock),
    unit: p.unit,
    categoryName: p.category.name,
  }));

  return {
    todaySales: Number(todayAgg._sum.grandtotal ?? 0),
    todayTransactionCount: todayAgg._count.id,
    totalActiveProducts,
    lowStockCount,
    topProducts,
    lowStockProducts: lowStockMapped,
    chart7: fillChartGaps(
      chart7Raw.map((r) => ({
        dateKey: String(r.dateKey).slice(0, 10),
        total: r.total,
        count: r.count,
      })),
      range7.start,
      range7.end
    ),
    chart30: fillChartGaps(
      chart30Raw.map((r) => ({
        dateKey: String(r.dateKey).slice(0, 10),
        total: r.total,
        count: r.count,
      })),
      range30.start,
      range30.end
    ),
  };
}

export async function getCashierDashboardData(
  userId: number,
  now: Date = new Date()
): Promise<CashierDashboardData> {
  const { start: todayStart, end: todayEnd } = todayRange(now);

  const agg = await prisma.transaction.aggregate({
    where: {
      status: "completed",
      user_id: userId,
      transaction_date: { gte: todayStart, lte: todayEnd },
    },
    _sum: { grandtotal: true },
    _count: { id: true },
  });

  return {
    todaySales: Number(agg._sum.grandtotal ?? 0),
    todayTransactionCount: agg._count.id,
  };
}
