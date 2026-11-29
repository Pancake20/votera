import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, ChartNoAxesColumnIncreasing, Check, Gift, HeartHandshake,
  Search, SearchCheck, ShieldCheck, Smartphone, Sparkles, Trophy,
} from 'lucide-react';
import { number, useFetch } from '../api.js';
import EventCard from '../components/EventCard.jsx';

const FAQ = [
  {
    q: 'Bagaimana cara memberi dukungan di Votera?',
    a: 'Buka event yang sedang berlangsung, pilih kandidat favorit, tentukan paket vote atau gift, lalu bayar lewat QRIS atau e-wallet. Dukungan tercatat otomatis setelah pembayaran dikonfirmasi.',
  },
  {
    q: 'Apakah pendukung perlu membuat akun?',
    a: 'Tidak perlu. Cukup isi nama (atau pilih anonim) dan pesan penyemangat saat memberi dukungan.',
  },
  {
    q: 'Kapan suara saya masuk ke klasemen?',
    a: 'Setelah status pembayaran berubah menjadi berhasil. Sistem mencatat dukungan sekali saja, sehingga tidak ada suara ganda dari webhook yang sama.',
  },
  {
    q: 'Berapa harga vote dan gift?',
    a: 'Vote Rp 5.000 per suara dengan paket 1 sampai 1.000 vote. Gift tersedia mulai Rp 5.000 sampai Rp 25.000 dan memberikan tambahan vote sesuai tier.',
  },
  {
    q: 'Bagaimana pemenang ditentukan?',
    a: 'Pemenang ditentukan dari total vote tertinggi saat event ditutup. Klasemen dikunci dan arsip event menampilkan pemenangnya.',
  },
];

const STEPS = [
  { icon: SearchCheck, title: 'Pilih event & kandidat', text: 'Cari event favoritmu dan kenali para kandidatnya.' },
  { icon: HeartHandshake, title: 'Tentukan dukungan', text: 'Pilih paket vote atau gift. Total pembayaran terlihat jelas sebelum checkout.' },
  { icon: ShieldCheck, title: 'Bayar dengan aman', text: 'Bayar lewat QRIS atau e-wallet dalam lingkungan sandbox pengembangan.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Klasemen bergerak', text: 'Dukungan tercatat otomatis dan papan skor diperbarui langsung.' },
];

export default function Home() {
  const { data: events, loading: eventsLoading } = useFetch('/events?status=all');
  const { data: content } = useFetch('/content');
  const { data: stats } = useFetch('/stats');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('ongoing');
  const [slide, setSlide] = useState(0);
  const tabRefs = useRef([]);
  const location = useLocation();

  const slides = useMemo(() => (content || []).filter((item) => item.is_active), [content]);
  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setSlide((current) => (current + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    const track = document.getElementById('banner-track');
    track?.scrollTo({ left: slide * (track.clientWidth || 0), behavior: 'smooth' });
  }, [slide]);

  useEffect(() => {
    const section = { '/event': 'event', '/cara-kerja': 'cara-kerja', '/bantuan': 'faq' }[location.pathname];
    if (!section) return undefined;
    const frame = requestAnimationFrame(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (events || []).filter((event) => {
      if (event.status !== tab) return false;
      if (!needle) return true;
      return [event.title, event.organizer_name, event.top_candidate?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle));
    });
  }, [events, query, tab]);

  const onTabKey = (event, index) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'ArrowRight' ? (index + 1) % 2
      : event.key === 'ArrowLeft' ? (index + 1) % 2
        : event.key === 'Home' ? 0 : 1;
    setTab(next === 0 ? 'ongoing' : 'completed');
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">Platform dukungan berbayar</span>
            <h1>Dukung favoritmu.<br /><em>Tentukan juaranya.</em></h1>
            <p className="hero-sub">
              Cari event yang sedang berlangsung, pilih kandidat favoritmu, lalu beri dukungan dan pantau klasemennya langsung dari HP.
            </p>
            <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); document.getElementById('event')?.scrollIntoView({ behavior: 'smooth' }); }}>
              <label className="visually-hidden" htmlFor="hero-search">Cari event atau kandidat</label>
              <Search size={19} aria-hidden="true" style={{ margin: '0.65rem 0 0 0.7rem', color: 'var(--muted)' }} />
              <input
                id="hero-search"
                type="search"
                placeholder='Contoh: "Putri Pariwisata" atau "Alya"'
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Cari event</button>
            </form>
            <div className="hero-points">
              <span><Check size={16} aria-hidden="true" /> Tanpa perlu membuat akun</span>
              <span><Check size={16} aria-hidden="true" /> Bayar lewat QRIS & e-wallet</span>
              <span><Check size={16} aria-hidden="true" /> Klasemen langsung</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-art-main">
              <img
                src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1100&h=1200&q=80"
                alt=""
                width="1100"
                height="1200"
                fetchPriority="high"
                onError={(e) => { e.currentTarget.style.opacity = '0'; }}
              />
            </div>
            <div className="float-card top">
              <span className="spark-icon"><Trophy size={19} /></span>
              <span><strong>Peringkat 1</strong><small>Alya · 1.240 vote</small></span>
            </div>
            <div className="float-card bottom">
              <Gift size={20} style={{ color: 'var(--gold-dark)' }} aria-hidden="true" />
              <span><strong>Gift terkirim!</strong><small>+5 vote untuk favoritmu</small></span>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="stat-strip">
          <div className="stat-box"><strong>{number(stats?.events || 0)}</strong><span>Event berlangsung</span></div>
          <div className="stat-box"><strong>{number(stats?.candidates || 0)}</strong><span>Kandidat aktif</span></div>
          <div className="stat-box"><strong>{number(stats?.supporters || 0)}</strong><span>Pendukung terverifikasi</span></div>
          <div className="stat-box"><strong>{number(stats?.total_votes || 0)}</strong><span>Total vote terkumpul</span></div>
        </div>
      </div>

      <section className="section wrap" aria-label="Sorotan dan penyemangat">
        {slides.length > 0 && (
          <>
            <div className="banner-track" id="banner-track">
              {slides.map((item, index) => (
                <article className={`banner-slide ${item.type === 'quote' ? 'quote' : ''}`} key={item.id} aria-roledescription="slide" aria-label={`${index + 1} dari ${slides.length}`}>
                  {item.image_url && <img src={item.image_url} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                  <div>
                    <span className="eyebrow">{item.type === 'quote' ? 'Kata penyemangat' : 'Sorotan event'}</span>
                    <p>{item.content_text}</p>
                  </div>
                </article>
              ))}
            </div>
            <div className="banner-dots" role="group" aria-label="Pilih sorotan">
              {slides.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  aria-current={slide === index}
                  aria-label={`Tampilkan sorotan ${index + 1}`}
                  onClick={() => setSlide(index)}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <section className="section wrap" id="event">
        <div className="section-head">
          <div>
            <span className="eyebrow">Jelajahi event</span>
            <h2>Temukan event favoritmu</h2>
            <p>Dukunganmu membuat perbedaan. Pilih kandidat dan ikuti persaingannya secara real-time.</p>
          </div>
          {query && <span className="chip">Hasil pencarian: “{query}”</span>}
        </div>

        <div className="tabs">
          <div className="tablist" role="tablist" aria-label="Status event">
            <button
              type="button"
              ref={(node) => { tabRefs.current[0] = node; }}
              role="tab"
              id="tab-ongoing"
              aria-selected={tab === 'ongoing'}
              tabIndex={tab === 'ongoing' ? 0 : -1}
              onClick={() => setTab('ongoing')}
              onKeyDown={(e) => onTabKey(e, 0)}
            >
              Berlangsung {events && <span className="chip chip-live">{events.filter((e) => e.status === 'ongoing').length}</span>}
            </button>
            <button
              type="button"
              ref={(node) => { tabRefs.current[1] = node; }}
              role="tab"
              id="tab-completed"
              aria-selected={tab === 'completed'}
              tabIndex={tab === 'completed' ? 0 : -1}
              onClick={() => setTab('completed')}
              onKeyDown={(e) => onTabKey(e, 1)}
            >
              Selesai {events && <span className="chip chip-done">{events.filter((e) => e.status === 'completed').length}</span>}
            </button>
          </div>
          <div role="tabpanel" aria-labelledby={tab === 'ongoing' ? 'tab-ongoing' : 'tab-completed'} tabIndex={0}>
            {eventsLoading ? (
              <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat event...</div>
            ) : filtered.length ? (
              <div className="card-grid">
                {filtered.map((event) => <EventCard key={event.id} event={event} />)}
              </div>
            ) : (
              <div className="empty-state">
                <strong>Belum ada event di sini</strong>
                {query ? 'Coba kata kunci lain.' : 'Event akan muncul setelah dibuat oleh penyelenggara.'}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section wrap" id="cara-kerja" style={{ background: 'var(--surface)', borderRadius: 28, padding: 'clamp(1.5rem, 4vw, 3rem)', border: '1px solid var(--line)' }}>
        <div className="section-head">
          <div>
            <span className="eyebrow">Cara kerja</span>
            <h2>Empat langkah untuk mendukung</h2>
            <p>Dukungan baru tercatat setelah pembayaranmu terkonfirmasi oleh sistem.</p>
          </div>
          <BadgeCheck size={34} style={{ color: 'var(--navy)' }} aria-hidden="true" />
        </div>
        <div className="steps-grid">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <article className="step-card" key={title}>
              <span className="step-icon"><Icon size={20} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section wrap" id="faq">
        <div className="section-head">
          <div>
            <span className="eyebrow">Pertanyaan umum</span>
            <h2>Hal yang sering ditanyakan</h2>
            <p>Semua yang perlu kamu tahu sebelum memberi dukungan.</p>
          </div>
          <Smartphone size={34} style={{ color: 'var(--gold-dark)' }} aria-hidden="true" />
        </div>
        <div className="faq-list">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="wrap section" style={{ textAlign: 'center' }}>
        <div style={{ background: 'linear-gradient(120deg, var(--navy-brand), var(--navy-light))', color: '#fff', borderRadius: 28, padding: 'clamp(2rem, 5vw, 3.5rem)', boxShadow: 'var(--shadow-lg)' }}>
          <Sparkles size={32} aria-hidden="true" style={{ marginBottom: '0.8rem' }} />
          <h2 style={{ fontSize: 'clamp(1.6rem, 1.2rem + 2vw, 2.5rem)', marginBottom: '0.6rem' }}>Siap mendukung juaramu?</h2>
          <p style={{ color: 'rgb(255 255 255 / 85%)', marginBottom: '1.4rem' }}>Pilih event berlangsung dan beri dukungan pertamamu hari ini.</p>
          <Link to="/event" className="btn btn-dark">Lihat event berlangsung <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
