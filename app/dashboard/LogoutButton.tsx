'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) {
        setError('No se pudo cerrar sesión. Intenta de nuevo.');
        setLoading(false);
        return;
      }
      router.replace('/login');
      router.refresh();
    } catch {
      setError('No se pudo cerrar sesión. Intenta de nuevo.');
      setLoading(false);
    }
  }

  return (
    <div className="logout-wrap">
      <button className="logout" onClick={logout} disabled={loading}>
        {loading ? 'Saliendo...' : 'Cerrar sesión'}
      </button>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
