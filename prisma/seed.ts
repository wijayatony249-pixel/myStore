import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ROLES = {
  ADMIN: 1,
  KASIR: 2,
} as const;

async function main() {
  const adminPasswordHash = await bcrypt.hash("admin123", 12);
  const kasirPasswordHash = await bcrypt.hash("kasir123", 12);

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      name: "Administrator",
      username: "admin",
      password: adminPasswordHash,
      role: ROLES.ADMIN,
    },
  });

  const kasir = await prisma.user.upsert({
    where: { username: "kasir" },
    update: {},
    create: {
      name: "Kasir Utama",
      username: "kasir",
      password: kasirPasswordHash,
      role: ROLES.KASIR,
    },
  });

  const kasirB = await prisma.user.upsert({
    where: { username: "kasir-b" },
    update: {},
    create: {
      name: "Kasir B",
      username: "kasir-b",
      password: kasirPasswordHash,
      role: ROLES.KASIR,
    },
  });

  const categoryNames = ["Minuman", "Makanan Ringan", "Kebutuhan Pokok"];
  const categories: Record<string, number> = {};

  for (const name of categoryNames) {
    const existing = await prisma.category.findFirst({ where: { name } });
    if (existing) {
      categories[name] = existing.id;
    } else {
      const created = await prisma.category.create({ data: { name } });
      categories[name] = created.id;
    }
  }

  const sampleProducts = [
    {
      code: "BRG-001",
      name: "Air Mineral 600ml",
      category_id: categories["Minuman"],
      price: "4000.00",
      stock: "120.00",
      unit: "pcs",
      is_active: true,
    },
    {
      code: "BRG-002",
      name: "Teh Botol 350ml",
      category_id: categories["Minuman"],
      price: "5500.00",
      stock: "80.00",
      unit: "pcs",
      is_active: true,
    },
    {
      code: "BRG-003",
      name: "Keripik Kentang 68g",
      category_id: categories["Makanan Ringan"],
      price: "12000.00",
      stock: "45.00",
      unit: "pcs",
      is_active: true,
    },
    {
      code: "BRG-004",
      name: "Beras Premium",
      category_id: categories["Kebutuhan Pokok"],
      price: "16000.00",
      stock: "50.00",
      unit: "kg",
      is_active: true,
    },
    {
      code: "BRG-005",
      name: "Gula Pasir 1kg",
      category_id: categories["Kebutuhan Pokok"],
      price: "18000.00",
      stock: "5.00",
      unit: "kg",
      is_active: true,
    },
    {
      code: "BRG-006",
      name: "Produk Stok Habis",
      category_id: categories["Minuman"],
      price: "7000.00",
      stock: "0.00",
      unit: "pcs",
      is_active: true,
    },
    {
      code: "BRG-007",
      name: "Produk Tidak Aktif",
      category_id: categories["Makanan Ringan"],
      price: "9000.00",
      stock: "20.00",
      unit: "pcs",
      is_active: false,
    },
  ];

  for (const product of sampleProducts) {
    await prisma.product.upsert({
      where: { code: product.code },
      update: {},
      create: product,
    });
  }

  console.log("Seed selesai:", {
    users: [admin.username, kasir.username, kasirB.username],
    categories: Object.keys(categories),
    products: sampleProducts.map((p) => p.code),
  });
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
