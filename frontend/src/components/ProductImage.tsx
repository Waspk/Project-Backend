import Image from "next/image";

/** Product/category images are stored as paths, e.g. "/images/svart-t-shirt.svg", served from /public. */
export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={`relative aspect-square overflow-hidden rounded-2xl bg-[#efeee9] ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill unoptimized className="object-contain p-6" />
      ) : (
        <div className="grid h-full place-items-center text-sm text-muted">Ingen bild</div>
      )}
    </div>
  );
}
