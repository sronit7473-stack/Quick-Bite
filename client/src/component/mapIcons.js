import L from "leaflet";

// Emoji pins: no image files, so they work with Vite and in production builds
export const pin = (emoji, color, size = 36) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.47)}px">${emoji}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

export const restaurantIcon = pin("🍴", "#f2a93b");
export const homeIcon = pin("🏠", "#4c7a5e");
export const riderIcon = pin("🛵", "#e8491d", 42);
export const youIcon = pin("📍", "#1c1917", 34);

export const DEFAULT_CENTER = { lat: 26.6646, lng: 87.2718 }; // tahariI