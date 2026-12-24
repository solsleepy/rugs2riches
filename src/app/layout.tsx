import type { Metadata } from "next";
import "./globals.css";
import { BasketProvider } from "@/components/BasketProvider";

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
      <body className="min-h-full flex flex-col bg-black text-white font-sans antialiased">
        <BasketProvider>{children}</BasketProvider>
      </body>
    </html>
  );
}
