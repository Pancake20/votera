// Mock API untuk build statis (GitHub Pages / Vercel). Semua perubahan tersimpan
// di memori tab dan akan kembali ke snapshot demo setelah halaman dimuat ulang.
import { demoData } from './data.js';
import { assetUrl } from '../lib/assets.js';

const state = structuredClone(demoData);
let adminPassword = 'votera123';
const ADMIN_TOKEN = 'votera-static-mock-token';

const now = () => new Date().toISOString();
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const slugify = (value) => String(value ?? '').toLowerCase().normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const cleanText = (value, max = 300) => String(value ?? '').replace(/<[^>]*>/g, '')
  .replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const toInt = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

const respond = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8' },
});
const fail = (message, status = 400) => respond({ error: message }, status);

const readBody = async (options) => {
  if (!options.body || typeof options.body === 'string') {
    try { return options.body ? JSON.parse(options.body) : {}; } catch { return {}; }
  }
  return {};
};

const header = (options, name) => {
  const headers = options.headers;
  if (headers instanceof Headers) return headers.get(name) || '';
  const wanted = name.toLowerCase();
  const entry = Object.entries(headers || {}).find(([key]) => key.toLowerCase() === wanted);
  return entry?.[1] || '';
};

const findById = (table, key) => state[table].find((row) => row.id === key) || null;
const findByKey = (table, key, matchers) => {
  const direct = findById(table, key);
  if (direct) return direct;
  const needle = slugify(key);
  if (!needle) return null;
  return state[table].find((row) => matchers.some((match) => match(row) === needle)) || null;
};

const leaderboard = (candidates) => candidates
  .toSorted((a, b) => b.total_votes - a.total_votes || a.candidate_number - b.candidate_number)
  .map((candidate, index) => ({ ...candidate, slug: candidate.slug || slugify(candidate.name), rank: index + 1 }));

const withRankChanges = (candidates, transactions = [], windowDays = 7) => {
  const ranked = leaderboard(candidates);
  const cutoff = Date.now() - windowDays * 86400000;
  const snapshots = new Map(ranked.map((candidate) => [candidate.id, { candidate, votes: candidate.total_votes || 0 }]));
  for (const tx of transactions) {
    if (tx.payment_status !== 'paid') continue;
    const paidAt = new Date(tx.paid_at || tx.created_at).getTime();
    if (!Number.isFinite(paidAt) || paidAt < cutoff) continue;
    const snapshot = snapshots.get(tx.candidate_id);
    if (snapshot) snapshot.votes = Math.max(0, snapshot.votes - (tx.vote_points || 0));
  }
  const previous = new Map([...snapshots.values()]
    .sort((a, b) => b.votes - a.votes || a.candidate.candidate_number - b.candidate.candidate_number)
    .map((snapshot, index) => [snapshot.candidate.id, index + 1]));
  return ranked.map((candidate) => ({
    ...candidate,
    rank_change: (previous.get(candidate.id) || candidate.rank) - candidate.rank,
  }));
};

const serializeEvent = (event, candidates = state.candidates, transactions = state.transactions) => {
  const inEvent = candidates.filter((candidate) => candidate.event_id === event.id);
  const paid = transactions.filter((tx) => tx.event_id === event.id && tx.payment_status === 'paid');
  const ranked = leaderboard(inEvent);
  return {
    ...event,
    candidate_count: inEvent.length,
    total_votes: inEvent.reduce((sum, candidate) => sum + candidate.total_votes, 0),
    supporters: paid.length,
    top_candidate: ranked[0]
      ? { id: ranked[0].id, slug: ranked[0].slug, name: ranked[0].name, total_votes: ranked[0].total_votes }
      : null,
  };
};

const loadEvent = (key) => {
  const event = findByKey('events', key, [(row) => slugify(row.slug), (row) => slugify(row.title)]);
  if (!event) return null;
  const candidates = state.candidates.filter((candidate) => candidate.event_id === event.id);
  const transactions = state.transactions.filter((tx) => tx.event_id === event.id);
  return { event, candidates, transactions };
};

const sortedTiers = () => state.gift_tiers.toSorted((a, b) => a.sort_order - b.sort_order);

const overview = () => {
  const { events, candidates, transactions, banners_and_quotes: content } = state;
  const paid = transactions.filter((tx) => tx.payment_status === 'paid');
  const pending = transactions.filter((tx) => tx.payment_status === 'pending');
  const gross = paid.reduce((sum, tx) => sum + tx.amount, 0);
  const appRevenue = paid.reduce((sum, tx) => sum + tx.app_revenue, 0);
  const perEvent = events.map((event) => {
    const rows = paid.filter((tx) => tx.event_id === event.id);
    const revenue = rows.reduce((sum, tx) => sum + tx.amount, 0);
    const app = rows.reduce((sum, tx) => sum + tx.app_revenue, 0);
    const ranked = leaderboard(candidates.filter((candidate) => candidate.event_id === event.id));
    return {
      id: event.id, title: event.title, status: event.status,
      organizer_name: event.organizer_name,
      app_share_percent: event.app_share_percent,
      organizer_share_percent: event.organizer_share_percent,
      revenue, app_revenue: app, organizer_revenue: revenue - app,
      transactions: rows.length,
      votes: ranked.reduce((sum, candidate) => sum + candidate.total_votes, 0),
      top_candidate: ranked[0]?.name || '-',
    };
  });
  const revenueTrend = Object.entries(paid.reduce((acc, tx) => {
    const key = (tx.paid_at || tx.created_at).slice(0, 10);
    acc[key] = (acc[key] || 0) + tx.amount;
    return acc;
  }, {})).sort(([a], [b]) => a.localeCompare(b)).map(([date, amount]) => ({ label: date.slice(5), date, amount }));
  const priceBreakdown = Object.entries(paid.reduce((acc, tx) => {
    acc[tx.amount] = (acc[tx.amount] || 0) + 1;
    return acc;
  }, {})).map(([price, count]) => ({ price: Number(price), count, revenue: Number(price) * count }))
    .sort((a, b) => a.price - b.price);
  return {
    totals: {
      gross_revenue: gross,
      app_revenue: appRevenue,
      organizer_revenue: gross - appRevenue,
      gift_revenue: paid.filter((tx) => tx.type === 'gift').reduce((sum, tx) => sum + tx.amount, 0),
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
  };
};

const settlePayment = (orderId, method) => {
  const transaction = state.transactions.find((tx) => tx.order_id === orderId);
  if (!transaction) return { status: 'not_found' };
  if (transaction.payment_status === 'paid') {
    return { status: 'already_paid', transaction: { ...transaction, payment_method: method || transaction.payment_method } };
  }
  if (transaction.payment_status !== 'pending') return { status: 'failed', transaction };
  Object.assign(transaction, {
    payment_status: 'paid', paid_at: now(), payment_method: method || transaction.payment_method || 'qris',
  });
  const candidate = findById('candidates', transaction.candidate_id);
  if (candidate) {
    candidate.total_votes = (candidate.total_votes || 0) + (transaction.vote_points || 0);
    if (transaction.type === 'gift') candidate.total_gift_value = (candidate.total_gift_value || 0) + transaction.amount;
  }
  if (transaction.message) {
    state.comments.push({
      id: uid(), candidate_id: transaction.candidate_id, transaction_id: transaction.id,
      sender_name: transaction.voter_name, message: transaction.message, created_at: now(),
      is_from_support: true,
    });
  }
  return { status: 'paid', transaction: { ...transaction } };
};

const ADMIN_RESOURCES = {
  events: { table: 'events', key: 'event' },
  candidates: { table: 'candidates', key: 'candidate' },
  'gift-tiers': { table: 'gift_tiers', key: 'tier' },
  content: { table: 'banners_and_quotes', key: 'item' },
};

const createAdminRow = (resource, data) => {
  if (resource === 'events') {
    const title = cleanText(data.title, 160);
    if (!title || !cleanText(data.organizer_name, 160)) return { error: 'Nama event dan penyelenggara wajib diisi.' };
    const base = slugify(cleanText(data.slug || data.title, 120)) || 'event';
    const used = new Set(state.events.map((event) => event.slug));
    let slug = base;
    let suffix = 2;
    while (used.has(slug)) slug = `${base}-${suffix++}`;
    const app = Math.min(100, Math.max(0, toInt(data.app_share_percent, 30)));
    return { row: {
      id: uid(), title, slug,
      description: cleanText(data.description, 1000),
      organizer_name: cleanText(data.organizer_name, 160),
      organizer_logo_url: assetUrl(cleanText(data.organizer_logo_url, 500)) || assetUrl('/logos/little-star.svg'),
      cover_image_url: assetUrl(cleanText(data.cover_image_url, 500)),
      frame_template_url: assetUrl(cleanText(data.frame_template_url, 500)) || assetUrl('/frames/sparkle.svg'),
      start_date: data.start_date ? new Date(data.start_date).toISOString() : now(),
      end_date: data.end_date ? new Date(data.end_date).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString(),
      status: ['draft', 'ongoing', 'completed'].includes(data.status) ? data.status : 'draft',
      winner_candidate_id: null, app_share_percent: app, organizer_share_percent: 100 - app, created_at: now(),
    } };
  }
  if (resource === 'candidates') {
    const name = cleanText(data.name, 120);
    if (!findById('events', data.event_id)) return { error: 'Event tidak valid.' };
    if (!name) return { error: 'Nama kandidat wajib diisi.' };
    return { row: {
      id: uid(), event_id: data.event_id, candidate_number: Math.max(1, toInt(data.candidate_number, 1)),
      name, bio: cleanText(data.bio, 500), photo_url: cleanText(data.photo_url, 500),
      total_votes: 0, total_gift_value: 0, is_winner: false, created_at: now(),
    } };
  }
  if (resource === 'gift-tiers') {
    const price = toInt(data.price);
    if (!cleanText(data.name, 100) || price < 5000 || price > 25000) {
      return { error: 'Nama wajib diisi dan harga Rp 5.000 – Rp 25.000.' };
    }
    return { row: {
      id: uid(), name: cleanText(data.name, 100), icon: cleanText(data.icon, 20) || '🎁', price,
      vote_equivalent: Math.max(1, Math.min(20, toInt(data.vote_equivalent, 1))),
      sort_order: toInt(data.sort_order, 99),
    } };
  }
  const text = cleanText(data.content_text, 500);
  if (!text) return { error: 'Teks konten wajib diisi.' };
  return { row: {
    id: uid(), type: ['ad_banner', 'quote'].includes(data.type) ? data.type : 'quote',
    content_text: text, image_url: cleanText(data.image_url, 500),
    is_active: data.is_active !== false, sort_order: toInt(data.sort_order, 99),
  } };
};

const handleAdmin = async (path, method, data, options) => {
  if (path === '/admin/login' && method === 'POST') {
    if (cleanText(data.username, 100).toLowerCase() !== 'admin' || data.password !== adminPassword) {
      return fail('Username atau kata sandi salah.', 401);
    }
    const admin = { id: state.admins[0]?.id || 'mock-admin', username: 'admin', role: 'super_admin' };
    return respond({ token: ADMIN_TOKEN, admin });
  }
  if (!header(options, 'authorization').startsWith('Bearer ')) return fail('Unauthorized', 401);

  if (path === '/admin/me') return respond({ admin: { id: state.admins[0]?.id || 'mock-admin', username: 'admin', role: 'super_admin' } });
  if (path === '/admin/overview') return respond(overview());
  if (path === '/admin/upload' && method === 'POST') {
    const file = options.body?.get?.('file');
    return respond({ url: file ? URL.createObjectURL(file) : assetUrl('/frames/sparkle.svg'), name: file?.name || 'gambar' }, 201);
  }
  if (path === '/admin/password' && method === 'PUT') {
    if (data.current_password !== adminPassword) return fail('Kata sandi saat ini salah.');
    const next = cleanText(data.new_password, 100);
    if (next.length < 6) return fail('Kata sandi baru minimal 6 karakter.');
    adminPassword = next;
    return respond({ ok: true });
  }

  if (path === '/admin/transactions') {
    const rows = state.transactions.map((tx) => ({
      ...tx,
      candidate_name: findById('candidates', tx.candidate_id)?.name || '-',
      event_title: findById('events', tx.event_id)?.title || '-',
    }));
    const status = queryFrom().get('status');
    const eventFilter = eventIdFrom();
    const filtered = rows
      .filter((tx) => !status || tx.payment_status === status)
      .filter((tx) => !eventFilter || tx.event_id === eventFilter)
      .toSorted((a, b) => b.created_at.localeCompare(a.created_at));
    if (csvFrom(options)) {
      const head = ['order_id', 'event', 'kandidat', 'tipe', 'qty', 'vote', 'jumlah', 'bagian_app', 'bagian_eo', 'status', 'metode', 'waktu'];
      const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
      const lines = filtered.map((tx) => [
        tx.order_id, tx.event_title, tx.candidate_name, tx.type, tx.quantity, tx.vote_points,
        tx.amount, tx.app_revenue, tx.organizer_revenue, tx.payment_status, tx.payment_method, tx.created_at,
      ].map(escape).join(','));
      return new Response(`\uFEFF${head.join(',')}\n${lines.join('\n')}`, {
        status: 200, headers: { 'content-type': 'text/csv; charset=utf-8' },
      });
    }
    return respond(filtered.slice(0, 300));
  }

  const match = path.match(/^\/admin\/(events|candidates|gift-tiers|content)(?:\/([^/]+))?$/);
  if (!match) return fail('Endpoint mock tidak tersedia.', 404);
  const [, resource, key] = match;
  const config = ADMIN_RESOURCES[resource];
  const table = state[config.table];

  if (method === 'GET' && !key) {
    if (resource === 'events') return respond(state.events.map((event) => serializeEvent(event)));
    if (resource === 'candidates') {
      const eventFilter = queryFrom(options).get('event_id');
      return respond(state.candidates
        .filter((candidate) => !eventFilter || candidate.event_id === eventFilter)
        .map((candidate) => ({ ...candidate, event: findById('events', candidate.event_id) || null })));
    }
    if (resource === 'gift-tiers') return respond(sortedTiers());
    return respond(state.banners_and_quotes.toSorted((a, b) => a.sort_order - b.sort_order));
  }
  if (method === 'POST' && !key) {
    const created = createAdminRow(resource, data);
    if (created.error) return fail(created.error);
    table.push(created.row);
    return respond({ [config.key]: created.row }, 201);
  }
  if (key && ['PUT', 'PATCH'].includes(method)) {
    const index = table.findIndex((row) => row.id === key);
    if (index < 0) return fail('Data tidak ditemukan.', 404);
    table[index] = { ...table[index], ...data, id: key };
    return respond({ [config.key]: table[index] });
  }
  if (key && method === 'DELETE') {
    const index = table.findIndex((row) => row.id === key);
    if (index < 0) return fail('Data tidak ditemukan.', 404);
    table.splice(index, 1);
    return respond({ ok: true });
  }
  return fail('Endpoint mock tidak tersedia.', 404);
};

// opsi URL dilewatkan terpisah agar handler tetap menerima path tanpa query.
let activeUrl = '';
const queryFrom = () => new URL(activeUrl || 'https://mock.local/', 'https://mock.local/').searchParams;
const eventIdFrom = () => queryFrom().get('event_id');
const csvFrom = () => queryFrom().get('format') === 'csv';

export async function mockFetch(input, options = {}) {
  const url = new URL(String(input), 'https://mock.local');
  const search = url.search;
  activeUrl = `https://mock.local${search}`;
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = (options.method || 'GET').toUpperCase();
  const data = await readBody(options);

  if (path === '/health') return respond({ ok: true, mode: 'static-mock', service: 'Votera API' });
  if (path.startsWith('/admin')) return handleAdmin(path, method, data, options);

  if (path === '/events' && method === 'GET') {
    const status = queryFrom().get('status') || 'all';
    const filtered = status === 'all' ? state.events : state.events.filter((event) => event.status === status);
    const sorted = filtered.toSorted((a, b) => {
      if (a.status !== b.status) return a.status === 'ongoing' ? -1 : 1;
      return a.status === 'ongoing'
        ? a.start_date.localeCompare(b.start_date)
        : b.end_date.localeCompare(a.end_date);
    });
    return respond(sorted.map((event) => serializeEvent(event)));
  }

  const boardMatch = path.match(/^\/events\/([^/]+)\/leaderboard$/);
  if (boardMatch && method === 'GET') {
    const loaded = loadEvent(decodeURIComponent(boardMatch[1]));
    if (!loaded) return fail('Event tidak ditemukan.', 404);
    const ranked = withRankChanges(loaded.candidates, loaded.transactions);
    return respond({
      event_id: loaded.event.id,
      status: loaded.event.status,
      total_votes: ranked.reduce((sum, candidate) => sum + candidate.total_votes, 0),
      candidates: ranked,
      updated_at: now(),
    });
  }

  const eventMatch = path.match(/^\/events\/([^/]+)$/);
  if (eventMatch && method === 'GET') {
    const loaded = loadEvent(decodeURIComponent(eventMatch[1]));
    if (!loaded) return fail('Event tidak ditemukan.', 404);
    return respond({
      ...loaded.event,
      candidates: withRankChanges(loaded.candidates, loaded.transactions),
      candidate_count: loaded.candidates.length,
      total_votes: loaded.candidates.reduce((sum, candidate) => sum + candidate.total_votes, 0),
      gift_tiers: sortedTiers(),
    });
  }

  const candidateMatch = path.match(/^\/candidates\/([^/]+)$/);
  if (candidateMatch && method === 'GET') {
    const key = decodeURIComponent(candidateMatch[1]);
    const candidate = findByKey('candidates', key, [
      (row) => slugify(row.slug), (row) => slugify(row.name),
      (row) => slugify(`${slugify(row.name)}-${row.candidate_number}`),
    ]);
    if (!candidate) return fail('Kandidat tidak ditemukan.', 404);
    const ranked = leaderboard(state.candidates.filter((item) => item.event_id === candidate.event_id))
      .find((item) => item.id === candidate.id);
    const comments = state.comments
      .filter((comment) => comment.candidate_id === candidate.id)
      .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 50)
      .map((comment) => ({ ...comment, is_from_support: Boolean(comment.transaction_id) }));
    return respond({ candidate: ranked || { ...candidate, rank: 0 }, event: findById('events', candidate.event_id), comments });
  }

  if (path === '/content' && method === 'GET') {
    return respond(state.banners_and_quotes
      .filter((item) => item.is_active)
      .toSorted((a, b) => a.sort_order - b.sort_order));
  }
  if (path === '/gift-tiers' && method === 'GET') return respond(sortedTiers());
  if (path === '/stats' && method === 'GET') {
    const paid = state.transactions.filter((tx) => tx.payment_status === 'paid');
    return respond({
      events: state.events.filter((event) => event.status === 'ongoing').length,
      candidates: state.candidates.length,
      supporters: paid.length,
      total_votes: state.candidates.reduce((sum, candidate) => sum + candidate.total_votes, 0),
    });
  }

  if (path === '/comments' && method === 'POST') {
    const candidate = findById('candidates', data.candidate_id);
    if (!candidate) return fail('Kandidat tidak ditemukan.', 404);
    if (findById('events', candidate.event_id)?.status !== 'ongoing') {
      return fail('Komentar hanya tersedia untuk event berlangsung.');
    }
    const message = cleanText(data.message, 300);
    if (message.length < 3) return fail('Pesan penyemangat minimal 3 karakter.');
    const comment = {
      id: uid(), candidate_id: candidate.id, transaction_id: null,
      sender_name: cleanText(data.sender_name, 60) || 'Anonim', message, created_at: now(), is_from_support: false,
    };
    state.comments.push(comment);
    return respond({ comment }, 201);
  }

  if (path === '/transactions' && method === 'POST') {
    const event = findById('events', data.event_id);
    if (!event) return fail('Event tidak ditemukan.', 404);
    if (event.status !== 'ongoing') return fail('Voting untuk event ini sudah ditutup.');
    const candidate = findById('candidates', data.candidate_id);
    if (!candidate || candidate.event_id !== event.id) return fail('Kandidat tidak valid untuk event ini.');
    const type = data.type === 'gift' ? 'gift' : 'vote';
    const quantity = toInt(data.quantity, 1);
    let amount;
    let votePoints;
    let tier = null;
    if (type === 'vote') {
      if (quantity < 1 || quantity > 1000) return fail('Jumlah vote harus antara 1 sampai 1000.');
      amount = quantity * 5000;
      votePoints = quantity;
    } else {
      tier = findById('gift_tiers', data.gift_tier_id);
      if (!tier) return fail('Paket gift tidak ditemukan.');
      if (quantity < 1 || quantity > 10) return fail('Jumlah gift harus antara 1 sampai 10.');
      amount = tier.price * quantity;
      votePoints = tier.vote_equivalent * quantity;
    }
    const paymentMethod = ['qris', 'gopay', 'ovo', 'dana'].includes(data.payment_method) ? data.payment_method : 'qris';
    const appRevenue = Math.round((amount * event.app_share_percent) / 100);
    const transaction = {
      id: uid(), order_id: `VTR-${now().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
      event_id: event.id, candidate_id: candidate.id, gift_tier_id: tier?.id || null,
      voter_name: cleanText(data.voter_name, 60) || 'Anonim', type, quantity, vote_points: votePoints,
      amount, app_revenue: appRevenue, organizer_revenue: amount - appRevenue,
      payment_status: 'pending', payment_method: paymentMethod,
      message: cleanText(data.message, 300), created_at: now(), paid_at: null,
    };
    state.transactions.push(transaction);
    return respond({
      order_id: transaction.order_id, amount, status: 'pending', payment_method: paymentMethod,
      type, quantity, vote_points: votePoints,
      qr_payload: `00020101021226640014ID.CO.VOTERA${transaction.order_id}6304MOCK`,
      expires_at: new Date(Date.now() + 15 * 60000).toISOString(),
      event_title: event.title, candidate_name: candidate.name,
    }, 201);
  }

  const transactionMatch = path.match(/^\/transactions\/([^/]+)$/);
  if (transactionMatch && method === 'GET') {
    const tx = state.transactions.find((item) => item.order_id === decodeURIComponent(transactionMatch[1]));
    if (!tx) return fail('Transaksi tidak ditemukan.', 404);
    return respond({
      order_id: tx.order_id, status: tx.payment_status, amount: tx.amount, vote_points: tx.vote_points,
      type: tx.type, candidate_id: tx.candidate_id, event_id: tx.event_id, paid_at: tx.paid_at,
    });
  }

  if (path === '/payments/sandbox/confirm' && method === 'POST') {
    return respond(settlePayment(data.order_id, data.payment_method));
  }
  if (path === '/payments/webhook' && method === 'POST') {
    return respond({ received: true, ...settlePayment(data.order_id, data.payment_method) });
  }
  if (path === '/stream') return new Response(null, { status: 204 });

  return fail('Endpoint mock tidak tersedia.', 404);
}
