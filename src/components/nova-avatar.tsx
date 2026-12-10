"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import novaAvatarImg from "@/assets/images/nova_mentor_avatar_1796795950062.jpg";

export function NovaAvatar({
  size = 44,
  alt = "Nova AI Career Mentor",
}: {
  size?: number;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className="nova-avatar-frame"
      style={{ width: size, height: size }}
    >
      {failed ? (
        <span className="nova-avatar-fallback" aria-hidden="true">
          <Sparkles size={Math.round(size * 0.44)} />
        </span>
      ) : (
        <img
          src={novaAvatarImg.src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      )}
    </span>
  );
}
