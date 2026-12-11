import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  className?: string;
  sizes: string;
  preload?: boolean;
};

const OPTIMIZABLE_HOSTS = new Set([
  "res.cloudinary.com",
  "firebasestorage.googleapis.com",
  "storage.googleapis.com",
  "www.jumia.com.ng",
]);

export default function StoreImage({ src, alt, className, sizes, preload = false }: Props) {
  let optimizable = src.startsWith("/") && !src.startsWith("//");
  if (!optimizable) {
    try {
      const url = new URL(src);
      optimizable = url.protocol === "https:" && OPTIMIZABLE_HOSTS.has(url.hostname);
    } catch {
      optimizable = false;
    }
  }

  if (!optimizable) {
    // Retain support for customer-supplied image hosts outside the Next.js allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} loading={preload ? "eager" : "lazy"} decoding="async" />;
  }

  return <Image src={src} alt={alt} className={className} fill sizes={sizes} quality={75} preload={preload} />;
}
