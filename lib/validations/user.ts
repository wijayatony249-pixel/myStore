import { z } from "zod";
import { ROLES } from "@/lib/auth/roles";

const roleSchema = z.coerce
  .number({ error: "Role wajib dipilih." })
  .int("Role tidak valid.")
  .refine(
    (val): val is 1 | 2 => val === ROLES.ADMIN || val === ROLES.KASIR,
    "Role harus Admin atau Kasir."
  );

export const createUserSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  username: z
    .string({ error: "Username wajib diisi." })
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, underscore, atau tanda hubung."
    ),
  password: z
    .string({ error: "Password wajib diisi." })
    .min(6, "Password minimal 6 karakter.")
    .max(100, "Password maksimal 100 karakter."),
  role: roleSchema,
});

export const updateUserSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  username: z
    .string({ error: "Username wajib diisi." })
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, underscore, atau tanda hubung."
    ),
  role: roleSchema,
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string({ error: "Password baru wajib diisi." })
      .min(6, "Password baru minimal 6 karakter.")
      .max(100, "Password baru maksimal 100 karakter."),
    confirmPassword: z
      .string({ error: "Konfirmasi password wajib diisi." })
      .min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const updateOwnProfileSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  username: z
    .string({ error: "Username wajib diisi." })
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, underscore, atau tanda hubung."
    ),
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: "Password saat ini wajib diisi." })
      .min(1, "Password saat ini wajib diisi."),
    newPassword: z
      .string({ error: "Password baru wajib diisi." })
      .min(6, "Password baru tidak memenuhi ketentuan.")
      .max(100, "Password baru tidak memenuhi ketentuan."),
    confirmPassword: z
      .string({ error: "Konfirmasi password wajib diisi." })
      .min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak sama.",
    path: ["confirmPassword"],
  });

export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
export type ChangeOwnPasswordInput = z.infer<typeof changeOwnPasswordSchema>;
