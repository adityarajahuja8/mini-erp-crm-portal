import api from './client';
import { Customer, CustomerFollowup, PaginatedResponse, ApiResponse } from '../types';

export const customersApi = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<Customer>>('/customers', { params }),

  get: (id: string) =>
    api.get<ApiResponse<Customer>>(`/customers/${id}`),

  create: (data: Partial<Customer>) =>
    api.post<ApiResponse<Customer>>('/customers', data),

  update: (id: string, data: Partial<Customer>) =>
    api.put<ApiResponse<Customer>>(`/customers/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/customers/${id}`),

  addFollowup: (id: string, data: { note: string; followUpDate?: string }) =>
    api.post<ApiResponse<CustomerFollowup>>(`/customers/${id}/followups`, data),

  getFollowups: (id: string, params?: Record<string, string>) =>
    api.get<PaginatedResponse<CustomerFollowup>>(`/customers/${id}/followups`, { params }),
};
