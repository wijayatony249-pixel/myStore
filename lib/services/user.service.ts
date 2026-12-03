import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ROLES, type UserRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import type { CreateUserInput, UpdateUserInput } from "@/lib/validations/user";
import type {
  UpdateOwnProfileInput,
  ChangeOwnPasswordInput,
} from "@/lib/validations/user";
import { ServiceError, type PaginatedResult } from "./category.service";

export interface UserDTO {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface OwnProfileDTO {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  updated_at: string;
}

export async function getOwnProfile(userId: number): Promise<OwnProfileDTO> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      updated_at: true,
    },
  });
  if (!user) {
    throw new ServiceError("Pengguna tidak ditemukan.", 404);
  }
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.KASIR,
    updated_at: user.updated_at.toISOString(),
  };
}

export async function updateOwnProfile(
  userId: number,
  input: UpdateOwnProfileInput
): Promise<OwnProfileDTO> {
  const duplicate = await prisma.user.findFirst({
    where: {
      username: input.username,
      NOT: { id: userId },
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new ServiceError("Username sudah digunakan.", 409);
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        username: input.username,
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        updated_at: true,
      },
    });
    return {
      id: updated.id,
      name: updated.name,
      username: updated.username,
      role: updated.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.KASIR,
      updated_at: updated.updated_at.toISOString(),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("Username sudah digunakan.", 409);
    }
    throw new ServiceError("Gagal memperbarui profil.", 500);
  }
}

export async function changeOwnPassword(
  userId: number,
  input: ChangeOwnPasswordInput
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });
  if (!user) {
    throw new ServiceError("Pengguna tidak ditemukan.", 404);
  }

  const passwordMatches = await bcrypt.compare(
    input.currentPassword,
    user.password
  );
  if (!passwordMatches) {
    throw new ServiceError("Password saat ini salah.", 400);
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { password: passwordHash },
  });
}

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  username: true,
  role: true,
  created_at: true,
  updated_at: true,
} as const;

function mapUserToDTO(row: {
  id: number;
  name: string;
  username: string;
  role: number;
  created_at: Date;
  updated_at: Date;
}): UserDTO {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.KASIR,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export async function listUsers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<UserDTO>> {
  const pageSize = Math.min(Math.max(params.pageSize ?? 10, 1), 50);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const search = params.search?.trim() ?? "";

  const where: Prisma.UserWhereInput | undefined = search
    ? {
        OR: [
          { name: { contains: search } },
          { username: { contains: search } },
        ],
      }
    : undefined;

  const totalItems = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.user.findMany({
    where,
    select: USER_SAFE_SELECT,
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    items: rows.map(mapUserToDTO),
    totalItems,
    totalPages,
    page,
    pageSize,
  };
}

export async function createUser(input: CreateUserInput): Promise<UserDTO> {
  const existingUsername = await prisma.user.findUnique({
    where: { username: input.username },
    select: { id: true },
  });
  if (existingUsername) {
    throw new ServiceError("Username sudah digunakan.", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const created = await prisma.user.create({
      data: {
        name: input.name,
        username: input.username,
        password: passwordHash,
        role: input.role,
      },
      select: USER_SAFE_SELECT,
    });
    return mapUserToDTO(created);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("Username sudah digunakan.", 409);
    }
    throw new ServiceError("Gagal membuat pengguna.", 500);
  }
}

export async function updateUser(
  id: number,
  input: UpdateUserInput
): Promise<UserDTO> {
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!existing) {
    throw new ServiceError("Pengguna tidak ditemukan.", 404);
  }

  const duplicateUsername = await prisma.user.findFirst({
    where: {
      username: input.username,
      NOT: { id },
    },
    select: { id: true },
  });
  if (duplicateUsername) {
    throw new ServiceError("Username sudah digunakan.", 409);
  }

  // Perlindungan satu-satunya Admin tidak boleh diturunkan menjadi Kasir
  if (existing.role === ROLES.ADMIN && input.role !== ROLES.ADMIN) {
    const adminCount = await prisma.user.count({
      where: { role: ROLES.ADMIN },
    });
    if (adminCount <= 1) {
      throw new ServiceError(
        "Tidak dapat menurunkan role karena pengguna tersebut adalah satu-satunya Admin.",
        409
      );
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: input.name,
        username: input.username,
        role: input.role,
      },
      select: USER_SAFE_SELECT,
    });
    return mapUserToDTO(updated);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("Username sudah digunakan.", 409);
    }
    throw new ServiceError("Gagal memperbarui pengguna.", 500);
  }
}

export async function resetUserPassword(
  id: number,
  newPassword: string
): Promise<void> {
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new ServiceError("Pengguna tidak ditemukan.", 404);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id },
    data: { password: passwordHash },
  });
}

export async function deleteUser(id: number): Promise<void> {
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!existing) {
    throw new ServiceError("Pengguna tidak ditemukan.", 404);
  }

  // Perlindungan satu-satunya Admin tidak boleh dihapus
  if (existing.role === ROLES.ADMIN) {
    const adminCount = await prisma.user.count({
      where: { role: ROLES.ADMIN },
    });
    if (adminCount <= 1) {
      throw new ServiceError("Tidak dapat menghapus satu-satunya Admin.", 409);
    }
  }

  const transactionCount = await prisma.transaction.count({
    where: { user_id: id },
  });
  if (transactionCount > 0) {
    throw new ServiceError(
      "Pengguna tidak dapat dihapus karena memiliki riwayat transaksi.",
      409
    );
  }

  await prisma.user.delete({ where: { id } });
}
