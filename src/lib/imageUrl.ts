/**
 * Makes a product picture lighter without changing how it looks.
 *  - Cloudinary pictures: asks Cloudinary for a smaller, modern-format copy (WebP/AVIF) of the right width.
 *  - Pictures in /media: served through Next.js image optimisation (also WebP/AVIF, right size).
 *  - Anything else is returned unchanged.
 */
export function fastImage(url: string | undefined, width = 720): string {
  if (!url) return "";
  try {
    if (url.startsWith("/") && !url.startsWith("//")) {
      if (!url.startsWith("/media/")) return url;
      const w = [640, 750, 828, 1080].find((x) => x >= width) ?? 1080;
      return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;
    }
    const u = new URL(url);
    if (u.hostname === "res.cloudinary.com") {
      const marker = "/image/upload/";
      const i = u.pathname.indexOf(marker);
      if (i < 0) return url;
      const rest = u.pathname.slice(i + marker.length);
      // Already has a transformation (starts with something like "w_300,..."): leave it alone.
      if (/^[a-z]{1,3}_[^/]*\//.test(rest) && !/^v\d+\//.test(rest)) return url;
      u.pathname = `${u.pathname.slice(0, i + marker.length)}f_auto,q_auto,w_${width},c_limit/${rest}`;
      return u.toString();
    }
  } catch {
    /* fall through */
  }
  return url;
}
