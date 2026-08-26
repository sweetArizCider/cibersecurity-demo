'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        setSuccess('Contraseña correcta. Redirigiendo...');
        router.push('/verify');
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'No se pudo iniciar sesión');
      }
    } catch {
      setError('Error de red. Revisa tu conexión...');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="wrap">
      <form className="card" onSubmit={onSubmit}>
        <div className="steps">
          <span className="step active" />
          <span className="step" />
          <span className="step" />
        </div>
        <h1>Iniciar sesión</h1>
        <p className="subtitle">Paso 1 de 2 - usuario y contraseña</p>

        <label htmlFor="username">Usuario</label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Verificando...' : 'Continuar'}
        </button>

        {success && <div className="success">{success}</div>}
        {error && <div className="error">{error}</div>}
      </form>
    </main>
  );
}
