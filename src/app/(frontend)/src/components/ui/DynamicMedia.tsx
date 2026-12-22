"use client";

import React from "react";
import Image from "next/image";

export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url, "https://youtube.com");
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        const id = parsed.searchParams.get("v");
        return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
      }
      const parts = parsed.pathname.split("/").filter(Boolean);
      if ((parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") && parts[1]) {
        return /^[a-zA-Z0-9_-]{6,15}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isVideoSource(url: string, mediaType?: string): boolean {
  if (mediaType === "video") return true;
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
}

export interface DynamicMediaProps {
  mediaType?: "image" | "video" | "youtube";
  src: string;
  poster?: string;
  alt: string;
  allowYoutubeRedirect?: boolean;
  className?: string;
  priority?: boolean;
  sizes?: string;
  controls?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
}

export function DynamicMedia({
  mediaType,
  src,
  poster,
  alt,
  allowYoutubeRedirect = true,
  className = "w-full h-full object-cover",
  priority = false,
  sizes = "100vw",
  controls = true,
  autoPlay = false,
  loop = true,
  muted = true,
}: DynamicMediaProps) {
  const youtubeId =
    mediaType === "youtube" || !mediaType ? extractYoutubeId(src) : null;

  if (youtubeId) {
    return (
      <div className="relative h-full w-full bg-neutral-950">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`}
          title={alt || "Embedded video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full border-0"
        />
        {allowYoutubeRedirect && (
          <a
            href={`https://www.youtube.com/watch?v=${youtubeId}`}
            target="_blank"
            rel="noreferrer"
            className="absolute top-3 right-3 z-20 rounded-full bg-neutral-950/85 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-lime-300 backdrop-blur-md transition-colors hover:bg-neutral-950"
          >
            Watch on YouTube ↗
          </a>
        )}
      </div>
    );
  }

  if (isVideoSource(src, mediaType)) {
    return (
      <video
        src={src}
        poster={poster}
        controls={controls}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        playsInline
        preload="metadata"
        className={className}
      />
    );
  }

  return (
    <Image
      src={src || "/images/img1.jpg"}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
    />
  );
}
