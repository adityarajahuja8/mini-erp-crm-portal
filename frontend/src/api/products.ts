import api from './client';
import { Product, StockMovement, PaginatedResponse, ApiResponse } from '../types';

export const productsApi = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<Product>>('/products', { params }),

  lowStock: () =>
    api.get<{ success: boolean; data: Product[]; total: number }>('/products/low-stock'),

  get: (id: string) =>
    api.get<ApiResponse<Product>>(`/products/${id}`),

  create: (data: Partial<Product>) =>
    api.post<ApiResponse<Product>>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    api.put<ApiResponse<Product>>(`/products/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/products/${id}`),

  addMovement: (id: string, data: { quantityChanged: number; movementType: 'in' | 'out'; reason: string }) =>
    api.post<ApiResponse<{ product: Product; movement: StockMovement }>>(`/products/${id}/stock-movement`, data),

  getMovements: (id: string, params?: Record<string, string>) =>
    api.get<PaginatedResponse<StockMovement>>(`/products/${id}/stock-movements`, { params }),
};
