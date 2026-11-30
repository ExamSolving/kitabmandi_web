import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

/**
 * Social share image (Open Graph + X/Twitter), generated once at build time with next/og.
 * Satori only reads TTF/OTF/WOFF, so the WOFF copies in src/assets/og are used here.
 * Satori cannot shape Devanagari, so the Hindi tagline is a pre-rendered image
 * (src/assets/og/tagline-hi.png, 812×81, rendered in Chromium with Poppins Devanagari).
 */
export const ogImageSize = { width: 1200, height: 630 };
export const ogImageAlt = "KitabMandi: buy and sell used books with students near you";

async function readAsset(path: string): Promise<ArrayBuffer> {
  const file = await readFile(join(process.cwd(), "src/assets", path));
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
}

/** Cached so the image routes stay prerendered under Cache Components (file reads count as uncached I/O). */
async function loadOgAssets() {
  "use cache";
  cacheLife("max");

  const [fraunces, poppins, poppinsSemibold, poppinsRupee, mark, tagline] = await Promise.all([
    readAsset("og/fraunces-latin-600.woff"),
    readAsset("og/poppins-latin-500.woff"),
    readAsset("og/poppins-latin-600.woff"),
    readAsset("og/poppins-rupee-600.woff"),
    readAsset("brand/kitabmandi-mark.png"),
    readAsset("og/tagline-hi.png"),
  ]);
  const toDataUrl = (png: ArrayBuffer) => `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
  return { fraunces, poppins, poppinsSemibold, poppinsRupee, markSrc: toDataUrl(mark), taglineSrc: toDataUrl(tagline) };
}

const GREEN = "#1b5e20";
const SAFFRON = "#f07800";
const INK = "#0f1f17";

export async function renderOgImage() {
  const { fraunces, poppins, poppinsSemibold, poppinsRupee, markSrc, taglineSrc } = await loadOgAssets();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: "#fbf8f2",
          fontFamily: "Poppins",
          color: INK,
        }}
      >
        <div style={{ display: "flex", width: "100%", height: 30 }}>
          {Array.from({ length: 43 }, (_, index) => (
            <div
              key={index}
              style={{
                width: 28,
                height: 30,
                flexShrink: 0,
                background: index % 2 === 0 ? GREEN : "#ff8f1f",
                borderBottomLeftRadius: 14,
                borderBottomRightRadius: 14,
              }}
            />
          ))}
        </div>

        <div style={{ display: "flex", flex: 1, position: "relative", padding: "46px 72px 54px" }}>
          <div style={{ display: "flex", flexDirection: "column", width: 690 }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- Satori renders plain <img> */}
              <img src={markSrc} width={82} height={82} />
              <div style={{ display: "flex", marginLeft: 14, fontFamily: "Fraunces", fontSize: 50, letterSpacing: -1 }}>
                <span style={{ color: GREEN }}>Kitab</span>
                <span style={{ color: SAFFRON }}>Mandi</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                marginTop: 34,
                fontFamily: "Fraunces",
                fontSize: 66,
                lineHeight: 1.04,
                letterSpacing: -2,
              }}
            >
              Buy &amp; sell used books with students near you
            </div>

            <div style={{ display: "flex", marginTop: 22 }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img> */}
              <img src={taglineSrc} width={406} height={41} alt={siteConfig.taglineHindi} />
            </div>

            <div style={{ display: "flex", alignItems: "center", marginTop: "auto" }}>
              <div
                style={{
                  display: "flex",
                  padding: "12px 26px",
                  borderRadius: 999,
                  background: GREEN,
                  color: "#ffffff",
                  fontSize: 24,
                  fontWeight: 600,
                }}
              >
                Free on Google Play
              </div>
              <div style={{ display: "flex", marginLeft: 20, fontSize: 23, color: "#4d5b53" }}>
                Textbooks · Notes · Exam books
              </div>
            </div>
          </div>

          <PhoneSketch />
        </div>
      </div>
    ),
    {
      ...ogImageSize,
      fonts: [
        { name: "Fraunces", data: fraunces, weight: 600, style: "normal" },
        { name: "Poppins", data: poppins, weight: 500, style: "normal" },
        { name: "Poppins", data: poppinsSemibold, weight: 600, style: "normal" },
        // ₹ only; Satori falls back to it for the rupee sign in prices.
        { name: "PoppinsRupee", data: poppinsRupee, weight: 600, style: "normal" },
      ],
    },
  );
}

/** Simplified app home screen for the share image. */
function PhoneSketch() {
  const cards = [
    { price: "₹350", title: "Physics Class 12", cover: "linear-gradient(150deg, #1e3a8a, #2f6fe4)" },
    { price: "₹180", title: "NEET Biology Notes", cover: "linear-gradient(150deg, #14532d, #2f9e58)" },
  ];

  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        top: 34,
        display: "flex",
        width: 310,
        height: 620,
        padding: 11,
        borderRadius: 50,
        background: "#141917",
        boxShadow: "0 30px 60px -18px rgba(16, 40, 22, 0.45)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: "34px 16px 0",
          borderRadius: 40,
          background: "#f3f5f9",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 40,
            padding: "0 14px",
            borderRadius: 13,
            background: "#ffffff",
            color: "#9ca3af",
            fontSize: 13,
          }}
        >
          Search books, notes, stationery...
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 14,
            padding: "16px 18px",
            height: 122,
            borderRadius: 20,
            background: "linear-gradient(135deg, #0e3f1e, #1b5e20 55%, #2e7d32)",
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>
            Textbooks, notes &amp; more — from students near you
          </div>
          <div style={{ display: "flex", marginTop: "auto" }}>
            <div
              style={{
                display: "flex",
                padding: "5px 13px",
                borderRadius: 999,
                background: "#ffffff",
                color: GREEN,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Sell a book
            </div>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 18, fontSize: 16, fontWeight: 600 }}>Popular Near You</div>

        <div style={{ display: "flex", marginTop: 10 }}>
          {cards.map((card, index) => (
            <div
              key={card.title}
              style={{
                display: "flex",
                flexDirection: "column",
                width: 128,
                marginLeft: index === 0 ? 0 : 12,
                borderRadius: 15,
                background: "#ffffff",
                overflow: "hidden",
                boxShadow: "0 6px 16px rgba(0, 0, 0, 0.06)",
              }}
            >
              <div style={{ display: "flex", height: 96, alignItems: "center", justifyContent: "center", background: "#ece4d6" }}>
                <div style={{ display: "flex", width: 44, height: 58, borderRadius: 4, background: card.cover }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", padding: "8px 10px 12px" }}>
                <div style={{ display: "flex", fontSize: 16, fontWeight: 600, color: GREEN }}>{card.price}</div>
                <div style={{ display: "flex", fontSize: 11.5, color: INK }}>{card.title}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
