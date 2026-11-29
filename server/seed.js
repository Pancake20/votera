import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { ADMIN_PASSWORD, ADMIN_USERNAME, VOTE_PRICE } from './config.js';

let seed = 20261126;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = (items) => items[Math.floor(rand() * items.length)];
const iso = (days = 0) => new Date(Date.now() + days * 86400000).toISOString();
const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&h=875&q=80`;
const cover = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&h=800&q=80`;
const uid = () => randomUUID();

const eventsSeed = [
  {
    title: 'Most Photogenic Fashion Show Kids 2026',
    slug: 'most-photogenic-fashion-show-kids-2026',
    description: 'Pemilihan anak paling fotogenik dari runway fashion show. Dukung kecil-kecil favoritmu dan lihat klasemen bergerak langsung!',
    organizer_name: 'Little Star Studio',
    organizer_logo_url: '/logos/little-star.svg',
    cover_image_url: cover('photo-1509631179647-0177331693ae'),
    frame_template_url: '/frames/sparkle.svg',
    start_date: iso(-25),
    end_date: iso(22),
    status: 'ongoing',
    app_share_percent: 30,
    organizer_share_percent: 70,
  },
  {
    title: 'Putri Pariwisata Nusantara 2026',
    slug: 'putri-pariwisata-nusantara-2026',
    description: 'Duta wisata pilihan publik yang membawa cerita daerah ke panggung nasional. Beri dukungan untuk kandidat favoritmu.',
    organizer_name: 'Duta Nusantara Foundation',
    organizer_logo_url: '/logos/duta.svg',
    cover_image_url: cover('photo-1533105079780-92b9be482077'),
    frame_template_url: '/frames/gold.svg',
    start_date: iso(-12),
    end_date: iso(35),
    status: 'ongoing',
    app_share_percent: 25,
    organizer_share_percent: 75,
  },
  {
    title: 'Talenta Kecil Indonesia',
    slug: 'talenta-kecil-indonesia',
    description: 'Festival bakat anak: menyanyi, menari, dan bermain musik. Dukunganmu membantu mereka tampil lebih percaya diri.',
    organizer_name: 'Sekolah Ceria Bersama',
    organizer_logo_url: '/logos/ceria.svg',
    cover_image_url: cover('photo-1503676260728-1c00da094a0b'),
    frame_template_url: '/frames/floral.svg',
    start_date: iso(-8),
    end_date: iso(18),
    status: 'ongoing',
    app_share_percent: 20,
    organizer_share_percent: 80,
  },
  {
    title: 'Foto Kreatif Remaja 2025',
    slug: 'foto-kreatif-remaja-2025',
    description: 'Kompetisi fotografi remaja dengan karya-karya inspiratif. Voting telah ditutup dan pemenang resmi diumumkan.',
    organizer_name: 'Komunitas Lensaku',
    organizer_logo_url: '/logos/lensaku.svg',
    cover_image_url: cover('photo-1542038784456-1ea8e935640e'),
    frame_template_url: '/frames/bloom.svg',
    start_date: iso(-120),
    end_date: iso(-75),
    status: 'completed',
    app_share_percent: 30,
    organizer_share_percent: 70,
  },
];

const candidateSeed = [
  [
    ['Alya Putri', 'Gaya runway yang berani dan penuh percaya diri. Alya membawa warna cerah di setiap langkahnya.'],
    ['Bima Rayhan', 'Si kecil dengan senyum yang selalu bikin panggung lebih hangat.'],
    ['Cindy Aurea', 'Favorit juri foto karena ekspresi natural dan pose yang kreatif.'],
    ['Dara Amelia', 'Percaya diri di atas catwalk sejak usia dini.'],
    ['Ezra Faiz', 'Kombinasi gaya minimalis dan karakter yang kuat.'],
    ['Farah Nabila', 'Bintang kecil yang selalu membawa energi positif ke teman-temannya.'],
  ].map(([name, bio], i) => ({ name, bio, photo: photo(pick([
    'photo-1503454537195-1dcabb73ffb9',
    'photo-1519457431-44ccd64a579b',
    'photo-1476234251651-f353703a034d',
    'photo-1491013516836-7db643ee125a',
    'photo-1534528741775-53994a69daeb',
    'photo-1544005313-94ddf0286df2',
  ][i])), number: i + 1 })),
  [
    ['Anindya Prameswari', 'Duta budaya yang fasih bercerita tentang keindahan Indonesia.'],
    ['Ayu Larasati', 'Elegan, cerdas, dan membawa misi pelestarian lingkungan.'],
    ['Bintang Maharani', 'Penyayang seni tradisional dan penari balances.'],
    ['Clara Wijaya', 'Mempromosikan kuliner nusantara lewat media sosial.'],
    ['Dinda Apsari', 'Berpengalaman sebagai presenter acara pariwisata daerah.'],
    ['Gita Anjani', 'Mencintai laut dan aktif dalam kampanye konservasi terumbu karang.'],
  ].map(([name, bio], i) => ({ name, bio, photo: photo([
    'photo-1534528741775-53994a69daeb',
    'photo-1517841905240-472988babdf9',
    'photo-1544005313-94ddf0286df2',
    'photo-1524504388940-b1c1722653e1',
    'photo-1531123897727-8f129e1688ce',
    'photo-1521119989659-a83eee488004',
  ][i]), number: i + 1 })),
  [
    ['Aiden Bima', 'Vokalis cilik dengan suara yang mengejutkan.'],
    ['Chloe Putri', 'Penari balet yang memadukan gerak tradisional dan modern.'],
    ['Daffa Rizky', 'Pemain keyboard autodidak yang bermain music setiap akhir pekan.'],
    ['Nadia Zahra', 'Penyanyi dengan lirik ceria dan energi tanpa batas.'],
    ['Rafa Aditya', 'Penari breakdance termuda di festival tahun ini.'],
    ['Salsa Amora', 'Percussionist kecil yang membawa ritmus khas daerah.'],
  ].map(([name, bio], i) => ({ name, bio, photo: photo([
    'photo-1506794778202-cad84cf45f1d',
    'photo-1544005313-94ddf0286df2',
    'photo-1507003211169-0a1dd7228f2d',
    'photo-1531123897727-8f129e1688ce',
    'photo-1519085360753-af0119f7cbe7',
    'photo-1492562080023-ab3db95bfbce',
  ][i]), number: i + 1 })),
  [
    ['Bima Saputra', 'Foto jalanan kota yang penuh kontras dan cerita.'],
    ['Dewi Lestari', 'Portofolio landscape yang menangkap cahaya sempurna.'],
    ['Fajar Ramadhan', 'Fotografi dokumenter tentang kehidupan sehari-hari.'],
    ['Nadia Salsabila', 'Potret manusia yang hangat dan jujur.'],
  ].map(([name, bio], i) => ({ name, bio, photo: photo([
    'photo-1506794778202-cad84cf45f1d',
    'photo-1534528741775-53994a69daeb',
    'photo-1507003211169-0a1dd7228f2d',
    'photo-1544005313-94ddf0286df2',
  ][i]), number: i + 1 })),
];

const giftSeed = [
  { name: 'Tepuk Tangan', icon: '👏', price: 5000, vote_equivalent: 1, sort_order: 1 },
  { name: 'Buket Bunga', icon: '💐', price: 10000, vote_equivalent: 2, sort_order: 2 },
  { name: 'Mahkota Mini', icon: '👑', price: 15000, vote_equivalent: 3, sort_order: 3 },
  { name: 'Piala Emas', icon: '🏆', price: 25000, vote_equivalent: 5, sort_order: 4 },
];

const constNames = ['Nadia', 'Rizky', 'Ibu Sari', 'Bapak Adi', 'Dewi', 'Fajar', 'Anonim', 'Keluarga Alya', 'Sahabat Bima', 'Vina'];
const messages = [
  'Semangat terus, kamu pasti bisa! 💪',
  'Keren banget penampilannya hari ini!',
  'Dukungan dari kami sekeluarga, tetap semangat ya!',
  'Kamu bikin kita bangga. Terus bersinar! ✨',
  'Pertahankan posisinya, kami dukung dari jauh!',
  'Senyummu selalu bikin hari jadi lebih cerah.',
  'Selamat bertanding, juaranya pasti kamu!',
  'Mantap! Kami tunggu penampilan berikutnya.',
];

export async function seedData(db) {
  const admin = {
    id: uid(),
    username: ADMIN_USERNAME,
    password_hash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    created_at: iso(-60),
  };
  await db.insert('admins', admin);

  const giftTiers = [];
  for (const tier of giftSeed) giftTiers.push(await db.insert('gift_tiers', { id: uid(), ...tier }));

  const events = [];
  for (const event of eventsSeed) events.push(await db.insert('events', { id: uid(), created_at: iso(-40), ...event }));

  for (const [eventIndex, list] of candidateSeed.entries()) {
    const event = events[eventIndex];
    const votesByCandidate = new Map();
    const giftValueByCandidate = new Map();

    const candidates = [];
    for (const item of list) {
      const candidate = await db.insert('candidates', {
        id: uid(),
        event_id: event.id,
        candidate_number: item.number,
        name: item.name,
        bio: item.bio,
        photo_url: item.photo,
        total_votes: 0,
        total_gift_value: 0,
        is_winner: false,
        created_at: iso(-30),
      });
      candidates.push(candidate);
      votesByCandidate.set(candidate.id, 0);
      giftValueByCandidate.set(candidate.id, 0);
    }

    const transactionCount = event.status === 'completed' ? 32 : 45;
    for (let i = 0; i < transactionCount; i += 1) {
      const candidate = pick(candidates);
      const isGift = rand() > 0.72;
      const quantity = isGift ? 1 + Math.floor(rand() * 3) : pick([1, 10, 10, 100, 100, 500]);
      const tier = isGift ? pick(giftTiers) : null;
      const amount = isGift ? tier.price * quantity : quantity * VOTE_PRICE;
      const votePoints = isGift ? tier.vote_equivalent * quantity : quantity;
      const createdAt = iso(-Math.floor(rand() * (event.status === 'completed' ? 90 : 20)));
      const orderId = `VTR-${Date.now().toString().slice(-6)}-${uid().slice(0, 6).toUpperCase()}`;

      const transaction = await db.insert('transactions', {
        id: uid(),
        order_id: orderId,
        event_id: event.id,
        candidate_id: candidate.id,
        gift_tier_id: isGift ? tier.id : null,
        voter_name: pick(constNames),
        type: isGift ? 'gift' : 'vote',
        quantity,
        vote_points: votePoints,
        amount,
        app_revenue: Math.round((amount * event.app_share_percent) / 100),
        organizer_revenue: Math.round((amount * event.organizer_share_percent) / 100),
        payment_status: 'paid',
        payment_method: pick(['qris', 'gopay', 'ovo', 'dana']),
        created_at: createdAt,
        paid_at: createdAt,
      });

      votesByCandidate.set(candidate.id, votesByCandidate.get(candidate.id) + votePoints);
      if (isGift) giftValueByCandidate.set(candidate.id, giftValueByCandidate.get(candidate.id) + amount);

      if (rand() > 0.35) {
        await db.insert('comments', {
          id: uid(),
          candidate_id: candidate.id,
          transaction_id: transaction.id,
          sender_name: transaction.voter_name,
          message: pick(messages),
          created_at: createdAt,
        });
      }
    }

    for (const candidate of candidates) {
      await db.update('candidates', candidate.id, {
        total_votes: votesByCandidate.get(candidate.id),
        total_gift_value: giftValueByCandidate.get(candidate.id),
      });
    }

    if (event.status === 'completed') {
      const winner = candidates.toSorted((a, b) => votesByCandidate.get(b.id) - votesByCandidate.get(a.id))[0];
      await db.update('candidates', winner.id, { is_winner: true });
      await db.update('events', event.id, { winner_candidate_id: winner.id });
    }
  }

  const content = [
    { type: 'ad_banner', content_text: 'Voting dibuka! Dukung favoritmu dan bantu mereka meraih juara.', image_url: cover('photo-1529156069898-49953e39b3ac'), is_active: true, sort_order: 1 },
    { type: 'quote', content_text: '“Dukungan kecilmu bisa jadi alasan besar untuk terus bermimpi.”', image_url: '', is_active: true, sort_order: 2 },
    { type: 'ad_banner', content_text: 'Klasemen diperbarui otomatis setelah pembayaran terverifikasi.', image_url: cover('photo-1523580494863-6f3031224c94'), is_active: true, sort_order: 3 },
    { type: 'quote', content_text: '“Setiap vote adalah cerita dukungan yang sampai ke panggung.”', image_url: '', is_active: true, sort_order: 4 },
  ];
  for (const item of content) await db.insert('banners_and_quotes', { id: uid(), ...item });

  return { admin, events, giftTiers };
}
