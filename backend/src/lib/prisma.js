import { PrismaClient } from '@prisma/client';

// Singleton (evita múltiplas conexões em dev/--watch)
const globalForPrisma = globalThis;
export const prisma = globalForPrisma.__prisma || new PrismaClient({ log: ['warn', 'error'] });
if (!globalForPrisma.__prisma) globalForPrisma.__prisma = prisma;
