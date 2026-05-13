
import React, { useState, useMemo, FormEvent, ChangeEvent, useEffect, useRef } from 'react';
import { Pegawai } from '../types';
import { TrashIcon, PencilIcon, CheckIcon, XMarkIcon, ChevronUpIcon, ChevronDownIcon, ArrowsUpDownIcon } from './icons';
import { getSalaryByGolonganAndYears, extractGolonganKey } from '../data/salaryTable';

declare var XLSX: any;

const pangkatGolonganOptions = [
  'Juru Muda (I/a)',
  'Juru Muda Tingkat I (I/b)',
  'Juru (I/c)',
  'Juru Tingkat I (I/d)',
  'Pengatur Muda (II/a)',
  'Pengatur Muda Tingkat I (II/b)',
  'Pengatur (II/c)',
  'Pengatur Tingkat I (II/d)',
  'Penata Muda (III/a)',
  'Penata Muda Tingkat I (III/b)',
  'Penata (III/c)',
  'Penata Tingkat I (III/d)',
  'Pembina (IV/a)',
  'Pembina Tingkat I (IV/b)',
  'Pembina Utama Muda (IV/c)',
  'Pembina Utama Madya (IV/d)',
  'Pembina Utama (IV/e)',
];

// Helper function to normalize work unit names
const normalizeUnitKerja = (unit: string): string => {
  if (!unit) return '';
  return unit
    .trim()
    .replace(/,/g, '') // Remove commas
    .replace(/\s\s+/g, ' '); // Replace multiple spaces with a single one
};

/**
 * Calculates work duration and periodic salary increase (KGB) dates based on NIP.
 * 
 * Logic based on NIP structure (18 digits):
 * - Digits 1-8: Date of Birth (YYYYMMDD)
 * - Digits 9-12: Year of Appointment (Tahun Pengangkatan)
 * - Digits 13-14: Month of Appointment (Bulan Pengangkatan)
 * - Digits 15-18: Gender and Sequence
 * 
 * KGB occurs every 2 years starting from the 1st of the Month of Appointment.
 * 
 * @param nip The 18-digit NIP string
 * @param referenceDate Optional date to calculate relative to (defaults to now)
 */
export const calculateEmployeeDates = (nip: string, referenceDate: Date = new Date()): {
    masaKerjaGolonganTahun: number;
    masaKerjaGolonganBulan: number;
    tmtGajiPokokBaru: string;
    tanggalKGBBerikutnya: string;
} | null => {
    if (!/^\d{18}$/.test(nip)) {
        return null;
    }

    // Extract Appointment Year (digits 9-12, index 8-11) and Month (digits 13-14, index 12-13)
    const appointmentYear = parseInt(nip.substring(8, 12));
    const appointmentMonth = parseInt(nip.substring(12, 14)); // 1-based month

    if (isNaN(appointmentYear) || isNaN(appointmentMonth) || appointmentMonth < 1 || appointmentMonth > 12) {
        return null;
    }

    const currentDate = referenceDate;
    const formatDate = (date: Date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    // --- MASA KERJA CALCULATION (Working Period) ---
    // Accurate logic based on NIP and current date.
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // 1-based month for easier math

    let diffYears = currentYear - appointmentYear;
    let diffMonths = currentMonth - appointmentMonth;

    if (diffMonths < 0) {
        diffYears--;
        diffMonths += 12;
    }
    
    // If current date is effectively "before" the appointment date in history, min out at 0
    if (diffYears < 0) {
        diffYears = 0;
        diffMonths = 0;
    }

    const masaKerjaGolonganTahun = diffYears;
    const masaKerjaGolonganBulan = diffMonths;

    // --- KGB DATES CALCULATION ---
    // KGB schedule is strictly based on Appointment Month/Year.
    // Every 2 years: AppointmentYear + 2, + 4, + 6, etc.
    let checkYear = appointmentYear + 2;
    
    // Optimization: Fast forward to near current year to avoid long loops
    if (checkYear < currentDate.getFullYear() - 5) {
        const dYears = currentDate.getFullYear() - checkYear;
        // Ensure we jump in 2-year increments
        const jump = Math.floor(dYears / 2) * 2;
        checkYear += jump;
    }

    let nextKGBDate: Date;
    
    // Find the first KGB date strictly greater than today (Future KGB)
    while(true) {
         nextKGBDate = new Date(checkYear, appointmentMonth - 1, 1);
         if (nextKGBDate > currentDate) {
             break;
         }
         checkYear += 2;
    }
    
    // Current TMT is the start of the current 2-year cycle (Next KGB - 2 years)
    const currentTMTDate = new Date(nextKGBDate);
    currentTMTDate.setFullYear(nextKGBDate.getFullYear() - 2);

    return {
        masaKerjaGolonganTahun,
        masaKerjaGolonganBulan,
        tmtGajiPokokBaru: formatDate(currentTMTDate),
        tanggalKGBBerikutnya: formatDate(nextKGBDate),
    };
};


const AddEmployeeModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onAddEmployee: (employee: Omit<Pegawai, 'id'>) => void;
  existingPegawai: Pegawai[];
}> = ({ isOpen, onClose, onAddEmployee, existingPegawai }) => {
  
  const initialState = {
    nama: '',
    nip: '',
    pangkatGolongan: '',
    tmtPangkat: '',
    jabatan: '',
    unitKerja: '',
    masaKerjaGolonganTahun: 0,
    masaKerjaGolonganBulan: 0,
    gajiPokokLama: 0,
    gajiPokokBaru: 0,
    tmtGajiPokokBaru: '',
    tanggalKGBBerikutnya: '',
  };
  const [newEmployee, setNewEmployee] = useState(initialState);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Calculate Dates & Salary when NIP or Pangkat changes
  useEffect(() => {
    const calculatedData = calculateEmployeeDates(newEmployee.nip);
    
    if (calculatedData) {
        // Calculate Salary based on Table
        let calculatedGajiLama = newEmployee.gajiPokokLama;
        let calculatedGajiBaru = newEmployee.gajiPokokBaru;

        if (newEmployee.pangkatGolongan) {
            const golKey = extractGolonganKey(newEmployee.pangkatGolongan);
            const mkTahun = calculatedData.masaKerjaGolonganTahun;
            
            // Gaji Lama = Berdasarkan Masa Kerja Saat Ini
            calculatedGajiLama = getSalaryByGolonganAndYears(golKey, mkTahun);
            
            // Gaji Baru = Berdasarkan Masa Kerja Berikutnya (Saat KGB + 2 Tahun)
            // Biasanya KGB naik setiap 2 tahun
            calculatedGajiBaru = getSalaryByGolonganAndYears(golKey, mkTahun + 2);
        }

        setNewEmployee(prev => ({
            ...prev,
            ...calculatedData,
            gajiPokokLama: calculatedGajiLama || prev.gajiPokokLama,
            gajiPokokBaru: calculatedGajiBaru || prev.gajiPokokBaru
        }));
    }
  }, [newEmployee.nip, newEmployee.pangkatGolongan]);

  const validate = (): { [key: string]: string } => {
    const newErrors: { [key: string]: string } = {};
    
    // 1. Required Text Fields
    if (!newEmployee.nama.trim()) newErrors.nama = 'Nama lengkap wajib diisi.';
    if (!newEmployee.jabatan.trim()) newErrors.jabatan = 'Jabatan wajib diisi.';
    if (!newEmployee.unitKerja.trim()) newErrors.unitKerja = 'Unit kerja wajib diisi.';
    if (!newEmployee.pangkatGolongan) newErrors.pangkatGolongan = 'Silakan pilih Pangkat / Golongan.';

    // 2. NIP Validation
    if (!newEmployee.nip) {
        newErrors.nip = 'NIP wajib diisi.';
    } else if (!/^\d{18}$/.test(newEmployee.nip)) {
        newErrors.nip = 'NIP harus terdiri dari 18 digit angka.';
    } else if (existingPegawai.some(p => p.nip === newEmployee.nip)) {
        newErrors.nip = 'NIP sudah terdaftar dalam sistem.';
    } else {
        // Logical validation using the helper to check for valid month/year
        const validDates = calculateEmployeeDates(newEmployee.nip);
        if (!validDates) {
            newErrors.nip = 'Format NIP tidak valid (Cek digit tahun/bulan pengangkatan).';
        }
    }

    // 3. Masa Kerja Validation
    if (newEmployee.masaKerjaGolonganTahun < 0) {
        newErrors.masaKerjaGolonganTahun = 'Tahun masa kerja tidak boleh negatif.';
    }
    if (newEmployee.masaKerjaGolonganBulan < 0 || newEmployee.masaKerjaGolonganBulan > 11) {
        newErrors.masaKerjaGolonganBulan = 'Bulan masa kerja harus antara 0 dan 11.';
    }

    // 4. Salary Validation
    if (!newEmployee.gajiPokokLama || newEmployee.gajiPokokLama <= 0) {
        newErrors.gajiPokokLama = 'Gaji pokok lama wajib diisi (angka positif).';
    }
    if (!newEmployee.gajiPokokBaru || newEmployee.gajiPokokBaru <= 0) {
        newErrors.gajiPokokBaru = 'Gaji pokok baru wajib diisi (angka positif).';
    }
    
    // 5. Calculated Fields Check
    if (!newEmployee.tmtGajiPokokBaru) newErrors.tmtGajiPokokBaru = 'TMT belum terhitung (Cek NIP).';
    if (!newEmployee.tanggalKGBBerikutnya) newErrors.tanggalKGBBerikutnya = 'Tanggal KGB belum terhitung (Cek NIP).';
    
    return newErrors;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const isNumberInput = e.target instanceof HTMLInputElement && type === 'number';
    
    setNewEmployee(prev => ({
      ...prev,
      [name]: isNumberInput ? parseInt(value) || 0 : value,
    }));

    if (errors[name]) {
        setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onAddEmployee(newEmployee);
    setNewEmployee(initialState); // Reset form
    setErrors({});
    onClose();
  };
  
  const handleCancel = () => {
    setNewEmployee(initialState);
    setErrors({});
    onClose();
  }
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4 transition-opacity duration-300" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl transform transition-transform duration-300 scale-95" onClick={e => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center p-4 border-b">
            <div>
                <h3 className="text-xl font-bold text-gray-800">Tambah Pegawai Baru</h3>
            </div>
            <button type="button" onClick={handleCancel} className="text-gray-400 hover:text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="nama" className="block text-sm font-medium text-gray-700">Nama Lengkap <span className="text-red-500">*</span></label>
                <input type="text" name="nama" id="nama" value={newEmployee.nama} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.nama ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary`} />
                {errors.nama && <p className="text-red-500 text-xs mt-1">{errors.nama}</p>}
              </div>
              <div>
                <label htmlFor="nip" className="block text-sm font-medium text-gray-700">NIP (18 Digit) <span className="text-red-500">*</span></label>
                <input type="text" name="nip" id="nip" value={newEmployee.nip} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.nip ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary`} maxLength={18} placeholder="Contoh: 198503152010011001" />
                {errors.nip && <p className="text-red-500 text-xs mt-1">{errors.nip}</p>}
              </div>
               <div className="md:col-span-2">
                <label htmlFor="pangkatGolongan" className="block text-sm font-medium text-gray-700">Pangkat / Golongan <span className="text-red-500">*</span></label>
                <select name="pangkatGolongan" id="pangkatGolongan" value={newEmployee.pangkatGolongan} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.pangkatGolongan ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white`}>
                    <option value="">-- Pilih Pangkat / Golongan --</option>
                    {pangkatGolonganOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
                {errors.pangkatGolongan && <p className="text-red-500 text-xs mt-1">{errors.pangkatGolongan}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="tmtPangkat" className="block text-sm font-medium text-gray-700">TMT Pangkat/Gol. Ruang</label>
                <input type="date" name="tmtPangkat" id="tmtPangkat" value={newEmployee.tmtPangkat || ''} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.tmtPangkat ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white`} />
                {errors.tmtPangkat && <p className="text-red-500 text-xs mt-1">{errors.tmtPangkat}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="jabatan" className="block text-sm font-medium text-gray-700">Jabatan <span className="text-red-500">*</span></label>
                <input type="text" name="jabatan" id="jabatan" value={newEmployee.jabatan} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.jabatan ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary`} />
                {errors.jabatan && <p className="text-red-500 text-xs mt-1">{errors.jabatan}</p>}
              </div>
               <div className="md:col-span-2">
                <label htmlFor="unitKerja" className="block text-sm font-medium text-gray-700">Unit Kerja <span className="text-red-500">*</span></label>
                <input type="text" name="unitKerja" id="unitKerja" value={newEmployee.unitKerja} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.unitKerja ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary`} />
                {errors.unitKerja && <p className="text-red-500 text-xs mt-1">{errors.unitKerja}</p>}
              </div>
               <div>
                <label htmlFor="masaKerjaGolonganTahun" className="block text-sm font-medium text-gray-700">Masa Kerja Gol. (Tahun)</label>
                <input type="number" name="masaKerjaGolonganTahun" id="masaKerjaGolonganTahun" value={newEmployee.masaKerjaGolonganTahun} onChange={handleChange} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.masaKerjaGolonganTahun ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.masaKerjaGolonganTahun && <p className="text-red-500 text-xs mt-1">{errors.masaKerjaGolonganTahun}</p>}
              </div>
              <div>
                <label htmlFor="masaKerjaGolonganBulan" className="block text-sm font-medium text-gray-700">Masa Kerja Gol. (Bulan)</label>
                <input type="number" name="masaKerjaGolonganBulan" id="masaKerjaGolonganBulan" value={newEmployee.masaKerjaGolonganBulan} onChange={handleChange} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.masaKerjaGolonganBulan ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.masaKerjaGolonganBulan && <p className="text-red-500 text-xs mt-1">{errors.masaKerjaGolonganBulan}</p>}
              </div>
               <div>
                <label htmlFor="gajiPokokLama" className="block text-sm font-medium text-gray-700">Gaji Pokok Lama <span className="text-blue-500 text-xs">(Otomatis PP 5/2024)</span></label>
                <input type="number" name="gajiPokokLama" id="gajiPokokLama" value={newEmployee.gajiPokokLama} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.gajiPokokLama ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.gajiPokokLama && <p className="text-red-500 text-xs mt-1">{errors.gajiPokokLama}</p>}
              </div>
              <div>
                <label htmlFor="gajiPokokBaru" className="block text-sm font-medium text-gray-700">Gaji Pokok Baru <span className="text-blue-500 text-xs">(Otomatis PP 5/2024)</span></label>
                <input type="number" name="gajiPokokBaru" id="gajiPokokBaru" value={newEmployee.gajiPokokBaru} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.gajiPokokBaru ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.gajiPokokBaru && <p className="text-red-500 text-xs mt-1">{errors.gajiPokokBaru}</p>}
              </div>
              <div>
                <label htmlFor="tmtGajiPokokBaru" className="block text-sm font-medium text-gray-700">TMT Gaji Baru</label>
                <input type="date" name="tmtGajiPokokBaru" id="tmtGajiPokokBaru" value={newEmployee.tmtGajiPokokBaru} onChange={handleChange} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.tmtGajiPokokBaru ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.tmtGajiPokokBaru && <p className="text-red-500 text-xs mt-1">{errors.tmtGajiPokokBaru}</p>}
              </div>
               <div>
                <label htmlFor="tanggalKGBBerikutnya" className="block text-sm font-medium text-gray-700">Tgl. KGB Berikutnya</label>
                <input type="date" name="tanggalKGBBerikutnya" id="tanggalKGBBerikutnya" value={newEmployee.tanggalKGBBerikutnya} onChange={handleChange} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.tanggalKGBBerikutnya ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-gray-100`} />
                {errors.tanggalKGBBerikutnya && <p className="text-red-500 text-xs mt-1">{errors.tanggalKGBBerikutnya}</p>}
              </div>
            </div>
          </div>
          
          <div className="flex justify-end items-center p-4 bg-gray-50 border-t">
            <button type="button" onClick={handleCancel} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-300 mr-2">
              Batal
            </button>
            <button type="submit" className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition duration-300">
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EmployeeDetailModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  employee: Pegawai | null;
  onUpdateEmployee: (employee: Pegawai) => void;
  existingPegawai: Pegawai[];
}> = ({ isOpen, onClose, employee, onUpdateEmployee, existingPegawai }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedEmployee, setEditedEmployee] = useState<Pegawai | null>(employee);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    setEditedEmployee(employee);
    if (!isOpen) {
      setIsEditing(false);
      setErrors({});
    }
  }, [employee, isOpen]);
  
  useEffect(() => {
    if (isEditing && editedEmployee) {
      const calculatedData = calculateEmployeeDates(editedEmployee.nip);
       if (calculatedData) {
            const { masaKerjaGolonganTahun, masaKerjaGolonganBulan, tmtGajiPokokBaru, tanggalKGBBerikutnya } = calculatedData;
            
            let newGajiLama = editedEmployee.gajiPokokLama;
            let newGajiBaru = editedEmployee.gajiPokokBaru;

            // Calculate salary if Golongan or NIP (which drives masa kerja) changes
            if (editedEmployee.pangkatGolongan) {
                const golKey = extractGolonganKey(editedEmployee.pangkatGolongan);
                
                // If user manually edited salary, don't overwrite immediately unless NIP/Golongan changes
                // But here we assume we want to enforce the table standard on edit
                newGajiLama = getSalaryByGolonganAndYears(golKey, masaKerjaGolonganTahun);
                newGajiBaru = getSalaryByGolonganAndYears(golKey, masaKerjaGolonganTahun + 2);
            }

            // Check if we need to update state
            const needsUpdate = 
                editedEmployee.masaKerjaGolonganTahun !== masaKerjaGolonganTahun ||
                editedEmployee.masaKerjaGolonganBulan !== masaKerjaGolonganBulan ||
                editedEmployee.tmtGajiPokokBaru !== tmtGajiPokokBaru ||
                editedEmployee.tanggalKGBBerikutnya !== tanggalKGBBerikutnya ||
                editedEmployee.gajiPokokLama !== newGajiLama ||
                editedEmployee.gajiPokokBaru !== newGajiBaru;

            if (needsUpdate) {
                 setEditedEmployee(prev => prev ? { 
                    ...prev, 
                    masaKerjaGolonganTahun,
                    masaKerjaGolonganBulan,
                    tmtGajiPokokBaru,
                    tanggalKGBBerikutnya,
                    gajiPokokLama: newGajiLama || prev.gajiPokokLama,
                    gajiPokokBaru: newGajiBaru || prev.gajiPokokBaru
                } : null);
            }
       }
    }
  }, [isEditing, editedEmployee?.nip, editedEmployee?.pangkatGolongan]);

  const validate = (): { [key: string]: string } => {
    const newErrors: { [key: string]: string } = {};
    if (!editedEmployee) return newErrors;

    // 1. Required Fields
    if (!editedEmployee.nama.trim()) newErrors.nama = 'Nama lengkap wajib diisi.';
    if (!editedEmployee.jabatan.trim()) newErrors.jabatan = 'Jabatan wajib diisi.';
    if (!editedEmployee.unitKerja.trim()) newErrors.unitKerja = 'Unit kerja wajib diisi.';
    if (!editedEmployee.pangkatGolongan) newErrors.pangkatGolongan = 'Silakan pilih Pangkat / Golongan.';

    // 2. NIP Validation
    if (!editedEmployee.nip) {
        newErrors.nip = 'NIP wajib diisi.';
    } else if (!/^\d{18}$/.test(editedEmployee.nip)) {
        newErrors.nip = 'NIP harus terdiri dari 18 digit angka.';
    } else if (existingPegawai.some(p => p.nip === editedEmployee.nip && p.id !== editedEmployee.id)) {
        newErrors.nip = 'NIP sudah digunakan oleh pegawai lain.';
    } else {
        const validDates = calculateEmployeeDates(editedEmployee.nip);
        if (!validDates) {
            newErrors.nip = 'Format NIP tidak valid.';
        }
    }

    // 3. Rentang Angka & Gaji
    if (editedEmployee.masaKerjaGolonganBulan < 0 || editedEmployee.masaKerjaGolonganBulan > 11) {
         newErrors.masaKerjaGolonganBulan = 'Bulan antara 0-11.';
    }
    if (editedEmployee.gajiPokokLama <= 0) newErrors.gajiPokokLama = 'Wajib angka positif.';
    if (editedEmployee.gajiPokokBaru <= 0) newErrors.gajiPokokBaru = 'Wajib angka positif.';
    
    return newErrors;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editedEmployee) return;
    const { name, value, type } = e.target;
    const isNumberInput = e.target instanceof HTMLInputElement && type === 'number';
    
    setEditedEmployee({
      ...editedEmployee,
      [name]: isNumberInput ? parseInt(value) || 0 : value,
    });
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSave = () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    if (editedEmployee) {
      onUpdateEmployee(editedEmployee);
    }
    setIsEditing(false);
    setErrors({});
  };
  
  if (!isOpen || !editedEmployee || !employee) return null;

  const DetailItem: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
    <div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="text-md text-gray-800">{value}</p>
    </div>
  );
  
  const formatRupiah = (angka: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  const formatDate = (tgl: string) => new Date(tgl).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl transform transition-transform duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="text-xl font-bold text-gray-800">{isEditing ? 'Edit Detail Pegawai' : 'Detail Pegawai'}</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {isEditing ? (
            // EDITING VIEW
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="nama" className="block text-sm font-medium text-gray-700">Nama Lengkap</label>
                <input type="text" name="nama" value={editedEmployee.nama} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.nama ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm`} />
                 {errors.nama && <p className="text-red-500 text-xs mt-1">{errors.nama}</p>}
              </div>
              <div>
                <label htmlFor="nip" className="block text-sm font-medium text-gray-700">NIP</label>
                <input type="text" name="nip" value={editedEmployee.nip} onChange={handleChange} maxLength={18} className={`mt-1 w-full px-3 py-2 border ${errors.nip ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm`} />
                {errors.nip && <p className="text-red-500 text-xs mt-1">{errors.nip}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="pangkatGolongan" className="block text-sm font-medium text-gray-700">Pangkat / Golongan</label>
                <select name="pangkatGolongan" value={editedEmployee.pangkatGolongan} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.pangkatGolongan ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm bg-white`}>
                    {pangkatGolonganOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
                {errors.pangkatGolongan && <p className="text-red-500 text-xs mt-1">{errors.pangkatGolongan}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="tmtPangkat" className="block text-sm font-medium text-gray-700">TMT Pangkat/Gol. Ruang</label>
                <input type="date" name="tmtPangkat" value={editedEmployee.tmtPangkat || ''} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.tmtPangkat ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm bg-white`} />
                {errors.tmtPangkat && <p className="text-red-500 text-xs mt-1">{errors.tmtPangkat}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="jabatan" className="block text-sm font-medium text-gray-700">Jabatan</label>
                <input type="text" name="jabatan" value={editedEmployee.jabatan} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.jabatan ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm`} />
                {errors.jabatan && <p className="text-red-500 text-xs mt-1">{errors.jabatan}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="unitKerja" className="block text-sm font-medium text-gray-700">Unit Kerja</label>
                <input type="text" name="unitKerja" value={editedEmployee.unitKerja} onChange={handleChange} className={`mt-1 w-full px-3 py-2 border ${errors.unitKerja ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm`} />
                {errors.unitKerja && <p className="text-red-500 text-xs mt-1">{errors.unitKerja}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Masa Kerja (Tahun)</label>
                <input type="number" name="masaKerjaGolonganTahun" value={editedEmployee.masaKerjaGolonganTahun} readOnly className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Masa Kerja (Bulan)</label>
                <input type="number" name="masaKerjaGolonganBulan" value={editedEmployee.masaKerjaGolonganBulan} readOnly className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100" />
                 {errors.masaKerjaGolonganBulan && <p className="text-red-500 text-xs mt-1">{errors.masaKerjaGolonganBulan}</p>}
              </div>
              <div>
                <label htmlFor="gajiPokokLama" className="block text-sm font-medium text-gray-700">Gaji Pokok Lama <span className="text-blue-500 text-xs">(Otomatis PP 5/2024)</span></label>
                <input type="number" name="gajiPokokLama" value={editedEmployee.gajiPokokLama} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.gajiPokokLama ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm bg-gray-100`} />
                 {errors.gajiPokokLama && <p className="text-red-500 text-xs mt-1">{errors.gajiPokokLama}</p>}
              </div>
              <div>
                <label htmlFor="gajiPokokBaru" className="block text-sm font-medium text-gray-700">Gaji Pokok Baru <span className="text-blue-500 text-xs">(Otomatis PP 5/2024)</span></label>
                <input type="number" name="gajiPokokBaru" value={editedEmployee.gajiPokokBaru} readOnly className={`mt-1 w-full px-3 py-2 border ${errors.gajiPokokBaru ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm bg-gray-100`} />
                {errors.gajiPokokBaru && <p className="text-red-500 text-xs mt-1">{errors.gajiPokokBaru}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">TMT Gaji Baru</label>
                <input type="date" name="tmtGajiPokokBaru" value={editedEmployee.tmtGajiPokokBaru} readOnly className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tgl. KGB Berikutnya</label>
                <input type="date" name="tanggalKGBBerikutnya" value={editedEmployee.tanggalKGBBerikutnya} readOnly className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100" />
              </div>
            </div>
          ) : (
            // VIEW ONLY
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="md:col-span-2">
                <DetailItem label="Nama Lengkap" value={employee.nama} />
              </div>
              <DetailItem label="NIP" value={employee.nip} />
              <DetailItem label="Pangkat / Golongan" value={employee.pangkatGolongan} />
              <DetailItem label="TMT Pangkat/Gol. Ruang" value={employee.tmtPangkat ? formatDate(employee.tmtPangkat) : '-'} />
              <div className="md:col-span-2">
                <DetailItem label="Jabatan" value={employee.jabatan} />
              </div>
              <div className="md:col-span-2">
                <DetailItem label="Unit Kerja" value={employee.unitKerja} />
              </div>
              <DetailItem label="Masa Kerja Golongan" value={`${employee.masaKerjaGolonganTahun} Tahun, ${employee.masaKerjaGolonganBulan} Bulan`} />
              <DetailItem label="Gaji Pokok Lama" value={formatRupiah(employee.gajiPokokLama)} />
              <DetailItem label="Gaji Pokok Baru" value={formatRupiah(employee.gajiPokokBaru)} />
              <DetailItem label="TMT Gaji Baru" value={formatDate(employee.tmtGajiPokokBaru)} />
               <div className="md:col-span-2">
                <DetailItem label="Tanggal KGB Berikutnya" value={formatDate(employee.tanggalKGBBerikutnya)} />
               </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-end items-center p-4 bg-gray-50 border-t">
          {isEditing ? (
            <>
              <button onClick={() => setIsEditing(false)} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition mr-2">
                Batal
              </button>
              <button onClick={handleSave} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition">
                Simpan Perubahan
              </button>
            </>
          ) : (
            <>
              <button onClick={onClose} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 transition mr-2">
                Tutup
              </button>
              <button onClick={() => setIsEditing(true)} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition">
                Edit
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const DeleteConfirmationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  employeeName: string;
}> = ({ isOpen, onClose, onConfirm, employeeName }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md transform transition-transform duration-300 scale-100" onClick={e => e.stopPropagation()}>
        <div className="p-6 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-4 h-14 w-14 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3 className="mb-5 text-lg font-normal text-gray-600">
                Apakah Anda yakin ingin menghapus data pegawai <span className="font-bold">{employeeName}</span>?
            </h3>
            <p className="text-sm text-gray-500 mb-6">Tindakan ini tidak dapat diurungkan.</p>
            <button onClick={onConfirm} className="text-white bg-red-600 hover:bg-red-800 focus:ring-4 focus:outline-none focus:ring-red-300 font-medium rounded-lg text-sm inline-flex items-center px-5 py-2.5 text-center mr-2">
                Ya, Hapus
            </button>
            <button onClick={onClose} className="text-gray-500 bg-white hover:bg-gray-100 focus:ring-4 focus:outline-none focus:ring-gray-200 rounded-lg border border-gray-200 text-sm font-medium px-5 py-2.5 hover:text-gray-900 focus:z-10">
                Batal
            </button>
        </div>
      </div>
    </div>
  );
};

type SortKey = 'nama' | 'nip' | 'tanggalKGBBerikutnya';
type SortDirection = 'asc' | 'desc';

export const EmployeeList: React.FC<{ 
  pegawai: Pegawai[]; 
  onUpdate: (pegawai: Pegawai[]) => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}> = ({ pegawai, onUpdate, showToast }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [unitKerjaFilter, setUnitKerjaFilter] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'nama', direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Pegawai | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<Pegawai | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<Pegawai>>({});

  const itemsPerPage = 10;
  
  const uniqueUnitKerja = useMemo(() => {
    const units = new Set(pegawai.map(p => normalizeUnitKerja(p.unitKerja)));
    return Array.from(units).sort();
  }, [pegawai]);

  const filteredPegawai = useMemo(() => {
    return pegawai.filter(p => {
      const searchMatch = searchTerm === '' ||
        p.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.nip.includes(searchTerm);
      const unitMatch = unitKerjaFilter === '' || normalizeUnitKerja(p.unitKerja) === unitKerjaFilter;
      return searchMatch && unitMatch;
    });
  }, [pegawai, searchTerm, unitKerjaFilter]);

  const sortedPegawai = useMemo(() => {
    const sorted = [...filteredPegawai];
    sorted.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        if (sortConfig.key === 'nama') {
            aValue = aValue.toString().toLowerCase();
            bValue = bValue.toString().toLowerCase();
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });
    return sorted;
  }, [filteredPegawai, sortConfig]);

  const paginatedPegawai = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedPegawai.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedPegawai, currentPage]);

  const totalPages = Math.ceil(sortedPegawai.length / itemsPerPage);

  const handleSortChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    const [key, direction] = value.split('_') as [SortKey, SortDirection];
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const handleHeaderClick = (key: SortKey) => {
    setSortConfig(prev => ({
        key,
        direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
    setCurrentPage(1);
  };

  const handleAddEmployee = (newEmployeeData: Omit<Pegawai, 'id'>) => {
    const newEmployee: Pegawai = {
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      ...newEmployeeData,
    };
    onUpdate([...pegawai, newEmployee]);
  };

  const handleUpdateEmployee = (updatedEmployee: Pegawai) => {
    const updatedList = pegawai.map(p => (p.id === updatedEmployee.id ? updatedEmployee : p));
    onUpdate(updatedList);
    setIsDetailModalOpen(false);
  };
  
  const handleEditClick = (e: React.MouseEvent, pegawai: Pegawai) => {
    e.stopPropagation();
    setEditingId(pegawai.id);
    setEditFormData({ ...pegawai });
  };

  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditFormData({});
  };

  const handleSaveEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (editingId && editFormData) {
       const updatedList = pegawai.map(p => {
          if (p.id === editingId) {
             return { ...p, ...editFormData } as Pegawai;
          }
          return p;
       });
       onUpdate(updatedList);
       setEditingId(null);
       setEditFormData({});
       showToast('Data pegawai berhasil diperbarui.', 'success');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        handleSaveEdit(e as any);
    } else if (e.key === 'Escape') {
        handleCancelEdit(e as any);
    }
  };
  
  const handleInlineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
        ...prev,
        [name]: value
    }));
  };

  const handleOpenDeleteConfirm = (employee: Pegawai) => {
    setEmployeeToDelete(employee);
    setIsDeleteConfirmOpen(true);
  };

  const handleCloseDeleteConfirm = () => {
    setEmployeeToDelete(null);
    setIsDeleteConfirmOpen(false);
  };

  const handleDeleteConfirmed = () => {
    if (!employeeToDelete) return;
    const updatedList = pegawai.filter(p => p.id !== employeeToDelete.id);
    onUpdate(updatedList);
    handleCloseDeleteConfirm();
  };
  
  const handleDownloadTemplate = () => {
    const headers = [
        'No',                     // A
        'Nama',                   // B
        'NIP',                    // C
        'Pangkat / Golongan',     // D
        'TMT Pangkat/Gol. Ruang', // E
        'Jabatan',                // F
        'Unit Kerja',             // G
        'Masa Kerja (Tahun)',     // H
        'Masa Kerja (Bulan)',     // I
        'Gaji Pokok Lama',        // J
        'Gaji Pokok Baru',        // K
        'TMT Gaji Baru',          // L
        'Tanggal KGB Berikutnya'  // M
    ];

    const exampleData = [
        [
            1,
            'Budi Hartono, S.Kom.',
            '199501012020121001',
            'Penata Muda (III/a)',
            '2022-04-01',
            'Pranata Komputer',
            'Dinas Komunikasi dan Informatika',
            '(otomatis)',
            '(otomatis)',
            3000000,
            3200000,
            '(otomatis)',
            '(otomatis)'
        ],
        [
            2,
            'Citra Lestari, S.Pd.',
            '199203152019032002',
            'Penata Muda Tingkat I (III/b)',
            '2021-04-01',
            'Guru Ahli Pertama',
            'Dinas Pendidikan dan Kebudayaan',
            '(otomatis)',
            '(otomatis)',
            3500000,
            3750000,
            '(otomatis)',
            '(otomatis)'
        ]
    ];

    const dataForSheet = [headers, ...exampleData];
    const ws = XLSX.utils.aoa_to_sheet(dataForSheet);
    
    // Set column widths for better readability
    ws['!cols'] = [
        { wch: 5 },   // A: No
        { wch: 30 },  // B: Nama
        { wch: 22 },  // C: NIP
        { wch: 30 },  // D: Pangkat / Golongan
        { wch: 25 },  // E: TMT Pangkat/Gol. Ruang
        { wch: 35 },  // F: Jabatan
        { wch: 40 },  // G: Unit Kerja
        { wch: 20 },  // H: Masa Kerja (Tahun)
        { wch: 20 },  // I: Masa Kerja (Bulan)
        { wch: 18 },  // J: Gaji Pokok Lama
        { wch: 18 },  // K: Gaji Pokok Baru
        { wch: 18 },  // L: TMT Gaji Baru
        { wch: 22 }   // M: Tanggal KGB Berikutnya
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Impor');
    XLSX.writeFile(wb, 'template_impor_pegawai.xlsx');
  };

  const handleExportExcel = () => {
    if (sortedPegawai.length === 0) {
        showToast('Tidak ada data untuk diekspor.', 'error');
        return;
    }

    const headers = [
        'No', 'Nama', 'NIP', 'Pangkat / Golongan', 'TMT Pangkat/Gol. Ruang', 'Jabatan',
        'Unit Kerja', 'Masa Kerja (Tahun)', 'Masa Kerja (Bulan)',
        'Gaji Pokok Lama', 'Gaji Pokok Baru', 'TMT Gaji Baru', 'Tanggal KGB Berikutnya'
    ];

    const data = sortedPegawai.map((p, index) => [
        index + 1,
        p.nama,
        p.nip,
        p.pangkatGolongan,
        p.tmtPangkat,
        p.jabatan,
        p.unitKerja,
        p.masaKerjaGolonganTahun,
        p.masaKerjaGolonganBulan,
        p.gajiPokokLama,
        p.gajiPokokBaru,
        p.tmtGajiPokokBaru,
        p.tanggalKGBBerikutnya
    ]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);

    // Set column widths
    ws['!cols'] = [
        { wch: 5 }, { wch: 30 }, { wch: 20 }, { wch: 25 }, { wch: 25 },
        { wch: 30 }, { wch: 30 }, { wch: 15 }, { wch: 15 },
        { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Pegawai');
    XLSX.writeFile(wb, `Data_Pegawai_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const importedPegawai: Omit<Pegawai, 'id'>[] = jsonData.slice(1).map((row: any[]) => {
            const nip = String(row[2] || '').trim();
            const calculatedDates = calculateEmployeeDates(nip);

            return {
                nama: String(row[1] || ''),
                nip: nip,
                pangkatGolongan: String(row[3] || ''),
                tmtPangkat: String(row[4] || ''),
                jabatan: String(row[5] || ''),
                unitKerja: String(row[6] || ''),
                masaKerjaGolonganTahun: calculatedDates?.masaKerjaGolonganTahun ?? 0,
                masaKerjaGolonganBulan: calculatedDates?.masaKerjaGolonganBulan ?? 0,
                gajiPokokLama: Number(row[9] || 0),
                gajiPokokBaru: Number(row[10] || 0),
                tmtGajiPokokBaru: calculatedDates?.tmtGajiPokokBaru ?? '',
                tanggalKGBBerikutnya: calculatedDates?.tanggalKGBBerikutnya ?? '',
            };
        }).filter(p => p.nama && p.nip && /^\d{18}$/.test(p.nip)); // Filter out empty/invalid rows

        if (importedPegawai.length === 0) {
            showToast('Tidak ada data pegawai valid yang ditemukan dalam file.', 'error');
            return;
        }
        
        const existingNips = new Set(pegawai.map(p => p.nip));
        const newUniquePegawai = importedPegawai.filter(p => !existingNips.has(p.nip));

        if (newUniquePegawai.length !== importedPegawai.length) {
            showToast('Beberapa data duplikat (berdasarkan NIP) tidak diimpor.', 'error');
        }

        if (newUniquePegawai.length === 0) {
            return;
        }

        const newPegawaiWithIds = newUniquePegawai.map((p, index) => ({
            ...p,
            id: Date.now().toString() + Math.random().toString(36).substring(2, 9) + index,
        }));
        
        onUpdate([...pegawai, ...newPegawaiWithIds]);
        showToast(`${newPegawaiWithIds.length} data pegawai baru berhasil diimpor.`, 'success');

      } catch (error) {
        console.error("Error processing Excel file:", error);
        showToast('Gagal memproses file. Pastikan formatnya benar.', 'error');
      }
    };

    reader.onerror = () => {
        console.error("Error reading file.");
        showToast('Gagal membaca file.', 'error');
    };

    reader.readAsArrayBuffer(file);
    if(fileInputRef.current) fileInputRef.current.value = ''; // Reset file input
  };
  
  const handleRowClick = (pegawai: Pegawai) => {
    setSelectedEmployee(pegawai);
    setIsDetailModalOpen(true);
  };
  
  const getSortIcon = (key: SortKey) => {
      if (sortConfig.key !== key) return <ArrowsUpDownIcon className="w-4 h-4 text-gray-400 ml-1 inline-block" />;
      if (sortConfig.direction === 'asc') return <ChevronUpIcon className="w-4 h-4 text-primary ml-1 inline-block" />;
      return <ChevronDownIcon className="w-4 h-4 text-primary ml-1 inline-block" />;
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Daftar Pegawai</h2>
      
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
        <div className="w-full lg:flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
                type="text"
                placeholder="Cari nama atau NIP..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <select
                value={unitKerjaFilter}
                onChange={(e) => { setUnitKerjaFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
            >
                <option value="">Semua Unit Kerja</option>
                {uniqueUnitKerja.map(unit => <option key={unit} value={unit}>{unit}</option>)}
            </select>
             <select
                value={`${sortConfig.key}_${sortConfig.direction}`}
                onChange={handleSortChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
            >
                <option value="nama_asc">Nama (A-Z)</option>
                <option value="nama_desc">Nama (Z-A)</option>
                <option value="nip_asc">NIP (Terlama/Kecil)</option>
                <option value="nip_desc">NIP (Terbaru/Besar)</option>
                <option value="tanggalKGBBerikutnya_asc">KGB Berikutnya (Terdekat)</option>
                <option value="tanggalKGBBerikutnya_desc">KGB Berikutnya (Terjauh)</option>
            </select>
        </div>
        
        <div className="flex justify-end gap-2 w-full lg:w-auto">
          <button onClick={handleDownloadTemplate} className="bg-gray-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-600 transition duration-300 whitespace-nowrap text-sm">
            Unduh Template
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls" className="hidden"/>
          <button onClick={() => fileInputRef.current?.click()} className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition duration-300 whitespace-nowrap text-sm">
            Impor Excel
          </button>
          <button onClick={handleExportExcel} className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 whitespace-nowrap text-sm">
            Ekspor Excel
          </button>
          <button onClick={() => setIsAddModalOpen(true)} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition duration-300 whitespace-nowrap text-sm">
            + Tambah Baru
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b-2 border-gray-200">
            <tr>
              <th 
                className="p-3 text-sm font-semibold tracking-wide cursor-pointer hover:bg-gray-100 select-none transition-colors"
                onClick={() => handleHeaderClick('nama')}
              >
                  Nama / NIP {getSortIcon('nama')}
              </th>
              <th className="p-3 text-sm font-semibold tracking-wide">Pangkat / Gol.</th>
              <th className="p-3 text-sm font-semibold tracking-wide">Jabatan</th>
              <th className="p-3 text-sm font-semibold tracking-wide">Unit Kerja</th>
              <th 
                className="p-3 text-sm font-semibold tracking-wide cursor-pointer hover:bg-gray-100 select-none transition-colors"
                onClick={() => handleHeaderClick('tanggalKGBBerikutnya')}
              >
                  KGB Berikutnya {getSortIcon('tanggalKGBBerikutnya')}
              </th>
              <th className="p-3 text-sm font-semibold tracking-wide text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {paginatedPegawai.length > 0 ? (
              paginatedPegawai.map((pegawai, index) => {
                const isEditing = editingId === pegawai.id;
                return (
                  <tr 
                    key={pegawai.id} 
                    className={`border-b border-gray-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-secondary`}
                  >
                    <td className="p-3 text-sm text-gray-700 cursor-pointer" onClick={() => !isEditing && handleRowClick(pegawai)}>
                      <p className="font-bold">{pegawai.nama}</p>
                      <p className="text-gray-500">{pegawai.nip}</p>
                    </td>
                    <td className="p-3 text-sm text-gray-700 cursor-pointer" onClick={() => !isEditing && handleRowClick(pegawai)}>{pegawai.pangkatGolongan}</td>
                    <td className="p-3 text-sm text-gray-700 cursor-pointer" onClick={() => !isEditing && handleRowClick(pegawai)}>
                      {isEditing ? (
                         <input 
                          autoFocus
                          type="text" 
                          name="jabatan"
                          value={editFormData.jabatan || ''}
                          onChange={handleInlineChange}
                          onKeyDown={handleKeyDown}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full px-2 py-1 border rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      ) : (
                        pegawai.jabatan
                      )}
                    </td>
                    <td className="p-3 text-sm text-gray-700 cursor-pointer" onClick={() => !isEditing && handleRowClick(pegawai)}>
                       {isEditing ? (
                         <input 
                          type="text" 
                          name="unitKerja"
                          value={editFormData.unitKerja || ''}
                          onChange={handleInlineChange}
                          onKeyDown={handleKeyDown}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full px-2 py-1 border rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      ) : (
                        pegawai.unitKerja
                      )}
                    </td>
                    <td className="p-3 text-sm text-gray-700 cursor-pointer" onClick={() => !isEditing && handleRowClick(pegawai)}>
                      <span className="px-2 py-1 text-xs font-semibold text-accent bg-orange-100 rounded-full">
                        {new Date(pegawai.tanggalKGBBerikutnya).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-center whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex justify-center space-x-2">
                           <button onClick={handleSaveEdit} className="text-green-500 hover:text-green-700 p-1 rounded-full transition-colors duration-200" title="Simpan">
                              <CheckIcon className="w-5 h-5" />
                           </button>
                           <button onClick={handleCancelEdit} className="text-red-500 hover:text-red-700 p-1 rounded-full transition-colors duration-200" title="Batal">
                              <XMarkIcon className="w-5 h-5" />
                           </button>
                        </div>
                      ) : (
                        <div className="flex justify-center space-x-2">
                          <button
                            onClick={(e) => handleEditClick(e, pegawai)}
                            className="text-blue-500 hover:text-blue-700 p-1 rounded-full transition-colors duration-200"
                            title="Edit Inline"
                          >
                            <PencilIcon className="w-5 h-5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDeleteConfirm(pegawai);
                            }}
                            className="text-red-500 hover:text-red-700 p-1 rounded-full transition-colors duration-200"
                            title="Hapus Pegawai"
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-500">Data pegawai tidak ditemukan.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-4">
          <span className="text-sm text-gray-600">
            Halaman {currentPage} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      <AddEmployeeModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        onAddEmployee={handleAddEmployee} 
        existingPegawai={pegawai}
      />
      <EmployeeDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        employee={selectedEmployee}
        onUpdateEmployee={handleUpdateEmployee}
        existingPegawai={pegawai}
      />
      <DeleteConfirmationModal
        isOpen={isDeleteConfirmOpen}
        onClose={handleCloseDeleteConfirm}
        onConfirm={handleDeleteConfirmed}
        employeeName={employeeToDelete?.nama || ''}
      />
    </div>
  );
};
