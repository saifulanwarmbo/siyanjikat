import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { AdminUser } from '../types';
import { TrashIcon } from './icons';

interface UserManagementProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ showToast }) => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentUserEmail = auth.currentUser?.email;

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      const qs = await getDocs(collection(db, 'admins'));
      const adminData: AdminUser[] = [];
      qs.forEach((doc) => {
        adminData.push({ email: doc.id, role: doc.data().role || 'admin' });
      });
      setAdmins(adminData);
    } catch (error) {
      console.error("Error fetching admins:", error);
      showToast("Gagal mengambil data admin", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setIsSubmitting(true);
    try {
      const email = newEmail.trim().toLowerCase();
      await setDoc(doc(db, 'admins', email), {
        email: email,
        role: 'admin',
        createdAt: new Date().toISOString(),
        addedBy: currentUserEmail
      });
      showToast(`Admin ${email} berhasil ditambahkan`, "success");
      setNewEmail('');
      fetchAdmins();
    } catch (error) {
      console.error("Error adding admin:", error);
      showToast("Gagal menambahkan admin. Pastikan Anda memiliki izin.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    if (email === "saiful.anwarmbo@gmail.com") {
      showToast("Super admin tidak dapat dihapus", "error");
      return;
    }
    
    if (email === currentUserEmail) {
      showToast("Anda tidak dapat menghapus diri sendiri", "error");
      return;
    }

    if (!window.confirm(`Apakah Anda yakin ingin menghapus admin ${email}?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'admins', email));
      showToast(`Admin ${email} berhasil dihapus`, "success");
      fetchAdmins();
    } catch (error) {
      console.error("Error removing admin:", error);
      showToast("Gagal menghapus admin. Pastikan Anda memiliki izin.", "error");
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Memuat data...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden flex flex-col h-full">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
        <div>
          <h2 className="text-2xl font-bold border-b-4 border-primary pb-1 inline-block text-gray-800">
            Manajemen Admin
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            Kelola pengguna yang memiliki akses untuk mengedit, menambah, dan menghapus data aplikasi.
          </p>
        </div>
      </div>

      <div className="p-6 flex-1 overflow-y-auto">
        <div className="mb-8 bg-blue-50 p-6 rounded-lg border border-blue-100">
          <h3 className="text-lg font-semibold text-blue-800 mb-4">Tambah Admin Baru</h3>
          <form onSubmit={handleAddAdmin} className="flex gap-4">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Masukkan alamat email Google..."
              className="flex-1 px-4 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <button
              type="submit"
              disabled={isSubmitting || !newEmail.trim()}
              className="bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-blue-700 transition duration-300 disabled:opacity-50"
            >
              {isSubmitting ? 'Menambahkan...' : 'Tambah Admin'}
            </button>
          </form>
          <p className="text-xs text-blue-600 mt-2">
            Pengguna yang ditambahkan akan memiliki akses penuh untuk memodifikasi data. Email harus berupa akun Google yang dapat digunakan untuk login.
          </p>
        </div>

        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Daftar Admin</h3>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Peran
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="text-sm font-medium text-gray-900">saiful.anwarmbo@gmail.com</div>
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        Super Admin
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    Administrator
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                    <button disabled className="text-gray-300 cursor-not-allowed" title="Super Admin tidak dapat dihapus">
                      <TrashIcon className="w-5 h-5 mx-auto" />
                    </button>
                  </td>
                </tr>
                {admins.filter(a => a.email !== 'saiful.anwarmbo@gmail.com').map((admin) => (
                  <tr key={admin.email} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{admin.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      Administrator
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button 
                        onClick={() => handleRemoveAdmin(admin.email)} 
                        className="text-red-600 hover:text-red-900 transition-colors"
                        title="Hapus Admin"
                      >
                        <TrashIcon className="w-5 h-5 mx-auto" />
                      </button>
                    </td>
                  </tr>
                ))}
                {admins.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-500">
                      Sebentar...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
