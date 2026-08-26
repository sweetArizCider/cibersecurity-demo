import { redirect } from 'next/navigation';
import { getSession } from '@/src/lib/session';
import LogoutButton from './LogoutButton';

export default async function DashboardPage() {
  const session = await getSession();

  // Defense in depth: middleware already guards this route.
  if (!session.fullyAuthenticated) {
    redirect('/login');
  }

  return (
    <main className="wrap">
      <div className="card dashboard">
        <span className="badge">Acceso concedido</span>
        <h1>Hola, {session.username} 👋</h1>
        <p className="subtitle">Superaste las tres capas de seguridad:</p>
        <ul>
          <li>Capa 1 — Estás dentro de la VPN de Tailscale.</li>
          <li>Capa 2 — Usuario y contraseña correctos.</li>
          <li>Capa 3 — Código TOTP válido del autenticador.</li>
        </ul>
        <LogoutButton />
      </div>
    </main>
  );
}
