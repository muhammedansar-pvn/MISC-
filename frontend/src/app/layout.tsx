import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter, Amiri } from 'next/font/google';
import AuthProvider from '@/components/providers/AuthProvider';
import { SITE_URL } from '@/config/site';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-editorial-serif',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Markaz Integrated Studies Council (MISC) | Jamia Markaz',
    template: '%s | MISC',
  },
  description:
    'Official website of Markaz Integrated Studies Council (MISC), Jamia Markaz, Karanthur. Harmonizing authentic Islamic scholarship with modern academic disciplines.',
  keywords: [
    'Markaz Integrated Studies Council',
    'MISC',
    'Jamia Markaz',
    'Integrated Studies',
    'Islamic Scholarship',
    'Sanaviyya',
    'Academic Council',
    'Karanthur',
    'Kozhikode',
  ],
  authors: [{ name: 'Markaz Integrated Studies Council' }],
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: 'Markaz Integrated Studies Council (MISC) | Jamia Markaz',
    description:
      'Harmonizing authentic classical Islamic scholarship with contemporary academic disciplines under Jamia Markaz.',
    type: 'website',
    url: SITE_URL,
    images: [{ url: '/logo.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Markaz Integrated Studies Council (MISC) | Jamia Markaz',
    description:
      'Harmonizing authentic classical Islamic scholarship with contemporary academic disciplines under Jamia Markaz.',
    images: ['/logo.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Markaz Integrated Studies Council',
  alternateName: 'MISC',
  parentOrganization: {
    '@type': 'EducationalOrganization',
    name: 'Jamia Markaz',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Karanthur',
      addressRegion: 'Kozhikode',
      addressCountry: 'IN',
    },
  },
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Jamia Markaz, Karanthur',
    addressLocality: 'Kozhikode',
    addressRegion: 'Kerala',
    postalCode: '673571',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91 495 222 0000',
    contactType: 'Academic Administration & Council Secretariat',
    areaServed: 'IN',
    availableLanguage: ['en', 'ar', 'ml'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} ${amiri.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-white font-sans text-[#0F1B2D] antialiased selection:bg-[#8EC5F0]/30 selection:text-[#0B2A4A]"
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

