
import { Pegawai, SuratKeputusan, KenaikanGajiBerkala } from '../types';

export const mockPegawai: Pegawai[] = [
  {
    id: '1',
    nama: 'Dr. Ahmad Fauzi, M.Si.',
    nip: '198503152010011001', // App: 2010-01. Cycle: 2024-01 -> 2026-01
    pangkatGolongan: 'Pembina (IV/a)',
    tmtPangkat: '2020-04-01',
    jabatan: 'Kepala Badan',
    unitKerja: 'Badan Kepegawaian Daerah',
    masaKerjaGolonganTahun: 15,
    masaKerjaGolonganBulan: 1,
    gajiPokokLama: 4000000,
    gajiPokokBaru: 4200000,
    tmtGajiPokokBaru: '2024-01-01',
    tanggalKGBBerikutnya: '2026-01-01',
  },
  {
    id: '2',
    nama: 'Siti Aminah, S.Pd.',
    nip: '199008202014022003', // App: 2014-02. Cycle: 2024-02 -> 2026-02
    pangkatGolongan: 'Penata Muda Tingkat I (III/b)',
    tmtPangkat: '2022-04-01',
    jabatan: 'Guru SMPN 1 Meulaboh',
    unitKerja: 'Dinas Pendidikan dan Kebudayaan',
    masaKerjaGolonganTahun: 11,
    masaKerjaGolonganBulan: 0,
    gajiPokokLama: 3300000,
    gajiPokokBaru: 3500000,
    tmtGajiPokokBaru: '2024-02-01',
    tanggalKGBBerikutnya: '2026-02-01',
  },
  {
    id: '3',
    nama: 'Ir. Budi Santoso',
    nip: '198211102009031005', // App: 2009-03. Cycle: 2023-03 -> 2025-03
    pangkatGolongan: 'Penata (III/c)',
    tmtPangkat: '2021-10-01',
    jabatan: 'Analis Perencanaan',
    unitKerja: 'BAPPEDA',
    masaKerjaGolonganTahun: 15,
    masaKerjaGolonganBulan: 11,
    gajiPokokLama: 3800000,
    gajiPokokBaru: 4000000,
    tmtGajiPokokBaru: '2023-03-01',
    tanggalKGBBerikutnya: '2025-03-01',
  },
  {
    id: '4',
    nama: 'Dewi Lestari, S.Kom.',
    nip: '199201202015032001', // App: 2015-03. Cycle: 2025-03 -> 2027-03 (User specified)
    pangkatGolongan: 'Penata Muda (III/a)',
    tmtPangkat: '2019-04-01',
    jabatan: 'Pranata Komputer Ahli Pertama',
    unitKerja: 'Dinas Komunikasi dan Informatika',
    masaKerjaGolonganTahun: 10,
    masaKerjaGolonganBulan: 8,
    gajiPokokLama: 3100000,
    gajiPokokBaru: 3300000,
    tmtGajiPokokBaru: '2025-03-01',
    tanggalKGBBerikutnya: '2027-03-01',
  },
  {
    id: '5',
    nama: 'Herman Susanto, S.E.',
    nip: '198707112008121002', // App: 2008-12. Cycle: 2024-12 -> 2026-12
    pangkatGolongan: 'Penata Tingkat I (III/d)',
    tmtPangkat: '2020-10-01',
    jabatan: 'Analis Keuangan Pusat dan Daerah Ahli Madya',
    unitKerja: 'Badan Pengelolaan Keuangan Daerah',
    masaKerjaGolonganTahun: 16,
    masaKerjaGolonganBulan: 2,
    gajiPokokLama: 4500000,
    gajiPokokBaru: 4750000,
    tmtGajiPokokBaru: '2024-12-01',
    tanggalKGBBerikutnya: '2026-12-01',
  },
  {
    id: '6',
    nama: 'Zulkifli, S.Sos.',
    nip: '197310072000121001', // App: 2000-12. Cycle: 2024-12 -> 2026-12 (User specified)
    pangkatGolongan: 'Penata Tingkat I (III/d)',
    tmtPangkat: '2018-04-01',
    jabatan: 'Kepala Seksi Pemerintahan',
    unitKerja: 'Kantor Camat Johan Pahlawan',
    masaKerjaGolonganTahun: 24,
    masaKerjaGolonganBulan: 11,
    gajiPokokLama: 4200000,
    gajiPokokBaru: 4450000,
    tmtGajiPokokBaru: '2024-12-01',
    tanggalKGBBerikutnya: '2026-12-01',
  },
  {
    id: '9',
    nama: 'Rina Wati, S.T.',
    nip: '198805252011012002', // App: 2011-01. Cycle: 2025-01 -> 2027-01
    pangkatGolongan: 'Pembina Tingkat I (IV/b)',
    tmtPangkat: '2023-10-01',
    jabatan: 'Kepala Bidang Cipta Karya',
    unitKerja: 'Dinas Pekerjaan Umum',
    masaKerjaGolonganTahun: 14,
    masaKerjaGolonganBulan: 1,
    gajiPokokLama: 4800000,
    gajiPokokBaru: 5050000,
    tmtGajiPokokBaru: '2025-01-01',
    tanggalKGBBerikutnya: '2027-01-01',
  },
];

export const mockSK: SuratKeputusan[] = [];

export const mockKGB: KenaikanGajiBerkala[] = [];
