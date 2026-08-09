import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { prisma } from '../../config/db';

export const getNotifications = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user!;

    // Role-filtered notifications:
    // Admin receives all role-targeted or system notifications
    // Non-admin receives notifications targeted to their role OR directly to their recipientId
    const where: any = {
      OR: [
        { recipientId: user.id },
        { targetRole: user.role },
        ...(user.role === 'admin' ? [{ recipientId: null, targetRole: null }] : []),
      ],
    };

    const limit = parseInt(req.query.limit as string) || 30;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      prisma.notification.count({
        where: {
          ...where,
          isRead: false,
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const markAsRead = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

export const markAllAsRead = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user!;
    const where: any = {
      isRead: false,
      OR: [
        { recipientId: user.id },
        { targetRole: user.role },
        ...(user.role === 'admin' ? [{ recipientId: null, targetRole: null }] : []),
      ],
    };

    await prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};
