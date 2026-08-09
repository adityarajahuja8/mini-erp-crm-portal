import api from './client';
import { ActivityLog, PaginatedResponse } from '../types';

export const activityLogsApi = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<ActivityLog>>('/activity-logs', { params }),
};
