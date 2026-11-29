"use client";

import { useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { slugify } from "@/lib/control/types";

export default function CategoriesPage() {
  const { draft, edit } = useControl();
  const [name, setName] = useState("");
  if (!draft) return null;

  const add = () => {
    const slug = slugify(name);
    if (!name.trim() || !slug || draft.categories.some((c) => c.slug === slug)) return;
    edit((d) => ({ ...d, categories: [...d.categories, { slug, name: name.trim() }] }));
    setName("");
  };

  return (
    <>
      <div className="cc-head"><h1>Categories</h1></div>
      <div className="cc-card">
        <h2>Add a category</h2>
        <div className="cc-actions">
          <input className="cc-input" style={{ maxWidth: 320 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Fitness" onKeyDown={(e) => e.key === "Enter" && add()} />
          <button className="cc-btn cc-primary" onClick={add}>Add</button>
        </div>
      </div>
      <div className="cc-list">
        {draft.categories.map((c, i) => {
          const count = draft.products.filter((p) => p.collection === c.slug).length;
          return (
            <div className="cc-item" key={c.slug}>
              <div className="cc-row" style={{ alignItems: "end" }}>
                <label className="cc-field">Name
                  <input value={c.name} onChange={(e) => edit((d) => ({ ...d, categories: d.categories.map((x) => (x.slug === c.slug ? { ...x, name: e.target.value } : x)) }))} />
                </label>
                <div className="cc-muted">/collections/{c.slug} · {count} product{count === 1 ? "" : "s"}</div>
                <div className="cc-actions">
                  <button className="cc-btn cc-small" disabled={i === 0} onClick={() => edit((d) => { const a = [...d.categories]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { ...d, categories: a }; })}>↑</button>
                  <button className="cc-btn cc-small" disabled={i === draft.categories.length - 1} onClick={() => edit((d) => { const a = [...d.categories]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { ...d, categories: a }; })}>↓</button>
                  <button className="cc-btn cc-small cc-danger" disabled={count > 0} title={count > 0 ? "Move its products to another category first" : ""} onClick={() => edit((d) => ({ ...d, categories: d.categories.filter((x) => x.slug !== c.slug) }))}>Delete</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
