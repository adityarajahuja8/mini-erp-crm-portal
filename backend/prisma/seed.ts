import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  await prisma.challanItem.deleteMany();
  await prisma.challan.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customerFollowup.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash('Admin@123', 10);

  // Create one user per role
  const [admin, sales, warehouse, accounts] = await Promise.all([
    prisma.user.create({
      data: { name: 'Admin User', email: 'admin@erp.dev', passwordHash: password, role: Role.admin },
    }),
    prisma.user.create({
      data: { name: 'Sales User', email: 'sales@erp.dev', passwordHash: password, role: Role.sales },
    }),
    prisma.user.create({
      data: { name: 'Warehouse User', email: 'warehouse@erp.dev', passwordHash: password, role: Role.warehouse },
    }),
    prisma.user.create({
      data: { name: 'Accounts User', email: 'accounts@erp.dev', passwordHash: password, role: Role.accounts },
    }),
  ]);

  console.log('✅ Users created');

  // Sample customers
  const [cust1, cust2, cust3] = await Promise.all([
    prisma.customer.create({
      data: {
        name: 'Ramesh Traders',
        mobile: '9876543210',
        email: 'ramesh@traders.com',
        businessName: 'Ramesh Trading Co.',
        gstNumber: '27AABCU9603R1ZX',
        customerType: 'wholesale',
        address: '12 Market Street, Mumbai, MH 400001',
        status: 'active',
        createdBy: admin.id,
      },
    }),
    prisma.customer.create({
      data: {
        name: 'Priya Distributors',
        mobile: '9123456789',
        email: 'priya@dist.com',
        businessName: 'Priya Distribution',
        customerType: 'distributor',
        address: '45 Industrial Area, Pune, MH 411028',
        status: 'active',
        followUpDate: new Date('2026-08-15'),
        createdBy: sales.id,
      },
    }),
    prisma.customer.create({
      data: {
        name: 'Suresh Retail',
        mobile: '9988776655',
        businessName: 'Suresh Shop',
        customerType: 'retail',
        address: '7 Main Road, Nagpur, MH 440001',
        status: 'lead',
        notes: 'Interested in bulk purchase. Follow up next week.',
        createdBy: sales.id,
      },
    }),
  ]);

  console.log('✅ Customers created');

  // Sample followups
  await prisma.customerFollowup.createMany({
    data: [
      { customerId: cust2.id, note: 'Called — interested in 50 units of Product A. Will confirm by Friday.', createdBy: sales.id },
      { customerId: cust3.id, note: 'First contact made via phone. Needs sample.', createdBy: sales.id },
    ],
  });

  console.log('✅ Followups created');

  // Sample products
  const [prod1, prod2, prod3, prod4] = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Industrial Bolt M12',
        sku: 'BOLT-M12-001',
        category: 'Fasteners',
        unitPrice: 25.5,
        currentStock: 500,
        minStockAlert: 50,
        location: 'Rack A-1',
        createdBy: warehouse.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Steel Pipe 2 inch',
        sku: 'PIPE-ST-2IN',
        category: 'Pipes',
        unitPrice: 350.0,
        currentStock: 120,
        minStockAlert: 20,
        location: 'Bay B-3',
        createdBy: warehouse.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Safety Gloves (pair)',
        sku: 'GLOVE-SAFE-L',
        category: 'Safety Equipment',
        unitPrice: 85.0,
        currentStock: 8,
        minStockAlert: 25,
        location: 'Rack C-2',
        createdBy: warehouse.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Hydraulic Oil 5L',
        sku: 'OIL-HYD-5L',
        category: 'Lubricants',
        unitPrice: 620.0,
        currentStock: 45,
        minStockAlert: 10,
        location: 'Store Room',
        createdBy: warehouse.id,
      },
    }),
  ]);

  console.log('✅ Products created');

  // Stock movements for prod3 (low stock scenario)
  await prisma.stockMovement.createMany({
    data: [
      { productId: prod3.id, quantityChanged: 50, movementType: 'in', reason: 'Initial stock', createdBy: warehouse.id },
      { productId: prod3.id, quantityChanged: 42, movementType: 'out', reason: 'manual_adjustment', createdBy: warehouse.id },
    ],
  });

  console.log('✅ Stock movements created');

  // Sample draft challan
  const challan = await prisma.challan.create({
    data: {
      challanNumber: 'CH-2026-0001',
      customerId: cust1.id,
      customerNameSnapshot: cust1.name,
      status: 'draft',
      totalQuantity: 30,
      totalAmount: 35250.0,
      createdBy: sales.id,
      items: {
        create: [
          {
            productId: prod1.id,
            productNameSnapshot: prod1.name,
            productSkuSnapshot: prod1.sku,
            unitPriceSnapshot: prod1.unitPrice,
            quantity: 20,
          },
          {
            productId: prod2.id,
            productNameSnapshot: prod2.name,
            productSkuSnapshot: prod2.sku,
            unitPriceSnapshot: prod2.unitPrice,
            quantity: 10,
          },
        ],
      },
    },
  });

  console.log('✅ Sample challan created');

  console.log('\n🎉 Seed complete!');
  console.log('\nTest credentials (all passwords: Admin@123):');
  console.log('  admin@erp.dev     → Admin');
  console.log('  sales@erp.dev     → Sales');
  console.log('  warehouse@erp.dev → Warehouse');
  console.log('  accounts@erp.dev  → Accounts');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
