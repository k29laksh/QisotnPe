# MSME Vendor Payment Tracking System

A robust backend API system for managing vendor payments, purchase orders, and working capital tracking for MSMEs (Micro, Small, and Medium Enterprises).

## 🚀 Live Demo

- **API Base URL:** [`https://qisotnpe.onrender.com/`](https://qisotnpe.onrender.com/)
- **Swagger Docs:** [`https://qisotnpe.onrender.com/api`](https://qisotnpe.onrender.com/api)
- **Docker Image:** `klaksh29/asginment-api:latest`

## Tech Stack

- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL (NeonDB)
- **ORM**: TypeORM
- **Authentication**: JWT with Passport
- **Documentation**: Swagger/OpenAPI
- **Validation**: class-validator

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- npm or yarn
- PostgreSQL database (NeonDB recommended)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd asginment
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=postgres://user:password@host:5432/dbname?sslmode=require
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRES_IN=24h
   PORT=3000
   NODE_ENV=development
   ```

4. **Run the application**
   ```bash
   # Development mode
   npm run start:dev

   # Production mode
   npm run build
   npm run start:prod
   ```

5. **Seed the database**
   ```bash
   npm run seed
   ```

## Database Schema

### Entity Relationship Diagram

```
┌─────────────┐       ┌──────────────────┐       ┌─────────────────────┐
│   VENDORS   │───┬───│ PURCHASE_ORDERS  │───┬───│ PURCHASE_ORDER_ITEMS│
└─────────────┘   │   └──────────────────┘   │   └─────────────────────┘
                  │            │              │
                  │            │              │
                  │   ┌────────┴───────┐      │
                  │   │    PAYMENTS    │      │
                  │   └────────────────┘      │
```

### Tables

| Table | Description |
|-------|-------------|
| `vendors` | Vendor/Supplier information with payment terms |
| `purchase_orders` | Purchase orders with auto-generated PO numbers |
| `purchase_order_items` | Line items for each purchase order |
| `payments` | Payment records against purchase orders |

### Key Relationships

- **Vendor → Purchase Orders**: One-to-Many
- **Purchase Order → Items**: One-to-Many (cascade)
- **Purchase Order → Payments**: One-to-Many

## Implemented Features

### MUST-HAVE Features ✅

1. **Vendor Management API**
   - ✅ POST /vendors - Create vendor
   - ✅ GET /vendors - List vendors (paginated)
   - ✅ GET /vendors/:id - Vendor details with payment summary
   - ✅ PUT /vendors/:id - Update vendor
   - ✅ Unique vendor name and email validation
   - ✅ Payment terms (7, 15, 30, 45, 60 days)

2. **Purchase Order API**
   - ✅ POST /purchase-orders - Create PO
   - ✅ GET /purchase-orders - List POs with filtering
   - ✅ GET /purchase-orders/:id - PO details with payment history
   - ✅ PATCH /purchase-orders/:id/status - Update status
   - ✅ Auto-generated PO number (PO-YYYYMMDD-XXX)
   - ✅ Auto-calculated total from line items
   - ✅ Auto-calculated due date from vendor payment terms
   - ✅ Status transitions: Draft → Approved → Partially Paid → Fully Paid
   - ✅ Block PO creation for inactive vendors

3. **Payment Recording API**
   - ✅ POST /payments - Record payment
   - ✅ GET /payments - List payments
   - ✅ GET /payments/:id - Payment details
   - ✅ Auto-generated reference (PAY-YYYYMMDD-XXX)
   - ✅ Validate payment doesn't exceed outstanding
   - ✅ Auto-update PO status on payment

4. **Analytics API**
   - ✅ GET /analytics/vendor-outstanding - Outstanding by vendor
   - ✅ GET /analytics/payment-aging - Aging report (0-30, 31-60, 61-90, 90+ days)
   - ✅ GET /analytics/payment-trends - Monthly trends (last 6 months)

### NICE-TO-HAVE Features ✅

- ✅ **JWT Authentication** - POST /auth/login with hardcoded admin user
- ✅ **Pagination** - All list endpoints support pagination (default 20, max 100)
- ✅ **Soft Deletes** - Vendors, POs, and Payments support soft deletion
- ✅ **Void Payment** - DELETE /payments/:id voids payment and recalculates PO status
- ✅ **Advanced Filtering** - Date range, status, vendor, search by PO number
- ✅ **Swagger Documentation** - Auto-generated at /api
- ✅ **Database Transactions** - Payment operations use transactions
- ✅ **Seed Script** - 5 vendors, 15 POs, 10 payments

## Key Design Decisions

### 1. Auto-Generated Reference Numbers
PO and Payment reference numbers follow a predictable format (`PO-YYYYMMDD-XXX` and `PAY-YYYYMMDD-XXX`) for easy tracking and uniqueness.

### 2. PO Status Auto-Update
When payments are recorded, the system automatically calculates total paid vs total amount and updates the PO status accordingly. This ensures data consistency without manual intervention.

### 3. Transaction Support
Payment creation and voiding are wrapped in database transactions to ensure atomicity - if any step fails, the entire operation is rolled back.

### 4. Outstanding Calculation
Outstanding balance is calculated dynamically: `Outstanding = PO Total - SUM(non-voided payments)`. This ensures accuracy even when payments are voided.

### 5. Soft Deletes
All entities support soft deletion (using `deletedAt` column) to maintain data integrity and audit trail while allowing "deletion" functionality.

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login with username/password |

**Test Credentials:**
- Username: `admin`
- Password: `admin123`

### Vendors
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/vendors` | Create a new vendor |
| GET | `/vendors` | List all vendors (paginated) |
| GET | `/vendors/:id` | Get vendor with payment summary |
| PUT | `/vendors/:id` | Update vendor information |
| DELETE | `/vendors/:id` | Soft delete vendor |

### Purchase Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/purchase-orders` | Create a new PO |
| GET | `/purchase-orders` | List POs (filtered, paginated) |
| GET | `/purchase-orders/:id` | Get PO with payment history |
| PATCH | `/purchase-orders/:id/status` | Update PO status |
| DELETE | `/purchase-orders/:id` | Soft delete PO |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments` | Record a payment |
| GET | `/payments` | List all payments |
| GET | `/payments/:id` | Get payment details |
| DELETE | `/payments/:id` | Void a payment |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/vendor-outstanding` | Outstanding balance by vendor |
| GET | `/analytics/payment-aging` | Aging report by days overdue |
| GET | `/analytics/payment-trends` | Monthly payment trends (6 months) |

## Testing the API

### 1. Get JWT Token
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

### 2. Create a Vendor
```bash
curl -X POST http://localhost:3000/vendors \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Test Vendor",
    "email": "test@vendor.com",
    "contactPerson": "John Doe",
    "paymentTerms": 30,
    "status": "ACTIVE"
  }'
```

### 3. Create a Purchase Order
```bash
curl -X POST http://localhost:3000/purchase-orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "vendorId": "VENDOR_UUID",
    "items": [
      {"description": "Item 1", "quantity": 10, "unitPrice": 100}
    ]
  }'
```

### 4. Approve the PO
```bash
curl -X PATCH http://localhost:3000/purchase-orders/PO_UUID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"status": "APPROVED"}'
```

### 5. Record a Payment
```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "purchaseOrderId": "PO_UUID",
    "amount": 500,
    "paymentMethod": "NEFT"
  }'
```

### 6. Check Analytics
```bash
curl http://localhost:3000/analytics/vendor-outstanding \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Test Scenarios

### Core Flows (Must Work)
1. ✅ Create vendor → Create PO → Make partial payment → Verify status = "PARTIALLY_PAID"
2. ✅ Complete payment → Verify status = "FULLY_PAID"
3. ✅ Attempt overpayment → Should fail with 400 error
4. ✅ Create PO for inactive vendor → Should fail with 400 error
5. ✅ Query analytics → Returns correct calculations

### Nice-to-Have Flows
6. ✅ Void payment → PO status recalculates correctly
7. ✅ JWT authentication → Unauthorized access blocked

## Swagger Documentation

Access the interactive API documentation at: `http://localhost:3000/api`

## Time Breakdown

| Task | Time |
|------|------|
| Database design & entities | ~45 mins |
| Vendor API | ~30 mins |
| Purchase Order API | ~1 hour |
| Payment API | ~1 hour |
| Analytics API | ~30 mins |
| Auth & JWT | ~30 mins |
| Seed script | ~30 mins |
| Testing & debugging | ~1 hour |
| Documentation | ~30 mins |
| **Total** | **~6-7 hours** |

## Deployment

### Railway Deployment

1. Push code to GitHub
2. Create new project on Railway
3. Add PostgreSQL database (or connect NeonDB)
4. Add environment variables
5. Deploy from GitHub

### Environment Variables for Production
```env
DATABASE_URL=<your-neondb-url>
JWT_SECRET=<strong-random-secret>
JWT_EXPIRES_IN=24h
PORT=3000
NODE_ENV=production
```

## License

UNLICENSED - Private project
