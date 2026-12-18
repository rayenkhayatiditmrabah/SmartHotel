import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DISPLAY_CURRENCY: z.string().default('TND'),
});

export function validateEnv() {
  return envSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL || 'mongodb://localhost:27017/smarthotel?replicaSet=rs0',
    DISPLAY_CURRENCY: process.env.DISPLAY_CURRENCY || 'TND',
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
