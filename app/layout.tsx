import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL('https://dashboard.wewillaustralia.com.au'),
    title: {
        default: "Client Dashboard | We Will Australia",
        template: "%s | We Will Australia",
    },
    description: "Client dashboards for We Will Australia to manage your services and view your analytics.",
    manifest: '/manifest.json',
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/icon0.svg', type: 'image/svg+xml' },
            { url: '/icon1.png', type: 'image/png' },
        ],
        apple: '/apple-icon.png',
    },
    appleWebApp: {
        title: "WWA Client Dashboard",
    },
    openGraph: {
        type: "website",
        locale: "en_AU",
        url: "https://dashboard.wewillaustralia.com.au",
        title: "Client Dashboard | We Will Australia",
        description: "Client dashboards for We Will Australia to manage your services and view your analytics.",
        siteName: "We Will Australia",
    },
    twitter: {
        card: "summary_large_image",
        title: "Client Dashboard | We Will Australia",
        description: "Client dashboards for We Will Australia to manage your services and view your analytics.",
        images: ["/WWABlack.png"],
    },
    alternates: {
        canonical: "https://dashboard.wewillaustralia.com.au",
    },
    category: 'business',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
