import type { Metadata } from "next";
import "./globals.css";
import { BasketProvider } from "@/components/BasketProvider";
import { FloatingAccount } from "@/components/FloatingAccount";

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
      <body className="h-full min-h-screen bg-black text-white font-sans antialiased overflow-x-hidden">
        <BasketProvider>
          {children}
          <FloatingAccount />
        </BasketProvider>
      </body>
    </html>
  );
}
