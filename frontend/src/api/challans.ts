import api from './client';
import { Challan, PaginatedResponse, ApiResponse } from '../types';

interface CreateChallanPayload {
  customerId: string;
  notes?: string;
  items: Array<{ productId: string; quantity: number }>;
}

export const challansApi = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<Challan>>('/challans', { params }),

  get: (id: string) =>
    api.get<ApiResponse<Challan>>(`/challans/${id}`),

  create: (data: CreateChallanPayload) =>
    api.post<ApiResponse<Challan>>('/challans', data),

  update: (id: string, data: Partial<CreateChallanPayload>) =>
    api.put<ApiResponse<Challan>>(`/challans/${id}`, data),

  confirm: (id: string) =>
    api.post<ApiResponse<Challan>>(`/challans/${id}/confirm`),

  cancel: (id: string) =>
    api.post<ApiResponse<Challan>>(`/challans/${id}/cancel`),
};
