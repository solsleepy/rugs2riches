import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black">
      <div className="flex flex-col items-center justify-center text-center max-w-md w-full">
        <div className="mb-8 w-full max-w-[280px] sm:max-w-[380px]">
          <Image
            src="/logo.png"
            alt="Rugs2Riches logo with chart"
            width={480}
            height={480}
            className="w-full h-auto mx-auto"
            priority
            unoptimized
          />
        </div>
        <nav className="flex flex-wrap justify-center gap-5 sm:gap-7 text-xl sm:text-2xl tracking-wide">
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
        <p className="mt-10 text-sm opacity-50 max-w-xs sm:max-w-sm text-center">
          Trading terminal for apparel. Buy the dip. Hold the rug.
        </p>
      </div>
    </div>
  );
}
