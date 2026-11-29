import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, dateLabel, number, useFetch } from '../../api.js';
import { useToast } from '../Toast.jsx';
import { assetUrl } from '../../lib/assets.js';
import AdminFormDialog from './AdminFormDialog.jsx';
import ImageField from './ImageField.jsx';

const emptyForm = {
  title: '', organizer_name: '', description: '', status: 'draft',
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  app_share_percent: 30,
  cover_image_url: '', organizer_logo_url: assetUrl('/logos/little-star.svg'), frame_template_url: assetUrl('/frames/sparkle.svg'),
};

const FRAMES = ['/frames/sparkle.svg', '/frames/gold.svg', '/frames/floral.svg', '/frames/bloom.svg'].map(assetUrl);

export default function EventsManager() {
  const toast = useToast();
  const { data: events, loading, error, reload } = useFetch('/admin/events', { admin: true });
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };

  const openNew = () => { setEditing(null); setForm({ ...emptyForm }); setFormError(''); setDialogOpen(true); };
  const openEdit = (event) => {
    setEditing(event);
    setDialogOpen(true);
    setForm({
      ...emptyForm,
      ...event,
      start_date: event.start_date?.slice(0, 10),
      end_date: event.end_date?.slice(0, 10),
    });
    setFormError('');
  };

  const submit = async () => {
    setBusy(true);
    setFormError('');
    try {
      const payload = { ...form, app_share_percent: Number(form.app_share_percent) };
      if (editing) await api.admin.put(`/admin/events/${editing.id}`, payload);
      else await api.admin.post('/admin/events', payload);
      toast(editing ? 'Event diperbarui.' : 'Event baru dibuat.');
      closeDialog();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (event) => {
    if (!window.confirm(`Hapus event "${event.title}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await api.admin.delete(`/admin/events/${event.id}`);
      toast('Event dihapus.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div><h2>Manajemen event</h2><p className="hint">Atur event, penyelenggara, dan pembagian hasil.</p></div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} aria-hidden="true" /> Event baru</button>
      </div>

      {loading ? <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat event...</div>
        : error ? <div className="empty-state"><strong>Gagal memuat</strong>{error.message}</div>
          : (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Daftar event</caption>
                <thead><tr><th scope="col">Event</th><th scope="col">Status</th><th scope="col">Kandidat</th><th scope="col">Vote</th><th scope="col">Bagi hasil</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {(events || []).map((event) => (
                    <tr key={event.id}>
                      <td><strong>{event.title}</strong><br /><span className="hint">{event.organizer_name} · s/d {dateLabel(event.end_date)}</span></td>
                      <td><span className={`chip ${event.status === 'ongoing' ? 'chip-live' : 'chip-done'}`}>{event.status}</span></td>
                      <td>{number(event.candidate_count)}</td>
                      <td className="amount">{number(event.total_votes)}</td>
                      <td><span className="hint">{event.app_share_percent}% / {event.organizer_share_percent}%</span></td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="icon-btn" aria-label={`Edit ${event.title}`} onClick={() => openEdit(event)}><Pencil size={15} /></button>
                          <button type="button" className="icon-btn danger" aria-label={`Hapus ${event.title}`} onClick={() => remove(event)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

      <AdminFormDialog
        open={dialogOpen}
        title={editing ? 'Edit event' : 'Buat event baru'}
        onClose={closeDialog}
        onSubmit={submit}
        submitLabel={busy ? 'Menyimpan...' : 'Simpan event'}
        wide
      >
        <div className="form-grid">
          <div className="field"><label htmlFor="event-title">Nama event</label><input id="event-title" value={form.title} onChange={(e) => set('title', e.target.value)} required /></div>
          <div className="field"><label htmlFor="event-org">Penyelenggara</label><input id="event-org" value={form.organizer_name} onChange={(e) => set('organizer_name', e.target.value)} required /></div>
          <div className="field full"><label htmlFor="event-desc">Deskripsi</label><textarea id="event-desc" value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
          <div className="field"><label htmlFor="event-start">Tanggal mulai</label><input id="event-start" type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required /></div>
          <div className="field"><label htmlFor="event-end">Tanggal selesai</label><input id="event-end" type="date" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} required /></div>
          <div className="field"><label htmlFor="event-status">Status</label><select id="event-status" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="draft">Draft</option><option value="ongoing">Berlangsung</option><option value="completed">Selesai</option></select></div>
          <div className="field"><label htmlFor="event-share">Bagian penyedia app (%)</label><input id="event-share" type="number" min="0" max="100" value={form.app_share_percent} onChange={(e) => set('app_share_percent', e.target.value)} /><span className="hint">Sisanya otomatis untuk penyelenggara</span></div>
          <ImageField label="Foto sampul event" value={form.cover_image_url} onChange={(value) => set('cover_image_url', value)} hint="Gambar banner event" />
          <ImageField label="Logo penyelenggara" value={form.organizer_logo_url} onChange={(value) => set('organizer_logo_url', value)} hint="Logo kecil yang tampil di kartu event" />
          <ImageField label="Frame foto kandidat" value={form.frame_template_url} onChange={(value) => set('frame_template_url', value)} hint="PNG/SVG transparan yang jadi overlay foto" />
          <div className="field full">
            <label>Frame bawaan</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {FRAMES.map((frame) => (
                <button
                  type="button"
                  key={frame}
                  className={`btn btn-sm ${form.frame_template_url === frame ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => set('frame_template_url', frame)}
                >{frame.split('/').pop().replace('.svg', '')}</button>
              ))}
            </div>
          </div>
        </div>
        {formError && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{formError}</p>}
      </AdminFormDialog>
    </section>
  );
}
