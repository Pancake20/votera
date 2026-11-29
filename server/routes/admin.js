import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PATHS } from '../config.js';
import { db } from '../db/index.js';
import { requireAdmin, signToken, verifyPassword } from '../auth.js';
import { asyncHandler, cleanText, fail, leaderboard, slugify, toInt, uid } from '../lib/helpers.js';

export const adminRouter = Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, PATHS.uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().slice(0, 10);
      cb(null, `${Date.now()}-${uid()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(png|jpe?g|webp|svg\+xml)$/i.test(file.mimetype)) return cb(null, true);
    return cb(new Error('Hanya file gambar PNG, JPG, WEBP, atau SVG yang diperbolehkan.'));
  },
});

const isoDate = (value, fallback) => {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
};

const parseShares = (value) => {
  const app = Math.min(100, Math.max(0, toInt(value, 30)));
  return { app_share_percent: app, organizer_share_percent: 100 - app };
};

adminRouter.post('/login', asyncHandler(async (req, res) => {
  const admin = (await db.list('admins'))[0];
  if (!admin || admin.username !== cleanText(req.body.username, 100).toLowerCase()) {
    return fail(res, 401, 'Username atau kata sandi salah.');
  }
  if (!(await verifyPassword(req.body.password, admin.password_hash))) {
    return fail(res, 401, 'Username atau kata sandi salah.');
  }
  const safeAdmin = { id: admin.id, username: admin.username, role: 'super_admin' };
  return res.json({ token: signToken(safeAdmin), admin: safeAdmin });
}));

adminRouter.use(requireAdmin);

adminRouter.get('/me', (req, res) => res.json({ admin: req.admin }));

adminRouter.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 400, 'Berkas gambar wajib diunggah.');
  res.status(201).json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname });
}));

adminRouter.get('/overview', asyncHandler(async (req, res) => {
  const [events, candidates, transactions, content] = await Promise.all([
    db.list('events'),
    db.list('candidates'),
    db.list('transactions'),
    db.list('banners_and_quotes'),
  ]);
  const paid = transactions.filter((tx) => tx.payment_status === 'paid');
  const pending = transactions.filter((tx) => tx.payment_status === 'pending');
  const gross = paid.reduce((sum, tx) => sum + tx.amount, 0);
  const giftRevenue = paid.filter((tx) => tx.type === 'gift').reduce((sum, tx) => sum + tx.amount, 0);
  const appRevenue = paid.reduce((sum, tx) => sum + tx.app_revenue, 0);

  const perEvent = events.map((event) => {
    const eventTransactions = paid.filter((tx) => tx.event_id === event.id);
    const revenue = eventTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    const app = eventTransactions.reduce((sum, tx) => sum + tx.app_revenue, 0);
    const ranked = leaderboard(candidates.filter((candidate) => candidate.event_id === event.id));
    return {
      id: event.id,
      title: event.title,
      status: event.status,
      organizer_name: event.organizer_name,
      app_share_percent: event.app_share_percent,
      organizer_share_percent: event.organizer_share_percent,
      revenue,
      app_revenue: app,
      organizer_revenue: revenue - app,
      transactions: eventTransactions.length,
      votes: ranked.reduce((sum, candidate) => sum + candidate.total_votes, 0),
      top_candidate: ranked[0]?.name || '-',
    };
  });

  const revenueTrend = Object.entries(
    paid.reduce((acc, tx) => {
      const key = (tx.paid_at || tx.created_at).slice(0, 10);
      acc[key] = (acc[key] || 0) + tx.amount;
      return acc;
    }, {}),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amount]) => ({ label: date.slice(5), date, amount }));

  const priceBreakdown = Object.entries(
    paid.reduce((acc, tx) => {
      acc[tx.amount] = (acc[tx.amount] || 0) + 1;
      return acc;
    }, {}),
  )
    .map(([price, count]) => ({ price: Number(price), count, revenue: Number(price) * count }))
    .sort((a, b) => a.price - b.price);

  res.json({
    totals: {
      gross_revenue: gross,
      app_revenue: appRevenue,
      organizer_revenue: gross - appRevenue,
      gift_revenue: giftRevenue,
      paid_transactions: paid.length,
      pending_transactions: pending.length,
      total_votes: candidates.reduce((sum, candidate) => sum + candidate.total_votes, 0),
      ongoing_events: events.filter((event) => event.status === 'ongoing').length,
    },
    per_event: perEvent,
    revenue_trend: revenueTrend,
    price_breakdown: priceBreakdown,
    recent_transactions: paid
      .toSorted((a, b) => (b.paid_at || b.created_at).localeCompare(a.paid_at || a.created_at))
      .slice(0, 8)
      .map((tx) => ({
        ...tx,
        candidate_name: candidates.find((candidate) => candidate.id === tx.candidate_id)?.name || '-',
        event_title: events.find((event) => event.id === tx.event_id)?.title || '-',
      })),
    content_count: content.filter((item) => item.is_active).length,
  });
}));

adminRouter.get('/events', asyncHandler(async (req, res) => {
  const [events, candidates, transactions] = await Promise.all([
    db.list('events'),
    db.list('candidates'),
    db.list('transactions'),
  ]);
  const { serializeEvent } = await import('../lib/helpers.js');
  res.json(events.map((event) => serializeEvent(event, candidates, transactions)));
}));

adminRouter.post('/events', asyncHandler(async (req, res) => {
  const title = cleanText(req.body.title, 160);
  const organizerName = cleanText(req.body.organizer_name, 160);
  if (!title || !organizerName) return fail(res, 400, 'Nama event dan penyelenggara wajib diisi.');
  const now = new Date().toISOString();
  const slugBase = slugify(cleanText(req.body.slug || title, 120)) || 'event';
  const existingSlugs = new Set((await db.list('events')).map((event) => event.slug));
  let slug = slugBase;
  let suffix = 2;
  while (existingSlugs.has(slug)) slug = `${slugBase}-${suffix++}`;
  const shares = parseShares(req.body.app_share_percent);
  const event = await db.insert('events', {
    id: uid(),
    title,
    slug,
    description: cleanText(req.body.description, 1000),
    organizer_name: organizerName,
    organizer_logo_url: cleanText(req.body.organizer_logo_url, 500) || '/logos/little-star.svg',
    cover_image_url: cleanText(req.body.cover_image_url, 500),
    frame_template_url: cleanText(req.body.frame_template_url, 500) || '/frames/sparkle.svg',
    start_date: isoDate(req.body.start_date, now),
    end_date: isoDate(req.body.end_date, new Date(Date.now() + 30 * 86400000).toISOString()),
    status: ['draft', 'ongoing', 'completed'].includes(req.body.status) ? req.body.status : 'draft',
    winner_candidate_id: null,
    ...shares,
    created_at: now,
  });
  res.status(201).json({ event });
}));

adminRouter.put('/events/:id', asyncHandler(async (req, res) => {
  const existing = await db.find('events', req.params.id);
  if (!existing) return fail(res, 404, 'Event tidak ditemukan.');
  const title = cleanText(req.body.title, 160);
  const organizerName = cleanText(req.body.organizer_name, 160);
  if (!title || !organizerName) return fail(res, 400, 'Nama event dan penyelenggara wajib diisi.');
  const shares = parseShares(req.body.app_share_percent);
  const patch = {
    title,
    description: cleanText(req.body.description, 1000),
    organizer_name: organizerName,
    organizer_logo_url: cleanText(req.body.organizer_logo_url, 500) || existing.organizer_logo_url,
    cover_image_url: cleanText(req.body.cover_image_url, 500) || existing.cover_image_url,
    frame_template_url: cleanText(req.body.frame_template_url, 500) || existing.frame_template_url,
    start_date: isoDate(req.body.start_date, existing.start_date),
    end_date: isoDate(req.body.end_date, existing.end_date),
    status: ['draft', 'ongoing', 'completed'].includes(req.body.status) ? req.body.status : existing.status,
    winner_candidate_id: req.body.winner_candidate_id || existing.winner_candidate_id || null,
    ...shares,
  };
  res.json({ event: await db.update('events', existing.id, patch) });
}));

adminRouter.delete('/events/:id', asyncHandler(async (req, res) => {
  const removed = await db.remove('events', req.params.id);
  if (!removed) return fail(res, 404, 'Event tidak ditemukan.');
  res.json({ ok: true });
}));

adminRouter.get('/candidates', asyncHandler(async (req, res) => {
  let candidates = await db.list('candidates');
  if (req.query.event_id) candidates = candidates.filter((candidate) => candidate.event_id === req.query.event_id);
  const events = await db.list('events');
  res.json(candidates.map((candidate) => ({
    ...candidate,
    event: events.find((event) => event.id === candidate.event_id) || null,
  })));
}));

adminRouter.post('/candidates', asyncHandler(async (req, res) => {
  const event = await db.find('events', req.body.event_id);
  if (!event) return fail(res, 400, 'Event tidak valid.');
  const name = cleanText(req.body.name, 120);
  if (!name) return fail(res, 400, 'Nama kandidat wajib diisi.');
  const candidate = await db.insert('candidates', {
    id: uid(),
    event_id: event.id,
    candidate_number: Math.max(1, toInt(req.body.candidate_number, 1)),
    name,
    bio: cleanText(req.body.bio, 500),
    photo_url: cleanText(req.body.photo_url, 500),
    total_votes: 0,
    total_gift_value: 0,
    is_winner: false,
    created_at: new Date().toISOString(),
  });
  res.status(201).json({ candidate });
}));

adminRouter.put('/candidates/:id', asyncHandler(async (req, res) => {
  const existing = await db.find('candidates', req.params.id);
  if (!existing) return fail(res, 404, 'Kandidat tidak ditemukan.');
  const name = cleanText(req.body.name, 120);
  if (!name) return fail(res, 400, 'Nama kandidat wajib diisi.');
  const candidate = await db.update('candidates', existing.id, {
    event_id: req.body.event_id || existing.event_id,
    candidate_number: Math.max(1, toInt(req.body.candidate_number, existing.candidate_number)),
    name,
    bio: cleanText(req.body.bio, 500),
    photo_url: cleanText(req.body.photo_url, 500) || existing.photo_url,
    is_winner: req.body.is_winner === undefined ? existing.is_winner : Boolean(req.body.is_winner),
  });
  res.json({ candidate });
}));

adminRouter.delete('/candidates/:id', asyncHandler(async (req, res) => {
  const removed = await db.remove('candidates', req.params.id);
  if (!removed) return fail(res, 404, 'Kandidat tidak ditemukan.');
  res.json({ ok: true });
}));

adminRouter.get('/gift-tiers', asyncHandler(async (req, res) => {
  const tiers = (await db.list('gift_tiers')).sort((a, b) => a.sort_order - b.sort_order);
  res.json(tiers);
}));

adminRouter.post('/gift-tiers', asyncHandler(async (req, res) => {
  const name = cleanText(req.body.name, 100);
  const price = toInt(req.body.price);
  if (!name || price < 5000 || price > 25000) return fail(res, 400, 'Nama wajib diisi dan harga Rp 5.000 – Rp 25.000.');
  const tier = await db.insert('gift_tiers', {
    id: uid(),
    name,
    icon: cleanText(req.body.icon, 20) || '🎁',
    price,
    vote_equivalent: Math.max(1, Math.min(20, toInt(req.body.vote_equivalent, 1))),
    sort_order: toInt(req.body.sort_order, 99),
  });
  res.status(201).json({ tier });
}));

adminRouter.put('/gift-tiers/:id', asyncHandler(async (req, res) => {
  const existing = await db.find('gift_tiers', req.params.id);
  if (!existing) return fail(res, 404, 'Paket gift tidak ditemukan.');
  const price = toInt(req.body.price, existing.price);
  if (price < 5000 || price > 25000) return fail(res, 400, 'Harga gift harus Rp 5.000 – Rp 25.000.');
  const tier = await db.update('gift_tiers', existing.id, {
    name: cleanText(req.body.name, 100) || existing.name,
    icon: cleanText(req.body.icon, 20) || existing.icon,
    price,
    vote_equivalent: Math.max(1, Math.min(20, toInt(req.body.vote_equivalent, existing.vote_equivalent))),
    sort_order: toInt(req.body.sort_order, existing.sort_order),
  });
  res.json({ tier });
}));

adminRouter.delete('/gift-tiers/:id', asyncHandler(async (req, res) => {
  const removed = await db.remove('gift_tiers', req.params.id);
  if (!removed) return fail(res, 404, 'Paket gift tidak ditemukan.');
  res.json({ ok: true });
}));

adminRouter.get('/content', asyncHandler(async (req, res) => {
  const content = (await db.list('banners_and_quotes')).sort((a, b) => a.sort_order - b.sort_order);
  res.json(content);
}));

adminRouter.post('/content', asyncHandler(async (req, res) => {
  const text = cleanText(req.body.content_text, 500);
  if (!text) return fail(res, 400, 'Teks konten wajib diisi.');
  const item = await db.insert('banners_and_quotes', {
    id: uid(),
    type: ['ad_banner', 'quote'].includes(req.body.type) ? req.body.type : 'quote',
    content_text: text,
    image_url: cleanText(req.body.image_url, 500),
    is_active: req.body.is_active !== false,
    sort_order: toInt(req.body.sort_order, 99),
  });
  res.status(201).json({ item });
}));

adminRouter.put('/content/:id', asyncHandler(async (req, res) => {
  const existing = await db.find('banners_and_quotes', req.params.id);
  if (!existing) return fail(res, 404, 'Konten tidak ditemukan.');
  const item = await db.update('banners_and_quotes', existing.id, {
    type: ['ad_banner', 'quote'].includes(req.body.type) ? req.body.type : existing.type,
    content_text: cleanText(req.body.content_text, 500) || existing.content_text,
    image_url: cleanText(req.body.image_url, 500) || '',
    is_active: req.body.is_active === undefined ? existing.is_active : Boolean(req.body.is_active),
    sort_order: toInt(req.body.sort_order, existing.sort_order),
  });
  res.json({ item });
}));

adminRouter.delete('/content/:id', asyncHandler(async (req, res) => {
  const removed = await db.remove('banners_and_quotes', req.params.id);
  if (!removed) return fail(res, 404, 'Konten tidak ditemukan.');
  res.json({ ok: true });
}));

adminRouter.get('/transactions', asyncHandler(async (req, res) => {
  const [transactions, candidates, events] = await Promise.all([
    db.list('transactions'),
    db.list('candidates'),
    db.list('events'),
  ]);
  let rows = transactions.map((tx) => ({
    ...tx,
    candidate_name: candidates.find((candidate) => candidate.id === tx.candidate_id)?.name || '-',
    event_title: events.find((event) => event.id === tx.event_id)?.title || '-',
  }));
  if (req.query.event_id) rows = rows.filter((tx) => tx.event_id === req.query.event_id);
  if (req.query.status) rows = rows.filter((tx) => tx.payment_status === req.query.status);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));

  if (req.query.format === 'csv') {
    const headers = ['order_id', 'event', 'kandidat', 'tipe', 'qty', 'vote', 'jumlah', 'bagian_app', 'bagian_eo', 'status', 'metode', 'waktu'];
    const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = rows.map((tx) => [
      tx.order_id, tx.event_title, tx.candidate_name, tx.type, tx.quantity, tx.vote_points,
      tx.amount, tx.app_revenue, tx.organizer_revenue, tx.payment_status, tx.payment_method, tx.created_at,
    ].map(escape).join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="votera-transaksi.csv"');
    return res.send(`\uFEFF${headers.join(',')}\n${lines.join('\n')}`);
  }

  res.json(rows.slice(0, 300));
}));

adminRouter.put('/password', asyncHandler(async (req, res) => {
  const admin = (await db.list('admins'))[0];
  if (!admin) return fail(res, 404, 'Admin tidak ditemukan.');
  if (!(await verifyPassword(req.body.current_password, admin.password_hash))) {
    return fail(res, 400, 'Kata sandi saat ini salah.');
  }
  const next = cleanText(req.body.new_password, 100);
  if (next.length < 6) return fail(res, 400, 'Kata sandi baru minimal 6 karakter.');
  await db.update('admins', admin.id, { password_hash: await bcrypt.hash(next, 10) });
  res.json({ ok: true });
}));
