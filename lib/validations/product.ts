import { z } from "zod";

export const productSchema = z.object({
  category_id: z.coerce
    .number({ error: "Kategori wajib dipilih." })
    .int("Kategori tidak valid.")
    .positive("Kategori wajib dipilih."),
  code: z
    .string({ error: "Kode produk wajib diisi." })
    .trim()
    .min(1, "Kode produk wajib diisi.")
    .max(50, "Kode produk maksimal 50 karakter."),
  name: z
    .string({ error: "Nama produk wajib diisi." })
    .trim()
    .min(1, "Nama produk wajib diisi.")
    .max(150, "Nama produk maksimal 150 karakter."),
  price: z.coerce
    .number({ error: "Harga harus berupa angka." })
    .finite("Harga tidak valid.")
    .min(0, "Harga tidak boleh negatif.")
    .max(9999999999.99, "Harga melebihi batas maksimal."),
  stock: z.coerce
    .number({ error: "Stok harus berupa angka." })
    .finite("Stok tidak valid.")
    .min(0, "Stok tidak boleh negatif.")
    .max(99999999.99, "Stok melebihi batas maksimal."),
  unit: z
    .string({ error: "Satuan wajib diisi." })
    .trim()
    .min(1, "Satuan wajib diisi.")
    .max(30, "Satuan maksimal 30 karakter."),
  is_active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productSchema>;
