import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x grid gap-12 pt-10 md:grid-cols-2 md:pt-16">
      <div className="relative hidden aspect-[3/4] max-h-[720px] overflow-hidden md:block">
        <Image src="/images/street-stairs-night.jpg" alt="" fill sizes="50vw" className="object-cover" />
        <div className="grain absolute inset-0 bg-void/30" />
      </div>
      <div className="mx-auto w-full max-w-md md:py-10">{children}</div>
    </div>
  );
}
