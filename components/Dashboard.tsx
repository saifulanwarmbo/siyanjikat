
import React from 'react';
import { UsersIcon, DocumentIcon, TrendingUpIcon, BuildingIcon, InformationCircleIcon } from './icons';
import { Pegawai, SuratKeputusan, KenaikanGajiBerkala } from '../types';

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; color: string }> = ({ icon, title, value, color }) => (
    <div className="bg-white p-6 rounded-lg shadow-md flex items-center transition-transform transform hover:scale-105">
        <div className={`p-3 rounded-full ${color}`}>
            {icon}
        </div>
        <div className="ml-4">
            <p className="text-sm text-gray-500 font-medium">{title}</p>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
        </div>
    </div>
);

export const Dashboard: React.FC<{ pegawai: Pegawai[], skData: SuratKeputusan[], kgbData: KenaikanGajiBerkala[] }> = ({ pegawai, skData, kgbData }) => {
  const upcomingKGB = pegawai.filter(p => new Date(p.tanggalKGBBerikutnya) > new Date()).sort((a,b) => new Date(a.tanggalKGBBerikutnya).getTime() - new Date(b.tanggalKGBBerikutnya).getTime()).slice(0, 5);
  const totalUnitKerja = new Set(pegawai.map(p => p.unitKerja)).size;
  const totalDocuments = skData.length + kgbData.length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
        <p className="mt-1 text-gray-600">Selamat datang! Berikut ringkasan data kepegawaian terkini.</p>
      </div>

      {totalDocuments === 0 && (
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 shadow-sm rounded-r-lg animate-fade-in-down">
            <div className="flex">
                <div className="flex-shrink-0">
                    <InformationCircleIcon className="h-5 w-5 text-blue-500" />
                </div>
                <div className="ml-3">
                    <p className="text-sm text-blue-700">
                        Belum ada dokumen Surat Keputusan (SK) atau Kenaikan Gaji Berkala (KGB) yang diterbitkan dalam sistem.
                        Silakan akses menu terkait untuk memproses dokumen baru.
                    </p>
                </div>
            </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<UsersIcon className="w-6 h-6 text-blue-500" />} title="Total Pegawai" value={pegawai.length} color="bg-blue-100" />
        <StatCard icon={<DocumentIcon className="w-6 h-6 text-green-500" />} title="Total Surat Keputusan" value={skData.length} color="bg-green-100" />
        <StatCard icon={<TrendingUpIcon className="w-6 h-6 text-yellow-500" />} title="Total KGB Terbit" value={kgbData.length} color="bg-yellow-100" />
        <StatCard icon={<BuildingIcon className="w-6 h-6 text-indigo-500" />} title="Unit Kerja" value={totalUnitKerja} color="bg-indigo-100" />
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Jadwal Kenaikan Gaji Berkala (KGB) Mendatang</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b-2 border-gray-200">
              <tr>
                <th className="p-3 text-sm font-semibold tracking-wide">Nama Pegawai</th>
                <th className="p-3 text-sm font-semibold tracking-wide">NIP</th>
                <th className="p-3 text-sm font-semibold tracking-wide">Unit Kerja</th>
                <th className="p-3 text-sm font-semibold tracking-wide">Tanggal KGB Berikutnya</th>
              </tr>
            </thead>
            <tbody>
              {upcomingKGB.length > 0 ? (
                upcomingKGB.map((pegawai, index) => (
                  <tr key={pegawai.id} className={`border-b border-gray-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-gray-100`}>
                    <td className="p-3 text-sm text-gray-700 font-medium">{pegawai.nama}</td>
                    <td className="p-3 text-sm text-gray-700">{pegawai.nip}</td>
                    <td className="p-3 text-sm text-gray-700">{pegawai.unitKerja}</td>
                    <td className="p-3 text-sm text-gray-700">
                      <span className="px-2 py-1 text-xs font-semibold text-accent bg-orange-100 rounded-full">
                        {new Date(pegawai.tanggalKGBBerikutnya).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">Tidak ada jadwal KGB mendatang.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
