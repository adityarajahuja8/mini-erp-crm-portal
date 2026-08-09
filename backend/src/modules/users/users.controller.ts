import { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../../config/db';
import { AuthRequest } from '../../middleware/auth';
import { paginate, paginateResult } from '../../utils/pagination';
import { logActivity, notify } from '../../services/auditLogger';
import { z } from 'zod';

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  role: z.enum(['admin', 'sales', 'warehouse', 'accounts']).optional(),
  isActive: z.boolean().optional(),
});

export const getUsers = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = paginate(req.query as any);
    const [data, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
      }),
      prisma.user.count(),
    ]);
    res.json({ success: true, ...paginateResult(data, total, page, limit) });
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password, role, isActive } = updateUserSchema.parse(req.body);

    if (req.params.id === req.user?.id && isActive === false) {
      res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
      return;
    }

    const updateData: any = { name, email, role, isActive };
    if (password) updateData.passwordHash = await bcrypt.hash(password, 10);
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const user = await prisma.user.update({
      where: { id: (req.params.id as string) },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, isActive: true, updatedAt: true },
    });

    logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      userRole: req.user!.role,
      action: 'UPDATE',
      module: 'UserManagement',
      entity: 'UserAccount',
      entityId: user.id,
      description: `Updated account settings for user ${user.name} (Role: ${user.role}, Active: ${user.isActive})`,
    }).catch(console.error);

    notify({
      title: '👤 User Account Updated',
      message: `Account settings updated for ${user.name} by ${req.user!.name}`,
      type: 'USER',
      module: 'UserManagement',
      entityId: user.id,
      targetRole: 'admin',
      actorId: req.user!.id,
      actorName: req.user!.name,
    }).catch(console.error);

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};
