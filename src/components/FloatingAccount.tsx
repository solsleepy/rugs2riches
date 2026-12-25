"use client";

import Link from "next/link";

export function FloatingAccount() {
  return (
    <Link
      href="/account"
      className="fixed bottom-4 right-4 z-50 w-12 h-12 rounded-full bg-black rough-border flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
      title="Account"
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-black font-bold text-sm">
        A
      </div>
    </Link>
  );
}
