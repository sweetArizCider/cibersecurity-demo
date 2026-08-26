import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cibersecurity Demo',
  description: 'Login de 3 capas: VPN (Tailscale) + contraseña + TOTP',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
