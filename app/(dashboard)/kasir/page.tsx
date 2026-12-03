import { requireSession } from "@/lib/auth/guards";
import { getPosTaxRatePercent } from "@/lib/config/pos";
import { searchPosProducts } from "@/lib/services/pos.service";
import { KasirClient } from "@/components/kasir/KasirClient";

export default async function KasirPage() {
  await requireSession();

  const [initialProducts, taxRatePercent] = await Promise.all([
    searchPosProducts({ limit: 24 }),
    Promise.resolve(getPosTaxRatePercent()),
  ]);

  return (
    <KasirClient
      initialProducts={initialProducts}
      taxRatePercent={taxRatePercent}
    />
  );
}
