import { z } from 'zod';

export const createCustomerSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(7).max(20),
  email: z.string().email().optional().or(z.literal('')),
  businessName: z.string().optional(),
  gstNumber: z.string().optional(),
  customerType: z.enum(['retail', 'wholesale', 'distributor']),
  address: z.string().min(5),
  status: z.enum(['lead', 'active', 'inactive']).default('lead'),
  followUpDate: z.string().datetime({ offset: true }).optional().nullable(),
  notes: z.string().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const followupSchema = z.object({
  note: z.string().min(1),
  followUpDate: z.string().datetime({ offset: true }).optional().nullable(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type FollowupInput = z.infer<typeof followupSchema>;
