"use client";

import Link from "next/link";
import { useControl } from "@/lib/control/ControlProvider";
import { formatBase as formatMoney } from "@/lib/currency/store";
import { categoryName } from "@/lib/catalog/types";

export default function ProductsPage() {
  const { draft, edit, privates } = useControl();
  if (!draft) return null;

  return (
    <>
      <div className="cc-head">
        <h1>Products</h1>
        <Link href="/control-center/products/new" className="cc-btn cc-primary">+ Add product</Link>
      </div>
      <div className="cc-tablewrap">
        <table className="cc-table">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Found at</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {draft.products.length === 0 ? (
              <tr><td colSpan={7} className="cc-muted">No products yet. Add your first one.</td></tr>
            ) : null}
            {draft.products.map((p) => {
              const src = privates.sources[p.id]?.sourceUrl;
              return (
                <tr key={p.id}>
                  <td>
                    <div className="cc-actions" style={{ flexWrap: "nowrap", alignItems: "center" }}>
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="cc-thumb" src={p.imageUrl} alt="" />
                      ) : (
                        <span className="cc-thumb" />
                      )}
                      <div><b>{p.title}</b><div className="cc-muted" style={{ fontSize: 11 }}>{p.id}</div></div>
                    </div>
                  </td>
                  <td>{categoryName(draft.categories, p.collection)}</td>
                  <td>{formatMoney(p.price)}</td>
                  <td>{p.stock}</td>
                  <td>{src ? <a className="cc-link" href={src} target="_blank" rel="noreferrer">Open source ↗</a> : <span className="cc-muted">—</span>}</td>
                  <td>
                    <button className={`cc-pill ${p.hidden ? "warn" : "ok"}`} style={{ border: 0, cursor: "pointer" }} onClick={() => edit((d) => ({ ...d, products: d.products.map((x) => (x.id === p.id ? { ...x, hidden: !x.hidden } : x)) }))}>
                      {p.hidden ? "Hidden" : "Visible"}
                    </button>
                  </td>
                  <td><Link href={`/control-center/products/${p.id}`} className="cc-btn cc-small">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="cc-muted">Changes appear on the live site after you press Publish. Hidden products stay here but are not shown in the shop.</p>
    </>
  );
}
