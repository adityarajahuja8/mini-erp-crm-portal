export type Role = 'admin' | 'sales' | 'warehouse' | 'accounts';
export type CustomerType = 'retail' | 'wholesale' | 'distributor';
export type CustomerStatus = 'lead' | 'active' | 'inactive';
export type MovementType = 'in' | 'out';
export type ChallanStatus = 'draft' | 'confirmed' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  businessName?: string;
  gstNumber?: string;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  creator?: { name: string };
}

export interface CustomerFollowup {
  id: string;
  customerId: string;
  note: string;
  followUpDate?: string;
  createdAt: string;
  creator?: { name: string };
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number | string;
  currentStock: number;
  minStockAlert: number;
  location: string;
  imageUrl?: string;
  createdAt: string;
  creator?: { name: string };
}

export interface StockMovement {
  id: string;
  productId: string;
  quantityChanged: number;
  movementType: MovementType;
  reason: string;
  referenceId?: string;
  createdAt: string;
  creator?: { name: string };
}

export interface ChallanItem {
  id: string;
  productId: string;
  productNameSnapshot: string;
  productSkuSnapshot: string;
  unitPriceSnapshot: number | string;
  quantity: number;
}

export interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  customerNameSnapshot: string;
  status: ChallanStatus;
  totalQuantity: number;
  totalAmount: number | string;
  notes?: string;
  createdAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  customer?: { name: string; mobile: string };
  creator?: { name: string };
  items?: ChallanItem[];
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type NotificationType = 'LOW_STOCK' | 'CHALLAN' | 'CUSTOMER' | 'STOCK' | 'PRODUCT' | 'USER' | 'SYSTEM';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  module: string;
  entityId?: string;
  targetRole?: Role;
  recipientId?: string;
  actorId?: string;
  actorName?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  action: string;
  module: string;
  entity: string;
  entityId?: string;
  description: string;
  metadata?: any;
  createdAt: string;
}
