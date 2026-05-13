
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { EmployeeList } from './components/EmployeeList';
import { DocumentGenerator } from './components/DocumentGenerator';
import { UserManagement } from './components/UserManagement';
import { Login } from './components/Login';
import { View, Pegawai, ToastMessage, SuratKeputusan, KenaikanGajiBerkala } from './types';
import { getPegawaiData, savePegawaiData, getSKData, saveSKData, getKGBData, saveKGBData } from './data/storage';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// --- Toast Component Definition ---
interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

const SuccessIcon = () => (
    <svg className="w-5 h-5 text-green-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 8.207-4 4a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L9 10.586l3.293-3.293a1 1 0 0 1 1.414 1.414Z"/>
    </svg>
);

const ErrorIcon = () => (
    <svg className="w-5 h-5 text-red-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 11.793a1 1 0 1 1-1.414 1.414L10 11.414l-2.293 2.293a1 1 0 0 1-1.414-1.414L8.586 10 6.293 7.707a1 1 0 0 1 1.414-1.414L10 8.586l2.293-2.293a1 1 0 0 1 1.414 1.414L11.414 10l2.293 2.293Z"/>
    </svg>
);

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto close after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const isSuccess = type === 'success';
  const bgColor = isSuccess ? 'bg-green-100' : 'bg-red-100';
  const textColor = isSuccess ? 'text-green-800' : 'text-red-800';
  const Icon = isSuccess ? SuccessIcon : ErrorIcon;

  return (
    <div className="fixed top-5 right-5 z-[100] animate-fade-in-down">
      <div id="toast-simple" className={`flex items-center w-full max-w-xs p-4 space-x-4 rtl:space-x-reverse ${textColor} ${bgColor} rounded-lg shadow-lg`} role="alert">
          <Icon />
          <div className="text-sm font-normal">{message}</div>
          <button type="button" onClick={onClose} className={`ms-auto -mx-1.5 -my-1.5 ${bgColor} ${textColor} rounded-lg focus:ring-2 p-1.5 inline-flex items-center justify-center h-8 w-8`} aria-label="Close">
              <span className="sr-only">Close</span>
              <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                  <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"/>
              </svg>
          </button>
      </div>
    </div>
  );
};


// --- Main App Component ---
const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(() => {
    const savedView = localStorage.getItem('simpeg_current_view');
    return (savedView as View) || View.Dashboard;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('simpeg_auth_state') === 'true';
  });
  const [authChecking, setAuthChecking] = useState(() => {
    return localStorage.getItem('simpeg_auth_state') !== 'true';
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Data States
  const [pegawaiData, setPegawaiData] = useState<Pegawai[]>([]);
  const [skData, setSkData] = useState<SuratKeputusan[]>([]);
  const [kgbData, setKgbData] = useState<KenaikanGajiBerkala[]>([]);
  const [dataLoading, setDataLoading] = useState(() => {
    return localStorage.getItem('simpeg_auth_state') === 'true';
  });
  
  const [isAdminRole, setIsAdminRole] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const checkAdminStatus = async (user: any) => {
    if (user.email === 'saiful.anwarmbo@gmail.com') {
      setIsAdminRole(true);
      return;
    }
    try {
      if (user.email) {
        const adminDoc = await getDoc(doc(db, 'admins', user.email));
        setIsAdminRole(adminDoc.exists());
      } else if (user.uid) {
        const adminDocUid = await getDoc(doc(db, 'admins', user.uid));
        setIsAdminRole(adminDocUid.exists());
      }
    } catch (error) {
      console.error("Error checking admin status:", error);
      setIsAdminRole(false); // Default to false if error, relying on firestore rules to block anyway
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setIsAuthenticated(true);
        localStorage.setItem('simpeg_auth_state', 'true');
        await checkAdminStatus(user);
        loadData();
      } else {
        setIsAuthenticated(false);
        setIsAdminRole(false);
        localStorage.removeItem('simpeg_auth_state');
        setDataLoading(false);
      }
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const loadData = async () => {
    setDataLoading(true);
    try {
      const [pegawai, sk, kgb] = await Promise.all([
        getPegawaiData(),
        getSKData(),
        getKGBData()
      ]);
      setPegawaiData(pegawai);
      setSkData(sk);
      setKgbData(kgb);
    } catch (error) {
      console.error("Error loading data:", error);
      showToast("Gagal memuat data dari database", "error");
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('simpeg_current_view', currentView);
    if (currentView === View.Pegawai) {
      setIsSidebarCollapsed(true);
    } else {
      setIsSidebarCollapsed(false);
    }
  }, [currentView]);

  const handleLoginSuccess = () => {
    // Auth state is handled by onAuthStateChanged
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentView(View.Dashboard);
      localStorage.removeItem('simpeg_auth_state');
      localStorage.removeItem('simpeg_current_view');
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  // Data Handlers
  const handlePegawaiUpdate = async (updatedPegawai: Pegawai[]) => {
    try {
      await savePegawaiData(updatedPegawai);
      setPegawaiData(updatedPegawai);
      showToast("Data pegawai berhasil disimpan", "success");
    } catch (error) {
      showToast("Gagal menyimpan data pegawai", "error");
    }
  };

  const handleSKUpdate = async (updatedSK: SuratKeputusan[]) => {
    try {
      await saveSKData(updatedSK);
      setSkData(updatedSK);
      showToast("Data SK berhasil disimpan", "success");
    } catch (error) {
      showToast("Gagal menyimpan data SK", "error");
    }
  };

  const handleKGBUpdate = async (updatedKGB: KenaikanGajiBerkala[]) => {
    try {
      await saveKGBData(updatedKGB);
      setKgbData(updatedKGB);
      showToast("Data KGB berhasil disimpan", "success");
    } catch (error) {
      showToast("Gagal menyimpan data KGB", "error");
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const renderView = () => {
    if (dataLoading) {
      return <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
    }

    switch (currentView) {
      case View.Dashboard:
        return <Dashboard pegawai={pegawaiData} skData={skData} kgbData={kgbData} />;
      case View.Pegawai:
        return <EmployeeList pegawai={pegawaiData} onUpdate={handlePegawaiUpdate} showToast={showToast} />;
      case View.SK:
        return (
          <DocumentGenerator 
            docType="Surat Keputusan" 
            pegawai={pegawaiData}
            data={skData}
            onUpdate={handleSKUpdate}
            showToast={showToast}
          />
        );
      case View.KGB:
        return (
          <DocumentGenerator 
            docType="Kenaikan Gaji Berkala" 
            pegawai={pegawaiData}
            data={kgbData}
            onUpdate={handleKGBUpdate}
            showToast={showToast}
          />
        );
      case View.Users:
        return <UserManagement showToast={showToast} />;
      default:
        return <Dashboard pegawai={pegawaiData} skData={skData} kgbData={kgbData} />;
    }
  };

  if (authChecking) {
    return <div className="flex justify-center items-center h-screen bg-gray-100"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isAdmin={isAdminRole}
      />
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm p-4 z-10 flex flex-col">
          <h1 className="text-2xl font-bold text-gray-800">SiYANJIKAT</h1>
          <p className="text-sm text-gray-500">Sistem Layanan Kenaikan Gaji Berkala dan Kepangkatan - Kabupaten Aceh Barat</p>
        </header>
        <div className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-4 md:p-6 lg:p-8">
          {renderView()}
        </div>
      </main>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default App;
