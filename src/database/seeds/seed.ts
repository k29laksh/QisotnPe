import { DataSource } from 'typeorm';
import { Vendor } from '../../vendors/entities/vendor.entity';
import { PurchaseOrder } from '../../purchase-orders/entities/purchase-order.entity';
import { PurchaseOrderItem } from '../../purchase-orders/entities/purchase-order-item.entity';
import { Payment } from '../../payments/entities/payment.entity';
import {
  VendorStatus,
  PaymentTerms,
  PurchaseOrderStatus,
  PaymentMethod,
} from '../../common/enums';

import { config } from 'dotenv';

config();

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  entities: [Vendor, PurchaseOrder, PurchaseOrderItem, Payment],
  synchronize: true,
  dropSchema: true,
  logging: true,
});


async function seed() {
  console.log('Connecting to database...');
  await dataSource.initialize();
  console.log('Database connected!');

  const vendorRepository = dataSource.getRepository(Vendor);
  const poRepository = dataSource.getRepository(PurchaseOrder);
  const poItemRepository = dataSource.getRepository(PurchaseOrderItem);
  const paymentRepository = dataSource.getRepository(Payment);

  // Clear existing data (handled by dropSchema: true)
  // console.log('Clearing existing data...');
  // await paymentRepository.delete({});
  // await poItemRepository.delete({});
  // await poRepository.delete({});
  // await vendorRepository.delete({});


  // Create 5 vendors
  console.log('Creating vendors...');
  const vendors = await vendorRepository.save([
    {
      name: 'Acme Supplies Ltd',
      contactPerson: 'John Smith',
      email: 'john@acmesupplies.com',
      phone: '+919876543210',
      paymentTerms: PaymentTerms.DAYS_30,
      status: VendorStatus.ACTIVE,
    },
    {
      name: 'Global Tech Solutions',
      contactPerson: 'Sarah Johnson',
      email: 'sarah@globaltechsol.com',
      phone: '+919876543211',
      paymentTerms: PaymentTerms.DAYS_45,
      status: VendorStatus.ACTIVE,
    },
    {
      name: 'Prime Materials Co',
      contactPerson: 'Mike Brown',
      email: 'mike@primematerials.com',
      phone: '+919876543212',
      paymentTerms: PaymentTerms.DAYS_15,
      status: VendorStatus.ACTIVE,
    },
    {
      name: 'Quality Parts Inc',
      contactPerson: 'Lisa Davis',
      email: 'lisa@qualityparts.com',
      phone: '+919876543213',
      paymentTerms: PaymentTerms.DAYS_60,
      status: VendorStatus.ACTIVE,
    },
    {
      name: 'Inactive Vendor Corp',
      contactPerson: 'Bob Wilson',
      email: 'bob@inactivevendor.com',
      phone: '+919876543214',
      paymentTerms: PaymentTerms.DAYS_30,
      status: VendorStatus.INACTIVE,
    },
  ]);

  console.log(`Created ${vendors.length} vendors`);

  // Helper function to generate PO number
  const generatePoNumber = (index: number, date: Date) => {
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    return `PO-${dateStr}-${(index + 1).toString().padStart(3, '0')}`;
  };

  // Helper function to calculate due date
  const calculateDueDate = (poDate: Date, paymentTerms: number) => {
    const dueDate = new Date(poDate);
    dueDate.setDate(dueDate.getDate() + paymentTerms);
    return dueDate;
  };

  // Create 15 purchase orders
  console.log('Creating purchase orders...');
  const purchaseOrders: PurchaseOrder[] = [];

  const poData = [
    // Vendor 1 - 4 POs
    { vendorIndex: 0, daysAgo: 60, items: [{ desc: 'Office Supplies', qty: 100, price: 50 }, { desc: 'Printer Paper', qty: 200, price: 25 }] },
    { vendorIndex: 0, daysAgo: 45, items: [{ desc: 'Desk Chairs', qty: 10, price: 1500 }] },
    { vendorIndex: 0, daysAgo: 20, items: [{ desc: 'Monitors', qty: 5, price: 8000 }] },
    { vendorIndex: 0, daysAgo: 5, items: [{ desc: 'Keyboards', qty: 20, price: 800 }, { desc: 'Mouse', qty: 20, price: 300 }] },
    
    // Vendor 2 - 4 POs
    { vendorIndex: 1, daysAgo: 90, items: [{ desc: 'Server Hardware', qty: 2, price: 150000 }] },
    { vendorIndex: 1, daysAgo: 50, items: [{ desc: 'Network Switches', qty: 5, price: 15000 }] },
    { vendorIndex: 1, daysAgo: 30, items: [{ desc: 'Cables', qty: 500, price: 100 }] },
    { vendorIndex: 1, daysAgo: 10, items: [{ desc: 'UPS Systems', qty: 3, price: 25000 }] },
    
    // Vendor 3 - 4 POs
    { vendorIndex: 2, daysAgo: 40, items: [{ desc: 'Raw Steel', qty: 1000, price: 200 }] },
    { vendorIndex: 2, daysAgo: 25, items: [{ desc: 'Aluminum Sheets', qty: 500, price: 150 }] },
    { vendorIndex: 2, daysAgo: 15, items: [{ desc: 'Copper Wire', qty: 2000, price: 80 }] },
    { vendorIndex: 2, daysAgo: 3, items: [{ desc: 'Plastic Components', qty: 5000, price: 20 }] },
    
    // Vendor 4 - 3 POs
    { vendorIndex: 3, daysAgo: 70, items: [{ desc: 'Electronic Components', qty: 10000, price: 5 }] },
    { vendorIndex: 3, daysAgo: 35, items: [{ desc: 'Circuit Boards', qty: 500, price: 250 }] },
    { vendorIndex: 3, daysAgo: 8, items: [{ desc: 'LED Displays', qty: 100, price: 1200 }] },
  ];

  for (let i = 0; i < poData.length; i++) {
    const data = poData[i];
    const vendor = vendors[data.vendorIndex];
    const poDate = new Date();
    poDate.setDate(poDate.getDate() - data.daysAgo);

    const items = data.items.map((item) => ({
      description: item.desc,
      quantity: item.qty,
      unitPrice: item.price,
      lineTotal: item.qty * item.price,
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const dueDate = calculateDueDate(poDate, vendor.paymentTerms);

    const po = poRepository.create({
      poNumber: generatePoNumber(i, poDate),
      vendorId: vendor.id,
      poDate,
      totalAmount,
      dueDate,
      status: PurchaseOrderStatus.APPROVED,
      items: items.map((item) => poItemRepository.create(item)),
    });

    purchaseOrders.push(await poRepository.save(po));
  }

  console.log(`Created ${purchaseOrders.length} purchase orders`);

  // Create 10 payments
  console.log('Creating payments...');
  const payments: Payment[] = [];


  const paymentData = [
    // Full payment for PO 0
    { poIndex: 0, amount: 10000, daysAgo: 55, method: PaymentMethod.NEFT },
    
    // Partial payments for PO 1
    { poIndex: 1, amount: 5000, daysAgo: 40, method: PaymentMethod.CHEQUE },
    { poIndex: 1, amount: 5000, daysAgo: 35, method: PaymentMethod.NEFT },
    { poIndex: 1, amount: 5000, daysAgo: 30, method: PaymentMethod.UPI },
    
    // Full payment for PO 4
    { poIndex: 4, amount: 300000, daysAgo: 80, method: PaymentMethod.RTGS },
    
    // Partial payment for PO 5
    { poIndex: 5, amount: 50000, daysAgo: 45, method: PaymentMethod.NEFT },
    
    // Full payment for PO 8
    { poIndex: 8, amount: 200000, daysAgo: 30, method: PaymentMethod.RTGS },
    
    // Partial payment for PO 12
    { poIndex: 12, amount: 25000, daysAgo: 60, method: PaymentMethod.NEFT },
    
    // Recent payments
    { poIndex: 3, amount: 10000, daysAgo: 2, method: PaymentMethod.UPI },
    { poIndex: 6, amount: 25000, daysAgo: 1, method: PaymentMethod.CASH },
  ];

  for (let i = 0; i < paymentData.length; i++) {
    const data = paymentData[i];
    const po = purchaseOrders[data.poIndex];
    const paymentDate = new Date();
    paymentDate.setDate(paymentDate.getDate() - data.daysAgo);
    const dateStr = paymentDate.toISOString().slice(0, 10).replace(/-/g, '');

    const payment = paymentRepository.create({
      referenceNumber: `PAY-${dateStr}-${(i + 1).toString().padStart(3, '0')}`,
      purchaseOrderId: po.id,
      paymentDate,
      amount: data.amount,
      paymentMethod: data.method,
      notes: `Payment for ${po.poNumber}`,
      isVoided: false,
    });

    payments.push(await paymentRepository.save(payment));
  }

  console.log(`Created ${payments.length} payments`);

  // Update PO statuses based on payments
  console.log('Updating PO statuses...');
  for (const po of purchaseOrders) {
    const poPayments = await paymentRepository.find({
      where: { purchaseOrderId: po.id, isVoided: false },
    });
    
    const totalPaid = poPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalAmount = Number(po.totalAmount);

    if (totalPaid >= totalAmount) {
      po.status = PurchaseOrderStatus.FULLY_PAID;
    } else if (totalPaid > 0) {
      po.status = PurchaseOrderStatus.PARTIALLY_PAID;
    }

    await poRepository.save(po);
  }

  console.log('Seed completed successfully!');
  console.log('\n--- Summary ---');
  console.log(`Vendors: ${vendors.length}`);
  console.log(`Purchase Orders: ${purchaseOrders.length}`);
  console.log(`Payments: ${payments.length}`);
  
  console.log('\n--- Test Credentials ---');
  console.log('Username: admin');
  console.log('Password: admin123');

  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
