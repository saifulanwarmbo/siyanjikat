
import React from 'react';
import { View } from '../types';
import { DashboardIcon, UsersIcon, DocumentIcon, TrendingUpIcon, LogoutIcon, ChevronDoubleLeftIcon, ChevronDoubleRightIcon, LogoIcon, ShieldCheckIcon } from './icons';

interface SidebarProps {
  currentView: View;
  setCurrentView: (view: View) => void;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggle: () => void;
}

const NavLink: React.FC<{
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  onClick: () => void;
}> = ({ icon, label, isActive, isCollapsed, onClick }) => {
  return (
    <button
      onClick={onClick}
      title={isCollapsed ? label : ''}
      className={`flex items-center w-full py-3 text-sm transition-colors duration-200 ease-in-out rounded-lg ${
        isActive
          ? 'bg-primary text-white font-semibold shadow-lg'
          : 'text-gray-300 hover:bg-primary-hover hover:text-white font-medium'
      } ${isCollapsed ? 'justify-center' : 'px-4'}`}
    >
      {icon}
      {!isCollapsed && <span className="ml-4 whitespace-nowrap">{label}</span>}
    </button>
  );
};

export const Sidebar: React.FC<SidebarProps & { isAdmin: boolean }> = ({ currentView, setCurrentView, onLogout, isCollapsed, onToggle, isAdmin }) => {
  return (
    <aside className={`flex flex-col bg-gray-800 text-white h-full shadow-lg transition-all duration-300 ease-in-out ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-center h-20 border-b border-gray-700 flex-shrink-0">
          <LogoIcon className="h-12 w-auto" />
          {!isCollapsed && <span className="ml-3 font-bold text-xl whitespace-nowrap">SiYANJIKAT</span>}
        </div>
        <nav className="flex-1 px-2 py-4 space-y-2 overflow-y-auto">
          <NavLink
            icon={<DashboardIcon className="w-5 h-5" />}
            label="Dashboard"
            isActive={currentView === View.Dashboard}
            isCollapsed={isCollapsed}
            onClick={() => setCurrentView(View.Dashboard)}
          />
          <NavLink
            icon={<UsersIcon className="w-5 h-5" />}
            label="Data Pegawai"
            isActive={currentView === View.Pegawai}
            isCollapsed={isCollapsed}
            onClick={() => setCurrentView(View.Pegawai)}
          />
          <NavLink
            icon={<DocumentIcon className="w-5 h-5" />}
            label="Surat Keputusan"
            isActive={currentView === View.SK}
            isCollapsed={isCollapsed}
            onClick={() => setCurrentView(View.SK)}
          />
          <NavLink
            icon={<TrendingUpIcon className="w-5 h-5" />}
            label="Kenaikan Gaji"
            isActive={currentView === View.KGB}
            isCollapsed={isCollapsed}
            onClick={() => setCurrentView(View.KGB)}
          />
          {isAdmin && (
            <NavLink
              icon={<ShieldCheckIcon className="w-5 h-5" />}
              label="Manajemen Admin"
              isActive={currentView === View.Users}
              isCollapsed={isCollapsed}
              onClick={() => setCurrentView(View.Users)}
            />
          )}
        </nav>
      </div>

      <div className="flex-shrink-0">
        <div className={`p-4 border-t border-gray-700 ${isCollapsed ? 'hidden' : 'block'}`}>
           <button
              onClick={onLogout}
              className="flex items-center w-full px-2 py-3 text-sm font-medium transition-colors duration-200 ease-in-out text-gray-200 hover:bg-red-600 hover:text-white rounded-md mb-2"
            >
              <LogoutIcon className="w-5 h-5" />
              <span className="ml-4">Logout</span>
            </button>
            <p className="text-xs text-gray-400 text-center">&copy; 2026 BKPSDM Kab. Aceh Barat</p>
        </div>
        <div className="p-2 border-t border-gray-700">
            <button
                onClick={onToggle}
                className="w-full flex justify-center items-center p-2 text-gray-400 rounded-md hover:bg-gray-700 hover:text-white"
                aria-label={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            >
                {isCollapsed ? <ChevronDoubleRightIcon className="w-5 h-5"/> : <ChevronDoubleLeftIcon className="w-5 h-5" />}
            </button>
        </div>
      </div>
    </aside>
  );
};