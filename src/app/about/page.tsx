import Link from "next/link";

export default function About() {
  return (
    <div className="min-h-screen p-8 flex flex-col items-center">
      <Link href="/" className="text-3xl font-marker mb-8 hover:text-green-400">Rugs2Riches</Link>
      <div className="max-w-xl text-center space-y-4">
        <h1 className="text-4xl font-marker paint-stroke">From Rugs to Riches</h1>
        <p>
          Trading style apparel. Rough prints. Chart energy. Buy the dip, hold the bag, wear the story.
        </p>
        <p className="opacity-70">
          Prototype — dynamic pricing based on stock, trading terminal shop, candle chart with reviews.
        </p>
      </div>
    </div>
  );
}
