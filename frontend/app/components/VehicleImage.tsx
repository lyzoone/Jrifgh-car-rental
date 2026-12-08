"use client";

import type { CSSProperties } from "react";

type VehicleImageProps = {
  src: string;
  fallbackSrc?: string;
  alt: string;
  style?: CSSProperties;
  className?: string;
};

export default function VehicleImage({
  src,
  fallbackSrc,
  alt,
  style,
  className,
}: VehicleImageProps) {
  return (
    <img
      src={src}
      alt={alt}
      style={style}
      className={className}
      onError={(event) => {
        const image = event.currentTarget;
        if (fallbackSrc && image.dataset.fallbackApplied !== "true") {
          image.dataset.fallbackApplied = "true";
          image.src = fallbackSrc;
        } else {
          image.style.display = "none";
        }
      }}
    />
  );
}
