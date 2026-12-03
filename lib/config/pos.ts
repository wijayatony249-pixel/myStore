export function getPosTaxRatePercent(): number {
  const raw = process.env.POS_TAX_RATE ?? "0";
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return 0;
  }
  return Math.round(parsed * 100) / 100;
}

export const POS_TAX_RATE_PERCENT = getPosTaxRatePercent();
