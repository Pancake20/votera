import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, Gift, Heart, MessageCircle, Send, Sparkles, Trophy } from 'lucide-react';
import { api, dateTimeLabel, number, timeAgo, useFetch } from '../api.js';
import FramedPhoto from '../components/FramedPhoto.jsx';
import SupportDialog from '../components/SupportDialog.jsx';
import { useToast } from '../components/Toast.jsx';

export default function CandidateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/candidates/${id}`);
  const { data: tiers } = useFetch('/gift-tiers');
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportType, setSupportType] = useState('vote');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const slug = data?.candidate?.slug;
    if (slug && id !== slug) {
      navigate(`/kandidat/${slug}`, { replace: true });
    }
  }, [data?.candidate?.slug, id, navigate]);

  if (loading && !data) return <div className="wrap loader"><span className="spinner" aria-hidden="true" /> Memuat profil kandidat...</div>;
  if (error || !data) {
    return <div className="wrap section"><div className="empty-state"><strong>Kandidat tidak ditemukan</strong><Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>Kembali ke beranda</Link></div></div>;
  }

  const { candidate, event, comments } = data;
  const ongoing = event?.status === 'ongoing';

  const sendComment = async (submitEvent) => {
    submitEvent.preventDefault();
    setSending(true);
    try {
      await api.post('/comments', { candidate_id: candidate.id, sender_name: senderName, message });
      setMessage('');
      reload();
      toast('Pesan penyemangat terkirim!');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="wrap section fade-in">
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '1.2rem' }}>
        <ArrowLeft size={16} aria-hidden="true" /> Kembali
      </button>

      <nav aria-label="Breadcrumb" style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: '1rem' }}>
        <Link to="/">Beranda</Link> / <Link to={`/event/${event?.slug || event?.id || ''}`}>{event?.title}</Link> / <span>{candidate.name}</span>
      </nav>

      <div className="candidate-detail-grid">
        <div>
          <FramedPhoto
            className="candidate-hero-photo"
            src={candidate.photo_url}
            frame={event?.frame_template_url}
            alt={candidate.name}
            eager
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.8rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="chip">Nomor #{String(candidate.candidate_number).padStart(2, '0')}</span>
            <span className="chip chip-hot">Peringkat {candidate.rank || '-'}</span>
            {candidate.is_winner && <span className="chip chip-live"><Crown size={13} aria-hidden="true" /> Pemenang</span>}
          </div>
        </div>

        <div className="detail-candidate">
          <span className="eyebrow">Profil kandidat</span>
          <h1>{candidate.name}</h1>
          <p className="bio">{candidate.bio || 'Dukung kandidat ini dan bantu mereka meraih juara.'}</p>

          <div className="metric-row metric-row-candidate">
            <div className="metric"><strong>{number(candidate.total_votes)}</strong><span>Total vote</span></div>
            <div className="metric"><strong>#{candidate.rank || '-'}</strong><span>Peringkat</span></div>
          </div>

          <div className="support-panel">
            {ongoing ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                  <Trophy size={20} style={{ color: 'var(--navy)' }} aria-hidden="true" />
                  <h2>Dukung {candidate.name}</h2>
                </div>
                <p className="hint" style={{ marginBottom: '1rem' }}>
                  Vote mulai 5 ribu · Berbagai pilihan gift · maksimal 1.000 vote per transaksi.
                </p>
                <strong style={{ display: 'block', marginBottom: '0.8rem' }}>Beri harapan, kirim dukungan</strong>
                <div className="support-actions">
                  <button
                    type="button"
                    className="btn btn-primary support-cta"
                    onClick={() => { setSupportType('vote'); setSupportOpen(true); }}
                  >
                    <Heart size={20} aria-hidden="true" /> Vote
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold support-cta"
                    onClick={() => { setSupportType('gift'); setSupportOpen(true); }}
                  >
                    <Gift size={20} aria-hidden="true" /> Beri Gift
                  </button>
                </div>
                <span className="hint" style={{ display: 'block', marginTop: '0.7rem' }}>Dukungan tercatat setelah pembayaran terkonfirmasi.</span>
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <Crown size={22} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <div>
                  <h2 style={{ marginBottom: 0 }}>Voting sudah ditutup</h2>
                  <p className="hint" style={{ margin: 0 }}>Lihat hasil akhir di halaman event.</p>
                </div>
              </div>
            )}
          </div>

          <section className="support-panel" style={{ marginTop: '1.2rem' }} aria-labelledby="comment-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <MessageCircle size={19} style={{ color: 'var(--gold-dark)' }} aria-hidden="true" />
              <h2 id="comment-title">Pesan penyemangat</h2>
            </div>
            <p className="hint" style={{ marginBottom: '1rem' }}>{number(comments?.length || 0)} pesan untuk {candidate.name}</p>

            {ongoing && (
              <form onSubmit={sendComment} style={{ marginBottom: '1.2rem' }}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="comment-name">Nama kamu</label>
                    <input id="comment-name" autoComplete="name" placeholder="Anonim" value={senderName} onChange={(e) => setSenderName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="comment-text">Pesan</label>
                    <input id="comment-text" maxLength={300} placeholder="Semangat ya!" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={3} />
                  </div>
                </div>
                <button type="submit" className="btn btn-soft btn-sm" disabled={sending}>
                  <Send size={14} aria-hidden="true" /> Kirim pesan
                </button>
              </form>
            )}

            {comments?.length ? (
              <div className="comment-list">
                {comments.map((comment) => (
                  <article className="comment" key={comment.id}>
                    <span className="comment-avatar" aria-hidden="true">{comment.sender_name.slice(0, 1).toUpperCase()}</span>
                    <div>
                      <div className="comment-head">
                        <strong>{comment.sender_name}</strong>
                        <time dateTime={comment.created_at} title={dateTimeLabel(comment.created_at)}>{timeAgo(comment.created_at)}</time>
                      </div>
                      <p>{comment.message}</p>
                      {comment.is_from_support && <span className="comment-tag" style={{ display: 'inline-block', marginTop: '0.35rem' }}>Dukungan terverifikasi</span>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state"><strong>Belum ada pesan</strong>Jadilah yang pertama memberi semangat!</div>
            )}
          </section>
        </div>
      </div>

      <SupportDialog
        open={supportOpen}
        initialType={supportType}
        onClose={() => setSupportOpen(false)}
        candidate={candidate}
        event={event}
        tiers={tiers || []}
        onSuccess={reload}
      />

      <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
        <span className="chip"><Sparkles size={13} aria-hidden="true" /> Dukungan aman</span>
        <span className="chip"><Gift size={13} aria-hidden="true" /> Gift virtual tersedia</span>
      </div>
    </div>
  );
}
