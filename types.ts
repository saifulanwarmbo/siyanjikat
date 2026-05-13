
export enum View {
  Dashboard = 'DASHBOARD',
  Pegawai = 'PEGAWAI',
  SK = 'SK',
  KGB = 'KGB',
  Users = 'USERS'
}

export interface AdminUser {
  email: string;
  role: 'admin' | 'user';
}

export interface Pegawai {
  id: string;
  nama: string;
  nip: string;
  pangkatGolongan: string;
  tmtPangkat: string; // TMT Pangkat/Gol. Ruang
  jabatan: string;
  unitKerja: string;
  masaKerjaGolonganTahun: number;
  masaKerjaGolonganBulan: number;
  gajiPokokLama: number;
  gajiPokokBaru: number;
  tmtGajiPokokBaru: string;
  tanggalKGBBerikutnya: string;
}

export interface SuratKeputusan {
  id: string;
  pegawaiId: string;
  nomor: string;
  tanggal: string;
  perihal: string;
}

export interface KenaikanGajiBerkala {
  id: string;
  pegawaiId: string;
  nomor: string;
  tanggal: string;
  gajiLama: number;
  gajiBaru: number;
  berlakuMulai: string;
}

export interface ToastMessage {
  message: string;
  type: 'success' | 'error';
}