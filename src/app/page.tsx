import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="flex flex-col items-center justify-center text-center max-w-lg w-full">
        <div className="mb-8 w-full max-w-[320px] sm:max-w-[420px]">
          <Image
            src="/logo.png"
            alt="Rugs2Riches logo with chart"
            width={480}
            height={480}
            className="w-full h-auto"
            priority
            unoptimized
          />
        </div>
        <nav className="flex flex-wrap justify-center gap-6 sm:gap-8 text-xl sm:text-2xl tracking-wide">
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
        <p className="mt-12 text-sm opacity-50 max-w-md text-center">
          Trading terminal for apparel. Buy the dip. Hold the rug.
        </p>
      </div>
    </div>
  );
}
