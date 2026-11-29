import { useState } from 'react';
import { Download, RotateCw } from 'lucide-react';
import { dateTimeLabel, getToken, rawFetch, rupiah, useFetch } from '../../api.js';
import { useToast } from '../Toast.jsx';

export default function TransactionsManager() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [downloading, setDownloading] = useState(false);
  const { data: transactions, loading, error, reload } = useFetch(`/admin/transactions${status ? `?status=${status}` : ''}`, { admin: true });

  const exportCsv = async () => {
    setDownloading(true);
    try {
      const response = await rawFetch(`/api/admin/transactions?format=csv${status ? `&status=${status}` : ''}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!response.ok) throw new Error('Gagal mengunduh laporan.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `votera-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast('Laporan CSV berhasil diunduh.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div><h2>Semua transaksi</h2><p className="hint">Riwayat pembayaran vote dan gift, termasuk status menunggu.</p></div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select aria-label="Filter status transaksi" value={status} onChange={(e) => setStatus(e.target.value)} style={{ minHeight: 36, borderRadius: 10, border: '1px solid var(--line)', padding: '0 0.6rem', background: 'var(--surface)' }}>
            <option value="">Semua status</option>
            <option value="paid">Dibayar</option>
            <option value="pending">Menunggu</option>
            <option value="failed">Gagal</option>
          </select>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}><RotateCw size={15} aria-hidden="true" /> Segarkan</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportCsv} disabled={downloading}><Download size={15} aria-hidden="true" /> Ekspor CSV</button>
        </div>
      </div>

      {loading ? <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat transaksi...</div>
        : error ? <div className="empty-state"><strong>Gagal memuat</strong>{error.message}</div>
          : (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Daftar transaksi</caption>
                <thead><tr><th scope="col">Order ID</th><th scope="col">Event / Kandidat</th><th scope="col">Jenis</th><th scope="col">Vote</th><th scope="col">Jumlah</th><th scope="col">Status</th><th scope="col">Waktu</th></tr></thead>
                <tbody>
                  {(transactions || []).map((tx) => (
                    <tr key={tx.id}>
                      <td><span className="hint">{tx.order_id}</span></td>
                      <td><strong>{tx.candidate_name}</strong><br /><span className="hint">{tx.event_title}</span></td>
                      <td>{tx.type === 'gift' ? 'Gift' : 'Vote'} {tx.type === 'gift' && <span className="hint">×{tx.quantity}</span>}</td>
                      <td>{tx.vote_points}</td>
                      <td className="amount">{rupiah(tx.amount)}</td>
                      <td><span className={`status-${tx.payment_status}`}>{tx.payment_status}</span></td>
                      <td><span className="hint">{dateTimeLabel(tx.paid_at || tx.created_at)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!transactions?.length && <div className="empty-state"><strong>Belum ada transaksi</strong>Transaksi akan muncul setelah pendukung melakukan pembayaran.</div>}
            </div>
          )}
    </section>
  );
}
