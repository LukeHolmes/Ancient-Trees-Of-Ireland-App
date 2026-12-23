import type { Metadata } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const siteDescription =
  "Interactive map of Ireland's heritage trees from the 2009 Tree Council survey — search, filter, and share individual trees."

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ancient-trees-of-ireland-app.vercel.app'
  ),
  title: {
    default: 'Ancient Trees of Ireland',
    template: '%s · Ancient Trees of Ireland',
  },
  description: siteDescription,
  keywords: [
    'ancient trees',
    'Ireland',
    'heritage trees',
    'Tree Council of Ireland',
    'nature',
    'conservation',
    'interactive map',
  ],
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Ancient Trees of Ireland',
    description: siteDescription,
    type: 'website',
    locale: 'en_IE',
    siteName: 'Ancient Trees of Ireland',
    // Image supplied by app/opengraph-image.tsx (1200×630 ImageResponse)
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ancient Trees of Ireland',
    description: siteDescription,
    // Image supplied by app/twitter-image.tsx
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-IE" className={`${playfair.variable} ${inter.variable} h-full`}>
      <head>
        <link rel="preconnect" href="https://tile.openstreetmap.org" crossOrigin="" />
        <link rel="dns-prefetch" href="https://tile.openstreetmap.org" />
      </head>
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  )
}
