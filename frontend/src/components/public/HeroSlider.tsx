'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  ArrowRight, 
  ShieldCheck, 
  ChevronLeft, 
  ChevronRight, 
  Pause, 
  Play 
} from 'lucide-react';

export interface HeroSlide {
  src: string;
  alt: string;
  label: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/campus.webp',
    alt: 'Jamia Markaz Karanthur Campus Grounds and Academic Buildings',
    label: 'Campus Grounds',
  },
  {
    src: '/gate.webp',
    alt: 'Jamia Markaz Landmark Gateway and Entrance Architecture',
    label: 'Historic Gateway',
  },
  {
    src: '/Diwan.webp',
    alt: 'Jamia Markaz Diwan Academic Assembly and Lecture Hall',
    label: 'Diwan Hall',
  },
  {
    src: '/MKZ01377.webp',
    alt: 'Sanaviyya Academic Students and Scholarly Assembly',
    label: 'Academic Life',
  },
  {
    src: '/DSC00390.webp',
    alt: 'Sanaviyya Academic Campus Environment and Infrastructure',
    label: 'Campus Environment',
  },
];

const SLIDE_DURATION_MS = 4000;

export default function HeroSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isUserToggledPause, setIsUserToggledPause] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Check user prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    } else {
      mediaQuery.addListener(listener);
      return () => mediaQuery.removeListener(listener);
    }
  }, []);

  const goToNextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const goToPrevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  // Automatic slide rotation every 4 seconds
  useEffect(() => {
    if (isPaused || isUserToggledPause || prefersReducedMotion) {
      return;
    }

    const intervalId = setInterval(() => {
      goToNextSlide();
    }, SLIDE_DURATION_MS);

    return () => clearInterval(intervalId);
  }, [goToNextSlide, isPaused, isUserToggledPause, prefersReducedMotion]);

  // Keyboard navigation support
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrevSlide();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNextSlide();
      }
    },
    [goToNextSlide, goToPrevSlide]
  );

  return (
    <section
      ref={sliderRef}
      className="relative w-full min-h-[580px] sm:min-h-[640px] lg:min-h-[720px] flex items-center bg-[#132238] text-white overflow-hidden"
      role="region"
      aria-roledescription="carousel"
      aria-label="Sanaviyya Academic Highlights and Campus Gallery"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* =========================================
          BACKGROUND IMAGES (Crossfade Layer)
         ========================================= */}
      <div className="absolute inset-0 w-full h-full pointer-events-none select-none z-0">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              key={slide.src}
              className={`absolute inset-0 w-full h-full ${
                prefersReducedMotion
                  ? isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  : `transition-opacity duration-1000 ease-in-out ${
                      isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                    }`
              }`}
              role="group"
              aria-roledescription="slide"
              aria-label={`Slide ${index + 1} of ${HERO_SLIDES.length}: ${slide.label}`}
              aria-hidden={!isActive}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover object-center transform scale-105 transition-transform duration-[4000ms] ease-out"
              />
            </div>
          );
        })}
      </div>

      {/* =========================================
          LIGHT & CLEAR NAVY GRADIENT OVERLAYS
          (Maintains crisp photo visibility + text contrast)
         ========================================= */}
      {/* Mobile Vertical Gradient (for stacked text) */}
      <div className="sm:hidden absolute inset-0 z-10 pointer-events-none bg-gradient-to-b from-[#132238]/80 via-[#132238]/45 to-[#132238]/15" />

      {/* Desktop & Tablet Editorial Horizontal Gradient */}
      <div
        className="hidden sm:block absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(19, 34, 56, 0.74) 0%, rgba(19, 34, 56, 0.42) 42%, rgba(19, 34, 56, 0.12) 72%, rgba(19, 34, 56, 0.05) 100%)',
        }}
      />

      {/* Subtle bottom fade to support slider controls legibility */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#132238]/50 to-transparent z-10 pointer-events-none" />

      {/* =========================================
          HERO EDITORIAL CONTENT (Consistently Positioned)
         ========================================= */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 lg:py-28 w-full">
        <div className="max-w-2xl lg:max-w-3xl space-y-6 text-left">
          {/* Category / Subtitle Pill */}
          <div className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#132238]/60 backdrop-blur-md text-[#3D9E9B] border border-white/20 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#3D9E9B] mr-2" />
            Sanaviyya Academic · Jamia Markaz Karanthur
          </div>

          {/* Main Heading */}
          <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.12] drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            Nurturing Knowledge, <br className="hidden sm:inline" />
            <span className="text-[#3D9E9B]">Inspiring Leadership</span>
          </h1>

          {/* Refined Teal Accent Line */}
          <div className="h-1 w-20 bg-[#2F7C7A] rounded-full shadow-sm" />

          {/* Short Supporting Paragraph */}
          <p className="text-base sm:text-lg text-white/95 sm:text-slate-100 font-normal leading-relaxed max-w-2xl drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
            Sanaviyya Academic combines classical Islamic sciences with recognized modern academic 
            disciplines. Grounded in timeless ethical values, our institution prepares principled scholars 
            and articulate leaders dedicated to community service and societal progress.
          </p>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <a
              href="#welcome"
              className="inline-flex items-center px-6 py-3.5 rounded-lg text-sm font-semibold text-white bg-[#2F7C7A] hover:bg-[#235D5C] transition-all duration-150 shadow-md shadow-black/30 group"
            >
              Explore More
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </a>

            <Link
              href="/login"
              className="inline-flex items-center px-6 py-3.5 rounded-lg text-sm font-semibold text-white bg-[#132238]/50 hover:bg-[#132238]/75 backdrop-blur-md border border-white/25 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 mr-2 text-[#3D9E9B]" />
              Portal Access
            </Link>
          </div>
        </div>
      </div>

      {/* =========================================
          SLIDER CONTROLS & BOTTOM NAVIGATION BAR
         ========================================= */}
      <div className="absolute bottom-6 sm:bottom-8 inset-x-0 z-30 pointer-events-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Slide Indicator Bar & Labels */}
          <div className="flex items-center space-x-3 pointer-events-auto bg-[#132238]/60 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/15">
            <div className="flex items-center space-x-2">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`h-2 transition-all rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D9E9B] ${
                      isActive
                        ? 'w-7 sm:w-8 bg-[#3D9E9B]'
                        : 'w-2 sm:w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                    aria-label={`Go to slide ${idx + 1}: ${slide.label}`}
                    aria-current={isActive ? 'true' : 'false'}
                  />
                );
              })}
            </div>

            <div className="h-3 w-[1px] bg-white/20 mx-1" />

            {/* Current Slide Number & Caption */}
            <span className="text-xs font-medium text-slate-300 tracking-wider">
              <span className="text-white font-semibold">{String(currentIndex + 1).padStart(2, '0')}</span>
              <span className="text-slate-400 mx-1">/</span>
              <span>{String(HERO_SLIDES.length).padStart(2, '0')}</span>
            </span>

            <span className="hidden md:inline-block text-xs text-[#3D9E9B] font-medium border-l border-white/20 pl-2.5">
              {HERO_SLIDES[currentIndex].label}
            </span>
          </div>

          {/* Navigation Arrows & Play/Pause Button */}
          <div className="flex items-center space-x-2 pointer-events-auto">
            {/* Pause / Play Button */}
            <button
              type="button"
              onClick={() => setIsUserToggledPause(!isUserToggledPause)}
              className="p-2 sm:p-2.5 rounded-full bg-[#132238]/60 hover:bg-[#132238]/80 text-white backdrop-blur-md border border-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D9E9B] shadow-sm"
              aria-label={isUserToggledPause ? 'Resume automatic slideshow' : 'Pause automatic slideshow'}
            >
              {isUserToggledPause ? (
                <Play className="w-4 h-4 text-[#3D9E9B]" />
              ) : (
                <Pause className="w-4 h-4 text-white" />
              )}
            </button>

            {/* Previous Slide Button */}
            <button
              type="button"
              onClick={goToPrevSlide}
              className="p-2 sm:p-2.5 rounded-full bg-[#132238]/60 hover:bg-[#132238]/80 text-white backdrop-blur-md border border-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D9E9B] shadow-sm"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Next Slide Button */}
            <button
              type="button"
              onClick={goToNextSlide}
              className="p-2 sm:p-2.5 rounded-full bg-[#132238]/60 hover:bg-[#132238]/80 text-white backdrop-blur-md border border-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D9E9B] shadow-sm"
              aria-label="Next slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
