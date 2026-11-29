import crypto from 'node:crypto';

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ error: message, ...extra });

export const uid = () => crypto.randomUUID();

export const cleanText = (value, max = 300) =>
  String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

export const slugify = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const candidateSlug = (candidate) =>
  candidate?.slug ||
  `${slugify(candidate?.name) || 'kandidat'}-${Number(candidate?.candidate_number) || 1}`;

export const withCandidateSlug = (candidate) => ({ ...candidate, slug: candidateSlug(candidate) });

const BAD_WORDS = ['anjing', 'bangsat', 'bego', 'goblok', 'idiot', 'kampret', 'keparat', 'tolol', 'bodoh', 'bastard', 'shit', 'fuck'];

export const moderate = (text) => {
  let result = String(text ?? '');
  for (const word of BAD_WORDS) {
    result = result.replace(new RegExp(`\\b${word}\\b`, 'gi'), '***');
  }
  return result;
};

export const createOrderId = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `VTR-${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

export const fakeQrPayload = (orderId, amount) =>
  `00020101021226640014ID.CO.VOTERA5204000053033605802ID59${String(orderId).length}${orderId}6007JAKARTA6304${crypto
    .createHash('sha256')
    .update(`${orderId}:${amount}`)
    .digest('hex')
    .slice(0, 4)
    .toUpperCase()}`;

export const toInt = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

export const leaderboard = (candidates) =>
  candidates
    .toSorted((a, b) => b.total_votes - a.total_votes || a.candidate_number - b.candidate_number)
    .map((candidate, index) => ({ ...withCandidateSlug(candidate), rank: index + 1 }));

// Bandingkan peringkat saat ini dengan peringkat beberapa hari lalu.
// Nilai positif berarti naik, negatif berarti turun.
export const withRankChanges = (candidates, transactions = [], windowDays = 7) => {
  const ranked = leaderboard(candidates);
  const cutoff = Date.now() - windowDays * 86400000;
  const snapshots = new Map(
    ranked.map((candidate) => [candidate.id, { candidate, votes: candidate.total_votes || 0 }]),
  );

  for (const tx of transactions) {
    if (tx.payment_status !== 'paid') continue;
    const paidAt = new Date(tx.paid_at || tx.created_at).getTime();
    if (!Number.isFinite(paidAt) || paidAt < cutoff) continue;
    const snapshot = snapshots.get(tx.candidate_id);
    if (snapshot) snapshot.votes = Math.max(0, snapshot.votes - (tx.vote_points || 0));
  }

  const previousRanks = new Map(
    [...snapshots.values()]
      .sort((a, b) => b.votes - a.votes || a.candidate.candidate_number - b.candidate.candidate_number)
      .map((snapshot, index) => [snapshot.candidate.id, index + 1]),
  );

  return ranked.map((candidate) => ({
    ...candidate,
    rank_change: (previousRanks.get(candidate.id) || candidate.rank) - candidate.rank,
  }));
};

export const serializeEvent = (event, candidates, transactions = []) => {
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
