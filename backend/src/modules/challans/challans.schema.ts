import { z } from 'zod';

const challanItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
});

export const createChallanSchema = z.object({
  customerId: z.string().uuid(),
  notes: z.string().optional(),
  items: z.array(challanItemSchema).min(1, 'At least one item is required'),
});

export const updateChallanSchema = z.object({
  customerId: z.string().uuid().optional(),
  notes: z.string().optional(),
  items: z.array(challanItemSchema).min(1).optional(),
});

export type CreateChallanInput = z.infer<typeof createChallanSchema>;
export type UpdateChallanInput = z.infer<typeof updateChallanSchema>;
