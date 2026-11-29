import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Clock3, MapPinned, Search, Trophy, Users } from 'lucide-react';
import { api, dateLabel, number, STATIC_MOCK, useFetch } from '../api.js';
import CandidateGrid from '../components/CandidateGrid.jsx';
import CandidateList from '../components/CandidateList.jsx';
import FramedPhoto from '../components/FramedPhoto.jsx';
import SupportDialog from '../components/SupportDialog.jsx';

const VIEW_TABS = [
  { id: 'kandidat', label: 'Kandidat', Icon: Users },
  { id: 'peringkat', label: 'Peringkat', Icon: Trophy },
];

function CountdownCard({ end }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = Math.max(0, new Date(end).getTime() - now);
  const units = [
    { label: 'hari', value: Math.floor(diff / 86400000) },
    { label: 'jam', value: Math.floor((diff % 86400000) / 3600000) },
    { label: 'menit', value: Math.floor((diff % 3600000) / 60000) },
    { label: 'detik', value: Math.floor((diff % 60000) / 1000) },
  ];

  if (!diff) {
    return (
      <aside className="countdown-card ranking-countdown is-ended" role="timer" aria-label="Voting sudah ditutup">
        <span className="countdown-label">Status voting</span>
        <strong className="countdown-ended">Voting ditutup</strong>
      </aside>
    );
  }

  const spoken = `${units[0].value} hari, ${units[1].value} jam, ${units[2].value} menit, ${units[3].value} detik`;

  return (
    <aside className="countdown-card ranking-countdown" role="timer" aria-label={`Voting berakhir dalam ${spoken}`}>
      <div className="countdown-head">
        <span className="countdown-icon"><Clock3 size={16} aria-hidden="true" /></span>
        <span className="countdown-label">Voting berakhir dalam</span>
      </div>
      <div className="countdown-grid">
        {units.map((unit) => (
          <div className="countdown-unit" key={unit.label}>
            <strong>{String(unit.value).padStart(2, '0')}</strong>
            <span>{unit.label}</span>
          </div>
        ))}
      </div>
      <span className="countdown-foot">Setiap vote langsung tercatat di klasemen.</span>
    </aside>
  );
}

export default function EventDetail() {
  const { id: routeKey } = useParams();
  const navigate = useNavigate();
  const { data: event, loading, error, reload: reloadEvent } = useFetch(`/events/${routeKey}`);
  const [board, setBoard] = useState(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState('kandidat');
  const [supportCandidate, setSupportCandidate] = useState(null);
  const eventId = event?.id || null;

  const loadBoard = useCallback(async () => {
    if (!eventId) {
      setBoard(null);
      return;
    }
    try {
      const data = await api.get(`/events/${eventId}/leaderboard`);
      setBoard(data);
    } catch {
      // Klasemen tetap menampilkan data terakhir bila request gagal.
    }
  }, [eventId]);

  useEffect(() => { loadBoard(); }, [loadBoard, event]);

  useEffect(() => {
    if (!eventId || STATIC_MOCK) return undefined;
    let source;
    let timer;
    const refresh = () => { loadBoard(); reloadEvent(); };

    if (typeof EventSource !== 'undefined') {
      source = new EventSource(`/api/stream?eventId=${encodeURIComponent(eventId)}`);
      source.addEventListener('leaderboard', refresh);
      source.onerror = () => {
        source.close();
        source = null;
        timer = setInterval(refresh, 8000);
      };
    } else {
      timer = setInterval(refresh, 8000);
    }

    return () => {
      source?.close();
      clearInterval(timer);
    };
  }, [eventId, loadBoard, reloadEvent]);

  useEffect(() => {
    setSupportCandidate(null);
  }, [eventId]);

  const candidates = useMemo(() => {
    const ranks = new Map((board?.candidates || []).map((item) => [item.id, item]));
    return (event?.candidates || []).map((candidate) => {
      const live = ranks.get(candidate.id);
      return {
        ...candidate,
        rank: live?.rank || candidate.rank,
        rank_change: live?.rank_change ?? candidate.rank_change ?? 0,
      };
    });
  }, [event, board]);

  const pickCandidates = useMemo(
    () => (event?.candidates || []).toSorted((a, b) => (a.candidate_number || 0) - (b.candidate_number || 0)),
    [event?.candidates],
  );

  const rankedCandidates = useMemo(
    () => candidates.toSorted((a, b) => (a.rank || 99) - (b.rank || 99) || b.total_votes - a.total_votes),
    [candidates],
  );

  const podium = useMemo(() => {
    const sorted = rankedCandidates.slice(0, 3).map((candidate, index) => ({ ...candidate, rank: index + 1 }));
    const decorated = sorted.map((candidate, index) => {
      const above = sorted[index - 1];
      const below = sorted[index + 1];
      const gap = Math.max(0, above ? above.total_votes - candidate.total_votes : below ? candidate.total_votes - below.total_votes : 0);
      const gapText = above
        ? (gap > 0 ? `Kurang ${number(gap)} vote ke #${index}` : `Setara dengan #${index}`)
        : below ? (gap > 0 ? `Unggul ${number(gap)} vote dari #${index + 2}` : 'Setara dengan #2') : 'Pimpin klasemen';
      return { ...candidate, gapText };
    });
    return [decorated[1], decorated[0], decorated[2]].filter(Boolean);
  }, [rankedCandidates]);

  useEffect(() => {
    if (event?.slug && routeKey !== event.slug) {
      navigate(`/event/${event.slug}`, { replace: true });
    }
  }, [event?.slug, routeKey, navigate]);

  const handleVoteSuccess = useCallback(() => {
    reloadEvent();
    loadBoard();
  }, [reloadEvent, loadBoard]);

  if (loading && !event) return <div className="wrap loader"><span className="spinner" aria-hidden="true" /> Memuat event...</div>;
  if (error || !event) {
    return (
      <div className="wrap section">
        <div className="empty-state"><strong>Event tidak ditemukan</strong>{error?.message || 'Coba kembali ke beranda.'}<br /><Link className="btn btn-primary btn-sm" to="/" style={{ marginTop: '1rem' }}>Kembali ke beranda</Link></div>
      </div>
    );
  }

  const ongoing = event.status === 'ongoing';
  const winner = candidates.find((candidate) => candidate.is_winner || candidate.id === event.winner_candidate_id);
  const needle = query.trim().toLowerCase();
  const visiblePickCandidates = pickCandidates.filter((candidate) => candidate.name.toLowerCase().includes(needle));
  const visibleRankedCandidates = rankedCandidates.filter((candidate) =>
    candidate.name.toLowerCase().includes(needle) || String(candidate.candidate_number).includes(needle),
  );

  const handleCandidateSelect = (candidate) => {
    if (ongoing) {
      setSupportCandidate(candidate);
    } else {
      navigate(`/kandidat/${candidate.slug || candidate.id}`);
    }
  };

  const handleViewKeys = (keyEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(keyEvent.key)) return;
    keyEvent.preventDefault();
    const next = keyEvent.key === 'ArrowLeft' || keyEvent.key === 'Home' ? 'kandidat' : 'peringkat';
    setView(next);
    requestAnimationFrame(() => document.getElementById(`event-tab-${next}`)?.focus());
  };

  return (
    <div className="wrap section event-detail-page">
      {view === 'kandidat' && (
        <>
          <div className="detail-hero-wrap">
            <header className="detail-hero">
              <img src={event.cover_image_url} alt="" width="1400" height="800" fetchPriority="high" onError={(e) => { e.currentTarget.style.opacity = '0'; }} />
              <div className="detail-hero-content">
                <span className={`chip ${ongoing ? 'chip-live' : 'chip-done'}`} style={{ marginBottom: '0.9rem' }}>
                  {ongoing && <span className="live-dot" aria-hidden="true" />}{ongoing ? 'Voting berlangsung' : 'Event selesai'}
                </span>
                <h1>{event.title}</h1>
                <p>{event.description}</p>
                <div className="organizer-row">
                  <img src={event.organizer_logo_url} alt="" width="38" height="38" />
                  <span>Diselenggarakan oleh <strong style={{ color: '#fff' }}>{event.organizer_name}</strong></span>
                </div>
                <div className="detail-info-row">
                  <span><CalendarDays size={14} aria-hidden="true" /> {dateLabel(event.start_date)} – {dateLabel(event.end_date)}</span>
                  <span><Users size={14} aria-hidden="true" /> {number(event.candidate_count)} kandidat</span>
                  <span><MapPinned size={14} aria-hidden="true" /> Indonesia</span>
                </div>
              </div>
            </header>
          </div>

          {!ongoing && winner && (
            <div className="winner-banner" style={{ marginTop: '1.4rem' }}>
              <img src={winner.photo_url} alt="" width="58" height="58" />
              <div>
                <span className="eyebrow" style={{ marginBottom: '0.2rem' }}>Pemenang resmi</span>
                <strong style={{ fontSize: '1.05rem' }}>{winner.name}</strong>
                <p className="hint" style={{ margin: 0 }}>{number(winner.total_votes)} vote · terima kasih atas semua dukungan!</p>
              </div>
            </div>
          )}
        </>
      )}

      <div className="detail-layout event-view-area">
        {view === 'kandidat' && (
          <section key="panel-kandidat" className="view-panel" role="tabpanel" id="panel-kandidat" aria-labelledby="event-tab-kandidat">
            <div className="section-head" style={{ marginBottom: '1rem' }}>
              <div>
                <span className="eyebrow">Para kandidat</span>
                <h2 id="candidates-title">Kenali kandidatnya</h2>
                <p>{ongoing ? 'Pilih kandidat lalu dukung langsung dari sini.' : 'Pilih kandidat untuk melihat profilnya.'}</p>
              </div>
              <label className="hero-search" style={{ maxWidth: '260px', flex: 1 }}>
                <span className="visually-hidden">Cari kandidat</span>
                <Search size={16} aria-hidden="true" style={{ margin: '0.6rem 0 0 0.65rem', color: 'var(--muted)' }} />
                <input type="search" placeholder="Cari kandidat" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>

            {visiblePickCandidates.length ? (
              <CandidateGrid candidates={visiblePickCandidates} canVote={ongoing} onSelect={handleCandidateSelect} />
            ) : (
              <div className="empty-state"><strong>Kandidat tidak ditemukan</strong>Coba kata kunci lain.</div>
            )}
          </section>
        )}

        {view === 'peringkat' && (
          <section key="panel-peringkat" className="view-panel" role="tabpanel" id="panel-peringkat" aria-labelledby="event-tab-peringkat">
            <section
              className="ranking-hero"
              aria-labelledby="ranking-title"
              style={{ '--ranking-bg': `url(${event.cover_image_url || ''})` }}
            >
              <div className="ranking-hero-top">
                <div className="ranking-hero-head">
                  <span className="eyebrow">Peringkat</span>
                  <h2 id="ranking-title">Klasemen {event.title}</h2>
                  <p>Selisih vote menunjukkan jarak untuk mengejar posisi di atasnya.</p>
                </div>
              </div>

              {podium.length > 0 && (
                <div className="podium" aria-label="Tribun tiga kandidat teratas">
                  <ol className="podium-grid">
                    {podium.map((candidate) => (
                      <li className={`podium-item rank-${candidate.rank}`} value={candidate.rank} key={candidate.id}>
                        <Link to={`/kandidat/${candidate.slug || candidate.id}`} className="podium-card">
                          <div className="podium-photo-wrap">
                            <FramedPhoto
                              className="podium-photo"
                              src={candidate.photo_url}
                              frame={event.frame_template_url}
                              alt={candidate.name}
                            />
                            <span className="podium-rank-chip">#{candidate.rank}</span>
                          </div>
                          <strong className="podium-name">{candidate.name}</strong>
                          <span className="podium-gap">{candidate.gapText}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <CountdownCard end={event.end_date} />
            </section>

            <div className="section-head" style={{ margin: '1.4rem 0 1rem' }}>
              <div>
                <span className="eyebrow">Detail peserta</span>
                <h2 id="detail-participants-title">Klasemen lengkap</h2>
                <p>Peringkat dan tren 7 hari terakhir mengikuti klasemen terbaru.</p>
              </div>
              <label className="hero-search" style={{ maxWidth: '260px', flex: 1 }}>
                <span className="visually-hidden">Cari kandidat</span>
                <Search size={16} aria-hidden="true" style={{ margin: '0.6rem 0 0 0.65rem', color: 'var(--muted)' }} />
                <input type="search" placeholder="Cari kandidat" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>

            {visibleRankedCandidates.length ? (
              <CandidateList candidates={visibleRankedCandidates} canVote={ongoing} />
            ) : (
              <div className="empty-state"><strong>Kandidat tidak ditemukan</strong>Coba kata kunci lain.</div>
            )}
          </section>
        )}
      </div>

      <div
        className="view-switch"
        data-view={view}
        role="tablist"
        aria-label="Tampilan event"
        onKeyDown={handleViewKeys}
      >
        {VIEW_TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            id={`event-tab-${id}`}
            role="tab"
            aria-selected={view === id}
            tabIndex={view === id ? 0 : -1}
            className="view-switch-button"
            onClick={() => setView(id)}
          >
            <span key={view === id ? `active-${view}` : `idle-${id}`} className="view-switch-icon">
              <Icon size={15} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <SupportDialog
        open={Boolean(supportCandidate)}
        onClose={() => setSupportCandidate(null)}
        candidate={supportCandidate || {}}
        event={event}
        tiers={event.gift_tiers || []}
        onSuccess={handleVoteSuccess}
      />
    </div>
  );
}
