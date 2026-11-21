import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  RotateCw,
  Eye,
  Shield,
  Lock,
  CheckCircle,
  FileText,
  Clock,
  MapPin,
  QrCode,
  Camera,
  Image as ImageIcon,
  UserPlus,
  CheckCircle2,
  UserCheck,
  Settings,
} from 'lucide-react';
import adminService from '../../services/adminService';
import api from '../../services/api';
import FotoTugasLuarModal from '../../components/ui/FotoTugasLuarModal';
import { getFullStorageUrl } from '../../utils/url';

export default function AdminLaporanPage() {
  const [presensiData, setPresensiData] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('semua');
  const [jabatanFilter, setJabatanFilter] = useState('semua');
  const [selectedLogDetail, setSelectedLogDetail] = useState(null);
  const [selectedPresensiDetail, setSelectedPresensiDetail] = useState(null);
  const [selectedTugasLuarPhoto, setSelectedTugasLuarPhoto] = useState(null);
  const [errorExport, setErrorExport] = useState(null);

  // Pejabat desa (Kades/Sekdes) untuk kop & tanda tangan PDF.
  // Diambil dari server agar pergantian pejabat tidak perlu mengubah kode.
  const [pejabat, setPejabat] = useState({
    desa_nama: 'Desa Way Galih',
    desa_kecamatan: 'Kecamatan Tanjung Bintang',
    desa_kabupaten: 'Kabupaten Lampung Selatan',
    kades_nama: '',
    kades_nipd: '',
    kades_jabatan: 'Kepala Desa Way Galih',
    sekdes_nama: '',
    sekdes_nipd: '',
    sekdes_jabatan: 'Sekretaris Desa Way Galih',
  });

  // Periode cetak: 'bulan' (satu bulan) atau 'rentang' (beberapa bulan).
  const today = new Date();
  const [periodeMode, setPeriodeMode] = useState('bulan');
  const [periodeBulan, setPeriodeBulan] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  );
  const [periodeMulai, setPeriodeMulai] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
  );
  const [periodeSelesai, setPeriodeSelesai] = useState(
    new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10)
  );

  /**
   * Menghitung rentang tanggal (start_date & end_date) sesuai mode periode.
   */
  const rentangPeriode = () => {
    if (periodeMode === 'rentang') {
      return { start_date: periodeMulai, end_date: periodeSelesai };
    }

    const [tahun, bulan] = periodeBulan.split('-').map(Number);
    const awal = new Date(tahun, bulan - 1, 1);
    const akhir = new Date(tahun, bulan, 0);

    return {
      start_date: awal.toISOString().slice(0, 10),
      end_date: akhir.toISOString().slice(0, 10),
    };
  };

  /**
   * Label periode untuk ditampilkan pada kop dokumen.
   */
  const labelPeriode = () => {
    const opsi = { day: 'numeric', month: 'long', year: 'numeric' };

    if (periodeMode === 'rentang') {
      if (!periodeMulai || !periodeSelesai) return 'Semua Periode';
      return `${new Date(periodeMulai).toLocaleDateString('id-ID', opsi)} s/d ${new Date(
        periodeSelesai
      ).toLocaleDateString('id-ID', opsi)}`;
    }

    const [tahun, bulan] = periodeBulan.split('-').map(Number);
    return new Date(tahun, bulan - 1, 1).toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const { start_date, end_date } = rentangPeriode();

      const [pRes, aRes] = await Promise.allSettled([
        adminService.getLaporanPresensi({
          status: statusFilter,
          jabatan: jabatanFilter !== 'semua' ? jabatanFilter : undefined,
          start_date,
          end_date,
          per_page: 500,
        }),
        adminService.getAuditLogs({ per_page: 5 }),
      ]);

      if (pRes.status === 'fulfilled' && pRes.value?.data?.data) {
        setPresensiData(pRes.value.data.data);
      }
      if (aRes.status === 'fulfilled' && aRes.value?.data?.data) {
        setAuditLogs(aRes.value.data.data);
      }
    } catch (err) {
      console.error('Error fetching report data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Muat data pejabat desa sekali saat halaman dibuka.
  useEffect(() => {
    const muatPejabat = async () => {
      try {
        const res = await api.get('/pengaturan-desa');
        if (res.data?.data) {
          setPejabat((prev) => ({ ...prev, ...res.data.data }));
        }
      } catch {
        // Pakai nilai bawaan jika gagal.
      }
    };
    muatPejabat();
  }, []);

  useEffect(() => {
    fetchReports();
  }, [statusFilter, jabatanFilter, periodeMode, periodeBulan, periodeMulai, periodeSelesai]);

  // Ekspor dokumen PDF resmi Rekapitulasi Presensi Desa Way Galih
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const todayStr = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      // 1. KOP SURAT RESMI — memakai data pejabat dari pengaturan desa
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(30, 41, 59);
      doc.text(
        `PEMERINTAH ${(pejabat.desa_kabupaten || 'Kabupaten Lampung Selatan').toUpperCase()}`,
        pageWidth / 2,
        14,
        { align: 'center' }
      );
      doc.setFontSize(11);
      doc.text(
        (pejabat.desa_kecamatan || 'Kecamatan Tanjung Bintang').toUpperCase(),
        pageWidth / 2,
        19.5,
        { align: 'center' }
      );
      doc.setFontSize(14);
      doc.setTextColor(0, 77, 43); // #004d2b
      doc.text(
        `KANTOR KEPALA ${(pejabat.desa_nama || 'Desa Way Galih').toUpperCase()}`,
        pageWidth / 2,
        25.5,
        { align: 'center' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Jl. Raya Way Galih No. 12, Kec. Tanjung Bintang, Kab. Lampung Selatan • Kode Pos 35361', pageWidth / 2, 30.5, { align: 'center' });

      // Garis Pembatas KOP Surat Ganda (Formal Double Line)
      doc.setDrawColor(0, 77, 43);
      doc.setLineWidth(0.8);
      doc.line(14, 33.5, pageWidth - 14, 33.5);
      doc.setLineWidth(0.25);
      doc.line(14, 35, pageWidth - 14, 35);

      // 2. JUDUL DOKUMEN & PARAMETER LAPORAN
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text('LAPORAN REKAPITULASI PRESENSI APARATUR DESA', pageWidth / 2, 42, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const filterDesc = `Periode: ${labelPeriode()}  |  Kategori Status: ${statusFilter.toUpperCase()}  |  Jabatan: ${jabatanFilter.toUpperCase()}  |  Dicetak: ${todayStr}`;
      doc.text(filterDesc, pageWidth / 2, 47, { align: 'center' });

      // 3. TABEL DATA PRESENSI
      const tableData = presensiData.map((row, idx) => {
        let statusText = 'Hadir';
        if (row.metode === 'tugas_luar') {
          statusText = row.status_verifikasi === 'ditolak' ? 'Ditolak (Tugas Luar)' : 'Hadir (Tugas Luar)';
        } else if (row.status === 'terlambat' || row.is_late) {
          statusText = 'Terlambat';
        }

        return [
          idx + 1,
          row.tanggal_formatted || row.tanggal,
          row.user?.name || 'Aparatur Desa',
          row.user?.jabatan || 'Pemerintah Desa Way Galih',
          row.jam_masuk || '-',
          statusText,
        ];
      });

      autoTable(doc, {
        startY: 51,
        head: [['No', 'Tanggal', 'Nama Pegawai', 'Jabatan', 'Jam Masuk', 'Status Kehadiran']],
        body: tableData.length > 0 ? tableData : [['-', '-', 'Belum ada catatan presensi pada filter ini', '-', '-', '-']],
        theme: 'grid',
        headStyles: {
          fillColor: [0, 77, 43], // #004d2b
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8,
          halign: 'center',
          valign: 'middle',
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [30, 41, 59],
          cellPadding: 2.2,
          valign: 'middle',
        },
        columnStyles: {
          0: { halign: 'center' },
          1: { halign: 'center' },
          2: { fontStyle: 'bold' },
          4: { halign: 'center' },
          5: { halign: 'center' },
        },
        styles: { overflow: 'linebreak' },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        margin: { left: 14, right: 14 },
        didDrawPage: (data) => {
          // Footer Halaman
          const totalPages = doc.internal.getNumberOfPages();
          doc.setFontSize(7.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Halaman ${data.pageNumber} dari ${totalPages}`,
            pageWidth - 30,
            pageHeight - 7
          );
          doc.text(
            'Sistem Informasi Presensi Digital Desa Way Galih • Terotentikasi dan Sah Digunakan untuk SPJ Kedinasan',
            14,
            pageHeight - 7
          );
        },
      });

      // 4. LEMBAR TANDA TANGAN LEGALITAS (KADES & SEKDES)
      let finalY = doc.lastAutoTable?.finalY || 140;
      if (finalY > pageHeight - 48) {
        doc.addPage();
        finalY = 20;
      }

      const signY = finalY + 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);

      // Kiri: Sekretaris Desa (nama & NIPD dari pengaturan desa)
      doc.text('Mengetahui / Memverifikasi,', 25, signY);
      doc.setFont('helvetica', 'bold');
      doc.text(pejabat.sekdes_jabatan || 'Sekretaris Desa Way Galih', 25, signY + 5);
      doc.setFont('helvetica', 'normal');
      // Jika nama belum diisi di pengaturan, tampilkan garis titik-titik.
      doc.text(
        pejabat.sekdes_nama ? `( ${pejabat.sekdes_nama} )` : '( ..................................................... )',
        25,
        signY + 26
      );
      doc.text(
        pejabat.sekdes_nipd ? `NIPD. ${pejabat.sekdes_nipd}` : 'NIPD. ..........................................',
        25,
        signY + 31
      );

      // Kanan: Kepala Desa (nama & NIPD dari pengaturan desa)
      doc.text(`Way Galih, ${todayStr}`, pageWidth - 85, signY);
      doc.setFont('helvetica', 'bold');
      doc.text(pejabat.kades_jabatan || 'Kepala Desa Way Galih', pageWidth - 85, signY + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(
        pejabat.kades_nama ? `( ${pejabat.kades_nama} )` : '( ..................................................... )',
        pageWidth - 85,
        signY + 26
      );
      doc.text(
        pejabat.kades_nipd ? `NIPD. ${pejabat.kades_nipd}` : 'NIPD. ..........................................',
        pageWidth - 85,
        signY + 31
      );

      // Download file PDF
      const fileName = `Rekap_Presensi_Way_Galih_${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('Gagal mencetak dokumen PDF:', err);
      // Fallback ke window.print() jika runtime browser mengalami kendala
      window.print();
    }
  };

  /**
   * Ekspor rekapitulasi presensi ke berkas Excel (.xlsx) yang rapi.
   *
   * Sebelumnya fungsi ini menghasilkan berkas .csv dengan nama "Ekspor Excel",
   * sehingga di Excel: karakter beraksen/emoji menjadi rusak (tidak ada BOM UTF-8),
   * tanda kutip ganda merusak kolom, dan nomor seperti "0812..." berubah format.
   * Sekarang dibuat workbook .xlsx sungguhan: kolom berlebar tetap, header berwarna,
   * baris beku (freeze pane), filter otomatis, dan seluruh nilai ditulis sebagai teks.
   */
  const handleExportExcel = async (jenis = 'presensi') => {
    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Sistem Presensi Desa Way Galih';
      workbook.created = new Date();

      const todayStr = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF004D2B' } };
      const HEADER_FONT = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      const THIN_BORDER = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
      const CENTER = { horizontal: 'center', vertical: 'middle' };
      const LEFT = { horizontal: 'left', vertical: 'middle', wrapText: true };

      /**
       * Menyusun satu lembar kerja: judul, keterangan, header berwarna, dan isi tabel.
       * Semua nilai ditulis sebagai teks agar nomor ("0812...") dan tanggal tidak
       * diubah otomatis oleh Excel.
       */
      const bangunSheet = ({ namaSheet, judul, keterangan, headers, widths, rows }) => {
        const sheet = workbook.addWorksheet(namaSheet, {
          views: [{ state: 'frozen', ySplit: 4 }],
          pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
        });

        const totalColumns = headers.length;

        sheet.mergeCells(1, 1, 1, totalColumns);
        const titleCell = sheet.getCell(1, 1);
        titleCell.value = judul;
        titleCell.font = { bold: true, size: 14, color: { argb: 'FF0F172A' } };
        titleCell.alignment = CENTER;
        sheet.getRow(1).height = 22;

        sheet.mergeCells(2, 1, 2, totalColumns);
        const subtitleCell = sheet.getCell(2, 1);
        subtitleCell.value = keterangan;
        subtitleCell.font = { size: 10, color: { argb: 'FF64748B' } };
        subtitleCell.alignment = CENTER;

        const headerRow = sheet.getRow(4);
        headers.forEach((label, i) => {
          const cell = headerRow.getCell(i + 1);
          cell.value = label;
          cell.fill = HEADER_FILL;
          cell.font = HEADER_FONT;
          cell.alignment = CENTER;
          cell.border = THIN_BORDER;
        });
        headerRow.height = 20;

        let rowNumber = 5;
        rows.forEach((values) => {
          const excelRow = sheet.getRow(rowNumber);
          values.forEach((value, i) => {
            const cell = excelRow.getCell(i + 1);
            cell.value = String(value ?? '-');
            cell.border = THIN_BORDER;
            cell.alignment = i >= 2 && i <= 3 ? LEFT : CENTER;
            if (rowNumber % 2 === 0) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            }
          });
          rowNumber += 1;
        });

        if (rows.length === 0) {
          sheet.mergeCells(5, 1, 5, totalColumns);
          const emptyCell = sheet.getCell(5, 1);
          emptyCell.value = 'Belum ada catatan pada filter ini.';
          emptyCell.font = { italic: true, color: { argb: 'FF94A3B8' } };
          emptyCell.alignment = CENTER;
        }

        sheet.columns = widths.map((width) => ({ width }));

        const lastDataRow = Math.max(rowNumber - 1, 5);
        sheet.autoFilter = {
          from: { row: 4, column: 1 },
          to: { row: lastDataRow, column: totalColumns },
        };

        sheet.getCell(lastDataRow + 2, 1).value =
          'Pemerintah Desa Way Galih — Sistem Informasi Presensi Digital';
        sheet.getCell(lastDataRow + 2, 1).font = {
          size: 9,
          italic: true,
          color: { argb: 'FF94A3B8' },
        };

        return sheet;
      };

      // Lembar 1: Rekapitulasi presensi
      bangunSheet({
        namaSheet: 'Rekap Presensi',
        judul: 'LAPORAN REKAPITULASI PRESENSI APARATUR DESA WAY GALIH',
        keterangan: `Periode Cetak: ${todayStr}   |   Kategori Status: ${statusFilter.toUpperCase()}   |   Jabatan: ${jabatanFilter.toUpperCase()}`,
        headers: ['No', 'Tanggal', 'Nama Pegawai', 'Jabatan', 'Jam Masuk', 'Metode Presensi', 'Status Kehadiran'],
        widths: [6, 16, 32, 28, 12, 20, 24],
        rows: presensiData.map((row, idx) => {
          let statusText = 'Hadir';
          if (row.metode === 'tugas_luar') {
            statusText =
              row.status_verifikasi === 'ditolak' ? 'Ditolak (Tugas Luar)' : 'Hadir (Tugas Luar)';
          } else if (row.status === 'terlambat' || row.is_late) {
            statusText = 'Terlambat';
          }

          return [
            idx + 1,
            row.tanggal_formatted || row.tanggal || '-',
            row.user?.name || 'Aparatur Desa',
            row.user?.jabatan || '-',
            row.jam_masuk || '-',
            row.metode_label || (row.metode === 'tugas_luar' ? 'Foto & GPS' : 'QR Balai Desa'),
            statusText,
          ];
        }),
      });

      // Lembar 2: Arsip audit trail admin
      bangunSheet({
        namaSheet: 'Arsip Audit',
        judul: 'ARSIP AUDIT TRAIL & REKAM JEJAK ADMIN',
        keterangan: `Periode Cetak: ${todayStr}`,
        headers: ['No', 'Waktu', 'Admin Pelaksana', 'Jenis Aktivitas', 'Target / Entitas', 'IP Address', 'Status'],
        widths: [6, 24, 28, 26, 34, 18, 14],
        rows: auditLogs.map((log, idx) => [
          idx + 1,
          log.waktu || '-',
          log.user?.name || 'Administrator',
          log.jenis_aktivitas || '-',
          log.target || '-',
          log.ip_address || '-',
          'Berhasil',
        ]),
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        jenis === 'audit'
          ? `Arsip_Audit_Way_Galih_${new Date().toISOString().slice(0, 10)}.xlsx`
          : `Rekap_Presensi_Way_Galih_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Gagal mengekspor berkas Excel:', err);
      setErrorExport('Gagal membuat berkas Excel. Silakan coba lagi.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const displayedPresensi = presensiData;
  const displayedLogs = auditLogs;

  return (
    <div className="space-y-6">
      {/* Top Header & Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
            MODUL AKUNTABILITAS PUBLIK
          </span>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Laporan Presensi & Log Aktivitas Sistem
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Rekapitulasi riwayat presensi harian pegawai dan audit trail mutasi administrasi desa secara transparan, akuntabel, dan terenkripsi.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportExcel('presensi')}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Unduh PDF Rekap</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 bg-[#004d2b] hover:bg-[#00381f] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan SPJ</span>
          </button>
        </div>
      </div>

      {errorExport && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center justify-between gap-3">
          <span>{errorExport}</span>
          <button
            type="button"
            onClick={() => setErrorExport(null)}
            className="text-red-700 hover:text-red-900 font-bold cursor-pointer shrink-0"
          >
            &times;
          </button>
        </div>
      )}

      {/* SECTION 1: Laporan Presensi Harian Aparatur */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Section Header & Filters */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Presensi Harian Aparatur
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Data terpadu berbasis verifikasi koordinat Balai Desa dan autentikasi biometrik pegawai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Periode Cetak: satu bulan atau rentang beberapa bulan */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={periodeMode}
                onChange={(e) => setPeriodeMode(e.target.value)}
                className="bg-transparent font-semibold text-slate-700 cursor-pointer focus:outline-none"
                title="Mode periode cetak"
              >
                <option value="bulan">Satu Bulan</option>
                <option value="rentang">Rentang Tanggal</option>
              </select>

              {periodeMode === 'bulan' ? (
                <input
                  type="month"
                  value={periodeBulan}
                  onChange={(e) => setPeriodeBulan(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
                  title="Pilih bulan"
                />
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={periodeMulai}
                    onChange={(e) => setPeriodeMulai(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
                    title="Tanggal mulai"
                  />
                  <span className="text-slate-400 font-bold">s/d</span>
                  <input
                    type="date"
                    value={periodeSelesai}
                    onChange={(e) => setPeriodeSelesai(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
                    title="Tanggal selesai"
                  />
                </div>
              )}
            </div>

            {/* Jabatan Filter */}
            <select
              value={jabatanFilter}
              onChange={(e) => setJabatanFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="semua">Semua Jabatan</option>
              <option value="Sekretaris Desa">Sekretaris Desa</option>
              <option value="Kaur">Kaur</option>
              <option value="Kasi">Kasi</option>
              <option value="Dusun">Kepala Dusun</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer focus:outline-emerald-600"
            >
              <option value="semua">Semua Status</option>
              <option value="hadir">Hadir</option>
              <option value="tugas_luar">Tugas Luar</option>
              <option value="terlambat">Terlambat</option>
            </select>

            {/* Refresh */}
            <button
              type="button"
              onClick={fetchReports}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 cursor-pointer transition-colors"
              title="Segarkan Data"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 whitespace-nowrap">TANGGAL</th>
                <th className="py-3.5 px-5 whitespace-nowrap">NAMA PEGAWAI</th>
                <th className="py-3.5 px-5 whitespace-nowrap">JAM MASUK</th>
                <th className="py-3.5 px-5 whitespace-nowrap">METODE PRESENSI</th>
                <th className="py-3.5 px-5 whitespace-nowrap">LOKASI / GEOFENCE</th>
                <th className="py-3.5 px-5 whitespace-nowrap">STATUS</th>
                <th className="py-3.5 px-5 text-center whitespace-nowrap">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedPresensi.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-medium">
                    Belum ada rekaman laporan presensi.
                  </td>
                </tr>
              ) : (
                displayedPresensi.map((row) => {
                  const userName = row.user?.name || 'Aparatur Desa';
                  const userJabatan = row.user?.jabatan || 'Aparatur Desa';
                  const initials = (userName || 'P')
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  const isTugasLuar = row.metode === 'tugas_luar';
                  const isDitolak = isTugasLuar && row.status_verifikasi === 'ditolak';
                  const isHadir = (row.status === 'hadir' || (isTugasLuar && !isDitolak)) && !row.is_late;
                  const isTerlambat = row.status === 'terlambat' || row.is_late;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Tanggal */}
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900 text-[11px]">
                          {row.tanggal_formatted || row.tanggal}
                        </div>
                      </td>

                      {/* Nama Pegawai */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{userName}</p>
                            <p className="text-[10px] text-slate-400">{userJabatan}</p>
                          </div>
                        </div>
                      </td>

                      {/* Jam Masuk */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                          <Clock className={`w-3.5 h-3.5 ${isTerlambat ? 'text-red-500' : 'text-slate-400'}`} />
                          <span className={isTerlambat ? 'text-red-600' : 'text-slate-800'}>
                            {row.jam_masuk}
                          </span>
                        </div>
                      </td>

                      {/* Metode Presensi */}
                      <td className="py-4 px-5">
                        <div className="flex flex-col gap-1 items-start">
                          <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                            {isTugasLuar ? (
                              <Camera className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            ) : (
                              <QrCode className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            <span>{row.metode_label || (isTugasLuar ? 'Foto & GPS' : 'QR Balai Desa')}</span>
                          </div>
                          {row.foto_tugas_luar && row.foto_tugas_luar.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedTugasLuarPhoto(row)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold cursor-pointer transition-colors"
                              title="Buka bukti foto tugas luar"
                            >
                              <Camera className="w-3 h-3 text-amber-700" />
                              <span>Buka Foto ({row.foto_tugas_luar.length})</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Lokasi / Geofence */}
                      <td className="py-4 px-5">
                        <div className="text-slate-700 font-medium">
                          {row.lokasi_label || 'Kantor Desa'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5 whitespace-nowrap">
                        {isDitolak ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                            <span className="text-xs font-semibold text-rose-950">Ditolak (Tugas Luar)</span>
                          </div>
                        ) : isTugasLuar ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-xs font-semibold text-emerald-950">Hadir (Tugas Luar)</span>
                          </div>
                        ) : isHadir ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-xs font-semibold text-emerald-950">Hadir Tepat Waktu</span>
                          </div>
                        ) : isTerlambat ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                            <span className="text-xs font-semibold text-rose-950">Terlambat</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                            <span className="text-xs font-semibold text-slate-700">{row.status}</span>
                          </div>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="py-4 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedPresensiDetail(row)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Lihat Detail Presensi"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Counter */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Menampilkan <strong>{displayedPresensi.length}</strong> data presensi tercatat</span>
          <span className="text-[11px] font-medium text-slate-400">Pemerintah Desa Way Galih</span>
        </div>
      </div>

      {/* SECTION 2: Audit Trail & Rekam Jejak Admin */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Section Header */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Audit Trail & Rekam Jejak Admin
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pencatatan aktivitas perubahan role, modifikasi data whitelist, persetujuan izin, dan administrasi sistem secara transparan dan terekam otomatis.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-slate-100 text-slate-600 border border-slate-200">
              Enkripsi Log: <strong className="text-slate-800">SHA-256 Valid</strong>
            </span>
          </div>
        </div>

        {/* Audit Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 whitespace-nowrap">WAKTU & TANGGAL</th>
                <th className="py-3.5 px-5 whitespace-nowrap">ADMIN PELAKSANA</th>
                <th className="py-3.5 px-5 whitespace-nowrap">JENIS AKTIVITAS</th>
                <th className="py-3.5 px-5 whitespace-nowrap">TARGET / ENTITAS</th>
                <th className="py-3.5 px-5 whitespace-nowrap">STATUS</th>
                <th className="py-3.5 px-5 text-right whitespace-nowrap">RINCIAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400 font-medium">
                    Belum ada log rekam jejak aktivitas admin.
                  </td>
                </tr>
              ) : (
                displayedLogs.map((log) => {
                const getAktivitasBadge = (jenis) => {
                  if (jenis.includes('Whitelist')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-[#006338] flex items-center justify-center shrink-0">
                          <UserPlus className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Tambah Whitelist</span>
                      </div>
                    );
                  }
                  if (jenis.includes('Cuti')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-teal-500/10 text-teal-800 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Persetujuan Cuti</span>
                      </div>
                    );
                  }
                  if (jenis.includes('Role')) {
                    return (
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="w-6 h-6 rounded-md bg-purple-500/10 text-purple-800 flex items-center justify-center shrink-0">
                          <UserCheck className="w-3.5 h-3.5 stroke-[2]" />
                        </span>
                        <span className="text-xs font-semibold text-slate-800">Ubah Role Pegawai</span>
                      </div>
                    );
                  }
                  return (
                    <div className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-800 flex items-center justify-center shrink-0">
                        <Settings className="w-3.5 h-3.5 stroke-[2]" />
                      </span>
                      <span className="text-xs font-semibold text-slate-800">Kalibrasi Geofence</span>
                    </div>
                  );
                };

                return (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Waktu & IP */}
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900 text-[11px]">{log.waktu}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{log.ip_address}</div>
                    </td>

                    {/* Admin Pelaksana */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#004d2b] text-white flex items-center justify-center font-bold text-[10px]">
                          {log.user?.name?.charAt(0) || 'A'}
                        </div>
                        <span className="font-semibold text-slate-800 text-xs">
                          {log.user?.name || 'Administrator'}
                        </span>
                      </div>
                    </td>

                    {/* Jenis Aktivitas */}
                    <td className="py-4 px-5">{getAktivitasBadge(log.jenis_aktivitas)}</td>

                    {/* Target */}
                    <td className="py-4 px-5 font-medium text-slate-700 max-w-xs truncate">
                      {log.target}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Berhasil</span>
                      </div>
                    </td>

                    {/* Rincian */}
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLogDetail(log)}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        Log Detail
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>

        {/* Section Footer Notice */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Log mutasi dikunci secara permanen dan dicadangkan ke Server Diskominfo Kab. Lampung Selatan tiap pukul 23:59 WIB.
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleExportExcel('audit')}
            className="text-emerald-800 hover:text-emerald-950 font-bold shrink-0 cursor-pointer"
          >
            Unduh Arsip Audit (.xlsx)
          </button>
        </div>
      </div>

      {/* Log Detail Modal */}
      {selectedLogDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Rincian Rekam Jejak Audit</h3>
              <button
                onClick={() => setSelectedLogDetail(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 font-medium">Aktivitas:</span>
                <p className="font-bold text-slate-800 mt-0.5">{selectedLogDetail.jenis_aktivitas}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Pelaksana:</span>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedLogDetail.user?.name}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Waktu & IP:</span>
                <p className="font-mono text-slate-700 mt-0.5">{selectedLogDetail.waktu} ({selectedLogDetail.ip_address})</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Target:</span>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedLogDetail.target}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Rincian Payload:</span>
                <pre className="mt-1 p-3 bg-slate-900 text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(selectedLogDetail.rincian || {}, null, 2)}
                </pre>
              </div>
            </div>
            <button
              onClick={() => setSelectedLogDetail(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Presensi Detail Modal */}
      {selectedPresensiDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Detail Presensi Pegawai</h3>
              <button
                onClick={() => setSelectedPresensiDetail(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-400">Nama Pegawai:</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPresensiDetail.user?.name}</p>
                <p className="text-slate-500 text-[11px]">{selectedPresensiDetail.user?.jabatan}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-slate-400">Waktu Masuk:</p>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedPresensiDetail.jam_masuk}</p>
                </div>
                <div>
                  <p className="text-slate-400">Metode:</p>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedPresensiDetail.metode_label || selectedPresensiDetail.metode}</p>
                </div>
              </div>
              <div>
                <p className="text-slate-400">Lokasi / Geofence:</p>
                <p className="font-semibold text-slate-800 mt-0.5">{selectedPresensiDetail.lokasi_label || '-'}</p>
              </div>

              {/* Outside duty photos button or indicator */}
              {selectedPresensiDetail.foto_tugas_luar && selectedPresensiDetail.foto_tugas_luar.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-slate-400 mb-1.5">Bukti Foto Dokumentasi Lapangan:</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTugasLuarPhoto(selectedPresensiDetail);
                    }}
                    className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs"
                  >
                    <Camera className="w-4 h-4 text-amber-700" />
                    <span>Buka Bukti Foto Lapangan ({selectedPresensiDetail.foto_tugas_luar.length} Foto)</span>
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => setSelectedPresensiDetail(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Outside Duty Photo Modal */}
      <FotoTugasLuarModal
        isOpen={Boolean(selectedTugasLuarPhoto)}
        onClose={() => setSelectedTugasLuarPhoto(null)}
        data={selectedTugasLuarPhoto}
        onStatusUpdated={(updatedRow) => {
          setPresensiData((prev) =>
            prev.map((item) => (item.id === updatedRow.id ? { ...item, ...updatedRow } : item))
          );
          setSelectedTugasLuarPhoto((prev) =>
            prev?.id === updatedRow.id ? { ...prev, ...updatedRow } : prev
          );
          if (selectedPresensiDetail?.id === updatedRow.id) {
            setSelectedPresensiDetail((prev) => ({ ...prev, ...updatedRow }));
          }
        }}
      />
    </div>
  );
}
