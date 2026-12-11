import { useState } from "react";

// <img> that falls back to a coloured tile with the first letter if the photo fails to load
const Photo = ({ src, alt = "", label = "", className = "", imgClassName = "" }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-chili to-mango ${className}`}>
      {!failed && src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover ${imgClassName}`}
        />
      )}
      {(failed || !src) && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-paper/80 text-2xl">
          {(label || alt).trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
};

export default Photo;