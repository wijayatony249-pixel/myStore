"use client";

interface ProductVisualProps {
  name: string;
  category?: string;
  code?: string;
  compact?: boolean;
}

const PRODUCT_PHOTOS = {
  water: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85",
  tea: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85",
  snack: "https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=900&q=85",
  rice: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=85",
  sugar: "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=900&q=85",
  grocery: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85",
} as const;

function resolvePhoto(name: string, category = "") {
  const value = `${name} ${category}`.toLowerCase();
  if (/air mineral|air minum|water|aqua/.test(value)) return PRODUCT_PHOTOS.water;
  if (/teh|tea|kopi|coffee|minuman/.test(value)) return PRODUCT_PHOTOS.tea;
  if (/keripik|chips|snack|makanan ringan|biskuit|camilan/.test(value)) return PRODUCT_PHOTOS.snack;
  if (/beras|rice|padi/.test(value)) return PRODUCT_PHOTOS.rice;
  if (/gula|sugar|madu|honey/.test(value)) return PRODUCT_PHOTOS.sugar;
  return PRODUCT_PHOTOS.grocery;
}

export function ProductVisual({
  name,
  category,
  code,
  compact = false,
}: ProductVisualProps) {
  const photo = resolvePhoto(name, category);

  return (
    <div
      className={`product-visual${compact ? " product-visual-compact" : ""}`}
      role="img"
      aria-label={`Foto produk ${name}`}
      style={{ backgroundImage: `url("${photo}")` }}
    >
      {code ? <span className="product-visual-code">{code}</span> : null}
    </div>
  );
}
