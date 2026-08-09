import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { prisma } from '../../config/db';
import { paginateResult } from '../../utils/pagination';

export const getActivityLogs = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const { search, userId, role, module, action, startDate, endDate, sortOrder } = req.query;

    const where: any = {};

    if (search) {
      const q = String(search).trim();
      where.OR = [
        { userName: { contains: q } },
        { description: { contains: q } },
        { entity: { contains: q } },
        { entityId: { contains: q } },
        { action: { contains: q } },
      ];
    }

    if (userId) where.userId = String(userId);
    if (role) where.userRole = String(role);
    if (module) where.module = String(module);
    if (action) where.action = String(action);

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(String(startDate));
      if (endDate) {
        const end = new Date(String(endDate));
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const order = sortOrder === 'asc' ? 'asc' : 'desc';

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: order },
        skip,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    res.json({
      success: true,
      ...paginateResult(logs, total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};
