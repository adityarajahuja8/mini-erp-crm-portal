import { Response, NextFunction } from 'express';
import { prisma } from '../../config/db';
import { AuthRequest } from '../../middleware/auth';
import { createChallanSchema, updateChallanSchema } from './challans.schema';
import { paginate, paginateResult } from '../../utils/pagination';
import { generateChallanNumber } from '../../utils/challanNumber';
import { logActivity, notify } from '../../services/auditLogger';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TxClient = any;

const challanInclude = {
  customer: { select: { name: true, mobile: true } },
  creator: { select: { name: true } },
  items: {
    include: { product: { select: { name: true, sku: true } } },
  },
} as const;

export const getChallans = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, customer_id, from, to } = req.query as Record<string, string>;
    const { page, limit, skip } = paginate(req.query as any);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
      ...(status && { status: status as any }),
      ...(customer_id && { customerId: customer_id }),
      ...(from && { createdAt: { gte: new Date(from) } }),
      ...(to && { createdAt: { lte: new Date(to) } }),
    };

    const [data, total] = await Promise.all([
      prisma.challan.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true } },
          creator: { select: { name: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.challan.count({ where }),
    ]);

    res.json({ success: true, ...paginateResult(data, total, page, limit) });
  } catch (err) {
    next(err);
  }
};

export const createChallan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { customerId, notes, items } = createChallanSchema.parse(req.body);

    const challan = await prisma.$transaction(async (tx: TxClient) => {
      // Validate customer exists
      const customer = await tx.customer.findFirst({
        where: { id: customerId, deletedAt: null },
      });
      if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });

      // Load product snapshots
      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
      });
      if (products.length !== productIds.length) {
        throw Object.assign(new Error('One or more products not found'), { status: 404 });
      }

      const productMap = new Map<string, any>(products.map((p: any) => [p.id, p]));
      const challanNumber = await generateChallanNumber(tx);

      let totalQuantity = 0;
      let totalAmount = 0;

      const itemsData = items.map((item) => {
        const product = productMap.get(item.productId)!;
        totalQuantity += item.quantity;
        totalAmount += Number(product.unitPrice) * item.quantity;
        return {
          productId: item.productId,
          productNameSnapshot: product.name,
          productSkuSnapshot: product.sku,
          unitPriceSnapshot: product.unitPrice,
          quantity: item.quantity,
        };
      });

      const newChallan = await tx.challan.create({
        data: {
          challanNumber,
          customerId,
          customerNameSnapshot: customer.name,
          notes: notes ?? null,
          totalQuantity,
          totalAmount,
          createdBy: req.user!.id,
          items: { create: itemsData },
        },
        include: challanInclude,
      });

      // Audit Log inside transaction
      await logActivity(
        {
          userId: req.user!.id,
          userName: req.user!.name,
          userRole: req.user!.role,
          action: 'CREATE',
          module: 'SalesChallan',
          entity: 'Challan',
          entityId: newChallan.id,
          description: `Created Sales Challan #${newChallan.challanNumber} for ${customer.name} (Total: ₹${totalAmount})`,
        },
        tx
      );

      // Role Notification
      await notify(
        {
          title: '🧾 New Sales Challan Created',
          message: `${req.user!.name} created Sales Challan #${newChallan.challanNumber} for ${customer.name}`,
          type: 'CHALLAN',
          module: 'SalesChallan',
          entityId: newChallan.id,
          targetRole: 'sales',
          actorId: req.user!.id,
          actorName: req.user!.name,
        },
        tx
      );

      return newChallan;
    });

    res.status(201).json({ success: true, data: challan });
  } catch (err) {
    next(err);
  }
};

export const getChallan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const challan = await prisma.challan.findUnique({
      where: { id: (req.params.id as string) },
      include: challanInclude,
    });
    if (!challan) {
      res.status(404).json({ success: false, message: 'Challan not found' });
      return;
    }
    res.json({ success: true, data: challan });
  } catch (err) {
    next(err);
  }
};

export const updateChallan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { customerId, notes, items } = updateChallanSchema.parse(req.body);

    const challan = await prisma.$transaction(async (tx: TxClient) => {
      const existing = await tx.challan.findUnique({ where: { id: req.params.id } });
      if (!existing) throw Object.assign(new Error('Challan not found'), { status: 404 });
      if (existing.status !== 'draft') {
        throw Object.assign(new Error('Only draft challans can be edited'), { status: 400 });
      }

      const updateData: Record<string, any> = {
        notes: notes ?? undefined,
      };

      if (customerId) {
        const customer = await tx.customer.findFirst({ where: { id: customerId, deletedAt: null } });
        if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });
        updateData.customer = { connect: { id: customerId } };
        updateData.customerNameSnapshot = customer.name;
      }

      if (items) {
        const productIds = items.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds }, deletedAt: null },
        });
        if (products.length !== productIds.length) {
          throw Object.assign(new Error('One or more products not found'), { status: 404 });
        }
        const productMap = new Map<string, any>(products.map((p: any) => [p.id, p]));
        let totalQuantity = 0;
        let totalAmount = 0;

        const newItems = items.map((item) => {
          const product = productMap.get(item.productId)!;
          totalQuantity += item.quantity;
          totalAmount += Number(product.unitPrice) * item.quantity;
          return {
            productId: item.productId,
            productNameSnapshot: product.name,
            productSkuSnapshot: product.sku,
            unitPriceSnapshot: product.unitPrice,
            quantity: item.quantity,
          };
        });

        // Delete old items and recreate
        await tx.challanItem.deleteMany({ where: { challanId: (req.params.id as string) } });
        updateData.totalQuantity = totalQuantity;
        updateData.totalAmount = totalAmount;
        updateData.items = { create: newItems };
      }

      const updatedChallan = await tx.challan.update({
        where: { id: (req.params.id as string) },
        data: updateData,
        include: challanInclude,
      });

      await logActivity(
        {
          userId: req.user!.id,
          userName: req.user!.name,
          userRole: req.user!.role,
          action: 'UPDATE',
          module: 'SalesChallan',
          entity: 'Challan',
          entityId: updatedChallan.id,
          description: `Updated draft Sales Challan #${updatedChallan.challanNumber}`,
        },
        tx
      );

      return updatedChallan;
    });

    res.json({ success: true, data: challan });
  } catch (err) {
    next(err);
  }
};

export const confirmChallan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const challan = await prisma.$transaction(async (tx: TxClient) => {
      const existing = await tx.challan.findUnique({
        where: { id: (req.params.id as string) },
        include: { items: true },
      });

      if (!existing) throw Object.assign(new Error('Challan not found'), { status: 404 });
      if (existing.status !== 'draft') {
        throw Object.assign(new Error(`Cannot confirm a ${existing.status} challan`), { status: 400 });
      }

      // Check stock for ALL items first — all-or-nothing
      const productIds = existing.items.map((i: any) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, currentStock: true, minStockAlert: true },
      });
      const stockMap = new Map(products.map((p: any) => [p.id, p]));

      const shortfalls: Array<{ productId: string; name: string; available: number; required: number }> = [];
      for (const item of existing.items as any[]) {
        const product = stockMap.get(item.productId)!;
        if ((product as any).currentStock < item.quantity) {
          shortfalls.push({
            productId: item.productId,
            name: (product as any).name,
            available: (product as any).currentStock,
            required: item.quantity,
          });
        }
      }

      if (shortfalls.length > 0) {
        throw Object.assign(
          new Error('Insufficient stock for one or more items'),
          { status: 409, shortfalls }
        );
      }

      // All stock is sufficient — decrement and write movements
      await Promise.all(
        (existing.items as any[]).map(async (item: any) => {
          const updatedProd = await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: { decrement: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              quantityChanged: item.quantity,
              movementType: 'out',
              reason: 'challan_confirm',
              referenceId: existing.challanNumber,
              createdBy: req.user!.id,
            },
          });

          if (updatedProd.currentStock <= updatedProd.minStockAlert) {
            await notify(
              {
                title: '⚠️ Low Stock Alert',
                message: `${updatedProd.name} stock (${updatedProd.currentStock}) reached min limit after Challan #${existing.challanNumber}`,
                type: 'LOW_STOCK',
                module: 'Inventory',
                entityId: updatedProd.id,
                targetRole: 'warehouse',
                actorId: req.user!.id,
                actorName: req.user!.name,
              },
              tx
            );
          }
        })
      );

      const confirmedChallan = await tx.challan.update({
        where: { id: (req.params.id as string) },
        data: { status: 'confirmed', confirmedAt: new Date() },
        include: challanInclude,
      });

      // Audit Log inside transaction
      await logActivity(
        {
          userId: req.user!.id,
          userName: req.user!.name,
          userRole: req.user!.role,
          action: 'CONFIRM',
          module: 'SalesChallan',
          entity: 'Challan',
          entityId: confirmedChallan.id,
          description: `Confirmed & Dispatched Sales Challan #${confirmedChallan.challanNumber} for ${confirmedChallan.customerNameSnapshot}`,
        },
        tx
      );

      // Role Notification for warehouse & accounts
      await notify(
        {
          title: '✅ Sales Challan Confirmed & Dispatched',
          message: `${req.user!.name} confirmed Challan #${confirmedChallan.challanNumber} (${confirmedChallan.totalQuantity} items)`,
          type: 'CHALLAN',
          module: 'SalesChallan',
          entityId: confirmedChallan.id,
          targetRole: 'warehouse',
          actorId: req.user!.id,
          actorName: req.user!.name,
        },
        tx
      );

      await notify(
        {
          title: '📊 Dispatch Confirmed',
          message: `Challan #${confirmedChallan.challanNumber} confirmed for ₹${Number(confirmedChallan.totalAmount).toLocaleString('en-IN')}`,
          type: 'CHALLAN',
          module: 'SalesChallan',
          entityId: confirmedChallan.id,
          targetRole: 'accounts',
          actorId: req.user!.id,
          actorName: req.user!.name,
        },
        tx
      );

      return confirmedChallan;
    });

    res.json({ success: true, data: challan });
  } catch (err: any) {
    if (err.status === 409 && err.shortfalls) {
      res.status(409).json({
        success: false,
        message: err.message,
        shortfalls: err.shortfalls,
      });
      return;
    }
    next(err);
  }
};

export const cancelChallan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const challan = await prisma.$transaction(async (tx: TxClient) => {
      const existing = await tx.challan.findUnique({
        where: { id: (req.params.id as string) },
        include: { items: true },
      });
      if (!existing) throw Object.assign(new Error('Challan not found'), { status: 404 });
      if (existing.status === 'cancelled') {
        throw Object.assign(new Error('Challan is already cancelled'), { status: 400 });
      }

      // If it was confirmed, restore stock
      if (existing.status === 'confirmed') {
        await Promise.all(
          (existing.items as any[]).map(async (item: any) => {
            await tx.product.update({
              where: { id: item.productId },
              data: { currentStock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantityChanged: item.quantity,
                movementType: 'in',
                reason: 'challan_cancel',
                referenceId: existing.challanNumber,
                createdBy: req.user!.id,
              },
            });
          })
        );
      }

      const cancelledChallan = await tx.challan.update({
        where: { id: req.params.id },
        data: { status: 'cancelled', cancelledAt: new Date() },
        include: challanInclude,
      });

      // Audit Log inside transaction
      await logActivity(
        {
          userId: req.user!.id,
          userName: req.user!.name,
          userRole: req.user!.role,
          action: 'CANCEL',
          module: 'SalesChallan',
          entity: 'Challan',
          entityId: cancelledChallan.id,
          description: `Cancelled Sales Challan #${cancelledChallan.challanNumber} (Stock Restored)`,
        },
        tx
      );

      // Role Notification
      await notify(
        {
          title: '🚫 Sales Challan Cancelled',
          message: `${req.user!.name} cancelled Challan #${cancelledChallan.challanNumber}. Stock restored.`,
          type: 'CHALLAN',
          module: 'SalesChallan',
          entityId: cancelledChallan.id,
          targetRole: 'warehouse',
          actorId: req.user!.id,
          actorName: req.user!.name,
        },
        tx
      );

      return cancelledChallan;
    });

    res.json({ success: true, data: challan });
  } catch (err) {
    next(err);
  }
};
