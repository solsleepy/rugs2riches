import Link from "next/link";

const mockBuys = [
  { user: "diamondhands", item: "Diamond Hands Hat", qty: 2, price: 31.20, time: "2m ago" },
  { user: "chartguy", item: "R2R Chart Hoodie", qty: 1, price: 61.50, time: "8m ago" },
  { user: "rugpuller", item: "Rugs2Riches Tee", qty: 3, price: 36.40, time: "15m ago" },
  { user: "hodlqueen", item: "Chart iPhone Case", qty: 1, price: 20.80, time: "32m ago" },
  { user: "volatility", item: "Coin Stress Toy", qty: 5, price: 10.40, time: "1h ago" },
  { user: "you", item: "Rug Hat", qty: 1, price: 25.50, time: "just now" },
];

export default function Leaderboard() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <Link href="/" className="text-3xl font-marker hover:text-green-400">Rugs2Riches</Link>
        <Link href="/shop" className="rough-border px-4 py-2">Shop</Link>
      </div>
      <h1 className="text-4xl font-marker mb-6 paint-stroke">Recent Buys</h1>
      <div className="space-y-3 max-w-2xl">
        {mockBuys.map((b, i) => (
          <div key={i} className="flex items-center justify-between p-4 terminal-bg rough-border">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-bold">
                {b.user[0].toUpperCase()}
              </div>
              <div>
                <div className="font-bold">{b.user}</div>
                <div className="text-sm opacity-70">{b.item} × {b.qty}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-green-400 font-bold">${b.price.toFixed(2)}</div>
              <div className="text-xs opacity-60">{b.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
