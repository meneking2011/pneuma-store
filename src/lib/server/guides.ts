/*
 * Free product guides (PDF). Each guide belongs to one product. When an order is paid, the guides for the
 * products in that order are attached to the email.
 *
 * The PDFs live in /public/guides. To add a guide later:
 *   1. put the PDF in /public/guides
 *   2. add one line to GUIDES below (the product ids it belongs to are optional: the product's name is also compared)
 */
export type Guide = { file: string; label: string; productIds: string[] };

export const GUIDES: Guide[] = [
  { file: "01_White_50000mAh_Solar_Power_Bank_Guide.pdf", label: "White 50,000mAh Solar Power Bank guide", productIds: ["tilecc-camping-solar-50000mah"] },
  { file: "02_White_30000mAh_Solar_Power_Bank_Guide.pdf", label: "White 30,000mAh Solar Power Bank guide", productIds: ["tilecc-solar-30000mah-four-cables"] },
  { file: "03_Black_20000mAh_Solar_Power_Bank_Guide.pdf", label: "Black 20,000mAh Solar Power Bank guide", productIds: ["generic-black-solar-20000mah"] },
  { file: "04_White_Solar_Lamp_2Pack_Guide.pdf", label: "White Solar Lamp 2-Pack guide", productIds: ["oraimo-smartlamp-solar-450mah-2-pack"] },
  { file: "05_Silver_Solar_Fan_Lantern_Guide.pdf", label: "Silver Solar Fan Lantern guide", productIds: ["silver-solar-lantern-fan"] },
  { file: "06_Black_Electric_Neck_Massager_Pillow_Guide.pdf", label: "Black Electric Neck Massager Pillow guide", productIds: ["black-electric-neck-massager-pillow"] },
  { file: "07_Black_Lumbar_Back_Support_Cushion_Guide.pdf", label: "Black Lumbar Back Support Cushion guide", productIds: ["black-lumbar-back-support-cushion"] },
  { file: "08_Black_Posture_Corrector_Brace_Guide.pdf", label: "Black Posture Corrector Brace guide", productIds: ["black-posture-corrector-brace"] },
  { file: "09_Acupressure_Mat_and_Pillow_Set_Guide.pdf", label: "Acupressure Mat and Pillow Set guide", productIds: [] },
  { file: "10_Black_3D_Sleep_Mask_Guide.pdf", label: "Black 3D Sleep Mask guide", productIds: ["black-3d-sleep-mask"] },
  { file: "11_Noise_Reducing_Sleep_Earplugs_Guide.pdf", label: "Sleep Earplugs guide", productIds: ["reusable-silicone-sleep-earplugs"] },
  { file: "12_Black_Grey_Deep_Tissue_Massage_Gun_Guide.pdf", label: "Black Grey Deep Tissue Massage Gun guide", productIds: ["black-grey-deep-tissue-massage-gun"] },
  { file: "13_Deep_Sleep_Audio_Pack_Guide.pdf", label: "Deep Sleep Audio Pack guide", productIds: [] },
];

const STOP = new Set(["guide", "the", "and", "set", "pack", "with", "for", "a", "of"]);
const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/(\d),(\d)/g, "$1$2")
    .replace(/(\d+)[\s-]*pack\b/g, "$1pack")
    .replace(/\.pdf$/, "")
    .replace(/^\d+_/, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t));
const sizeTokens = (t: string[]) => t.filter((x) => /\d/.test(x));

/** Finds the guide for one ordered product: by product id first, then by comparing the names. */
export function guideFor(productId: string, title: string): Guide | null {
  const byId = GUIDES.find((g) => g.productIds.includes(productId));
  if (byId) return byId;
  const t = new Set(tokens(title));
  if (t.size === 0) return null;
  let best: { g: Guide; score: number } | null = null;
  for (const g of GUIDES) {
    const gt = tokens(g.file);
    const sizes = sizeTokens(gt);
    // A guide for "20000mAh" must never match a "30000mAh" product.
    if (sizes.length && sizes.some((s) => /\d/.test(s) && !t.has(s))) continue;
    const hit = gt.filter((x) => t.has(x)).length;
    const score = hit / gt.length;
    if (score >= 0.7 && (!best || score > best.score)) best = { g, score };
  }
  return best ? best.g : null;
}

/** The distinct guides for an order's items. */
export function guidesForItems(items: Array<{ productId?: string; title?: string }>): Guide[] {
  const out: Guide[] = [];
  for (const it of items) {
    const g = guideFor(String(it.productId ?? ""), String(it.title ?? ""));
    if (g && !out.includes(g)) out.push(g);
  }
  return out;
}
