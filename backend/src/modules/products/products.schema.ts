import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2).max(100),
  category: z.string().min(1),
  unitPrice: z.number().positive(),
  currentStock: z.number().int().min(0).default(0),
  minStockAlert: z.number().int().min(0).default(0),
  location: z.string().min(1),
  imageUrl: z.string().url().optional().nullable(),
});

export const updateProductSchema = createProductSchema.partial();

export const stockMovementSchema = z.object({
  quantityChanged: z.number().int().positive(),
  movementType: z.enum(['in', 'out']),
  reason: z.string().min(1),
  referenceId: z.string().optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type StockMovementInput = z.infer<typeof stockMovementSchema>;
