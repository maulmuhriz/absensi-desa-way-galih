import { useState, useEffect } from 'react';
import { Building2, Save, UserCog, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import api from '../../services/api';

/**
 * Pengaturan Pejabat Desa.
 *
 * Nama & NIPD Kepala Desa / Sekretaris Desa dipakai pada lembar tanda tangan
 * dokumen rekap PDF. Sebelumnya nilai ini di-hardcode di kode sehingga
 * pergantian pejabat mengharuskan deploy ulang. Sekarang bisa diedit di sini.
 */
export default function AdminPengaturanPage() {
  const [form, setForm] = useState({
    desa_nama: '',
    desa_kecamatan: '',
    desa_kabupaten: '',
    kades_nama: '',
    kades_nipd: '',
    kades_jabatan: '',
    sekdes_nama: '',
    sekdes_nipd: '',
    sekdes_jabatan: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [sukses, setSukses] = useState(null);

  const muat = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/admin/pengaturan-desa');
      if (res.data?.data) {
        setForm((prev) => ({ ...prev, ...res.data.data }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat pengaturan desa.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const ubah = (kunci) => (e) => {
    setForm((prev) => ({ ...prev, [kunci]: e.target.value }));
    setSukses(null);
  };

  const simpan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSukses(null);
    try {
      const res = await api.patch('/admin/pengaturan-desa', form);
      if (res.data?.data) {
        setForm((prev) => ({ ...prev, ...res.data.data }));
      }
      setSukses('Pengaturan pejabat desa berhasil disimpan.');
    } catch (err) {
      const pesanValidasi = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' ')
        : null;
      setError(pesanValidasi || err.response?.data?.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const kolom = (label, kunci, placeholder, tipe = 'text') => (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-slate-700">{label}</label>
      <input
        type={tipe}
        value={form[kunci] ?? ''}
        onChange={ubah(kunci)}
        placeholder={placeholder}
        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
          PENGATURAN SISTEM
        </span>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
          Pejabat Desa & Kop Dokumen
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Nama dan NIPD di bawah ini dipakai pada lembar tanda tangan dokumen rekap PDF.
          Ubah di sini saat terjadi pergantian Kepala Desa atau Sekretaris Desa — tidak perlu mengubah kode aplikasi.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {sukses && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{sukses}</span>
        </div>
      )}

      <form onSubmit={simpan} className="space-y-6">
        {/* Identitas Desa */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Identitas Desa (Kop Dokumen)</h2>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {kolom('Nama Desa', 'desa_nama', 'Desa Way Galih')}
            {kolom('Kecamatan', 'desa_kecamatan', 'Kecamatan Tanjung Bintang')}
            {kolom('Kabupaten', 'desa_kabupaten', 'Kabupaten Lampung Selatan')}
          </div>
        </div>

        {/* Kepala Desa */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <UserCog className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Kepala Desa</h2>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {kolom('Nama Kepala Desa', 'kades_nama', 'Contoh: Budi Santoso, S.H.')}
            {kolom('NIPD Kepala Desa', 'kades_nipd', 'Contoh: 19700101 199001 1 001')}
            {kolom('Jabatan pada Tanda Tangan', 'kades_jabatan', 'Kepala Desa Way Galih')}
          </div>
        </div>

        {/* Sekretaris Desa */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <UserCog className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Sekretaris Desa</h2>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {kolom('Nama Sekretaris Desa', 'sekdes_nama', 'Contoh: Siti Aminah, S.E.')}
            {kolom('NIPD Sekretaris Desa', 'sekdes_nipd', 'Contoh: 19850202 200802 2 002')}
            {kolom('Jabatan pada Tanda Tangan', 'sekdes_jabatan', 'Sekretaris Desa Way Galih')}
          </div>
        </div>

        {/* Info + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5 max-w-xl leading-relaxed">
            <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Jika nama atau NIPD dibiarkan kosong, dokumen PDF akan menampilkan garis titik-titik
              untuk diisi manual saat tanda tangan.
            </span>
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={muat}
              disabled={loading || saving}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="submit"
              disabled={saving || loading}
              className="px-4 py-2 bg-[#006338] hover:bg-[#004d2b] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
