
import React, { useState, useRef, ChangeEvent, useEffect } from 'react';
import { Pegawai, SuratKeputusan, KenaikanGajiBerkala } from '../types';
import { PencilIcon, TrashIcon, DocumentIcon, InformationCircleIcon } from './icons';
import { saveTemplate, getTemplate, removeTemplate } from '../data/storage';

declare var XLSX: any;
declare var PizZip: any;
declare var window: any; // For docxtemplater access
declare var saveAs: any;

interface DocumentGeneratorProps {
  docType: 'Surat Keputusan' | 'Kenaikan Gaji Berkala';
  pegawai: Pegawai[];
  data: any[]; // Can be SuratKeputusan[] or KenaikanGajiBerkala[]
  onUpdate: (newData: any[]) => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

// Helper to format date
const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
};

// Helper to format currency
const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);
};

// Helper to convert Base64 to ArrayBuffer
const base64ToArrayBuffer = (base64: string) => {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
};

// --- Sub-component for Form ---
interface DocumentFormProps {
    docType: string;
    initialData: any;
    initialNip: string;
    pegawai: Pegawai[];
    onSave: (data: any, nip: string) => void;
    onCancel: () => void;
}

const DocumentForm: React.FC<DocumentFormProps> = ({ docType, initialData, initialNip, pegawai, onSave, onCancel }) => {
    const [formData, setFormData] = useState<any>(initialData);
    const [selectedNip, setSelectedNip] = useState<string>(initialNip);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData, selectedNip);
    };
    
    const handleCancel = () => {
        onCancel();
    };

    const isSK = docType === 'Surat Keputusan';

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">{formData.id ? 'Edit' : 'Tambah'} {docType}</h3>
                <button type="button" onClick={handleCancel} className="text-gray-400 hover:text-gray-600 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Common Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Nomor Surat</label>
                        <input required type="text" className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                            value={formData.nomor} onChange={e => setFormData({...formData, nomor: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Tanggal Surat</label>
                        <input required type="date" className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                            value={formData.tanggal} onChange={e => setFormData({...formData, tanggal: e.target.value})} />
                    </div>
                </div>

                {/* Employee Link */}
                <div>
                    <label className="block text-sm font-medium text-gray-700">Pilih Pegawai (Cari NIP/Nama)</label>
                    <input 
                        list="pegawai-list"
                        className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                        placeholder="Ketik NIP atau Nama..."
                        value={selectedNip}
                        onChange={(e) => setSelectedNip(e.target.value)}
                        required
                    />
                    <datalist id="pegawai-list">
                        {pegawai.map(p => (
                            <option key={p.id} value={p.nip}>{p.nama} - {p.jabatan}</option>
                        ))}
                    </datalist>
                    {selectedNip && (() => {
                        const p = pegawai.find(px => px.nip === selectedNip);
                        return p ? <p className="text-xs text-green-600 mt-1">Terpilih: {p.nama} ({p.unitKerja})</p> : <p className="text-xs text-red-500 mt-1">Pegawai tidak ditemukan</p>;
                    })()}
                </div>

                {/* Specific Fields */}
                {isSK ? (
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Perihal</label>
                        <textarea required className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary" rows={3}
                            value={(formData as SuratKeputusan).perihal} 
                            onChange={e => setFormData({...formData, perihal: e.target.value})} 
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-700">Gaji Lama</label>
                            <input required type="number" className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                                value={(formData as KenaikanGajiBerkala).gajiLama} 
                                onChange={e => setFormData({...formData, gajiLama: parseInt(e.target.value) || 0})} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Gaji Baru</label>
                            <input required type="number" className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                                value={(formData as KenaikanGajiBerkala).gajiBaru} 
                                onChange={e => setFormData({...formData, gajiBaru: parseInt(e.target.value) || 0})} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">TMT Berlaku</label>
                            <input required type="date" className="mt-1 w-full border rounded px-3 py-2 focus:ring-primary"
                                value={(formData as KenaikanGajiBerkala).berlakuMulai} 
                                onChange={e => setFormData({...formData, berlakuMulai: e.target.value})} />
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-4 border-t">
                    <button type="button" onClick={handleCancel} className="px-4 py-2 text-gray-600 bg-gray-200 rounded hover:bg-gray-300">Batal</button>
                    <button type="submit" className="px-4 py-2 text-white bg-primary rounded hover:bg-primary-hover">Simpan Dokumen</button>
                </div>
            </form>
        </div>
    );
};


export const DocumentGenerator: React.FC<DocumentGeneratorProps> = ({ docType, pegawai, data, onUpdate, showToast }) => {
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'preview'>('list');
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const templateInputRef = useRef<HTMLInputElement>(null);
  
  // Template State
  const [customTemplate, setCustomTemplate] = useState<string | null>(null);
  const [showTemplateSettings, setShowTemplateSettings] = useState(false);

  // Load template on mount
  useEffect(() => {
      const type = docType === 'Surat Keputusan' ? 'SK' : 'KGB';
      getTemplate(type).then(savedTemplate => {
          setCustomTemplate(savedTemplate);
      });
  }, [docType]);

  // Form State
  const emptySK: SuratKeputusan = { id: '', pegawaiId: '', nomor: '', tanggal: new Date().toISOString().split('T')[0], perihal: '' };
  const emptyKGB: KenaikanGajiBerkala = { id: '', pegawaiId: '', nomor: '', tanggal: new Date().toISOString().split('T')[0], gajiLama: 0, gajiBaru: 0, berlakuMulai: '' };
  
  const [formData, setFormData] = useState<any>(docType === 'Surat Keputusan' ? emptySK : emptyKGB);
  const [selectedNip, setSelectedNip] = useState<string>('');

  // Confirmation Modal State
  const [confirmAction, setConfirmAction] = useState<{ isOpen: boolean; message: string; onConfirm: () => void } | null>(null);

  // --- handlers ---

  const handleCreateNew = () => {
    setFormData(docType === 'Surat Keputusan' ? { ...emptySK, id: Date.now().toString() } : { ...emptyKGB, id: Date.now().toString() });
    setSelectedNip('');
    setViewMode('form');
  };

  const handleEdit = (item: any) => {
    setFormData({ ...item });
    const relatedPegawai = pegawai.find(p => p.id === item.pegawaiId);
    setSelectedNip(relatedPegawai ? relatedPegawai.nip : '');
    setViewMode('form');
  };

  const handleDelete = (id: string) => {
    setConfirmAction({
      isOpen: true,
      message: 'Apakah Anda yakin ingin menghapus dokumen ini?',
      onConfirm: () => {
        onUpdate(data.filter(d => d.id !== id));
        showToast('Dokumen berhasil dihapus.', 'success');
        setConfirmAction(null);
      }
    });
  };

  const handleSave = (savedFormData: any, savedNip: string) => {
    const linkedPegawai = pegawai.find(p => p.nip === savedNip);
    if (!linkedPegawai) {
        showToast('Pegawai dengan NIP tersebut tidak ditemukan.', 'error');
        return;
    }

    const newData = { ...savedFormData, pegawaiId: linkedPegawai.id };
    
    // Update or Add
    const existingIndex = data.findIndex(d => d.id === newData.id);
    let updatedList;
    if (existingIndex >= 0) {
        updatedList = [...data];
        updatedList[existingIndex] = newData;
    } else {
        updatedList = [...data, newData];
    }
    
    onUpdate(updatedList);
    showToast('Dokumen berhasil disimpan.', 'success');
    setViewMode('list');
  };

  const handlePreview = (item: any) => {
    setSelectedItem(item);
    setViewMode('preview');
  };

  // --- Template Logic ---

  const handleTemplateUpload = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
             const base64 = (e.target?.result as string).split(',')[1];
             const type = docType === 'Surat Keputusan' ? 'SK' : 'KGB';
             await saveTemplate(type, base64);
             setCustomTemplate(base64);
             showToast('Template berhasil disimpan.', 'success');
          } catch (error) {
              console.error(error);
              showToast('Gagal menyimpan template.', 'error');
          }
      };
      reader.readAsDataURL(file);
      if (templateInputRef.current) templateInputRef.current.value = '';
  };

  const handleRemoveTemplate = () => {
      setConfirmAction({
          isOpen: true,
          message: 'Apakah Anda yakin ingin menghapus template kustom dan kembali ke format default?',
          onConfirm: async () => {
              try {
                  const type = docType === 'Surat Keputusan' ? 'SK' : 'KGB';
                  await removeTemplate(type);
                  setCustomTemplate(null);
                  showToast('Template kustom dihapus.', 'success');
                  setConfirmAction(null);
              } catch (error) {
                  showToast('Gagal menghapus template.', 'error');
                  setConfirmAction(null);
              }
          }
      });
  };

  const generateWordDocument = (item: any) => {
      if (!customTemplate) return;

      const emp = pegawai.find(p => p.id === item.pegawaiId);
      if (!emp) {
          showToast('Data pegawai tidak ditemukan.', 'error');
          return;
      }

      try {
          const zip = new PizZip(base64ToArrayBuffer(customTemplate));
          const doc = new window.docxtemplater(zip, {
              paragraphLoop: true,
              linebreaks: true,
          });

          // Prepare data map
          const dataMap = {
              nomor: item.nomor,
              tanggal: formatDate(item.tanggal),
              nama: emp.nama,
              nip: emp.nip,
              pangkat: emp.pangkatGolongan,
              jabatan: emp.jabatan,
              unitKerja: emp.unitKerja,
              // Specifics
              ...(docType === 'Surat Keputusan' ? {
                  perihal: (item as SuratKeputusan).perihal
              } : {
                  gajiLama: formatRupiah((item as KenaikanGajiBerkala).gajiLama),
                  gajiBaru: formatRupiah((item as KenaikanGajiBerkala).gajiBaru),
                  tmt: formatDate((item as KenaikanGajiBerkala).berlakuMulai)
              })
          };

          doc.render(dataMap);

          const out = doc.getZip().generate({
              type: 'blob',
              mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          });

          const filename = `${docType.replace(/\s/g, '_')}_${emp.nama.replace(/\s/g, '_')}.docx`;
          saveAs(out, filename);
          showToast('Dokumen Word berhasil diunduh.', 'success');

      } catch (error) {
          console.error("Error generating document:", error);
          showToast('Gagal membuat dokumen. Pastikan format template valid.', 'error');
      }
  };


  // --- Import / Export Data Logic ---

  const handleDownloadTemplateData = () => {
    let headers, example;
    if (docType === 'Surat Keputusan') {
        headers = ['Nomor Surat', 'Tanggal (YYYY-MM-DD)', 'NIP Pegawai', 'Perihal'];
        example = ['800/01/SK/2024', '2024-01-01', '198503152010011001', 'Kenaikan Pangkat'];
    } else {
        headers = ['Nomor Surat', 'Tanggal (YYYY-MM-DD)', 'NIP Pegawai', 'Gaji Lama', 'Gaji Baru', 'TMT (YYYY-MM-DD)'];
        example = ['900/01/KGB/2024', '2024-01-01', '198503152010011001', 4000000, 4200000, '2024-02-01'];
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, example]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Data');
    XLSX.writeFile(wb, `Template_Data_${docType.replace(/\s/g, '_')}.xlsx`);
  };

  const handleFileUploadData = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const binaryData = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(binaryData, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const importedItems: any[] = [];
        // Start from index 1 to skip header
        for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.length === 0) continue;

            const nip = String(row[2] || '').trim();
            const linkedPegawai = pegawai.find(p => p.nip === nip);
            
            if (!linkedPegawai) continue;

            if (docType === 'Surat Keputusan') {
                importedItems.push({
                    id: `imp-${Date.now()}-${i}`,
                    pegawaiId: linkedPegawai.id,
                    nomor: String(row[0] || ''),
                    tanggal: String(row[1] || ''),
                    perihal: String(row[3] || ''),
                });
            } else {
                importedItems.push({
                    id: `imp-${Date.now()}-${i}`,
                    pegawaiId: linkedPegawai.id,
                    nomor: String(row[0] || ''),
                    tanggal: String(row[1] || ''),
                    gajiLama: Number(row[3] || 0),
                    gajiBaru: Number(row[4] || 0),
                    berlakuMulai: String(row[5] || ''),
                });
            }
        }

        if (importedItems.length > 0) {
            onUpdate([...data, ...importedItems]);
            showToast(`${importedItems.length} dokumen berhasil diimpor.`, 'success');
        } else {
            showToast('Tidak ada data valid (NIP harus sesuai data pegawai) yang diimpor.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Gagal memproses file.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    if(fileInputRef.current) fileInputRef.current.value = '';
  };


  // --- Render Views ---

  const renderPreview = () => {
    if (!selectedItem) return null;
    
    const emp = pegawai.find(p => p.id === selectedItem.pegawaiId);
    if (!emp) return <div>Data pegawai tidak ditemukan (mungkin telah dihapus).</div>;

    // Logic: If Custom Template exists, show Download button prominently.
    // If not, show Default HTML preview.

    if (customTemplate) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded-lg border border-gray-200 min-h-[400px]">
                 <DocumentIcon className="w-20 h-20 text-primary mb-4" />
                 <h3 className="text-xl font-bold text-gray-800 mb-2">Menggunakan Template Kustom (Word)</h3>
                 <p className="text-gray-600 text-center max-w-md mb-8">
                    Anda telah mengatur template kustom untuk dokumen ini. Pratinjau web tidak tersedia untuk template Word. 
                    Silakan unduh dokumen untuk melihat hasilnya.
                 </p>
                 <div className="flex gap-4">
                    <button onClick={() => setViewMode('list')} className="bg-gray-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-600 transition">
                        Kembali
                    </button>
                    <button 
                        onClick={() => generateWordDocument(selectedItem)} 
                        className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition flex items-center"
                    >
                        <DocumentIcon className="w-5 h-5 mr-2" />
                        Unduh Dokumen Word (.docx)
                    </button>
                 </div>
            </div>
        );
    }

    // DEFAULT HTML PREVIEW
    if (docType === 'Surat Keputusan') {
        const item = selectedItem as SuratKeputusan;
        return (
            <div className="animate-fade-in">
            <div className="border border-gray-300 p-8 bg-white rounded-lg shadow-lg font-serif max-w-[21cm] mx-auto min-h-[29.7cm] relative">
              <div className="text-center mb-8">
                <h3 className="text-xl font-bold">PEMERINTAH KABUPATEN ACEH BARAT</h3>
                <h4 className="text-lg font-semibold">BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA</h4>
                <hr className="my-4 border-t-2 border-gray-800" />
              </div>
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold underline">SURAT KEPUTUSAN</h2>
                <p className="text-md">Nomor: {item.nomor}</p>
              </div>
              <div className="text-left space-y-4 text-gray-800 text-justify">
                <p><strong>TENTANG: {item.perihal.toUpperCase()}</strong></p>
                <div className="my-4">
                  <p>Memutuskan dan menetapkan kepada Pegawai Negeri Sipil tersebut di bawah ini:</p>
                  <div className="pl-4 mt-2 space-y-1">
                    <p><span className="inline-block w-32">Nama</span>: <strong>{emp.nama}</strong></p>
                    <p><span className="inline-block w-32">NIP</span>: {emp.nip}</p>
                    <p><span className="inline-block w-32">Pangkat/Gol.</span>: {emp.pangkatGolongan}</p>
                    <p><span className="inline-block w-32">Jabatan</span>: {emp.jabatan}</p>
                    <p><span className="inline-block w-32">Unit Kerja</span>: {emp.unitKerja}</p>
                  </div>
                </div>
                <p>Keputusan ini berlaku sejak tanggal <strong>{formatDate(item.tanggal)}</strong>.</p>
                <p>Apabila di kemudian hari terdapat kekeliruan dalam keputusan ini, akan diadakan perbaikan sebagaimana mestinya.</p>
              </div>
              <div className="mt-16 flex justify-end">
                <div className="text-center w-64">
                  <p>Ditetapkan di Meulaboh</p>
                  <p>Pada tanggal: {formatDate(item.tanggal)}</p>
                  <p className="font-semibold mt-4">KEPALA BKPSDM,</p>
                  <div className="h-20"></div>
                  <p className="font-bold underline">NAMA PEJABAT</p>
                  <p>NIP. 19700101 200003 1 001</p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center space-x-4 no-print">
               <button onClick={() => setViewMode('list')} className="bg-gray-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-600 transition duration-300">
                Kembali
              </button>
              <button onClick={() => window.print()} className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition duration-300">
                Cetak (PDF Browser)
              </button>
            </div>
          </div>
        );
    } else {
        const item = selectedItem as KenaikanGajiBerkala;
        return (
            <div className="animate-fade-in">
            <div className="border border-gray-300 p-8 bg-white rounded-lg shadow-lg font-serif max-w-[21cm] mx-auto min-h-[29.7cm]">
              <div className="text-center mb-8">
                <h3 className="text-xl font-bold">PEMERINTAH KABUPATEN ACEH BARAT</h3>
                <h4 className="text-lg font-semibold">BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA</h4>
                <hr className="my-4 border-t-2 border-gray-800" />
              </div>
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold underline">PEMBERITAHUAN KENAIKAN GAJI BERKALA</h2>
                <p className="text-md">Nomor: {item.nomor}</p>
              </div>
              <div className="text-left space-y-4 text-gray-800 text-justify">
                <p>Berdasarkan peraturan perundang-undangan yang berlaku, dengan ini diberitahukan bahwa Pegawai Negeri Sipil:</p>
                <div className="pl-4 my-4 space-y-1">
                  <p><span className="inline-block w-48">Nama</span>: <strong>{emp.nama}</strong></p>
                  <p><span className="inline-block w-48">NIP</span>: {emp.nip}</p>
                  <p><span className="inline-block w-48">Pangkat/Gol. Ruang</span>: {emp.pangkatGolongan}</p>
                  <p><span className="inline-block w-48">Jabatan</span>: {emp.jabatan}</p>
                  <p><span className="inline-block w-48">Unit Kerja</span>: {emp.unitKerja}</p>
                </div>
                <p>Diberikan Kenaikan Gaji Berkala dengan rincian:</p>
                 <div className="my-4">
                    <table className="w-full text-sm border-collapse border border-gray-400">
                        <thead className="bg-gray-50 font-semibold">
                            <tr>
                                <th className="border border-gray-300 p-2 text-left">Gaji Lama</th>
                                <th className="border border-gray-300 p-2 text-left">Gaji Baru</th>
                                <th className="border border-gray-300 p-2 text-left">Mulai Berlaku</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-gray-300 p-2">{formatRupiah(item.gajiLama)}</td>
                                <td className="border border-gray-300 p-2 font-bold">{formatRupiah(item.gajiBaru)}</td>
                                <td className="border border-gray-300 p-2">{formatDate(item.berlakuMulai)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
              </div>
              <div className="mt-12 flex justify-end">
                <div className="text-center w-64">
                  <p>Ditetapkan di Meulaboh</p>
                  <p>Pada tanggal: {formatDate(item.tanggal)}</p>
                  <p className="font-semibold mt-4">KEPALA BKPSDM,</p>
                  <div className="h-20"></div>
                  <p className="font-bold underline">NAMA PEJABAT</p>
                  <p>NIP. 19700101 200003 1 001</p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center space-x-4 no-print">
               <button onClick={() => setViewMode('list')} className="bg-gray-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-600 transition duration-300">
                Kembali
              </button>
              <button onClick={() => window.print()} className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition duration-300">
                Cetak (PDF Browser)
              </button>
            </div>
          </div>
        );
    }
  };

  const renderList = () => {
    return (
        <div className="space-y-6 animate-fade-in">
             {/* Toolbar */}
             <div className="flex flex-col gap-4 bg-white p-4 rounded-lg shadow-sm">
                {/* Top Row Actions */}
                <div className="flex flex-wrap justify-between items-center gap-2">
                    <div className="flex gap-2">
                        <button onClick={handleCreateNew} className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover text-sm font-medium shadow-sm">
                            + Tambah Manual
                        </button>
                         <button 
                            onClick={() => setShowTemplateSettings(!showTemplateSettings)} 
                            className={`px-4 py-2 rounded-lg text-sm font-medium shadow-sm flex items-center gap-2 transition-colors ${showTemplateSettings ? 'bg-gray-200 text-gray-800' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'}`}
                        >
                            <DocumentIcon className="w-4 h-4" />
                            {showTemplateSettings ? 'Tutup Pengaturan Template' : 'Atur Template Dokumen'}
                        </button>
                    </div>
                    
                    <div className="flex gap-2 items-center">
                        <span className="text-sm text-gray-500 hidden md:inline">Data:</span>
                        <button onClick={handleDownloadTemplateData} className="bg-gray-500 text-white px-3 py-2 rounded-lg hover:bg-gray-600 text-xs font-medium shadow-sm">
                            Unduh Format Data
                        </button>
                        <input 
                            type="file" 
                            accept=".xlsx, .xls" 
                            ref={fileInputRef} 
                            className="hidden"
                            onChange={handleFileUploadData}
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()} 
                            className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 text-xs font-medium shadow-sm"
                        >
                            Impor Data Excel
                        </button>
                    </div>
                </div>

                {/* Template Settings Panel */}
                {showTemplateSettings && (
                    <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg animate-fade-in-down">
                        <h4 className="font-bold text-gray-800 mb-3">Pengaturan Format Template (Word .docx)</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <p className="text-sm text-gray-600 mb-2">
                                    Status Template: 
                                    {customTemplate ? (
                                        <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-full">Kustom (Word) Aktif</span>
                                    ) : (
                                        <span className="ml-2 px-2 py-1 bg-gray-200 text-gray-700 text-xs font-bold rounded-full">Default (HTML)</span>
                                    )}
                                </p>
                                
                                <div className="flex gap-2 mt-3">
                                    <input 
                                        type="file" 
                                        accept=".docx"
                                        ref={templateInputRef}
                                        className="hidden"
                                        onChange={handleTemplateUpload}
                                    />
                                    <button 
                                        onClick={() => templateInputRef.current?.click()}
                                        className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 text-sm"
                                    >
                                        {customTemplate ? 'Ganti Template Word' : 'Upload Template Word'}
                                    </button>
                                    {customTemplate && (
                                        <button 
                                            onClick={handleRemoveTemplate}
                                            className="bg-red-500 text-white px-3 py-2 rounded-lg hover:bg-red-600 text-sm"
                                        >
                                            Hapus / Reset ke Default
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="bg-white p-3 rounded border border-gray-200 text-sm">
                                <div className="flex items-center gap-2 mb-2 text-indigo-600 font-semibold">
                                    <InformationCircleIcon className="w-4 h-4"/>
                                    Panduan Tag Template Word
                                </div>
                                <p className="text-gray-500 text-xs mb-2">
                                    Buat file .docx di Microsoft Word, lalu gunakan tag berikut agar data terisi otomatis:
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-xs text-gray-700 font-mono bg-gray-50 p-2 rounded">
                                    <span>{`{nomor}`}</span>
                                    <span>{`{tanggal}`}</span>
                                    <span>{`{nama}`}</span>
                                    <span>{`{nip}`}</span>
                                    <span>{`{pangkat}`}</span>
                                    <span>{`{jabatan}`}</span>
                                    <span>{`{unitKerja}`}</span>
                                    {docType === 'Surat Keputusan' ? (
                                        <span>{`{perihal}`}</span>
                                    ) : (
                                        <>
                                            <span>{`{gajiLama}`}</span>
                                            <span>{`{gajiBaru}`}</span>
                                            <span>{`{tmt}`}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
             </div>

             {/* Table */}
             <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nomor / Tanggal</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pegawai</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detail</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {data.length === 0 ? (
                            <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">Belum ada dokumen. Silakan tambah atau impor.</td></tr>
                        ) : (
                            data.map((item) => {
                                const p = pegawai.find(px => px.id === item.pegawaiId);
                                return (
                                    <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{item.nomor}</div>
                                            <div className="text-sm text-gray-500">{formatDate(item.tanggal)}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {p ? (
                                                <>
                                                    <div className="text-sm font-medium text-gray-900">{p.nama}</div>
                                                    <div className="text-sm text-gray-500">{p.nip}</div>
                                                </>
                                            ) : (
                                                <span className="text-red-500 text-xs italic">Pegawai dihapus</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {docType === 'Surat Keputusan' ? (
                                                <span className="truncate block max-w-xs">{(item as SuratKeputusan).perihal}</span>
                                            ) : (
                                                <span>
                                                    Baru: {formatRupiah((item as KenaikanGajiBerkala).gajiBaru)} <br/>
                                                    TMT: {formatDate((item as KenaikanGajiBerkala).berlakuMulai)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => handlePreview(item)} className="text-blue-600 hover:text-blue-900" title={customTemplate ? "Unduh Word" : "Lihat Preview"}>
                                                    <DocumentIcon className="w-5 h-5" />
                                                </button>
                                                <button onClick={() => handleEdit(item)} className="text-indigo-600 hover:text-indigo-900" title="Edit Data">
                                                    <PencilIcon className="w-5 h-5" />
                                                </button>
                                                <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-900" title="Hapus">
                                                    <TrashIcon className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
             </div>
        </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Manajemen {docType}</h2>
        {viewMode !== 'list' && (
            <button onClick={() => setViewMode('list')} className="text-gray-600 hover:text-gray-900 font-medium">
                &larr; Kembali ke Daftar
            </button>
        )}
      </div>
      
      {/* Always render list so modal overlays it, except in preview mode where we might want it full screen or replace it (let's keep preview logic same, but renderList if not preview) */}
      {viewMode !== 'preview' && renderList()}
      
      {viewMode === 'form' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4 transition-opacity duration-300" onClick={() => setViewMode('list')}>
             <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto transform transition-transform duration-300 scale-100" onClick={e => e.stopPropagation()}>
                <DocumentForm 
                    docType={docType}
                    initialData={formData}
                    initialNip={selectedNip}
                    pegawai={pegawai}
                    onSave={handleSave}
                    onCancel={() => setViewMode('list')}
                />
            </div>
        </div>
      )}
      {viewMode === 'preview' && renderPreview()}

      {/* Confirmation Modal */}
      {confirmAction?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Konfirmasi</h3>
            <p className="text-gray-600 mb-6">{confirmAction.message}</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Batal
              </button>
              <button
                onClick={confirmAction.onConfirm}
                className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
