import './globals.css';

export const metadata = {
  title: 'Darly | Modern Hospitality & Reservation SaaS',
  description: 'Multi-tenant hotel, riad & rural retreat reservation engine and management platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50/70 text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
