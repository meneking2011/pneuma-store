"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { newId, slugify } from "@/lib/control/types";
import { readVideoAspect, uploadFile } from "@/lib/control/upload";
import { removePlainBackground } from "@/lib/control/removeBg";
import type { Product } from "@/lib/catalog/types";

const blank = (category: string): Product => ({
  id: newId("p"),
  slug: "",
  title: "",
  tagline: "",
  description: "",
  collection: category,
  price: 0,
  accent: "#22D3EE",
  variants: [],
  benefits: [],
  stock: 10,
});

export default function ProductEditor() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { draft, edit, privates, editPrivates, canPublish } = useControl();

  const isNew = id === "new";
  const existing = draft?.products.find((p) => p.id === id);
  const [p, setP] = useState<Product | null>(null);
  const [source, setSource] = useState({ sourceUrl: "", note: "" });
  const [newCategory, setNewCategory] = useState("");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [autoCut, setAutoCut] = useState(true);
  const started = useRef(false);

  useEffect(() => {
    if (!draft || started.current) return;
    if (isNew) {
      const product = blank(draft.categories[0]?.slug ?? "sleep-recovery");
      queueMicrotask(() => setP(product));
      started.current = true;
    } else if (existing) {
      const product = { ...existing };
      const sourceInfo = privates.sources[existing.id] ?? { sourceUrl: "", note: "" };
      queueMicrotask(() => {
        setP(product);
        setSource(sourceInfo);
      });
      started.current = true;
    }
  }, [draft, isNew, existing, privates]);

  if (!draft) return null;
  if (!p) {
    return (
      <>
        <div className="cc-head"><h1>Product not found</h1></div>
        <Link href="/control-center/products" className="cc-btn">Back to products</Link>
      </>
    );
  }

  const set = <K extends keyof Product>(key: K, value: Product[K]) => {
    setP((cur) => (cur ? { ...cur, [key]: value } : cur));
    setSaved(false);
  };
  const list = (text: string) => text.split("\n").map((s) => s.trim()).filter(Boolean);

  const cutOut = async (src: Blob | string) => {
    setMessage("Removing the background…");
    try {
      const png = await removePlainBackground(src);
      const url = await uploadFile(`products/${p.id}/${Date.now()}-cutout.png`, new File([png], "cutout.png", { type: "image/png" }), (pct) => setProgress((cur) => ({ ...cur, image: pct })));
      set("imageUrl", url);
      setMessage("Background removed.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not remove the background.");
    } finally {
      setProgress((cur) => ({ ...cur, image: 0 }));
    }
  };

  const upload = async (kind: "image" | "video", file: File) => {
    setMessage("");
    if (kind === "image" && autoCut && file.type.startsWith("image/") && file.type !== "image/png") {
      await cutOut(file);
      return;
    }
    try {
      const url = await uploadFile(`products/${p.id}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_")}`, file, (pct) =>
        setProgress((cur) => ({ ...cur, [kind]: pct })),
      );
      if (kind === "image") {
        set("imageUrl", url);
      } else {
        const aspect = await readVideoAspect(file);
        setP((cur) => (cur ? { ...cur, videoUrl: url, video: undefined, videoAspect: Number(aspect.toFixed(4)), videoMode: cur.videoMode ?? "key" } : cur));
        setSaved(false);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress((cur) => ({ ...cur, [kind]: 0 }));
    }
  };

  const save = () => {
    let category = p.collection;
    let categories = draft.categories;
    if (category === "__new") {
      const name = newCategory.trim();
      if (!name) {
        setMessage("Type a name for the new category.");
        return;
      }
      category = slugify(name) || "category";
      if (!categories.some((c) => c.slug === category)) categories = [...categories, { slug: category, name }];
    }
    if (!p.title.trim()) {
      setMessage("Give the product a name.");
      return;
    }
    const slug = slugify(p.slug || p.title) || p.id;
    const clash = draft.products.some((x) => x.id !== p.id && x.slug === slug);
    const finalProduct: Product = { ...p, collection: category, slug: clash ? `${slug}-${p.id.slice(-3)}` : slug, price: Math.max(0, Number(p.price) || 0), stock: Math.max(0, Math.floor(Number(p.stock) || 0)) };
    edit((d) => ({
      ...d,
      categories,
      products: d.products.some((x) => x.id === finalProduct.id) ? d.products.map((x) => (x.id === finalProduct.id ? finalProduct : x)) : [...d.products, finalProduct],
    }));
    editPrivates((pr) => ({ ...pr, sources: { ...pr.sources, [finalProduct.id]: source } }));
    setP(finalProduct);
    setSaved(true);
    setMessage("");
    if (isNew) router.replace(`/control-center/products/${finalProduct.id}`);
  };

  const remove = () => {
    if (!window.confirm(`Delete "${p.title || "this product"}"? It disappears from the live site after you publish.`)) return;
    edit((d) => ({ ...d, products: d.products.filter((x) => x.id !== p.id) }));
    router.push("/control-center/products");
  };

  const mediaMode = p.videoUrl ? "upload" : p.video ? "bundled" : "none";

  return (
    <>
      <div className="cc-head">
        <h1>{isNew && !existing ? "Add product" : p.title || "Edit product"}</h1>
        <div className="cc-actions">
          <Link href="/control-center/products" className="cc-btn">Back</Link>
          {!isNew || existing ? <button className="cc-btn cc-danger" onClick={remove}>Delete</button> : null}
          <button className="cc-btn cc-primary" onClick={save}>Save product</button>
        </div>
      </div>
      {message ? <p className="cc-error">{message}</p> : null}
      {saved ? <p className="cc-muted">Saved to your draft. Press Publish at the top to put it on the live site.</p> : null}

      <div className="cc-grid2">
        <div className="cc-card">
          <h2>Details</h2>
          <label className="cc-field">Name<input value={p.title} onChange={(e) => set("title", e.target.value)} /></label>
          <label className="cc-field">Short line<input value={p.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Shown under the name" /></label>
          <label className="cc-field">Description<textarea value={p.description} onChange={(e) => set("description", e.target.value)} /></label>
          <div className="cc-row">
            <label className="cc-field">Price ({draft.settings.currency})<input type="number" min="0" step="0.01" value={p.price} onChange={(e) => set("price", Number(e.target.value))} /></label>
            <label className="cc-field">Sale % on this product only (optional)<input type="number" min="0" max="90" step="1" value={p.discountPercent ?? ""} placeholder="e.g. 50" onChange={(e) => set("discountPercent", e.target.value === "" ? undefined : Math.max(0, Math.min(90, Number(e.target.value) || 0)))} /></label>
            <label className="cc-field">Stock<input type="number" min="0" step="1" value={p.stock} onChange={(e) => set("stock", Number(e.target.value))} /></label>
          </div>
          <label className="cc-field">Category
            <select value={p.collection} onChange={(e) => set("collection", e.target.value)}>
              {draft.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              <option value="__new">+ Create a new category…</option>
            </select>
          </label>
          {p.collection === "__new" ? (
            <label className="cc-field">New category name<input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="e.g. Fitness" /></label>
          ) : null}
          <label className="cc-field">Options (one per line, e.g. colours or sizes)<textarea value={p.variants.join("\n")} onChange={(e) => set("variants", list(e.target.value))} /></label>
          <label className="cc-field">Benefits (one per line)<textarea value={p.benefits.join("\n")} onChange={(e) => set("benefits", list(e.target.value))} /></label>
          <label className="cc-field">Accent colour<input type="color" value={p.accent} onChange={(e) => set("accent", e.target.value)} style={{ padding: 2, height: 40 }} /></label>
          <label className="cc-check"><input type="checkbox" checked={!p.hidden} onChange={(e) => set("hidden", !e.target.checked)} /> Visible in the shop</label>
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          <div className="cc-card">
            <h2>Media (hero and product page)</h2>
            <p className="cc-muted">Upload a spinning product video, or just an image. A video plays in the hero. An image floats and turns gently in 3D.</p>

            <div className="cc-media">
              <label className="cc-field">Image (PNG with a transparent background looks best)
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && void upload("image", e.target.files[0])} />
              </label>
              {progress.image ? <div className="cc-bar"><span style={{ width: `${progress.image}%` }} /></div> : null}
              <label className="cc-check"><input type="checkbox" checked={autoCut} onChange={(e) => setAutoCut(e.target.checked)} /> Remove a plain background automatically when I upload a photo (JPG/WebP)</label>
              {p.imageUrl ? <button type="button" className="cc-btn cc-small" onClick={() => void cutOut(p.imageUrl as string)}>Remove background from this image</button> : null}
              <label className="cc-field">…or image URL<input value={p.imageUrl ?? ""} onChange={(e) => set("imageUrl", e.target.value || undefined)} placeholder="https://…" /></label>
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="cc-preview" src={p.imageUrl} alt="" />
              ) : null}
            </div>

            <div className="cc-media">
              <label className="cc-field">Spinning video
                <input type="file" accept="video/mp4,video/webm" onChange={(e) => e.target.files?.[0] && void upload("video", e.target.files[0])} />
              </label>
              {progress.video ? <div className="cc-bar"><span style={{ width: `${progress.video}%` }} /></div> : null}
              <label className="cc-field">…or video URL (mp4 or webm)<input value={p.videoUrl ?? ""} onChange={(e) => { set("videoUrl", e.target.value || undefined); if (e.target.value) set("video", undefined); }} placeholder="https://…" /></label>
              {mediaMode === "bundled" ? <p className="cc-muted">Using the bundled clip <code>{p.video}</code>. Upload a video to replace it.</p> : null}
              {p.videoUrl || p.video ? (
                <>
                  <label className="cc-field">How is the background handled?
                    <select value={p.videoMode ?? (p.video ? "matte" : "key")} onChange={(e) => set("videoMode", e.target.value as "matte" | "key")}>
                      <option value="key">Plain background: remove it automatically</option>
                      <option value="matte">Already transparent (colour and matte side by side)</option>
                    </select>
                    <small>Automatic removal works best when the video has one flat, plain background colour.</small>
                  </label>
                  <label className="cc-field">Shape (width ÷ height of the product)
                    <input type="number" step="0.01" min="0.1" value={p.videoAspect ?? 1} onChange={(e) => set("videoAspect", Number(e.target.value) || 1)} />
                    <small>Filled in automatically for uploads.</small>
                  </label>
                  <button type="button" className="cc-btn cc-small cc-danger" onClick={() => setP((cur) => (cur ? { ...cur, video: undefined, videoUrl: undefined } : cur))}>Remove video</button>
                </>
              ) : null}
            </div>
            {!canPublish ? <p className="cc-muted">Uploads save to Firebase Storage once Firebase is connected and you are signed in. Until then you can paste URLs.</p> : null}
          </div>

          <div className="cc-card">
            <h2>Where you found it <span className="cc-pill">private</span></h2>
            <p className="cc-muted">Only shown here and in Orders. Never on the website.</p>
            <label className="cc-field">Product URL<input value={source.sourceUrl} onChange={(e) => setSource({ ...source, sourceUrl: e.target.value })} placeholder="https://supplier.com/item/123" /></label>
            <label className="cc-field">Note<textarea value={source.note} onChange={(e) => setSource({ ...source, note: e.target.value })} placeholder="Supplier name, cost price, shipping time…" /></label>
            {source.sourceUrl ? <a className="cc-link" href={source.sourceUrl} target="_blank" rel="noreferrer">Open source ↗</a> : null}
          </div>
        </div>
      </div>
    </>
  );
}
