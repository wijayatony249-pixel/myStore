export const ROLES = {
  ADMIN: 1,
  KASIR: 2,
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<UserRole, string> = {
  [ROLES.ADMIN]: "Admin",
  [ROLES.KASIR]: "Kasir",
};

export function isValidRole(role: number): role is UserRole {
  return role === ROLES.ADMIN || role === ROLES.KASIR;
}

export function getRoleLabel(role: number): string {
  if (isValidRole(role)) {
    return ROLE_LABELS[role];
  }
  return "Tidak Diketahui";
}
