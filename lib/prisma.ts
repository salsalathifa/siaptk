import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.PRISMA_DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur di environment variable / file .env");
}

const PRISMA_VERSION = "2026-12-01-pg-v1";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  adapter: PrismaPg | undefined;
  version: string | undefined;
};

if (globalForPrisma.version !== PRISMA_VERSION) {
  globalForPrisma.prisma = undefined;
  globalForPrisma.adapter = undefined;
  globalForPrisma.version = PRISMA_VERSION;
}

const adapter =
  globalForPrisma.adapter ??
  new PrismaPg({
    connectionString,
  });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

/**
 * Potongan `select` keluarga yang aman dikirim ke klien.
 * Pakai ini setiap kali relasi keluarga ikut di-include dalam respons API —
 * hash kata sandi tidak boleh pernah keluar dari server.
 */
export const KELUARGA_AMAN = {
  idKeluarga: true,
  namaAyah: true,
  namaIbu: true,
  noHp: true,
  email: true,
  alamat: true,
  fileKK: true,
  fileKTP: true,
} as const;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.adapter = adapter;
}
