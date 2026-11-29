import crypto from 'node:crypto';
import { Router } from 'express';
import { PAYMENT_WEBHOOK_SECRET } from '../config.js';
import { settlePayment } from '../lib/payment.js';
import { asyncHandler, fail } from '../lib/helpers.js';

export const paymentRouter = Router();

const signatureFor = (orderId, status) =>
  crypto.createHmac('sha256', PAYMENT_WEBHOOK_SECRET).update(`${orderId}.${status}`).digest('hex');

paymentRouter.post('/sandbox/confirm', asyncHandler(async (req, res) => {
  const orderId = req.body.order_id || req.body.orderId;
  if (!orderId) return fail(res, 400, 'Order ID wajib diisi.');
  const method = req.body.payment_method || req.body.paymentMethod;
  const result = await settlePayment(orderId, method);
  if (result.status === 'not_found') return fail(res, 404, 'Transaksi tidak ditemukan.');
  if (result.status === 'failed') return fail(res, 400, 'Transaksi tidak dapat diproses.');
  return res.json(result);
}));

paymentRouter.post('/webhook', asyncHandler(async (req, res) => {
  const orderId = req.body.order_id || req.body.orderId;
  const status = String(req.body.status || req.body.transaction_status || '').toLowerCase();
  if (!orderId) return fail(res, 400, 'Order ID wajib diisi.');

  const signature = req.get('x-webhook-signature') || req.body.signature;
  if (signature && signature !== signatureFor(orderId, status)) {
    return fail(res, 403, 'Signature webhook tidak valid.');
  }

  if (!['paid', 'settlement', 'success'].includes(status)) {
    return res.json({ received: true, ignored: true, status });
  }

  const result = await settlePayment(orderId, req.body.payment_method || null);
  return res.json({ received: true, ...result });
}));
