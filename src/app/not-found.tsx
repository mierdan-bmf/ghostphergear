import Link from "next/link";
import { Sigil } from "@/components/sigil";

export default function NotFound() {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
      <Sigil className="text-concrete" />
      <p className="eyebrow mt-8">404</p>
      <h1 className="display mt-4 text-[clamp(4rem,14vw,10rem)]">Lost in the dark</h1>
      <p className="mt-4 max-w-sm text-chrome">This page doesn&apos;t exist, or it&apos;s been moved.</p>
      <div className="mt-10 flex gap-3">
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
        <Link href="/shop" className="btn btn-outline">
          Shop
        </Link>
      </div>
    </div>
  );
}
