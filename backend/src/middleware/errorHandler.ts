import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[Error]', err.message);

  if (err instanceof ZodError) {
    const errors: Record<string, string> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    err.issues.forEach((e: any) => {
      errors[e.path.join('.')] = e.message;
    });
    res.status(400).json({ success: false, message: 'Validation error', errors });
    return;
  }


  // Prisma unique constraint violation
  if ((err as any).code === 'P2002') {
    const field = (err as any).meta?.target?.[0] ?? 'field';
    res.status(409).json({ success: false, message: `${field} already exists` });
    return;
  }

  // Prisma not found
  if ((err as any).code === 'P2025') {
    res.status(404).json({ success: false, message: 'Record not found' });
    return;
  }

  const status = (err as any).status ?? 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};
