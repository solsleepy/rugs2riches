import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="mb-10">
        <Image
          src="/logo.png"
          alt="Rugs2Riches logo with chart"
          width={480}
          height={480}
          className="max-w-full h-auto"
          priority
          unoptimized
        />
      </div>
      <nav className="flex flex-wrap justify-center gap-8 text-2xl tracking-wide">
        <Link href="/shop" className="hover:text-green-400 paint-stroke">
          Shop
        </Link>
        <Link href="/leaderboard" className="hover:text-green-400 paint-stroke">
          Leaderboard
        </Link>
        <Link href="/basket" className="hover:text-green-400 paint-stroke">
          Basket
        </Link>
        <Link href="/about" className="hover:text-green-400 paint-stroke">
          About
        </Link>
      </nav>
      <p className="mt-16 text-sm opacity-50 max-w-md text-center">
        Trading terminal for apparel. Buy the dip. Hold the rug.
      </p>
    </div>
  );
}
