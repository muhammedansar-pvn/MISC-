import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { 
  ArrowRight, 
  Users, 
  Clock, 
  GraduationCap, 
  Calendar, 
  BookOpen, 
  Compass, 
  Building2, 
  ChevronRight,
  ShieldCheck,
  UserCheck
} from 'lucide-react';

import HeroSlider from '@/components/public/HeroSlider';

export const metadata: Metadata = {
  title: 'Sanaviyya Academic | Jamia Markaz Karanthur',
  description:
    'Sanaviyya Academic, Jamia Markaz Karanthur. Nurturing knowledge and inspiring leadership through integrated Islamic and modern education.',
};

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* =========================================
          1. HERO SECTION (Automatic Image Slider)
         ========================================= */}
      <HeroSlider />


      {/* =========================================
          2. WELCOME MESSAGE SECTION
         ========================================= */}
      <section id="welcome" className="py-16 sm:py-24 bg-[#F8F7F2] border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2F7C7A]/10 text-[#2F7C7A]">
            Welcome to Sanaviyya Academic
          </span>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#132238] tracking-tight">
            A Legacy of Learning
          </h2>

          <div className="h-1 w-16 bg-[#2F7C7A] rounded-full mx-auto my-3" />

          <p className="text-base sm:text-lg text-slate-700 font-normal leading-relaxed max-w-2xl mx-auto pt-2">
            Sanaviyya Academic at Jamia Markaz Karanthur represents a commitment to educational 
            rigor, character formation, and scholarly integrity. By harmonizing authentic classical 
            traditions with contemporary knowledge, we empower students to lead meaningful lives 
            grounded in faith, reason, and dedicated public service.
          </p>
        </div>
      </section>

      {/* =========================================
          3. KEY HIGHLIGHTS SECTION
         ========================================= */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2F7C7A]">
              Institutional Indicators
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#132238]">
              Academic Benchmarks
            </h2>
            <p className="text-xs text-slate-500">
              Key indicators reflecting our academic community and educational tracks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* 1. Students Count */}
            <div className="bg-[#F8F7F2] rounded-xl p-8 border border-slate-200/80 text-center space-y-4 hover:border-[#2F7C7A] transition-colors shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#2F7C7A]/10 text-[#2F7C7A] flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="font-serif text-4xl sm:text-5xl font-bold text-[#132238] block tracking-tight">
                  —
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#132238]">
                  Students Count
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enrolled scholars pursuing integrated classical and contemporary academic pathways.
              </p>
              <div className="pt-2 text-[11px] font-medium text-[#2F7C7A]">
                Secondary & Higher Secondary
              </div>
            </div>

            {/* 2. Academic Duration */}
            <div className="bg-[#F8F7F2] rounded-xl p-8 border border-slate-200/80 text-center space-y-4 hover:border-[#2F7C7A] transition-colors shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#2F7C7A]/10 text-[#2F7C7A] flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="font-serif text-4xl sm:text-5xl font-bold text-[#2F7C7A] block tracking-tight">
                  —
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#132238]">
                  Academic Duration
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Structured multi-year curriculum progression spanning foundational to advanced studies.
              </p>
              <div className="pt-2 text-[11px] font-medium text-[#2F7C7A]">
                Comprehensive Curriculum
              </div>
            </div>

            {/* 3. Alumni */}
            <div className="bg-[#F8F7F2] rounded-xl p-8 border border-slate-200/80 text-center space-y-4 hover:border-[#2F7C7A] transition-colors shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#2F7C7A]/10 text-[#2F7C7A] flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="font-serif text-4xl sm:text-5xl font-bold text-[#132238] block tracking-tight">
                  —
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#132238]">
                  Alumni Community
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Graduates contributing actively across religious scholarship, higher education, and public service.
              </p>
              <div className="pt-2 text-[11px] font-medium text-[#2F7C7A]">
                Global Presence
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          4. LEADERSHIP MESSAGES SECTION
         ========================================= */}
      <section className="py-16 sm:py-24 bg-[#F8F7F2] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2F7C7A]">
              Institutional Leadership
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#132238]">
              Guiding Vision & Counsel
            </h2>
            <div className="h-1 w-16 bg-[#2F7C7A] rounded-full mx-auto my-3" />
            <p className="text-sm text-slate-600">
              Wise counsel and foundational principles shaping the educational mission of Sanaviyya Academic.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Card 1: Founder's Message */}
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col justify-between shadow-xs hover:border-slate-300 transition-colors">
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  {/* Portrait Placeholder */}
                  <div className="w-16 h-16 rounded-full bg-[#132238]/5 border-2 border-[#132238] flex items-center justify-center flex-shrink-0">
                    <UserCheck className="w-7 h-7 text-[#132238]" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F7C7A] block">
                      FOUNDER&apos;S MESSAGE
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#132238]">
                      Office of the Founder
                    </h3>
                    <p className="text-xs text-slate-500">
                      Jamia Markaz Karanthur
                    </p>
                  </div>
                </div>

                <div className="relative pt-2">
                  <span className="font-serif text-5xl text-slate-200 absolute -top-4 -left-2 select-none pointer-events-none">
                    “
                  </span>
                  <p className="relative text-sm sm:text-base text-slate-700 leading-relaxed italic pl-3">
                    Sanaviyya Academic envisions itself as a center of advanced integrated education, 
                    dedicated to cultivating scholars and leaders grounded in ethical principles and a commitment 
                    to the betterment of society. Beyond knowledge, it seeks to inspire reflection, purpose, 
                    and constructive action.
                  </p>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Founding Vision</span>
                <span className="text-xs font-semibold text-[#2F7C7A] hover:underline inline-flex items-center cursor-pointer">
                  Explore Message →
                </span>
              </div>
            </div>

            {/* Card 2: Chancellor's Message */}
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col justify-between shadow-xs hover:border-slate-300 transition-colors">
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  {/* Portrait Placeholder */}
                  <div className="w-16 h-16 rounded-full bg-[#2F7C7A]/10 border-2 border-[#2F7C7A] flex items-center justify-center flex-shrink-0">
                    <UserCheck className="w-7 h-7 text-[#2F7C7A]" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F7C7A] block">
                      CHANCELLOR&apos;S MESSAGE
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#132238]">
                      Office of the Chancellor
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sanaviyya Academic · Jamia Markaz
                    </p>
                  </div>
                </div>

                <div className="relative pt-2">
                  <span className="font-serif text-5xl text-slate-200 absolute -top-4 -left-2 select-none pointer-events-none">
                    “
                  </span>
                  <p className="relative text-sm sm:text-base text-slate-700 leading-relaxed italic pl-3">
                    Sanaviyya Academic harmonises authentic Islamic scholarship with modern academic excellence, 
                    nurturing individuals of faith, knowledge, and noble character. We strive to develop eloquent 
                    scholars, effective teachers, and responsible leaders who uphold universal values with wisdom.
                  </p>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Institutional Address</span>
                <span className="text-xs font-semibold text-[#2F7C7A] hover:underline inline-flex items-center cursor-pointer">
                  Explore Message →
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          5. NEWS & EVENTS SECTION
         ========================================= */}
      <section id="updates" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2F7C7A]">
                Latest Updates
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#132238]">
                News & Events
              </h2>
            </div>
            <a
              href="#updates"
              className="mt-4 md:mt-0 inline-flex items-center text-sm font-semibold text-[#2F7C7A] hover:text-[#235D5C] group"
            >
              View All
              <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1: News */}
            <div className="bg-[#F8F7F2] rounded-xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs">
              <div className="p-6 sm:p-7 space-y-4">
                {/* Visual Placeholder */}
                <div className="w-full h-36 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-400">
                  <BookOpen className="w-8 h-8 text-slate-300" />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider text-[11px] bg-[#2F7C7A]/10 text-[#2F7C7A] border border-[#2F7C7A]/20">
                    News
                  </span>
                  <span className="text-slate-400 flex items-center">
                    <Calendar className="w-3.5 h-3.5 mr-1" />
                    Term Schedule
                  </span>
                </div>

                <h3 className="font-serif text-lg font-bold text-[#132238] leading-snug">
                  Commencement of the New Academic Term & Orientation
                </h3>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  Sanaviyya Academic initiates the new instructional session with specialized seminars 
                  and orientation for foundational and advanced students.
                </p>
              </div>

              <div className="p-6 sm:p-7 pt-0 mt-auto">
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Academic Affairs</span>
                  <span className="text-[#2F7C7A] font-semibold hover:underline inline-flex items-center cursor-pointer">
                    Read More →
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Event */}
            <div className="bg-[#F8F7F2] rounded-xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs">
              <div className="p-6 sm:p-7 space-y-4">
                {/* Visual Placeholder */}
                <div className="w-full h-36 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-400">
                  <Compass className="w-8 h-8 text-slate-300" />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider text-[11px] bg-[#132238] text-white">
                    Event
                  </span>
                  <span className="text-slate-400 flex items-center">
                    <Calendar className="w-3.5 h-3.5 mr-1" />
                    Campus Assembly
                  </span>
                </div>

                <h3 className="font-serif text-lg font-bold text-[#132238] leading-snug">
                  Colloquium on Classical Texts and Textual Derivation
                </h3>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  An academic assembly featuring scholarly discussions on classical Arabic grammar, 
                  Quranic exegesis, and legal hermeneutics.
                </p>
              </div>

              <div className="p-6 sm:p-7 pt-0 mt-auto">
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Jamia Markaz</span>
                  <span className="text-[#2F7C7A] font-semibold hover:underline inline-flex items-center cursor-pointer">
                    Read More →
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Announcement */}
            <div className="bg-[#F8F7F2] rounded-xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs">
              <div className="p-6 sm:p-7 space-y-4">
                {/* Visual Placeholder */}
                <div className="w-full h-36 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-400">
                  <Building2 className="w-8 h-8 text-slate-300" />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider text-[11px] bg-amber-50 text-amber-800 border border-amber-200">
                    Announcement
                  </span>
                  <span className="text-slate-400 flex items-center">
                    <Calendar className="w-3.5 h-3.5 mr-1" />
                    Secretariat Notice
                  </span>
                </div>

                <h3 className="font-serif text-lg font-bold text-[#132238] leading-snug">
                  Curriculum Framework & Examination Board Circular
                </h3>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  Official notification concerning syllabus guidelines, examination registration, 
                  and academic assessment criteria for the current year.
                </p>
              </div>

              <div className="p-6 sm:p-7 pt-0 mt-auto">
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Examination Desk</span>
                  <span className="text-[#2F7C7A] font-semibold hover:underline inline-flex items-center cursor-pointer">
                    Read More →
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          6. INSTITUTIONAL INQUIRY CALLOUT
         ========================================= */}
      <section className="bg-[#132238] text-white py-16 sm:py-20 border-t border-[#1C3354]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2F7C7A]/20 text-[#3D9E9B] border border-[#2F7C7A]/40">
            Jamia Markaz Karanthur
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
            Academic Inquiries & Secretariat Contact
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto font-light leading-relaxed">
            For admissions guidance, institutional inquiries, or portal access verification, 
            the administration at Jamia Markaz is available to assist you.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center px-6 py-3 rounded-lg text-xs font-semibold uppercase tracking-wider text-[#132238] bg-white hover:bg-slate-100 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 mr-2 text-[#2F7C7A]" />
              Portal Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
