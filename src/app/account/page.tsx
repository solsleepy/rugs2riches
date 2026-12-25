"use client";

import Link from "next/link";

export default function AccountPage() {
  return (
    <div className="min-h-screen p-6 md:p-12">
      <div className="flex items-center justify-between mb-8">
        <Link href="/shop" className="text-2xl font-marker hover:text-green-400">
          ← Shop
        </Link>
        <Link href="/basket" className="rough-border px-4 py-2">Basket</Link>
      </div>

      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-black text-3xl font-bold">
            A
          </div>
          <div>
            <h1 className="text-3xl font-marker">Account</h1>
            <p className="opacity-60">Sample profile</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rough-border p-4">
            <div className="text-sm opacity-60">Name</div>
            <div className="text-lg">Trader</div>
          </div>
          <div className="rough-border p-4">
            <div className="text-sm opacity-60">Email</div>
            <div className="text-lg">trader@rugs2riches.com</div>
          </div>
          <div className="rough-border p-4">
            <div className="text-sm opacity-60">Orders</div>
            <div className="text-lg">Mock orders coming soon</div>
          </div>
        </div>
      </div>
    </div>
  );
}
