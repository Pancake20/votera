import { db } from '../db/index.js';
import { emitLeaderboard } from '../events.js';
import { uid } from './helpers.js';

const now = () => new Date().toISOString();

/**
 * Idempotent settlement. Vote dan komentar hanya diproses sekali saat transisi
 * pending -> paid, baik lewat tombol sandbox maupun webhook gateway.
 */
export async function settlePayment(orderId, method) {
  return db.serialize(async (connection) => {
    const transaction = await db.findBy('transactions', 'order_id', orderId);
    if (!transaction) return { status: 'not_found' };
    if (transaction.payment_status === 'paid') {
      return { status: 'already_paid', transaction: { ...transaction, payment_method: method || transaction.payment_method } };
    }
    if (transaction.payment_status !== 'pending') return { status: 'failed', transaction };

    const patch = { payment_status: 'paid', paid_at: now(), payment_method: method || transaction.payment_method || 'qris' };
    const affected = db.mode === 'mysql' && connection
      ? await db.transactionalUpdate(connection, 'transactions', transaction.id, patch)
      : (await db.updateWhere(
          'transactions',
          (row) => row.id === transaction.id && row.payment_status === 'pending',
          patch,
        )).length;

    if (!affected) return { status: 'already_paid', transaction };

    const candidate = await db.find('candidates', transaction.candidate_id);
    if (candidate) {
      const totals = {
        total_votes: (candidate.total_votes || 0) + (transaction.vote_points || 0),
        total_gift_value: (candidate.total_gift_value || 0) + (transaction.type === 'gift' ? transaction.amount : 0),
      };
      if (db.mode === 'mysql' && connection) {
        await db.transactionalUpdate(connection, 'candidates', candidate.id, totals);
      } else {
        await db.update('candidates', candidate.id, totals);
      }
    }

    if (transaction.message) {
      const comment = {
        id: uid(),
        candidate_id: transaction.candidate_id,
        transaction_id: transaction.id,
        sender_name: transaction.voter_name,
        message: transaction.message,
        created_at: now(),
      };
      if (db.mode === 'mysql' && connection) {
        await db.transactionalInsert(connection, 'comments', comment);
      } else {
        await db.insert('comments', comment);
      }
    }

    const paid = { ...transaction, ...patch };
    emitLeaderboard(transaction.event_id, { orderId, candidateId: transaction.candidate_id });
    return { status: 'paid', transaction: paid };
  });
}
