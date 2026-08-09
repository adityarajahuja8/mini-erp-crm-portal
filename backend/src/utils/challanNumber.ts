import { prisma } from '../config/db';

/**
 * Generate a unique challan number in the format CH-YYYY-NNNN.
 * Must be called inside a Prisma transaction to be safe.
 */
export async function generateChallanNumber(tx: typeof prisma): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `CH-${year}-`;

  const last = await tx.challan.findFirst({
    where: { challanNumber: { startsWith: prefix } },
    orderBy: { challanNumber: 'desc' },
    select: { challanNumber: true },
  });

  let seq = 1;
  if (last) {
    const parts = last.challanNumber.split('-');
    seq = parseInt(parts[parts.length - 1], 10) + 1;
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
}
