"use client";

import { useState } from "react";
import Image from "next/image";

/** Remote storage/CDN hosts — avoid next/image (400/500 when host isn't allowlisted). */
function isStorageOrCdnUrl(src) {
  if (typeof src !== "string") return false;
  return (
    src.includes("images.unsplash.com") ||
    src.includes(".r2.dev") ||
    src.includes("e2enetworks.net") ||
    src.includes("amazonaws.com") ||
    src.includes(".s3.") ||
    src.includes("/uploads/") ||
    src.includes("localhost:8080") ||
    src.includes("127.0.0.1:8080")
  );
}

function needsNativeImg(src) {
  if (typeof src !== "string") return true;
  if (src.startsWith("data:") || src.startsWith("blob:")) return true;
  return isStorageOrCdnUrl(src);
}

/** Photo wrapper with broken-url fallback. Storage URLs use native <img>. */
export default function PropertyPhoto({
  src,
  alt = "",
  className = "",
  fill,
  width,
  height,
  sizes,
  priority,
  ...props
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#EDE6DF] text-sm text-[#8A6A55] ${className}`}
        style={
          fill
            ? { position: "absolute", inset: 0 }
            : { width, height }
        }
        role="img"
        aria-label={alt || "Photo unavailable"}
      >
        Photo unavailable
      </div>
    );
  }

  if (needsNativeImg(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- storage CDNs bypass next/image host checks
      <img
        src={src}
        alt={alt}
        className={className}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        sizes={sizes}
        onError={() => setFailed(true)}
        style={
          fill
            ? { position: "absolute", inset: 0, width: "100%", height: "100%" }
            : undefined
        }
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        {...props}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      fill={fill}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}
