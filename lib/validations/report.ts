import { z } from "zod";

export const REPORT_PERIODS = ["today", "week", "month", "custom"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const reportFilterSchema = z
  .object({
    period: z.enum(REPORT_PERIODS).default("today"),
    startDate: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" ? undefined : v))
      .refine(
        (v) => !v || DATE_REGEX.test(v),
        "Format tanggal mulai tidak valid."
      ),
    endDate: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v === "" ? undefined : v))
      .refine(
        (v) => !v || DATE_REGEX.test(v),
        "Format tanggal akhir tidak valid."
      ),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
  })
  .superRefine((data, ctx) => {
    if (data.period === "custom") {
      if (!data.startDate || !data.endDate) {
        ctx.addIssue({
          code: "custom",
          message:
            "Tanggal mulai dan tanggal akhir wajib diisi untuk rentang kustom.",
          path: ["startDate"],
        });
        return;
      }
      if (data.startDate > data.endDate) {
        ctx.addIssue({
          code: "custom",
          message: "Tanggal mulai tidak boleh lebih besar dari tanggal akhir.",
          path: ["startDate"],
        });
      }
    }
  });

export type ReportFilterInput = z.infer<typeof reportFilterSchema>;

export interface ResolvedReportRange {
  period: ReportPeriod;
  periodLabel: string;
  startDateStr: string;
  endDateStr: string;
  startUtc: Date;
  endUtc: Date;
}

function formatJakartaYmd(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return utc.toISOString().slice(0, 10);
}

export function resolveReportRange(
  input: Pick<ReportFilterInput, "period" | "startDate" | "endDate">,
  now: Date = new Date()
): ResolvedReportRange {
  const todayYmd = formatJakartaYmd(now);
  let startDateStr = todayYmd;
  let endDateStr = todayYmd;
  let periodLabel = "Hari Ini";

  if (input.period === "today") {
    startDateStr = todayYmd;
    endDateStr = todayYmd;
    periodLabel = "Hari Ini";
  } else if (input.period === "week") {
    const [y, m, d] = todayYmd.split("-").map(Number);
    const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startDateStr = addDaysToYmd(todayYmd, diffToMonday);
    endDateStr = todayYmd;
    periodLabel = "Minggu Ini";
  } else if (input.period === "month") {
    startDateStr = `${todayYmd.slice(0, 7)}-01`;
    endDateStr = todayYmd;
    periodLabel = "Bulan Ini";
  } else if (input.period === "custom" && input.startDate && input.endDate) {
    startDateStr = input.startDate;
    endDateStr = input.endDate;
    periodLabel = "Rentang Kustom";
  }

  const startUtc = new Date(`${startDateStr}T00:00:00.000+07:00`);
  const endUtc = new Date(`${endDateStr}T23:59:59.999+07:00`);

  return {
    period: input.period,
    periodLabel,
    startDateStr,
    endDateStr,
    startUtc,
    endUtc,
  };
}

export function extractReportQueryInput(params: {
  period?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  page?: string | null;
  pageSize?: string | null;
}) {
  return reportFilterSchema.safeParse({
    period: params.period ?? "today",
    startDate: params.startDate ?? undefined,
    endDate: params.endDate ?? undefined,
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
  });
}

