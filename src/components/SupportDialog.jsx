import { useEffect, useRef, useState } from 'react';
import { Check, Clock3, Loader2, ShieldCheck, X } from 'lucide-react';
import { api, number, rupiah } from '../api.js';
import { useToast } from './Toast.jsx';
import QrCode from './QrCode.jsx';

const VOTE_BUNDLES = [1, 10, 100, 500, 1000];
const METHODS = [
  { id: 'qris', label: 'QRIS' },
  { id: 'gopay', label: 'GoPay' },
  { id: 'ovo', label: 'OVO' },
  { id: 'dana', label: 'DANA' },
];

export default function SupportDialog({ open, initialType = 'vote', onClose, candidate, event, tiers = [], onSuccess }) {
  const dialogRef = useRef(null);
  const toast = useToast();
  const [step, setStep] = useState('form');
  const [type, setType] = useState('vote');
  const [bundle, setBundle] = useState(10);
  const [tierId, setTierId] = useState('');
  const [giftQty, setGiftQty] = useState(1);
  const [senderName, setSenderName] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('qris');
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStep('form');
      setError('');
      setOrder(null);
      setType(initialType);
      setBundle(10);
      setTierId(tiers[0]?.id || '');
      setGiftQty(1);
      setSenderName('');
      setAnonymous(false);
      setMessage('');
      setMethod('qris');
      dialog.showModal();
      requestAnimationFrame(() => {
        dialog.querySelector('.dialog-body input, .dialog-body textarea, .dialog-body select, .dialog-body button')?.focus();
      });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, tiers, initialType]);

  const selectedTier = tiers.find((tier) => tier.id === tierId) || tiers[0];
  const quantity = type === 'vote' ? bundle : giftQty;
  const amount = type === 'vote' ? bundle * 5000 : (selectedTier?.price || 0) * giftQty;
  const points = type === 'vote' ? bundle : (selectedTier?.vote_equivalent || 0) * giftQty;

  const createOrder = async (submitEvent) => {
    submitEvent.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api.post('/transactions', {
        event_id: event.id,
        candidate_id: candidate.id,
        type,
        quantity,
        gift_tier_id: type === 'gift' ? selectedTier?.id : undefined,
        voter_name: anonymous ? 'Anonim' : senderName || 'Anonim',
        message,
        payment_method: method,
      });
      setOrder(result);
      setStep('checkout');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmPayment = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.post('/payments/sandbox/confirm', {
        order_id: order.order_id,
        payment_method: method,
      });
      if (result.status === 'paid' || result.status === 'already_paid') {
        setStep('success');
        toast.success ? toast.success('Pembayaran berhasil! Dukunganmu sudah tercatat.') : toast('Pembayaran berhasil! Dukunganmu sudah tercatat.');
        onSuccess?.();
      } else {
        setError('Pembayaran belum dapat dikonfirmasi. Coba lagi.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="support-title"
      onClose={onClose}
    >
      <div className="dialog-head">
        <h2 id="support-title">
          {step === 'form' && `Dukung ${candidate?.name || 'Kandidat'}`}
          {step === 'checkout' && 'Selesaikan pembayaran'}
          {step === 'success' && 'Dukungan terkirim!'}
        </h2>
        <button type="button" className="dialog-close" onClick={() => dialogRef.current?.close()} aria-label="Tutup dialog">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {step === 'form' && (
        <form onSubmit={createOrder}>
          <div className="dialog-body">
            <div className="tabs" style={{ gap: '0.9rem' }}>
              <div className="tablist" role="tablist" aria-label="Jenis dukungan">
                <button type="button" role="tab" aria-selected={type === 'vote'} onClick={() => setType('vote')}>Vote</button>
                <button type="button" role="tab" aria-selected={type === 'gift'} onClick={() => setType('gift')}>Virtual Gift</button>
              </div>
            </div>

            {type === 'vote' ? (
              <>
                <p className="hint" style={{ margin: '1rem 0 0.7rem' }}>Rp 5.000 per vote · maksimal 1.000 vote per transaksi.</p>
                <div className="package-grid">
                  {VOTE_BUNDLES.map((value) => (
                    <label className="choice-card" key={value}>
                      <input type="radio" name="bundle" value={value} checked={bundle === value} onChange={() => setBundle(value)} />
                      <strong>{number(value)}</strong>
                      <span>{rupiah(value * 5000)}</span>
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="hint" style={{ margin: '1rem 0 0.7rem' }}>Pilih hadiah virtual, vote dukungan otomatis mengikuti tier.</p>
                <div className="package-grid">
                  {tiers.map((tier) => (
                    <label className="choice-card" key={tier.id}>
                      <input type="radio" name="tier" checked={selectedTier?.id === tier.id} onChange={() => setTierId(tier.id)} />
                      <span className="gift-choice">
                        <span className="emoji" aria-hidden="true">{tier.icon}</span>
                        <strong>{tier.name}</strong>
                        <span>{rupiah(tier.price)} · +{tier.vote_equivalent} vote</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="field">
                  <label htmlFor="gift-qty">Jumlah gift</label>
                  <input id="gift-qty" type="number" min="1" max="10" value={giftQty} onChange={(e) => setGiftQty(Number(e.target.value))} />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="supporter-name">Nama pendukung</label>
              <input
                id="supporter-name"
                autoComplete="name"
                placeholder="Nama kamu"
                value={senderName}
                disabled={anonymous}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>
            <label className="check-field">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              Kirim sebagai anonim
            </label>
            <div className="field">
              <label htmlFor="support-message">Pesan penyemangat (opsional)</label>
              <textarea
                id="support-message"
                maxLength={300}
                placeholder="Semangat terus, kamu pasti bisa!"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <span className="hint">Kata kasar akan disensor otomatis. {message.length}/300</span>
            </div>
            <div className="total-row">
              <span>{number(quantity)} {type === 'vote' ? 'vote' : 'gift'} · {number(points)} vote</span>
              <strong>{rupiah(amount)}</strong>
            </div>
            {error && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{error}</p>}
          </div>
          <div className="dialog-footer">
            <button type="button" className="btn btn-ghost" onClick={() => dialogRef.current?.close()}>Batal</button>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : null} Lanjut bayar {rupiah(amount)}
            </button>
          </div>
        </form>
      )}

      {step === 'checkout' && order && (
        <>
          <div className="dialog-body">
            <div className="sandbox-note">
              <ShieldCheck size={18} aria-hidden="true" style={{ flex: 'none' }} />
              <span><strong>Mode Sandbox.</strong> Ini simulasi pembayaran. Klik tombol konfirmasi untuk menandai pembayaran berhasil tanpa uang sungguhan.</span>
            </div>
            <div className="qr-box">
              <QrCode value={order.qr_payload} />
              <code>Order: {order.order_id}</code>
            </div>
            <p className="hint" style={{ marginBottom: '0.5rem' }}>Metode pembayaran</p>
            <div className="pay-methods" role="group" aria-label="Metode pembayaran">
              {METHODS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="pay-method"
                  aria-pressed={method === item.id}
                  onClick={() => setMethod(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="total-row">
              <span><Clock3 size={14} aria-hidden="true" /> Bayar sebelum 15 menit</span>
              <strong>{rupiah(order.amount)}</strong>
            </div>
            {error && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{error}</p>}
          </div>
          <div className="dialog-footer">
            <button type="button" className="btn btn-ghost" onClick={() => dialogRef.current?.close()}>Nanti saja</button>
            <button type="button" className="btn btn-primary btn-block" onClick={confirmPayment} disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              Simulasikan pembayaran berhasil
            </button>
          </div>
        </>
      )}

      {step === 'success' && (
        <>
          <div className="dialog-body" style={{ textAlign: 'center', paddingBlock: '2.5rem' }}>
            <div style={{ width: 64, height: 64, margin: '0 auto 1rem', borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#123B32', color: '#5BE7B7' }}>
              <Check size={32} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Terima kasih atas dukunganmu!</h3>
            <p className="hint" style={{ marginBottom: '0.4rem' }}>
              {number(order?.vote_points || points)} vote untuk <strong>{candidate?.name}</strong> sudah tercatat dan klasemen diperbarui.
            </p>
            <code className="chip" style={{ marginTop: '0.8rem' }}>{order?.order_id}</code>
          </div>
          <div className="dialog-footer">
            <button type="button" className="btn btn-primary btn-block" onClick={() => dialogRef.current?.close()}>Lihat klasemen</button>
          </div>
        </>
      )}
    </dialog>
  );
}
