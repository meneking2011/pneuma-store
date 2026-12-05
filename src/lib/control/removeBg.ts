/**
 * Free, in-browser background remover for product photos taken on a plain (white, grey, solid) background.
 * It flood-fills inward from the picture's edges, makes everything similar to the edge colour transparent, and softens the cut edge.
 * It cannot cut out busy backgrounds (a room, a table, people). For those, use remove.bg or Canva first, then upload the PNG.
 */
export async function removePlainBackground(source: Blob | string, tolerance = 42): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not read that image."));
    el.src = typeof source === "string" ? source : URL.createObjectURL(source);
  });
  const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Your browser cannot edit images.");
  ctx.drawImage(img, 0, 0, w, h);
  let data: ImageData;
  try {
    data = ctx.getImageData(0, 0, w, h);
  } catch {
    throw new Error("That image's host does not allow editing. Upload the file from your device instead.");
  }
  const px = data.data;

  // Average colour of the border = the background colour.
  let r = 0, g = 0, b = 0, n = 0;
  const sample = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
  };
  for (let x = 0; x < w; x++) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y++) { sample(0, y); sample(w - 1, y); }
  r /= n; g /= n; b /= n;

  const dist = (i: number) => Math.hypot(px[i] - r, px[i + 1] - g, px[i + 2] - b);
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const k = y * w + x;
    if (seen[k]) return;
    if (dist(k * 4) > tolerance) return;
    seen[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop() as number;
    const x = k % w, y = (k / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  let removed = 0;
  for (let k = 0; k < seen.length; k++) if (seen[k]) { px[k * 4 + 3] = 0; removed++; }
  if (removed < w * h * 0.05) throw new Error("This picture's background is not a plain colour, so it cannot be removed automatically.");

  // Soften the edge: pixels next to removed ones become partly transparent.
  const alpha = new Uint8ClampedArray(seen.length);
  for (let k = 0; k < seen.length; k++) alpha[k] = px[k * 4 + 3];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const k = y * w + x;
      if (seen[k]) continue;
      if (seen[k - 1] || seen[k + 1] || seen[k - w] || seen[k + w]) alpha[k] = 140;
    }
  }
  for (let k = 0; k < seen.length; k++) px[k * 4 + 3] = alpha[k];
  ctx.putImageData(data, 0, 0);
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not save the image."))), "image/png"));
}
