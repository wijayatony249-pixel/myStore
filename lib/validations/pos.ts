import { z } from "zod";

export const checkoutItemSchema = z.object({
  product_id: z.coerce
    .number({ error: "Produk tidak valid." })
    .int("Produk tidak valid.")
    .positive("Produk tidak valid."),
  quantity: z.coerce
    .number({ error: "Kuantitas harus berupa angka." })
    .finite("Kuantitas tidak valid.")
    .positive("Kuantitas harus lebih dari 0.")
    .max(999999.99, "Kuantitas melebihi batas maksimal."),
});

export const checkoutSchema = z.object({
  items: z
    .array(checkoutItemSchema)
    .min(1, "Keranjang belanja tidak boleh kosong."),
  discount: z.coerce
    .number({ error: "Diskon harus berupa angka." })
    .finite("Diskon tidak valid.")
    .min(0, "Diskon tidak boleh negatif.")
    .max(9999999999.99, "Diskon melebihi batas maksimal.")
    .default(0),
  payment: z.coerce
    .number({ error: "Uang diterima harus berupa angka." })
    .finite("Uang diterima tidak valid.")
    .min(0, "Uang diterima tidak boleh negatif.")
    .max(9999999999.99, "Nominal pembayaran melebihi batas maksimal."),
  request_id: z.string().trim().min(1).max(100).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
