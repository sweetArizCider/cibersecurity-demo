'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const requestCode = useCallback(async () => {
    setError('');
    setInfo('');
    setSuccess('');
    setSending(true);
    try {
      const res = await fetch('/api/auth/request-code', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { error?: string; dev?: boolean };
      if (res.ok) {
        setInfo(
          data.dev
            ? 'Código generado en modo dev: revisa la consola del servidor.'
            : 'Código enviado a tu teléfono por la VPN.',
        );
      } else {
        setError(data.error ?? 'No se pudo enviar el código');
      }
    } catch {
      setError('Error de red. Revisa tu conexión...');
    } finally {
      setSending(false);
    }
  }, []);

  useEffect(() => {
    void requestCode();
  }, [requestCode]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (res.ok) {
        setInfo('');
        setSuccess('Código correcto. Entrando...');
        router.push('/dashboard');
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'Código inválido');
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
          <span className="step active" />
          <span className="step active" />
        </div>
        <h1>Verificación en dos pasos</h1>
        <p className="subtitle">Paso 2 de 2 - código enviado a tu teléfono por la VPN</p>

        <label htmlFor="token">Código de 6 dígitos</label>
        <input
          id="token"
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          value={token}
          onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
          required
          autoFocus
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Verificando...' : 'Entrar'}
        </button>

        <button type="button" className="logout" onClick={requestCode} disabled={sending}>
          {sending ? 'Enviando...' : 'Reenviar código'}
        </button>

        {success && <div className="success">{success}</div>}
        {info && <div className="info">{info}</div>}
        {error && <div className="error">{error}</div>}
      </form>
    </main>
  );
}
