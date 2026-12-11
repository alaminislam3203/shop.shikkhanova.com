import axios from 'axios';
import { getRepo } from '@/server/db/data-source';
import { SystemUser } from '@/server/entities';

export interface SslInitiateInput {
  amount: number;
  currency?: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string;
}

export async function initiateSslPayment(dto: SslInitiateInput) {
  const initUrl = process.env.SSL_INIT_URL;
  if (!initUrl) throw new Error('SSL_INIT_URL is not defined');

  const payload = {
    store_id: process.env.SSL_STORE_ID,
    store_passwd: process.env.SSL_STORE_PASSWORD,
    total_amount: dto.amount,
    currency: dto.currency || 'BDT',
    tran_id: dto.orderId,
    success_url: process.env.SSL_SUCCESS_URL,
    fail_url: process.env.SSL_FAIL_URL,
    cancel_url: process.env.SSL_CANCEL_URL,
    emi_option: 0,
    cus_name: dto.customerName,
    cus_email: dto.customerEmail,
    cus_phone: dto.customerPhone,
    cus_add1: dto.customerAddress || '',
    shipping_method: 'NO',
    product_category: 'General',
    product_profile: 'general',
  };

  const response = await axios.post(initUrl, payload);
  return response.data;
}

export async function validateSslPayment(valId: string) {
  const validateUrl = process.env.SSL_VALIDATION_URL;
  if (!validateUrl) throw new Error('SSL_VALIDATION_URL is not defined');

  const params = {
    store_id: process.env.SSL_STORE_ID,
    store_passwd: process.env.SSL_STORE_PASSWORD,
    val_id: valId,
  };
  const response = await axios.get(validateUrl, { params });
  return response.data;
}

export async function processPaymentSuccess(_valId: string, paymentData: any) {
  const tranId = paymentData?.tran_id;
  if (!tranId) return null;

  const userId = Number(tranId);
  if (!userId || Number.isNaN(userId)) {
    console.error(`[PaymentsService] Invalid transaction ID format: ${tranId}`);
    return null;
  }

  try {
    const systemUserRepo = await getRepo(SystemUser);
    const user = await systemUserRepo.findOne({ where: { id: userId } });
    if (user) {
      user.isActive = true;
      if (!user.paymentInfo) user.paymentInfo = {};
      user.paymentInfo.paymentstatus = 'paid';
      user.paymentInfo.paymentmethod = paymentData.card_type || 'SSLCommerz';
      user.paymentInfo.amount = Number(paymentData.amount || 0);
      await systemUserRepo.save(user);
      return {
        success: true,
        userId: user.id,
        companyId: user.companyId,
      };
    }
  } catch (error) {
    console.error('[PaymentsService] Error activating user:', error);
  }

  return {
    success: false,
    message: 'User activation failed',
  };
}

export async function createCashOnDelivery(
  orderId: string,
  amount: number,
  address: string,
) {
  return {
    orderId,
    amount,
    address,
    paymentMethod: 'COD',
    status: 'pending',
    message: 'Cash on delivery placed. Collect payment on delivery.',
  };
}
