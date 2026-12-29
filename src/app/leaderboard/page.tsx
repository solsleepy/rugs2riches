import { getProduct } from "@/lib/products";

const mockBuys = [
  { user: "diamondhands", productId: "diamond-hat", qty: 2, price: 31.20, time: "2m ago" },
  { user: "chartguy", productId: "r2r-hoodie", qty: 1, price: 61.50, time: "8m ago" },
  { user: "rugpuller", productId: "r2r-tee", qty: 3, price: 36.40, time: "15m ago" },
  { user: "hodlqueen", productId: "iphone-case", qty: 1, price: 20.80, time: "32m ago" },
  { user: "volatility", productId: "coin-toy", qty: 5, price: 10.40, time: "1h ago" },
  { user: "you", productId: "rug-hat", qty: 1, price: 25.50, time: "just now" },
];

export default function Leaderboard() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-4xl font-marker mb-2 paint-stroke">Recent Buys</h1>
      <p className="mb-6 text-xs opacity-60">Illustrative demo purchases</p>
      <div className="space-y-3 max-w-2xl">
        {mockBuys.map((b, i) => (
          <div key={i} className="flex items-center justify-between p-4 terminal-bg rough-border">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-bold">
                {b.user[0].toUpperCase()}
              </div>
              <div>
                <div className="font-bold">{b.user}</div>
                <div className="text-sm opacity-70">{getProduct(b.productId)?.name ?? "Product"} × {b.qty}</div>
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
