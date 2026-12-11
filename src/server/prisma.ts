import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/** Cria um PrismaClient (usado pelo app via db.ts e por scripts/seed). */
export function createPrismaClient(connectionString = process.env.DATABASE_URL): PrismaClient {
  if (!connectionString) throw new Error("DATABASE_URL não configurada (veja .env.example)");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
