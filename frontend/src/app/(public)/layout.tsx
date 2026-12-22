import React from 'react';
import Header from '@/components/public/Header';
import Footer from '@/components/public/Footer';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-800 font-sans antialiased selection:bg-[#2F7C7A]/20 selection:text-[#132238]">
      <Header />
      <main className="flex-grow">{children}</main>
      <Footer />
    </div>
  );
}
