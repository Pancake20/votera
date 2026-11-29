import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, useFetch } from '../../api.js';
import { useToast } from '../Toast.jsx';
import AdminFormDialog from './AdminFormDialog.jsx';
import ImageField from './ImageField.jsx';

const emptyForm = { type: 'quote', content_text: '', image_url: '', is_active: true, sort_order: 1 };

export default function ContentManager() {
  const toast = useToast();
  const { data: content, loading, error, reload } = useFetch('/admin/content', { admin: true });
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };
  const openNew = () => { setEditing(null); setForm({ ...emptyForm, sort_order: (content?.length || 0) + 1 }); setFormError(''); setDialogOpen(true); };
  const openEdit = (item) => { setEditing(item); setForm({ ...emptyForm, ...item }); setFormError(''); setDialogOpen(true); };

  const submit = async () => {
    setBusy(true);
    setFormError('');
    try {
      const payload = { ...form, sort_order: Number(form.sort_order) };
      if (editing) await api.admin.put(`/admin/content/${editing.id}`, payload);
      else await api.admin.post('/admin/content', payload);
      toast(editing ? 'Konten diperbarui.' : 'Konten ditambahkan.');
      closeDialog();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (item) => {
    try {
      await api.admin.put(`/admin/content/${item.id}`, { ...item, is_active: !item.is_active });
      toast(item.is_active ? 'Konten disembunyikan.' : 'Konten ditampilkan.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus konten "${item.content_text.slice(0, 40)}..."?`)) return;
    try {
      await api.admin.delete(`/admin/content/${item.id}`);
      toast('Konten dihapus.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div><h2>Banner & kata penyemangat</h2><p className="hint">Konten bergilir di beranda sesuai urutan dan status aktif.</p></div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} aria-hidden="true" /> Konten baru</button>
      </div>

      {loading ? <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat konten...</div>
        : error ? <div className="empty-state"><strong>Gagal memuat</strong>{error.message}</div>
          : (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Daftar banner dan kata penyemangat</caption>
                <thead><tr><th scope="col">Konten</th><th scope="col">Jenis</th><th scope="col">Urutan</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {(content || []).map((item) => (
                    <tr key={item.id}>
                      <td style={{ whiteSpace: 'normal', minWidth: 280 }}><strong>{item.content_text}</strong></td>
                      <td><span className="chip">{item.type === 'quote' ? 'Quote' : 'Banner'}</span></td>
                      <td>{item.sort_order}</td>
                      <td><span className={`chip ${item.is_active ? 'chip-live' : 'chip-done'}`}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className={`icon-btn ${item.is_active ? 'danger' : ''}`} aria-label={item.is_active ? `Nonaktifkan konten ${item.id}` : `Aktifkan konten ${item.id}`} onClick={() => toggleActive(item)}>{item.is_active ? '⊘' : '✓'}</button>
                          <button type="button" className="icon-btn" aria-label={`Edit konten ${item.id}`} onClick={() => openEdit(item)}><Pencil size={15} /></button>
                          <button type="button" className="icon-btn danger" aria-label={`Hapus konten ${item.id}`} onClick={() => remove(item)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

      <AdminFormDialog open={dialogOpen} title={editing ? 'Edit konten' : 'Tambah konten'} onClose={closeDialog} onSubmit={submit} submitLabel={busy ? 'Menyimpan...' : 'Simpan konten'} wide>
        <div className="form-grid">
          <div className="field"><label htmlFor="content-type">Jenis konten</label><select id="content-type" value={form.type} onChange={(e) => set('type', e.target.value)}><option value="quote">Kata penyemangat</option><option value="ad_banner">Banner</option></select></div>
          <div className="field"><label htmlFor="content-order">Urutan</label><input id="content-order" type="number" min="1" value={form.sort_order} onChange={(e) => set('sort_order', e.target.value)} /></div>
          <div className="field full"><label htmlFor="content-text">Teks</label><textarea id="content-text" maxLength={500} value={form.content_text} onChange={(e) => set('content_text', e.target.value)} required /></div>
          <ImageField label="Gambar latar (opsional)" value={form.image_url} onChange={(value) => set('image_url', value)} hint="Hanya dipakai untuk jenis banner" />
          <label className="check-field full"><input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Tampilkan di beranda</label>
        </div>
        {formError && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{formError}</p>}
      </AdminFormDialog>
    </section>
  );
}
