import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, rupiah, useFetch } from '../../api.js';
import { useToast } from '../Toast.jsx';
import AdminFormDialog from './AdminFormDialog.jsx';

const emptyForm = { name: '', icon: '🎁', price: 5000, vote_equivalent: 1, sort_order: 1 };

export default function GiftTiersManager() {
  const toast = useToast();
  const { data: tiers, loading, error, reload } = useFetch('/admin/gift-tiers', { admin: true });
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const closeDialog = () => { setDialogOpen(false); setEditing(null); };
  const openNew = () => { setEditing(null); setForm({ ...emptyForm, sort_order: (tiers?.length || 0) + 1 }); setFormError(''); setDialogOpen(true); };
  const openEdit = (tier) => { setEditing(tier); setForm({ ...emptyForm, ...tier }); setFormError(''); setDialogOpen(true); };

  const submit = async () => {
    setBusy(true);
    setFormError('');
    try {
      const payload = { ...form, price: Number(form.price), vote_equivalent: Number(form.vote_equivalent), sort_order: Number(form.sort_order) };
      if (editing) await api.admin.put(`/admin/gift-tiers/${editing.id}`, payload);
      else await api.admin.post('/admin/gift-tiers', payload);
      toast(editing ? 'Paket gift diperbarui.' : 'Paket gift ditambahkan.');
      closeDialog();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (tier) => {
    if (!window.confirm(`Hapus gift "${tier.name}"?`)) return;
    try {
      await api.admin.delete(`/admin/gift-tiers/${tier.id}`);
      toast('Paket gift dihapus.');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div><h2>Paket virtual gift</h2><p className="hint">Harga Rp 5.000 – Rp 25.000 dengan tambahan vote sesuai tier.</p></div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} aria-hidden="true" /> Gift baru</button>
      </div>

      {loading ? <div className="loader"><span className="spinner" aria-hidden="true" /> Memuat gift...</div>
        : error ? <div className="empty-state"><strong>Gagal memuat</strong>{error.message}</div>
          : (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Daftar paket gift</caption>
                <thead><tr><th scope="col">Gift</th><th scope="col">Harga</th><th scope="col">Vote</th><th scope="col">Urutan</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {(tiers || []).map((tier) => (
                    <tr key={tier.id}>
                      <td><strong style={{ fontSize: '1.1rem' }}>{tier.icon}</strong> {tier.name}</td>
                      <td className="amount">{rupiah(tier.price)}</td>
                      <td>+{tier.vote_equivalent}</td>
                      <td>{tier.sort_order}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="icon-btn" aria-label={`Edit ${tier.name}`} onClick={() => openEdit(tier)}><Pencil size={15} /></button>
                          <button type="button" className="icon-btn danger" aria-label={`Hapus ${tier.name}`} onClick={() => remove(tier)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

      <AdminFormDialog open={dialogOpen} title={editing ? 'Edit paket gift' : 'Tambah paket gift'} onClose={closeDialog} onSubmit={submit} submitLabel={busy ? 'Menyimpan...' : 'Simpan gift'}>
        <div className="form-grid">
          <div className="field"><label htmlFor="gift-name">Nama gift</label><input id="gift-name" value={form.name} onChange={(e) => set('name', e.target.value)} required /></div>
          <div className="field"><label htmlFor="gift-icon">Emoji ikon</label><input id="gift-icon" value={form.icon} onChange={(e) => set('icon', e.target.value)} maxLength={20} /></div>
          <div className="field"><label htmlFor="gift-price">Harga (Rp)</label><input id="gift-price" type="number" min="5000" max="25000" step="5000" value={form.price} onChange={(e) => set('price', e.target.value)} required /></div>
          <div className="field"><label htmlFor="gift-points">Tambahan vote</label><input id="gift-points" type="number" min="1" max="20" value={form.vote_equivalent} onChange={(e) => set('vote_equivalent', e.target.value)} required /></div>
          <div className="field"><label htmlFor="gift-order">Urutan tampil</label><input id="gift-order" type="number" min="1" value={form.sort_order} onChange={(e) => set('sort_order', e.target.value)} /></div>
        </div>
        {formError && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{formError}</p>}
      </AdminFormDialog>
    </section>
  );
}
