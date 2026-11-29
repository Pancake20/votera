import { Router } from 'express';
import {
  MAX_GIFT_QUANTITY,
  MAX_VOTES_PER_TRANSACTION,
  VOTE_PRICE,
} from '../config.js';
import { db } from '../db/index.js';
import { bus } from '../events.js';
import {
  asyncHandler,
  candidateSlug,
  cleanText,
  createOrderId,
  fakeQrPayload,
  fail,
  leaderboard,
  moderate,
  serializeEvent,
  slugify,
  toInt,
  uid,
  withRankChanges,
} from '../lib/helpers.js';

export const publicRouter = Router();
const PAYMENT_METHODS = ['qris', 'gopay', 'ovo', 'dana'];

const findBySlugOrId = async (table, key, matchers) => {
  const direct = await db.find(table, key);
  if (direct) return direct;
  const needle = slugify(key);
  if (!needle) return null;
  const rows = await db.list(table);
  return rows.find((row) => matchers.some((match) => match(row) === needle)) || null;
};

const loadEvent = async (key) => {
  const event = await findBySlugOrId('events', key, [
    (row) => slugify(row.slug),
    (row) => slugify(row.title),
  ]);
  if (!event) return null;
  const [candidates, transactions] = await Promise.all([db.list('candidates'), db.list('transactions')]);
  return {
    event,
    candidates: candidates.filter((candidate) => candidate.event_id === event.id),
    transactions: transactions.filter((tx) => tx.event_id === event.id),
  };
};

publicRouter.get('/health', (req, res) => res.json({ ok: true, mode: db.mode, service: 'Votera API' }));

publicRouter.get('/events', asyncHandler(async (req, res) => {
  const status = String(req.query.status || 'all');
  const [events, candidates, transactions] = await Promise.all([
    db.list('events'),
    db.list('candidates'),
    db.list('transactions'),
  ]);
  const filtered = status === 'all' ? events : events.filter((event) => event.status === status);
  filtered.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'ongoing' ? -1 : 1;
    return a.status === 'ongoing' ? a.start_date.localeCompare(b.start_date) : b.end_date.localeCompare(a.end_date);
  });
  res.json(filtered.map((event) => serializeEvent(event, candidates, transactions)));
}));

publicRouter.get('/events/:id', asyncHandler(async (req, res) => {
  const loaded = await loadEvent(req.params.id);
  if (!loaded) return fail(res, 404, 'Event tidak ditemukan.');
  const tiers = (await db.list('gift_tiers')).sort((a, b) => a.sort_order - b.sort_order);
  return res.json({
    ...loaded.event,
    candidates: withRankChanges(loaded.candidates, loaded.transactions),
    candidate_count: loaded.candidates.length,
    total_votes: loaded.candidates.reduce((sum, candidate) => sum + candidate.total_votes, 0),
    gift_tiers: tiers,
  });
}));

publicRouter.get('/events/:id/leaderboard', asyncHandler(async (req, res) => {
  const loaded = await loadEvent(req.params.id);
  if (!loaded) return fail(res, 404, 'Event tidak ditemukan.');
  const ranked = withRankChanges(loaded.candidates, loaded.transactions);
  return res.json({
    event_id: loaded.event.id,
    status: loaded.event.status,
    total_votes: ranked.reduce((sum, candidate) => sum + candidate.total_votes, 0),
    candidates: ranked,
    updated_at: new Date().toISOString(),
  });
}));

publicRouter.get('/candidates/:id', asyncHandler(async (req, res) => {
  const candidate = await findBySlugOrId('candidates', req.params.id, [
    (row) => slugify(row.slug),
    (row) => slugify(row.name),
    (row) => slugify(candidateSlug(row)),
  ]);
  if (!candidate) return fail(res, 404, 'Kandidat tidak ditemukan.');
  const event = await db.find('events', candidate.event_id);
  const candidates = (await db.list('candidates')).filter((item) => item.event_id === candidate.event_id);
  const ranked = leaderboard(candidates).find((item) => item.id === candidate.id);
  const comments = (await db.list('comments'))
    .filter((comment) => comment.candidate_id === candidate.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 50)
    .map((comment) => ({ ...comment, is_from_support: Boolean(comment.transaction_id) }));
  return res.json({ candidate: ranked || { ...candidate, rank: 0, slug: candidateSlug(candidate) }, event, comments });
}));

publicRouter.get('/content', asyncHandler(async (req, res) => {
  const content = (await db.list('banners_and_quotes'))
    .filter((item) => item.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  res.json(content);
}));

publicRouter.get('/gift-tiers', asyncHandler(async (req, res) => {
  const tiers = (await db.list('gift_tiers')).sort((a, b) => a.sort_order - b.sort_order);
  res.json(tiers);
}));

publicRouter.get('/stats', asyncHandler(async (req, res) => {
  const [events, candidates, transactions] = await Promise.all([
    db.list('events'),
    db.list('candidates'),
    db.list('transactions'),
  ]);
  const paid = transactions.filter((tx) => tx.payment_status === 'paid');
  res.json({
    events: events.filter((event) => event.status === 'ongoing').length,
    candidates: candidates.length,
    supporters: paid.length,
    total_votes: candidates.reduce((sum, candidate) => sum + candidate.total_votes, 0),
  });
}));

publicRouter.post('/comments', asyncHandler(async (req, res) => {
  const candidate = await db.find('candidates', req.body.candidate_id);
  if (!candidate) return fail(res, 404, 'Kandidat tidak ditemukan.');
  const event = await db.find('events', candidate.event_id);
  if (event?.status !== 'ongoing') return fail(res, 400, 'Komentar hanya tersedia untuk event berlangsung.');

  const message = moderate(cleanText(req.body.message, 300));
  if (message.length < 3) return fail(res, 400, 'Pesan penyemangat minimal 3 karakter.');

  const comment = await db.insert('comments', {
    id: uid(),
    candidate_id: candidate.id,
    transaction_id: null,
    sender_name: cleanText(req.body.sender_name, 60) || 'Anonim',
    message,
    created_at: new Date().toISOString(),
  });
  return res.status(201).json({ comment: { ...comment, is_from_support: false } });
}));

publicRouter.post('/transactions', asyncHandler(async (req, res) => {
  const event = await db.find('events', req.body.event_id);
  if (!event) return fail(res, 404, 'Event tidak ditemukan.');
  if (event.status !== 'ongoing') return fail(res, 400, 'Voting untuk event ini sudah ditutup.');

  const candidate = await db.find('candidates', req.body.candidate_id);
  if (!candidate || candidate.event_id !== event.id) return fail(res, 400, 'Kandidat tidak valid untuk event ini.');

  const type = req.body.type === 'gift' ? 'gift' : 'vote';
  const quantity = toInt(req.body.quantity, 1);
  let amount;
  let votePoints;
  let tier = null;

  if (type === 'vote') {
    if (quantity < 1 || quantity > MAX_VOTES_PER_TRANSACTION) {
      return fail(res, 400, `Jumlah vote harus antara 1 sampai ${MAX_VOTES_PER_TRANSACTION}.`);
    }
    amount = quantity * VOTE_PRICE;
    votePoints = quantity;
  } else {
    tier = await db.find('gift_tiers', req.body.gift_tier_id);
    if (!tier) return fail(res, 400, 'Paket gift tidak ditemukan.');
    if (quantity < 1 || quantity > MAX_GIFT_QUANTITY) {
      return fail(res, 400, `Jumlah gift harus antara 1 sampai ${MAX_GIFT_QUANTITY}.`);
    }
    amount = tier.price * quantity;
    votePoints = tier.vote_equivalent * quantity;
  }

  const paymentMethod = PAYMENT_METHODS.includes(req.body.payment_method) ? req.body.payment_method : 'qris';
  const appRevenue = Math.round((amount * event.app_share_percent) / 100);
  const orderId = createOrderId();

  const transaction = await db.insert('transactions', {
    id: uid(),
    order_id: orderId,
    event_id: event.id,
    candidate_id: candidate.id,
    gift_tier_id: tier?.id || null,
    voter_name: cleanText(req.body.voter_name, 60) || 'Anonim',
    type,
    quantity,
    vote_points: votePoints,
    amount,
    app_revenue: appRevenue,
    organizer_revenue: amount - appRevenue,
    payment_status: 'pending',
    payment_method: paymentMethod,
    message: moderate(cleanText(req.body.message, 300)),
    created_at: new Date().toISOString(),
    paid_at: null,
  });

  return res.status(201).json({
    order_id: transaction.order_id,
    amount: transaction.amount,
    status: transaction.payment_status,
    payment_method: transaction.payment_method,
    type: transaction.type,
    quantity: transaction.quantity,
    vote_points: transaction.vote_points,
    qr_payload: fakeQrPayload(transaction.order_id, transaction.amount),
    expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    event_title: event.title,
    candidate_name: candidate.name,
  });
}));

publicRouter.get('/transactions/:orderId', asyncHandler(async (req, res) => {
  const transaction = await db.findBy('transactions', 'order_id', req.params.orderId);
  if (!transaction) return fail(res, 404, 'Transaksi tidak ditemukan.');
  res.json({
    order_id: transaction.order_id,
    status: transaction.payment_status,
    amount: transaction.amount,
    vote_points: transaction.vote_points,
    type: transaction.type,
    candidate_id: transaction.candidate_id,
    event_id: transaction.event_id,
    paid_at: transaction.paid_at,
  });
}));

publicRouter.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`);

  const eventId = req.query.eventId ? String(req.query.eventId) : null;
  const listener = (payload) => {
    if (eventId && payload.eventId !== eventId) return;
    res.write(`event: leaderboard\ndata: ${JSON.stringify(payload)}\n\n`);
  };
  bus.on('leaderboard', listener);
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    bus.off('leaderboard', listener);
  });
});
