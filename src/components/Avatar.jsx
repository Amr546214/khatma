import { useState } from "react";

export default function Avatar({ src, name, size = "md", className = "" }) {
  const [imageError, setImageError] = useState(false);

  const initials = (() => {
    const clean = (name || "").trim();
    return clean ? clean.slice(0, 2) : "؟";
  })();

  const shouldShowImage = src && !imageError;

  return (
    <div className={`avatar avatar-${size} ${className}`}>
      {shouldShowImage ? (
        <img
          src={src}
          alt={name || "avatar"}
          onError={() => setImageError(true)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}