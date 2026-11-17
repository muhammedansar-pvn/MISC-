'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ArrowRight, ShieldCheck, ChevronRight } from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '#about' },
  { name: 'Academics', href: '#academics' },
  { name: 'Updates', href: '#updates' },
  { name: 'Articles', href: '#articles' },
  { name: 'Contact', href: '#contact' },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full transition-all duration-200">
      {/* Top Heritage Bar */}
      <div className="bg-[#132238] text-slate-300 text-xs py-2 px-4 sm:px-6 lg:px-8 border-b border-[#1C3354]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F7C7A]" />
            <span className="tracking-wider uppercase text-[11px] font-medium text-[#3D9E9B]">
              JAMIA MARKAZ KARANTHUR
            </span>
            <span className="hidden sm:inline text-slate-500">|</span>
            <span className="hidden sm:inline text-slate-400">Center for Integrated Islamic & Contemporary Studies</span>
          </div>

          <div className="flex items-center space-x-4">
            <Link
              href="/login"
              className="inline-flex items-center text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-[#C5A059]" />
              Portal Access
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div
        className={`w-full transition-all duration-200 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200 py-3'
            : 'bg-white border-b border-slate-200/80 py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Logo & Identity */}
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 flex-shrink-0 rounded-lg overflow-hidden border border-slate-200 p-0.5 group-hover:border-[#2F7C7A] transition-colors bg-white">
              <Image
                src="/logo.png"
                alt="Sanaviyya Academic Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#132238] group-hover:text-[#2F7C7A] transition-colors leading-tight">
                SANAVIYYA ACADEMIC
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase text-[#2F7C7A]">
                JAMIA MARKAZ KARANTHUR
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {NAV_ITEMS.map((item) => {
              const isHome = item.name === 'Home';
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-md text-sm font-medium transition-all relative ${
                    isHome
                      ? 'text-[#2F7C7A] font-semibold'
                      : 'text-slate-700 hover:text-[#132238] hover:bg-slate-50'
                  }`}
                >
                  {item.name}
                  {isHome && (
                    <span className="absolute bottom-0 left-3.5 right-3.5 h-[2px] bg-[#2F7C7A] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Header Action Button */}
          <div className="hidden lg:flex items-center space-x-3">
            <Link
              href="/login"
              className="inline-flex items-center px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-white bg-[#132238] hover:bg-[#1C3354] transition-colors shadow-xs"
            >
              Sign In
              <ArrowRight className="w-3.5 h-3.5 ml-1.5 text-[#3D9E9B]" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center space-x-2 lg:hidden">
            <Link
              href="/login"
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#132238] rounded-md"
            >
              Login
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-slate-700 hover:text-[#132238] hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6 text-[#132238]" />
              ) : (
                <Menu className="w-6 h-6 text-[#132238]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[89px] bottom-0 bg-white/98 backdrop-blur-md z-50 overflow-y-auto border-t border-slate-200">
          <div className="p-6 space-y-6 max-w-md mx-auto">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase block px-3 pb-1">
                Menu
              </span>
              {NAV_ITEMS.map((item) => {
                const isHome = item.name === 'Home';
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                      isHome
                        ? 'bg-[#2F7C7A]/10 text-[#2F7C7A] font-semibold'
                        : 'text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span>{item.name}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </Link>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center py-3 px-4 rounded-lg bg-[#132238] text-white text-sm font-semibold hover:bg-[#1C3354] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 mr-2 text-[#3D9E9B]" />
                Institutional Portal Login
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
