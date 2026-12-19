"use client";

import { useState } from "react";

type Photo = {
  id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
};

type Props = {
  vehicleName: string;
  photos: Photo[];
  fallbackImages: string[];
};

export default function VehicleGallery({ vehicleName, photos, fallbackImages }: Props) {
  const orderedPhotos = [...photos].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order,
  );
  const images = orderedPhotos.length
    ? orderedPhotos.map((photo) => ({
        key: photo.id,
        src: photo.image_url,
        alt: photo.alt_text || vehicleName,
      }))
    : fallbackImages.map((src, index) => ({
        key: src,
        src,
        alt: `${vehicleName} view ${index + 1}`,
      }));
  const [activeIndex, setActiveIndex] = useState(0);
  const active = images[activeIndex] ?? images[0];

  if (!active) {
    return (
      <div style={{ minHeight: 300, display: "grid", placeItems: "center", borderRadius: 14, background: "linear-gradient(135deg, #e5f0f1, #cbdfe2)", color: "#075d6b", fontWeight: 700 }}>
        PHOTO COMING SOON
      </div>
    );
  }

  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ overflow: "hidden", borderRadius: 14, background: "#eef3f4" }}>
        <img
          key={active.key}
          src={active.src}
          alt={active.alt}
          style={{ display: "block", width: "100%", height: "clamp(260px, 42vw, 460px)", objectFit: "cover" }}
        />
      </div>
      {images.length > 1 && (
        <div aria-label="More vehicle photos" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 9, marginTop: 10 }}>
          {images.map((image, index) => (
            <button
              key={image.key}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={activeIndex === index}
              style={{ padding: 0, border: activeIndex === index ? "2px solid #08717d" : "2px solid transparent", borderRadius: 8, overflow: "hidden", background: "#eef3f4", cursor: "pointer" }}
            >
              <img src={image.src} alt="" style={{ display: "block", width: "100%", height: 76, objectFit: "cover" }} />
            </button>
          ))}
        </div>
      )}
      <p style={{ margin: "8px 0 0", color: "#718087", fontSize: 12 }}>
        {images.length} {images.length === 1 ? "photo" : "photos"} · Select a thumbnail to view
      </p>
    </div>
  );
}
