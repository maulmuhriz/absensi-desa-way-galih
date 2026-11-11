import { useState, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  UploadCloud,
  FileCheck,
  Send,
  X,
  FileText,
  HeartPulse,
  Palmtree,
  Car,
  CheckCircle2,
} from 'lucide-react';
import { hitungHariKerja, getHariKembaliBertugas, formatTanggalPendek } from '../utils/date';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import api from '../services/api';

const JENIS_PENGAJUAN = [
  {
    id: 'IZIN_PRIBADI',
    title: 'Izin Pribadi',
    desc: 'Keperluan keluarga',
    icon: FileText,
  },
  {
    id: 'SAKIT',
    title: 'Sakit',
    desc: 'Kondisi kesehatan',
    icon: HeartPulse,
  },
  {
    id: 'CUTI_TAHUNAN',
    title: 'Cuti Tahunan',
    desc: 'Potong sisa hak',
    icon: Palmtree,
  },
  {
    id: 'DINAS_LUAR',
    title: 'Dinas Luar',
    desc: 'Tugas kedinasan',
    icon: Car,
  },
];

export default function PengajuanPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [selectedJenis, setSelectedJenis] = useState('IZIN_PRIBADI');
  const [tglMulai, setTglMulai] = useState('2026-10-27');
  const [tglSelesai, setTglSelesai] = useState('2026-10-28');
  const [alasan, setAlasan] = useState('');
  const [lampiran, setLampiran] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Dynamic calculations
  const totalHariKerja = hitungHariKerja(tglMulai, tglSelesai);
  const hariKembali = getHariKembaliBertugas(tglSelesai);

  const fileInputId = useId();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran berkas melebihi batas maksimal 5MB', 'error');
      return;
    }

    setLampiran(file);
    showToast(`Berkas terpilih: ${file.name}`, 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!alasan.trim() || alasan.trim().length < 5) {
      showToast('Wajib mengisi keterangan / alasan pengajuan (minimal 5 karakter)', 'error');
      return;
    }

    if (!lampiran && (selectedJenis === 'SAKIT' || selectedJenis === 'sakit')) {
      showToast('Pengajuan Sakit wajib melampirkan surat dokter', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('jenis', selectedJenis);
      formData.append('tanggal_mulai', tglMulai);
      formData.append('tanggal_selesai', tglSelesai);
      formData.append('keterangan', alasan);
      if (lampiran) {
        formData.append('lampiran', lampiran);
      }

      const res = await api.post('/pengajuan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      showToast(res.data?.message || 'Pengajuan ketidakhadiran berhasil dikirim! Menunggu persetujuan.', 'success');
      navigate('/riwayat');
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Gagal mengirim permohonan pengajuan ke server.';
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl mx-auto animate-in fade-in duration-200">
      {/* Header (Mockup Hal 14) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="p-2 rounded-full hover:bg-slate-100 active:scale-95 text-slate-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Pengajuan Izin & Cuti
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Desa Way Galih • Kab. Lampung Selatan
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
          Tahun 2026
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white md:p-6 md:rounded-2xl md:border md:border-slate-100 md:shadow-xs">
        {/* SECTION 1: PILIHAN JENIS PENGAJUAN (Mockup Hal 14) */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-800">
            Jenis Pengajuan *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {JENIS_PENGAJUAN.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedJenis === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedJenis(item.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:items-start items-center text-center sm:text-left gap-2.5 select-none ${
                    isSelected
                      ? 'bg-emerald-50/70 border-[#006338] shadow-xs'
                      : 'bg-white border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#006338] text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <p
                      className={`text-xs font-bold leading-tight ${
                        isSelected ? 'text-[#006338]' : 'text-slate-800'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: RENTANG WAKTU (Mockup Hal 14) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              Rentang Waktu *
            </label>
            <span className="px-2.5 py-0.5 bg-emerald-100 text-[#006338] text-xs font-bold rounded-lg border border-emerald-200">
              {totalHariKerja} Hari Kerja
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Tanggal Mulai */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 block">
                Mulai
              </span>
              <input
                type="date"
                value={tglMulai}
                onChange={(e) => setTglMulai(e.target.value)}
                className="w-full text-xs font-bold text-slate-800 focus:outline-none cursor-pointer bg-transparent"
              />
              <p className="text-[11px] font-medium text-emerald-800">
                {formatTanggalPendek(tglMulai)}
              </p>
            </div>

            {/* Tanggal Selesai */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 block">
                Selesai
              </span>
              <input
                type="date"
                value={tglSelesai}
                onChange={(e) => setTglSelesai(e.target.value)}
                className="w-full text-xs font-bold text-slate-800 focus:outline-none cursor-pointer bg-transparent"
              />
              <p className="text-[11px] font-medium text-emerald-800">
                {formatTanggalPendek(tglSelesai)}
              </p>
            </div>
          </div>

          {/* Subtitle Notice: Kembali Bertugas */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            <Clock className="w-3.5 h-3.5 text-[#006338] shrink-0" />
            <span>
              Kembali bertugas normal pada{' '}
              <strong className="text-slate-900">{hariKembali || 'Kamis, 29 Oktober 2026'}</strong>
            </span>
          </div>
        </div>

        {/* SECTION 3: KETERANGAN / ALASAN LENGKAP (Mockup Hal 14) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              Keterangan / Alasan Lengkap *
            </label>
            <span className="text-[10px] font-medium text-slate-400">
              {alasan.length}/250
            </span>
          </div>
          <textarea
            rows={3}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            maxLength={250}
            placeholder="Tuliskan alasan pengajuan secara jelas dan keperluan tugas dinas / izin..."
            className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#006338]/30 transition-all bg-white"
          />
        </div>

        {/* SECTION 4: LAMPIRAN SURAT / DOKUMEN PENDUKUNG (Mockup Hal 14) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 block">
            Lampiran Surat / Dokumen Pendukung*
          </label>
          <p className="text-[11px] text-slate-500">
            Surat dokter, surat tugas, atau berkas pendukung (Maks. 5MB)
          </p>

          <input
            id={fileInputId}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <label
            htmlFor={fileInputId}
            className="mt-1 border-2 border-dashed border-emerald-300/80 bg-emerald-50/30 hover:bg-emerald-50/70 rounded-2xl p-6 text-center transition-colors cursor-pointer flex flex-col items-center justify-center space-y-2 block"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#006338] flex items-center justify-center shadow-2xs">
              <UploadCloud className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                {lampiran ? lampiran.name : 'Ketuk untuk Mengunggah Foto / Dokumen'}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-1.5">
                <span className="px-2 py-0.5 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold rounded">
                  JPG
                </span>
                <span className="px-2 py-0.5 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold rounded">
                  PNG
                </span>
                <span className="px-2 py-0.5 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold rounded">
                  PDF
                </span>
              </div>
            </div>
          </label>
        </div>

        {/* SUBMIT ACTIONS (Mockup Hal 14) */}
        <div className="space-y-2 pt-2">
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={submitting}
            icon={Send}
            className="py-3.5 shadow-md shadow-[#006338]/20"
          >
            Kirim Pengajuan Ketidakhadiran
          </Button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            <span>Batal / Kembali ke Beranda</span>
          </button>
        </div>
      </form>
    </div>
  );
}
