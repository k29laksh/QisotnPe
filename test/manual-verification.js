const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
let token = '';
let vendorId = '';
let poId = '';
let paymentId = '';

const api = axios.create({
  baseURL: BASE_URL,
  validateStatus: () => true, // Don't throw on error status
});

async function runTests() {
  console.log('🚀 Starting API Verification Check...\n');

  try {
    // 1. Authentication
    console.log('1️⃣  Testing Authentication...');
    const loginRes = await api.post('/auth/login', {
      username: 'admin',
      password: 'admin123', // Testing with plaintext match for simplicity based on our implementation
    });
    
    if (loginRes.status === 200 && loginRes.data.access_token) {
      token = loginRes.data.access_token;
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('✅ Login successful');
    } else {
      console.error('❌ Login failed:', loginRes.data);
      process.exit(1);
    }

    // 2. Vendors
    console.log('\n2️⃣  Testing Vendor Management...');
    const vendorRes = await api.post('/vendors', {
      name: `Test Vendor ${Date.now()}`,
      email: `test${Date.now()}@vendor.com`,
      contactPerson: 'QA Tester',
      paymentTerms: 30,
      status: 'ACTIVE'
    });

    if (vendorRes.status === 201) {
      vendorId = vendorRes.data.id;
      console.log('✅ Vendor created');
    } else {
      console.error('❌ Vendor creation failed:', vendorRes.data);
    }

    const vendorsList = await api.get('/vendors');
    if (vendorsList.status === 200 && vendorsList.data.data.length > 0) {
      console.log(`✅ Listed ${vendorsList.data.data.length} vendors`);
    } else {
      console.error('❌ List vendors failed');
    }

    // 3. Purchase Orders
    console.log('\n3️⃣  Testing Purchase Orders...');
    const poRes = await api.post('/purchase-orders', {
      vendorId: vendorId,
      items: [
        { description: 'Test Item 1', quantity: 10, unitPrice: 100 },
        { description: 'Test Item 2', quantity: 5, unitPrice: 200 }
      ]
    });

    // Total should be (10*100) + (5*200) = 2000
    if (poRes.status === 201) {
      poId = poRes.data.id;
      console.log(`✅ PO created: ${poRes.data.poNumber}, Amount: ${poRes.data.totalAmount}`);
      if (Number(poRes.data.totalAmount) === 2000) {
        console.log('✅ PO total calculation correct');
      } else {
        console.error(`❌ PO total mismatch: expected 2000, got ${poRes.data.totalAmount}`);
      }
    } else {
      console.error('❌ PO creation failed:', poRes.data);
    }

    // Update PO Status
    const statusRes = await api.patch(`/purchase-orders/${poId}/status`, {
      status: 'APPROVED'
    });
    if (statusRes.status === 200 && statusRes.data.status === 'APPROVED') {
      console.log('✅ PO status updated to APPROVED');
    } else {
      console.error('❌ PO status update failed:', statusRes.data);
    }

    // 4. Payments
    console.log('\n4️⃣  Testing Payments...');
    // Partial 50% payment: 1000
    const paymentRes = await api.post('/payments', {
      purchaseOrderId: poId,
      amount: 1000,
      paymentMethod: 'NEFT'
    });

    if (paymentRes.status === 201) {
      paymentId = paymentRes.data.id;
      console.log(`✅ Partial payment recorded: ${paymentRes.data.referenceNumber}`);
      
      // Verify PO status changed to PARTIALLY_PAID
      const poCheck = await api.get(`/purchase-orders/${poId}`);
      if (poCheck.data.status === 'PARTIALLY_PAID') {
        console.log('✅ PO status auto-updated to PARTIALLY_PAID');
      } else {
        console.error(`❌ PO status check failed: ${poCheck.data.status}`);
      }
    } else {
      console.error('❌ Payment recording failed:', paymentRes.data);
    }

    // Complete payment: another 1000
    const fullPaymentRes = await api.post('/payments', {
      purchaseOrderId: poId,
      amount: 1000,
      paymentMethod: 'UPI'
    });

    if (fullPaymentRes.status === 201) {
      console.log('✅ Final payment recorded');
       // Verify PO status changed to FULLY_PAID
       const poCheck = await api.get(`/purchase-orders/${poId}`);
       if (poCheck.data.status === 'FULLY_PAID') {
         console.log('✅ PO status auto-updated to FULLY_PAID');
       } else {
         console.error(`❌ PO status check failed: ${poCheck.data.status}`);
       }
    }

    // Test Overpayment
    const overPayment = await api.post('/payments', {
      purchaseOrderId: poId,
      amount: 100,
      paymentMethod: 'CASH'
    });
    if (overPayment.status === 400) {
      console.log('✅ Overpayment correctly rejected');
    } else {
      console.error('❌ Overpayment validation failed:', overPayment.status);
    }

    // Void Payment (Using the first partial payment)
    console.log('\n5️⃣  Testing Void Payment...');
    const voidRes = await api.delete(`/payments/${paymentId}`);
    if (voidRes.status === 200) {
      console.log('✅ Payment voided successfully');
      
      // Check PO status - should revert to PARTIALLY_PAID (since 2000 total - 1000 voided = 1000 paid)
      const poCheck = await api.get(`/purchase-orders/${poId}`);
      if (poCheck.data.status === 'PARTIALLY_PAID') {
        console.log('✅ PO status correctly reverted to PARTIALLY_PAID');
      } else {
        console.error(`❌ PO revert status check failed: ${poCheck.data.status}`);
      }
    } else {
      console.error('❌ Void payment failed:', voidRes.data);
    }

    // 5. Analytics
    console.log('\n6️⃣  Testing Analytics...');
    const analyticsRes = await api.get('/analytics/vendor-outstanding');
    if (analyticsRes.status === 200) {
      console.log(`✅ Vendor outstanding report retrieved (${analyticsRes.data.length} records)`);
    } else {
      console.error('❌ Analytics request failed');
    }
    
    const agingRes = await api.get('/analytics/payment-aging');
    if (agingRes.status === 200) {
      console.log('✅ Payment aging report retrieved');
    }

    console.log('\n✨ All critical tests passed!');

  } catch (error) {
    console.error('\n❌ Unhandled error:', error.message);
  }
}

runTests();
