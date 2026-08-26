import { redirect } from 'next/navigation';
import { getSession } from '@/src/lib/session';
import LogoutButton from './LogoutButton';

interface MockUser {
  id: number;
  name: string;
  email: string;
  role: 'Admin' | 'Editor' | 'Viewer';
  status: 'active' | 'inactive';
  lastActive: string;
}

const mockUsers: MockUser[] = [
  {
    id: 1,
    name: 'Ana Torres',
    email: 'ana.torres@example.com',
    role: 'Admin',
    status: 'active',
    lastActive: 'Hace 5 min',
  },
  {
    id: 2,
    name: 'Luis Fernández',
    email: 'luis.fernandez@example.com',
    role: 'Editor',
    status: 'active',
    lastActive: 'Hace 1 h',
  },
  {
    id: 3,
    name: 'María Gómez',
    email: 'maria.gomez@example.com',
    role: 'Viewer',
    status: 'inactive',
    lastActive: 'Hace 3 días',
  },
  {
    id: 4,
    name: 'Carlos Ruiz',
    email: 'carlos.ruiz@example.com',
    role: 'Editor',
    status: 'active',
    lastActive: 'Hace 20 min',
  },
  {
    id: 5,
    name: 'Sofía Méndez',
    email: 'sofia.mendez@example.com',
    role: 'Viewer',
    status: 'inactive',
    lastActive: 'Hace 2 semanas',
  },
];

export default async function DashboardPage() {
  const session = await getSession();

  // Defense in depth: middleware already guards this route.
  if (!session.fullyAuthenticated) {
    redirect('/login');
  }

  const active = mockUsers.filter((u) => u.status === 'active').length;
  const inactive = mockUsers.length - active;

  return (
    <main className="wrap">
      <div className="card dashboard">
        <div className="dash-head">
          <div>
            <span className="badge">Acceso concedido</span>
            <h1>Hola, {session.username}</h1>
            <p className="subtitle">
              Superaste la VPN de Tailscale, contraseña y código enviado por la VPN.
            </p>
          </div>
          <LogoutButton />
        </div>

        <div className="stats">
          <div className="stat">
            <span className="stat-num">{mockUsers.length}</span>
            <span className="stat-lbl">Usuarios</span>
          </div>
          <div className="stat">
            <span className="stat-num">{active}</span>
            <span className="stat-lbl">Activos</span>
          </div>
          <div className="stat">
            <span className="stat-num">{inactive}</span>
            <span className="stat-lbl">Inactivos</span>
          </div>
        </div>

        <h2 className="section-title">Usuarios</h2>

        <div className="table-wrap">
          <table className="users">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Actividad</th>
              </tr>
            </thead>
            <tbody>
              {mockUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="u-name">{u.name}</span>
                    <span className="u-email">{u.email}</span>
                  </td>
                  <td>
                    <span className="role">{u.role}</span>
                  </td>
                  <td>
                    <span className={`pill ${u.status === 'active' ? 'active' : 'inactive'}`}>
                      {u.status === 'active' ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <span className="u-last">{u.lastActive}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
