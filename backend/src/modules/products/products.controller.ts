import { Response, NextFunction } from 'express';
import { prisma } from '../../config/db';
import { AuthRequest } from '../../middleware/auth';
import { createProductSchema, updateProductSchema, stockMovementSchema } from './products.schema';
import { paginate, paginateResult } from '../../utils/pagination';
import { logActivity, notify } from '../../services/auditLogger';

export const getProducts = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, category, low_stock } = req.query as Record<string, string>;
    const { page, limit, skip } = paginate(req.query as any);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
          { category: { contains: search } },
        ],
      }),
      ...(category && { category: { equals: category } }),
      ...(low_stock === 'true' && {
        currentStock: { lte: prisma.product.fields.minStockAlert as any },
      }),
    };

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { creator: { select: { name: true } } },
      }),
      prisma.product.count({ where }),
    ]);

    // For low_stock filter, apply in JS since Prisma doesn't support column comparison directly
    let filteredData = data;
    if (low_stock === 'true') {
      filteredData = data.filter((p: any) => p.currentStock <= p.minStockAlert);
    }

    res.json({ success: true, ...paginateResult(filteredData, total, page, limit) });
  } catch (err) {
    next(err);
  }
};

export const getLowStockProducts = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { currentStock: 'asc' },
    });
    const lowStock = products.filter((p: any) => p.currentStock <= p.minStockAlert);
    res.json({ success: true, data: lowStock, total: lowStock.length });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = createProductSchema.parse(req.body);
    const user = req.user!;
    const product = await prisma.product.create({
      data: { ...data, createdBy: user.id },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'CREATE',
      module: 'Inventory',
      entity: 'Product',
      entityId: product.id,
      description: `Registered new inventory product ${product.name} [${product.sku}]`,
    }).catch(console.error);

    notify({
      title: '📦 New Product Registered',
      message: `${user.name} added ${product.name} (SKU: ${product.sku}) to warehouse catalog`,
      type: 'PRODUCT',
      module: 'Inventory',
      entityId: product.id,
      targetRole: 'warehouse',
      actorId: user.id,
      actorName: user.name,
    }).catch(console.error);

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

export const getProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: (req.params.id as string), deletedAt: null },
      include: { creator: { select: { name: true } } },
    });
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = updateProductSchema.parse(req.body);
    const user = req.user!;
    const product = await prisma.product.update({
      where: { id: (req.params.id as string) },
      data,
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE',
      module: 'Inventory',
      entity: 'Product',
      entityId: product.id,
      description: `Updated product specifications for ${product.name}`,
    }).catch(console.error);

    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user!;
    const product = await prisma.product.update({
      where: { id: (req.params.id as string) },
      data: { deletedAt: new Date() },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'DELETE',
      module: 'Inventory',
      entity: 'Product',
      entityId: product.id,
      description: `Archived inventory product ${product.name}`,
    }).catch(console.error);

    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};

export const addStockMovement = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { quantityChanged, movementType, reason, referenceId } = stockMovementSchema.parse(req.body);
    const user = req.user!;

    const result = await prisma.$transaction(async (tx: any) => {
      const product = await tx.product.findFirst({
        where: { id: (req.params.id as string), deletedAt: null },
      });
      if (!product) throw Object.assign(new Error('Product not found'), { status: 404 });

      if (movementType === 'out' && product.currentStock < quantityChanged) {
        throw Object.assign(
          new Error(`Insufficient stock. Available: ${product.currentStock}, Requested: ${quantityChanged}`),
          { status: 409 }
        );
      }

      const delta = movementType === 'in' ? quantityChanged : -quantityChanged;

      const [updated, movement] = await Promise.all([
        tx.product.update({
          where: { id: (req.params.id as string) },
          data: { currentStock: { increment: delta } },
        }),
        tx.stockMovement.create({
          data: {
            productId: (req.params.id as string),
            quantityChanged,
            movementType,
            reason,
            referenceId: referenceId ?? null,
            createdBy: user.id,
          },
        }),
      ]);

      // Audit Log inside transaction
      await logActivity(
        {
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          action: movementType === 'in' ? 'STOCK_IN' : 'STOCK_OUT',
          module: 'Inventory',
          entity: 'ProductStock',
          entityId: product.id,
          description: `${movementType === 'in' ? 'Stock IN' : 'Stock OUT'} ${quantityChanged} units of ${product.name} (Reason: ${reason})`,
          metadata: { previousStock: product.currentStock, newStock: updated.currentStock, delta },
        },
        tx
      );

      // Notification for stock movement
      await notify(
        {
          title: movementType === 'in' ? '📦 Stock IN Added' : '📤 Stock OUT Dispatched',
          message: `${user.name} recorded ${movementType.toUpperCase()} of ${quantityChanged} units for ${product.name}`,
          type: 'STOCK',
          module: 'Inventory',
          entityId: product.id,
          targetRole: 'warehouse',
          actorId: user.id,
          actorName: user.name,
        },
        tx
      );

      // Low Stock Notification alert
      if (updated.currentStock <= updated.minStockAlert) {
        await notify(
          {
            title: '⚠️ Low Stock Alert',
            message: `${product.name} stock (${updated.currentStock}) has dropped to or below min threshold (${updated.minStockAlert})`,
            type: 'LOW_STOCK',
            module: 'Inventory',
            entityId: product.id,
            targetRole: 'warehouse',
            actorId: user.id,
            actorName: user.name,
          },
          tx
        );
      }

      return { product: updated, movement };
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const getStockMovements = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = paginate(req.query as any);
    const [data, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { productId: (req.params.id as string) },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { creator: { select: { name: true } } },
      }),
      prisma.stockMovement.count({ where: { productId: (req.params.id as string) } }),
    ]);
    res.json({ success: true, ...paginateResult(data, total, page, limit) });
  } catch (err) {
    next(err);
  }
};
