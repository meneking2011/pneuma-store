"use client";

import Link from "next/link";
import { useState } from "react";
import { useMyAffiliate } from "@/lib/affiliate/useMyAffiliate";
import { useStore } from "@/components/store/StoreProvider";

type Block = { title: string; text: string };

const build = (link: string, code: string): { group: string; blocks: Block[] }[] => [
  {
    group: "Captions you can post",
    blocks: [
      { title: "Back pain / posture", text: `Sitting all day and your back is paying for it? I found Pneuma, a store built around sleep and back recovery. Use my link or code ${code} to see the range: ${link}\n\n#backpain #posture #sleepbetter #recovery` },
      { title: "Better sleep", text: `Waking up tired is not normal. These sleep and neck recovery products from Pneuma made a difference for me. Have a look: ${link}\n\n#sleeptips #neckpain #wellness #bedtimeroutine` },
      { title: "Solar and power cuts", text: `Light cuts again? Pneuma has solar lamps and power gadgets that keep you going. See what is available: ${link}\n\n#solar #powercut #offgrid #smartliving` },
    ],
  },
  {
    group: "Short messages (WhatsApp, DM, status)",
    blocks: [
      { title: "WhatsApp to a friend", text: `Hey! I found a store called Pneuma with sleep and back recovery products and solar gadgets. Take a look: ${link}` },
      { title: "WhatsApp status", text: `Back pain, bad sleep or power cuts? Pneuma has you covered. Tap my link: ${link}` },
      { title: "Reply to \"where did you get it?\"", text: `It is from Pneuma, here is the link: ${link}. It ships worldwide, and you can track your order after paying.` },
    ],
  },
  {
    group: "Short video ideas (15 to 30 seconds)",
    blocks: [
      { title: "Unboxing", text: "Show the box arriving, open it, say what it is and who it helps. End with: link in my bio." },
      { title: "Before and after your day", text: "Show a long day (desk, commute, power cut), then how the product helps in the evening. One sentence on the result." },
      { title: "Three reasons", text: "Hold the product and give three quick reasons you like it. Put the price and link on screen at the end." },
    ],
  },
  {
    group: "Honest rules (keeps you and the store safe)",
    blocks: [
      { title: "Do", text: "Say you earn a commission when someone buys through your link. Only say what you have seen or tried yourself. Use your own link or code." },
      { title: "Do not", text: "Do not promise medical cures. Do not post your link in groups that ban promotion. Do not buy through your own link." },
    ],
  },
];

export default function AffiliateKit() {
  const { aff, ready } = useMyAffiliate();
  const { products } = useStore();
  const [copied, setCopied] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const code = aff?.code ?? "YOURCODE";
  const link = `${origin}/?ref=${code}`;
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      /* the text is still visible to copy by hand */
    }
  };

  return (
    <main className="inner">
      <div className="aff-card glass">
        <h1>Affiliate starter kit</h1>
        <p>Ready-to-use captions, messages and video ideas. Tap Copy and post.</p>
        {ready && !aff ? (
          <p>Your own link and code are filled in automatically once you <Link href="/affiliate">join the programme</Link>. Until then these show a placeholder.</p>
        ) : (
          <p>Your link: <b className="kit-link">{link}</b></p>
        )}
      </div>
      {products.length > 0 ? (
        <div className="aff-card glass">
          <h2>Your products: pictures, videos and captions</h2>
          <p>Every product in the store, with its own link. Tap and hold a picture to save it, or open it to download.</p>
          {products.map((pr) => {
            const plink = `${origin}/product/${pr.slug}?ref=${code}`;
            const text = `${pr.title}${pr.tagline ? ` - ${pr.tagline}` : ""}\n\n${(pr.benefits ?? []).slice(0, 3).map((b) => `✔ ${b}`).join("\n")}${pr.benefits?.length ? "\n\n" : ""}Get yours here: ${plink}`;
            const video = pr.videoUrl || (pr.video ? `${pr.video}.mp4` : "");
            return (
              <div className="kit-block kit-product" key={pr.id}>
                <b>{pr.title}</b>
                {pr.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pr.imageUrl} alt="" loading="lazy" />
                ) : null}
                <p>{text}</p>
                <div className="kit-actions">
                  <button type="button" className="btn-glass" onClick={() => copy("p" + pr.id, text)}>{copied === "p" + pr.id ? "Copied ✓" : "Copy caption"}</button>
                  <button type="button" className="btn-glass" onClick={() => copy("l" + pr.id, plink)}>{copied === "l" + pr.id ? "Copied ✓" : "Copy link"}</button>
                  {pr.imageUrl ? <a className="btn-glass" href={pr.imageUrl} target="_blank" rel="noreferrer">Open picture</a> : null}
                  {video ? <a className="btn-glass" href={video} target="_blank" rel="noreferrer">Open video</a> : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {build(link, code).map((g) => (
        <div className="aff-card glass" key={g.group}>
          <h2>{g.group}</h2>
          {g.blocks.map((b) => {
            const id = g.group + b.title;
            return (
              <div className="kit-block" key={id}>
                <b>{b.title}</b>
                <p>{b.text}</p>
                <button type="button" className="btn-glass" onClick={() => copy(id, b.text)}>{copied === id ? "Copied ✓" : "Copy"}</button>
              </div>
            );
          })}
        </div>
      ))}
      <p className="inner-note" style={{ textAlign: "center" }}><Link href="/affiliate/dashboard">Back to my dashboard</Link></p>
    </main>
  );
}
