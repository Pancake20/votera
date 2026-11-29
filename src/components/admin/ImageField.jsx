import { useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { uploadImage } from '../../api.js';
import { useToast } from '../Toast.jsx';

export default function ImageField({ label, value, onChange, hint = 'PNG transparan untuk frame foto' }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
      toast('Gambar berhasil diunggah.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  return (
    <div className="field full">
      <label>{label}</label>
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/... atau URL gambar" />
        <label className="btn btn-ghost btn-sm" style={{ whiteSpace: 'nowrap' }}>
          <input type="file" accept="image/*" className="visually-hidden" onChange={handleFile} disabled={busy} />
          {busy ? <Loader2 size={15} className="spin" aria-hidden="true" /> : <ImagePlus size={15} aria-hidden="true" />} Unggah
        </label>
      </div>
      <span className="hint">{hint}</span>
    </div>
  );
}
