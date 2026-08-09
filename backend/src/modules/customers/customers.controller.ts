import { Response, NextFunction } from 'express';
import { prisma } from '../../config/db';
import { AuthRequest } from '../../middleware/auth';
import { createCustomerSchema, updateCustomerSchema, followupSchema } from './customers.schema';
import { paginate, paginateResult } from '../../utils/pagination';
import { logActivity, notify } from '../../services/auditLogger';

export const getCustomers = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, status, type, follow_up_before } = req.query as Record<string, string>;
    const { page, limit, skip } = paginate(req.query as any);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { mobile: { contains: search } },
          { email: { contains: search } },
          { businessName: { contains: search } },
        ],
      }),
      ...(status && { status: status as any }),
      ...(type && { customerType: type as any }),
      ...(follow_up_before && { followUpDate: { lte: new Date(follow_up_before) } }),
    };

    const [data, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: { creator: { select: { name: true } } },
      }),
      prisma.customer.count({ where }),
    ]);

    res.json({ success: true, ...paginateResult(data, total, page, limit) });
  } catch (err) {
    next(err);
  }
};

export const createCustomer = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = createCustomerSchema.parse(req.body);
    const user = req.user!;
    const customer = await prisma.customer.create({
      data: {
        ...data,
        email: data.email || null,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
        createdBy: user.id,
      },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'CREATE',
      module: 'Customer',
      entity: 'CustomerAccount',
      entityId: customer.id,
      description: `Registered new customer account ${customer.name} (${customer.customerType})`,
    }).catch(console.error);

    notify({
      title: '👤 New Customer Account',
      message: `${user.name} created customer account for ${customer.name}`,
      type: 'CUSTOMER',
      module: 'Customer',
      entityId: customer.id,
      targetRole: 'sales',
      actorId: user.id,
      actorName: user.name,
    }).catch(console.error);

    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

export const getCustomer = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const customer = await prisma.customer.findFirst({
      where: { id: (req.params.id as string), deletedAt: null },
      include: {
        creator: { select: { name: true } },
        followups: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { creator: { select: { name: true } } },
        },
      },
    });
    if (!customer) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }
    res.json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = updateCustomerSchema.parse(req.body);
    const user = req.user!;
    const customer = await prisma.customer.update({
      where: { id: (req.params.id as string) },
      data: {
        ...data,
        email: data.email === '' ? null : data.email,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : data.followUpDate,
      },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE',
      module: 'Customer',
      entity: 'CustomerAccount',
      entityId: customer.id,
      description: `Updated customer information for ${customer.name}`,
    }).catch(console.error);

    res.json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

export const deleteCustomer = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user!;
    const customer = await prisma.customer.update({
      where: { id: (req.params.id as string) },
      data: { deletedAt: new Date() },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'DELETE',
      module: 'Customer',
      entity: 'CustomerAccount',
      entityId: customer.id,
      description: `Archived customer account ${customer.name}`,
    }).catch(console.error);

    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
};

export const addFollowup = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { note, followUpDate } = followupSchema.parse(req.body);
    const user = req.user!;
    const followup = await prisma.customerFollowup.create({
      data: {
        customerId: (req.params.id as string),
        note,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        createdBy: user.id,
      },
      include: { creator: { select: { name: true } }, customer: { select: { name: true } } },
    });

    // Update customer notes field with latest note
    await prisma.customer.update({
      where: { id: (req.params.id as string) },
      data: { notes: note, followUpDate: followUpDate ? new Date(followUpDate) : undefined },
    });

    logActivity({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'CREATE',
      module: 'Customer',
      entity: 'CustomerFollowup',
      entityId: followup.id,
      description: `Added follow-up note for customer ${followup.customer.name}`,
    }).catch(console.error);

    notify({
      title: '📞 Customer Follow-up Added',
      message: `${user.name} logged follow-up note for ${followup.customer.name}`,
      type: 'CUSTOMER',
      module: 'Customer',
      entityId: followup.customerId,
      targetRole: 'sales',
      actorId: user.id,
      actorName: user.name,
    }).catch(console.error);

    res.status(201).json({ success: true, data: followup });
  } catch (err) {
    next(err);
  }
};

export const getFollowups = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = paginate(req.query as any);
    const [data, total] = await Promise.all([
      prisma.customerFollowup.findMany({
        where: { customerId: (req.params.id as string) },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { creator: { select: { name: true } } },
      }),
      prisma.customerFollowup.count({ where: { customerId: (req.params.id as string) } }),
    ]);
    res.json({ success: true, ...paginateResult(data, total, page, limit) });
  } catch (err) {
    next(err);
  }
};
