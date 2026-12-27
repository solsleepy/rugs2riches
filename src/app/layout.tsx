import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { BasketProvider } from "@/components/BasketProvider";
import { SiteHeader, WatchlistProvider } from "@/components/MarketShell";
import { MARKET_CRASH_ACTIVE } from "@/lib/market-event";

export const metadata: Metadata = {
  title: "Rugs2Riches",
  description: "Trading style apparel - from rugs to riches",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Patrick+Hand:wght@400&family=Caveat:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body data-market-event={MARKET_CRASH_ACTIVE ? "crash" : "normal"} className="min-h-screen bg-black text-white font-sans antialiased overflow-x-clip">
        <BasketProvider>
          <WatchlistProvider>
            <SiteHeader />
            {children}
            <SiteFooter />
          </WatchlistProvider>
        </BasketProvider>
      </body>
    </html>
  );
}
