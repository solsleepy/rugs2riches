import type { Metadata } from "next";
import "./globals.css";
import { getCatalogue } from "@/lib/commerce";
import { CatalogueProvider } from "@/components/CatalogueProvider";
import { PresenceProvider } from "@/components/PresenceProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { BasketProvider } from "@/components/BasketProvider";
import { SiteHeader, WatchlistProvider } from "@/components/MarketShell";

export const metadata: Metadata = {
  title: "Rugs2Riches",
  description: "Trading style apparel - from rugs to riches",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const catalogue = await getCatalogue();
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
      <body className="min-h-screen bg-black text-white font-sans antialiased overflow-x-clip">
        <CatalogueProvider {...catalogue}>
        <BasketProvider>
          <WatchlistProvider>
            <PresenceProvider enabled={process.env.VERCEL_ENV!=="production"}>
              <SiteHeader />
              {children}
              <SiteFooter />
            </PresenceProvider>
          </WatchlistProvider>
        </BasketProvider>
        </CatalogueProvider>
      </body>
    </html>
  );
}
