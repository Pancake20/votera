import { useState } from 'react';
import { Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { api, number, useFetch } from '../../api.js';
import { useToast } from '../Toast.jsx';
import AdminFormDialog from './AdminFormDialog.jsx';
import ImageField from './ImageField.jsx';

const emptyForm = { event_id: '', candidate_number: 1, name: '', bio: '', photo_url: '', is_winner: false };

export default function CandidatesManager() {
  const toast = useToast();
  const { data: candidates, loading, error, reload } = useFetch('/admin/candidates', { admin: true });
  const { data: events } = useFetch('/admin/events', { admin: true });
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, event_id: filter || events?.[0]?.id || '', candidate_number: (candidates || []).filter((c) => c.event_id === filter).length + 1 });
    setFormError('');
    setDialogOpen(true);
  };
  const openEdit = (candidate) => {
    setEditing(candidate);
    setForm({ ...emptyForm, ...candidate });
    setFormError('');
    setDialogOpen(true);
  };

  const submit = async () => {
    setBusy(true);
    setFormError('');
    try {
      const payload = { ...form, candidate_number: Number(form.candidate_number) };
      if (editing) await api.admin.put(`/admin/candidates/${editing.id}`, payload);
      else await api.admin.post('/admin/candidates', payload);
      toast(editing ? 'Kandidat diperbarui.' : 'Kandidat ditambahkan.');
      closeDialog();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (candidate) => {
    if (!window.confirm(`Hapus kandidat "${candidate.name}"?`)) return;
    try {
      await api.admin.delete(`/admin/candidates/${candidate.id}`);
      toast('Kandidat dihapus.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const toggleWinner = async (candidate) => {
    try {
      await api.admin.put(`/admin/candidates/${candidate.id}`, { ...candidate, is_winner: !candidate.is_winner });
      toast(candidate.is_winner ? 'Tanda pemenang dicabut.' : 'Kandidat ditandai sebagai pemenang.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const rows = (candidates || []).filter((candidate) => !filter || candidate.event_id === filter);

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div><h2>Manajemen kandidat</h2><p className="hint">Foto kandidat otomatis mendapat frame sesuai event.</p></div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <select aria-label="Filter event" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ minHeight: 36, borderRadius: 10, border: '1px solid var(--line)', padding: '0 0.6rem', background: 'var(--surface)' }}>
            <option value="">Semua event</option>
            {(events || []).map((event) => <option value={event.id} key={event.id}>{event.title}</option>)}
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} aria-hidden="true" /> Kandidat baru</button>
        </div>
      </div>

      {loading ? <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat kandidat...</div>
        : error ? <div className="empty-state"><strong>Gagal memuat</strong>{error.message}</div>
          : rows.length ? (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Daftar kandidat</caption>
                <thead><tr><th scope="col">Kandidat</th><th scope="col">Event</th><th scope="col">Vote</th><th scope="col">Gift</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {rows.map((candidate) => (
                    <tr key={candidate.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span className="preview-frame" style={{ width: 38, borderRadius: 9 }}>
                            {candidate.photo_url ? <img src={candidate.photo_url} alt="" loading="lazy" /> : <span style={{ display: 'grid', placeItems: 'center', height: '100%', fontSize: '0.7rem' }}>#{candidate.candidate_number}</span>}
                          </span>
                          <span><strong>{candidate.name}</strong><br /><span className="hint">#{String(candidate.candidate_number).padStart(2, '0')}{candidate.is_winner ? ' · Pemenang' : ''}</span></span>
                        </div>
                      </td>
                      <td>{candidate.event?.title || '-'}</td>
                      <td className="amount">{number(candidate.total_votes)}</td>
                      <td>{number(candidate.total_gift_value)}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className={`icon-btn ${candidate.is_winner ? '' : 'danger'}`} aria-label={candidate.is_winner ? `Batalkan pemenang ${candidate.name}` : `Tandai ${candidate.name} sebagai pemenang`} onClick={() => toggleWinner(candidate)}><Trophy size={15} /></button>
                          <button type="button" className="icon-btn" aria-label={`Edit ${candidate.name}`} onClick={() => openEdit(candidate)}><Pencil size={15} /></button>
                          <button type="button" className="icon-btn danger" aria-label={`Hapus ${candidate.name}`} onClick={() => remove(candidate)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><strong>Belum ada kandidat</strong>Tambahkan kandidat untuk event yang sudah dibuat.</div>}

      <AdminFormDialog open={dialogOpen} title={editing ? 'Edit kandidat' : 'Tambah kandidat'} onClose={closeDialog} onSubmit={submit} submitLabel={busy ? 'Menyimpan...' : 'Simpan kandidat'} wide>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="candidate-event">Event</label>
            <select id="candidate-event" value={form.event_id} onChange={(e) => set('event_id', e.target.value)} required>
              <option value="">Pilih event</option>
              {(events || []).map((event) => <option value={event.id} key={event.id}>{event.title}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="candidate-number">Nomor kandidat</label><input id="candidate-number" type="number" min="1" value={form.candidate_number} onChange={(e) => set('candidate_number', e.target.value)} required /></div>
          <div className="field"><label htmlFor="candidate-name">Nama kandidat</label><input id="candidate-name" value={form.name} onChange={(e) => set('name', e.target.value)} required /></div>
          <div className="field"><label htmlFor="candidate-winner">Status pemenang</label><select id="candidate-winner" value={form.is_winner ? 'yes' : 'no'} onChange={(e) => set('is_winner', e.target.value === 'yes')}><option value="no">Bukan pemenang</option><option value="yes">Pemenang</option></select></div>
          <div className="field full"><label htmlFor="candidate-bio">Biografi singkat</label><textarea id="candidate-bio" maxLength={500} value={form.bio} onChange={(e) => set('bio', e.target.value)} /></div>
          <ImageField label="Foto kandidat" value={form.photo_url} onChange={(value) => set('photo_url', value)} hint="Foto akan ditampilkan dengan frame milik event" />
        </div>
        {formError && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{formError}</p>}
      </AdminFormDialog>
    </section>
  );
}
