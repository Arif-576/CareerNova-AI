"use client";

import { useState } from "react";
import { Clock3, ExternalLink, Play, Sparkles, X } from "lucide-react";
import thumbDataImg from "@/assets/images/thumb_data_sql_1796883549603.jpg";
import thumbDesignImg from "@/assets/images/thumb_design_ux_1796883548612.jpg";
import thumbProductImg from "@/assets/images/thumb_product_career_1796883549544.jpg";
import thumbSoftwareImg from "@/assets/images/thumb_software_ai_1796883549030.jpg";
import { getCourseThumbnailKey, type CourseThumbnailKey } from "@/lib/learning-catalog";

const THUMBNAILS: Record<CourseThumbnailKey, string> = {
  software: thumbSoftwareImg.src,
  data: thumbDataImg.src,
  design: thumbDesignImg.src,
  product: thumbProductImg.src,
};

export function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    let id = "";
    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.replace(/^\//, "").split("/")[0] || "";
    } else if (u.hostname.includes("youtube.com")) {
      id = u.searchParams.get("v") || "";
      if (!id && u.pathname.startsWith("/embed/")) {
        id = u.pathname.split("/")[2] || "";
      }
    }
    if (id && /^[a-zA-Z0-9_-]{6,16}$/.test(id)) {
      return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
    }
  } catch {
    return null;
  }
  return null;
}

function getProviderMonogram(provider?: string): { code: string; accent: string } {
  const p = String(provider || "").toLowerCase();
  if (p.includes("google")) return { code: "G", accent: "#2563eb" };
  if (p.includes("freecodecamp")) return { code: "fC", accent: "#059669" };
  if (p.includes("figma")) return { code: "Fg", accent: "#7c3aed" };
  if (p.includes("kaggle")) return { code: "Kg", accent: "#0284c7" };
  if (p.includes("aws")) return { code: "AWS", accent: "#ea580c" };
  if (p.includes("next")) return { code: "Nx", accent: "#0f172a" };
  if (p.includes("yc") || p.includes("combinator")) return { code: "YC", accent: "#f97316" };
  if (p.includes("atlassian")) return { code: "At", accent: "#2563eb" };
  if (p.includes("sql")) return { code: "SQL", accent: "#0891b2" };
  if (p.includes("mdn")) return { code: "MDN", accent: "#4f46e5" };
  return { code: (provider || "CN").slice(0, 2).toUpperCase(), accent: "#2563eb" };
}

export function CourseThumbnailVideo({
  title,
  videoTitle,
  videoUrl,
  duration,
  difficulty,
  provider,
  path,
  thumbnailKey,
  compact = false,
  playing: controlledPlaying,
  onTogglePlay,
}: {
  title: string;
  videoTitle?: string;
  videoUrl: string;
  duration: string;
  difficulty: string;
  provider?: string;
  path?: string;
  thumbnailKey?: CourseThumbnailKey;
  compact?: boolean;
  playing?: boolean;
  onTogglePlay?: (next: boolean) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [internalPlaying, setInternalPlaying] = useState(false);
  const isPlaying = controlledPlaying ?? internalPlaying;
  const setIsPlaying = onTogglePlay ?? setInternalPlaying;

  const key = getCourseThumbnailKey({ path, thumbnailKey });
  const src = THUMBNAILS[key];
  const shortDuration = duration.split("·")[0]?.trim() || duration;
  const embedUrl = getYouTubeEmbedUrl(videoUrl);
  const monogram = getProviderMonogram(provider);

  if (isPlaying && embedUrl) {
    return (
      <div className={`video-thumb-card is-playing ${compact ? "compact" : ""}`}>
        <iframe
          src={embedUrl}
          title={videoTitle || title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="video-embed-frame"
        />
        <div className="video-embed-controls">
          <a href={videoUrl} target="_blank" rel="noreferrer" className="video-embed-ext">
            YouTube <ExternalLink size={11} />
          </a>
          <button
            type="button"
            className="video-embed-close"
            onClick={() => setIsPlaying(false)}
            aria-label={`Close video player for ${title}`}
          >
            <X size={13} />
          </button>
        </div>
      </div>
    );
  }

  if (!embedUrl) {
    return (
      <a
        href={videoUrl}
        target="_blank"
        rel="noreferrer"
        className={`video-thumb-card ${compact ? "compact" : ""}`}
        aria-label={`Watch video: ${videoTitle || title} (${shortDuration}, ${difficulty})`}
      >
        {!imgFailed && (
          <img
            src={src}
            alt={videoTitle || title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        )}
        <div className="video-thumb-scrim" aria-hidden="true" />
        {provider && (
          <div className="video-provider-chip">
            <span className="video-provider-mark" style={{ background: monogram.accent }}>
              {monogram.code}
            </span>
            <span>{provider}</span>
          </div>
        )}
        <span className="video-thumb-play" aria-hidden="true">
          <Play size={compact ? 18 : 22} fill="currentColor" />
        </span>
        <div className="video-thumb-bar">
          <span className="video-thumb-meta">
            <Clock3 size={12} /> {shortDuration}
          </span>
          <span className="video-thumb-sep" aria-hidden="true">
            ·
          </span>
          <span className="video-thumb-meta">{difficulty}</span>
          <span className="video-thumb-sep" aria-hidden="true">
            ·
          </span>
          <span className="video-thumb-meta" style={{ color: "#93c5fd" }}>
            <Sparkles size={11} /> Watch
          </span>
        </div>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsPlaying(true)}
      className={`video-thumb-card ${compact ? "compact" : ""}`}
      aria-label={`Play embedded video: ${videoTitle || title} (${shortDuration}, ${difficulty})`}
    >
      {!imgFailed && (
        <img
          src={src}
          alt={videoTitle || title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      )}
      <div className="video-thumb-scrim" aria-hidden="true" />
      {provider && (
        <div className="video-provider-chip">
          <span className="video-provider-mark" style={{ background: monogram.accent }}>
            {monogram.code}
          </span>
          <span>{provider}</span>
        </div>
      )}
      <span className="video-thumb-play" aria-hidden="true">
        <Play size={compact ? 18 : 22} fill="currentColor" />
      </span>
      <div className="video-thumb-bar">
        <span className="video-thumb-meta">
          <Clock3 size={12} /> {shortDuration}
        </span>
        <span className="video-thumb-sep" aria-hidden="true">
          ·
        </span>
        <span className="video-thumb-meta">{difficulty}</span>
        <span className="video-thumb-sep" aria-hidden="true">
          ·
        </span>
        <span className="video-thumb-meta" style={{ color: "#93c5fd" }}>
          <Sparkles size={11} /> Play
        </span>
      </div>
    </button>
  );
}
