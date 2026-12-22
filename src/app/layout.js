import { Toaster } from 'sonner';
import './globals.css';

export const metadata = {
  title: 'YouTube House — 3D Commenter City',
  description: 'A Dreamer City-inspired 3D low-poly city powered by Next.js where every YouTube comment levels up a house (Levels 1-5).',
  manifest: '/manifest.webmanifest',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#ff4e3a',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="icon"
          type="image/svg+xml"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff4e3a'/%3E%3Cpath d='M32 14 14 29h6v21h24V29h6L32 14z' fill='white'/%3E%3Cpath d='M28 31l11 6-11 6V31z' fill='%23ff4e3a'/%3E%3C/svg%3E"
        />
      </head>
      <body>
        {children}
        <Toaster
          position="top-center"
          offset={74}
          richColors
          closeButton
          duration={2800}
          toastOptions={{
            style: {
              borderRadius: '999px',
              fontWeight: 700,
              fontSize: '13.5px',
              boxShadow: '0 12px 32px rgba(22, 34, 48, 0.18)',
            },
          }}
        />
      </body>
    </html>
  );
}
