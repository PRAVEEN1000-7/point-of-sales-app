import { useState } from "react";
import { resolveImageUrl } from "../api/client";

/**
 * Renders a product image with a graceful fallback: if the image fails to load
 * (e.g. offline, or a broken URL), it shows a warm placeholder card with the
 * product's initial, so the grid never shows broken-image icons.
 */
export function ProductImage({
  src,
  name,
  className = "",
}: {
  src: string | null | undefined;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveImageUrl(src);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  if (!resolved || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-crust-200 to-crust-400 ${className}`}
        aria-label={name}
      >
        <span className="font-display text-4xl font-bold text-white/90 drop-shadow">{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
