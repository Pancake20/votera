import { Activity, Banknote, CircleDollarSign, Gift, TrendingUp, Users } from 'lucide-react';
import { number, rupiah, useFetch } from '../../api.js';

const DONUT_COLORS = ['#1C4385', '#2F5FA8', '#6C9BEE', '#D0B171', '#3BD6A2', '#8FB4F5', '#60708A'];

function topItems(items, limit = 6) {
  const sorted = items.toSorted((a, b) => b.value - a.value);
  if (sorted.length <= limit) return sorted;
  const rest = sorted.slice(limit).reduce((sum, item) => sum + item.value, 0);
  return [
    ...sorted.slice(0, limit),
    { key: 'other', label: 'Lainnya', value: rest, title: `Lainnya: ${rupiah(rest)}` },
  ];
}

function DonutChart({ items, label }) {
  const visible = topItems(items);
  const total = visible.reduce((sum, item) => sum + item.value, 0) || 1;
  let offset = 0;
  const slices = visible.map((item, index) => {
    const dash = (item.value / total) * 100;
    const slice = {
      ...item,
      color: item.key === 'other' ? '#60708A' : DONUT_COLORS[index % DONUT_COLORS.length],
      dash: `${dash} ${100 - dash}`,
      offset: -offset,
      percent: Math.round(dash),
    };
    offset += dash;
    return slice;
  });

  return (
    <div className="donut-layout">
      <div className="donut-wrap">
        <svg className="donut-svg" viewBox="0 0 42 42" role="img" aria-label={`${label}. ${visible.map((item) => item.title).join(', ')}`}>
          <circle className="donut-track" cx="21" cy="21" r="15.9155" />
          {slices.map((slice) => (
            <circle
              key={slice.key}
              className="donut-slice"
              cx="21"
              cy="21"
              r="15.9155"
              stroke={slice.color}
              strokeDasharray={slice.dash}
              strokeDashoffset={slice.offset}
            >
              <title>{slice.title}</title>
            </circle>
          ))}
        </svg>
        <div className="donut-center" aria-hidden="true"><strong>100%</strong><span>total</span></div>
      </div>
      <ul className="donut-legend">
        {slices.map((slice) => (
          <li key={slice.key} title={`${slice.label}: ${rupiah(slice.value)}`}>
            <span className="donut-dot" style={{ background: slice.color }} aria-hidden="true" />
            <span className="donut-name">{slice.label}</span>
            <span className="donut-value">{slice.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Overview() {
  const { data, loading, error } = useFetch('/admin/overview', { admin: true });

  if (loading) return <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat ringkasan...</div>;
  if (error) return <div className="empty-state"><strong>Gagal memuat data</strong>{error.message}</div>;

  const { totals = {}, per_event = [], revenue_trend = [], price_breakdown = [], recent_transactions = [] } = data || {};
  const kpis = [
    { label: 'Pendapatan kotor', value: rupiah(totals.gross_revenue), icon: Banknote, note: 'Dari vote + gift terverifikasi' },
    { label: 'Bagian penyedia app', value: rupiah(totals.app_revenue), icon: CircleDollarSign, note: 'Sesuai bagi hasil event' },
    { label: 'Bagian penyelenggara', value: rupiah(totals.organizer_revenue), icon: TrendingUp, note: 'Siap dicairkan ke EO' },
    { label: 'Total vote', value: number(totals.total_votes), icon: Activity, note: `${number(totals.paid_transactions)} transaksi dibayar` },
    { label: 'Pendapatan gift', value: rupiah(totals.gift_revenue), icon: Gift, note: 'Tier Rp 5rb – Rp 25rb' },
    { label: 'Event berlangsung', value: number(totals.ongoing_events), icon: Users, note: `${totals.pending_transactions || 0} transaksi pending` },
  ];

  return (
    <>
      <div className="kpi-grid">
        {kpis.map(({ label, value, icon: Icon, note }) => (
          <article className="kpi" key={label}>
            <div className="kpi-head">
              <span>{label}</span>
              <span className="kpi-icon"><Icon size={17} aria-hidden="true" /></span>
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </article>
        ))}
      </div>

      <div className="admin-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Grafik pendapatan</h2>
            <span className="hint">Total pembayaran per hari</span>
          </div>
          <DonutChart
            label="Grafik pendapatan per hari"
            items={revenue_trend.map((item) => ({
              key: item.date,
              label: item.label,
              value: item.amount,
              title: `${item.date}: ${rupiah(item.amount)}`,
            }))}
          />
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Grafik harga</h2>
            <span className="hint">Penjualan per harga transaksi</span>
          </div>
          <DonutChart
            label="Grafik penjualan per harga"
            items={price_breakdown.map((item) => ({
              key: item.price,
              label: rupiah(item.price),
              value: item.revenue,
              title: `${rupiah(item.price)} × ${number(item.count)} transaksi = ${rupiah(item.revenue)}`,
            }))}
          />
        </section>
      </div>

      <div className="admin-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Pendapatan per event</h2>
            <span className="hint">Bagi hasil otomatis sesuai pengaturan tiap event</span>
          </div>
          <div className="table-scroll">
            <table>
              <caption className="visually-hidden">Rincian pendapatan dan bagi hasil per event</caption>
              <thead>
                <tr><th scope="col">Event</th><th scope="col">Vote</th><th scope="col">Pendapatan</th><th scope="col">App / EO</th></tr>
              </thead>
              <tbody>
                {per_event.map((event) => (
                  <tr key={event.id}>
                    <td><strong>{event.title}</strong><br /><span className="hint">{event.organizer_name}</span></td>
                    <td>{number(event.votes)}</td>
                    <td className="amount">{rupiah(event.revenue)}</td>
                    <td style={{ minWidth: 170 }}>
                      <span className="hint">{event.app_share_percent}% / {event.organizer_share_percent}%</span>
                      <div className="share-bar" role="img" aria-label={`App ${event.app_share_percent} persen, penyelenggara ${event.organizer_share_percent} persen`}>
                        <span style={{ width: `${event.app_share_percent}%` }} />
                        <span style={{ width: `${event.organizer_share_percent}%` }} />
                      </div>
                      <span className="hint">{rupiah(event.app_revenue)} / {rupiah(event.organizer_revenue)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head"><h2>Transaksi terbaru</h2><span className="chip chip-live">Dibayar</span></div>
          <div className="table-scroll">
            <table>
              <caption className="visually-hidden">Transaksi pembayaran terbaru</caption>
              <thead><tr><th scope="col">Order</th><th scope="col">Kandidat</th><th scope="col">Jumlah</th></tr></thead>
              <tbody>
                {recent_transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td><span className="hint">{tx.order_id}</span><br /><span className={`status-${tx.payment_status}`}>{tx.payment_status}</span></td>
                    <td>{tx.candidate_name}<br /><span className="hint">{tx.type} · {tx.quantity}</span></td>
                    <td className="amount">{rupiah(tx.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
