
import React, { useState } from 'react';
import { LogoIcon } from './icons';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';

interface LoginProps {
  onLoginSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setIsLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      onLoginSuccess();
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Gagal login dengan Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-xl">
        <div className="flex flex-col items-center">
          <div className="mb-4">
             <LogoIcon className="h-20 w-auto" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">SiYANJIKAT</h1>
          <p className="text-gray-500 text-center">Sistem Layanan Kenaikan Gaji Berkala dan Kepangkatan<br/>Kabupaten Aceh Barat</p>
          <p className="mt-2 text-center text-sm text-gray-600">
            Silakan login dengan akun Google Anda
          </p>
        </div>
        
        <div className="mt-8 space-y-6">
          {error && (
            <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded">
              {error}
            </div>
          )}

          <div>
            <button
              onClick={handleLogin}
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
            >
              {isLoading ? 'Memproses...' : 'Login dengan Google'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};