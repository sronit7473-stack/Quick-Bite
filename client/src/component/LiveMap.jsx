import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { restaurantIcon, homeIcon, riderIcon, DEFAULT_CENTER } from "./mapIcons.js";

const OSM = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

// Leaflet measures its container once; if the container resizes (tabs, layout), tell it.
const FixSize = () => {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200);
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
  }, [map]);
  return null;
};

// Fit all pins once when the set of pins changes (not on every GPS tick, so users can still pan)
const FitOnce = ({ points, fitKey }) => {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 15);
    else map.fitBounds(points, { padding: [50, 50], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
};

// Glides the rider marker between GPS fixes instead of jumping
const SmoothMarker = ({ position, icon, children }) => {
  const markerRef = useRef(null);
  const from = useRef(position);
  const raf = useRef(0);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const start = from.current;
    const t0 = performance.now();
    const dur = 1800;
    cancelAnimationFrame(raf.current);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      marker.setLatLng([start.lat + (position.lat - start.lat) * k, start.lng + (position.lng - start.lng) * k]);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else from.current = position;
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [position]);

  return (
    <Marker ref={markerRef} position={[from.current.lat, from.current.lng]} icon={icon} zIndexOffset={1000}>
      {children}
    </Marker>
  );
};

/**
 * restaurant, customer, rider: { lat, lng } or null/undefined
 * routeTo: draw a dashed line from rider to this target ("restaurant" | "customer" | null)
 */
const LiveMap = ({ restaurant, customer, rider, routeTo, height = "h-96", className = "" }) => {
  const pts = [];
  if (restaurant) pts.push([restaurant.lat, restaurant.lng]);
  if (customer) pts.push([customer.lat, customer.lng]);
  if (rider) pts.push([rider.lat, rider.lng]);
  const fitKey = `${!!restaurant}-${!!customer}-${!!rider}`;

  const target = routeTo === "restaurant" ? restaurant : routeTo === "customer" ? customer : null;
  const center = pts[0] ? { lat: pts[0][0], lng: pts[0][1] } : DEFAULT_CENTER;

  return (
    <div className={`${height} ${className} rounded-2xl overflow-hidden border border-ink/10 relative z-0`}>
      <MapContainer center={[center.lat, center.lng]} zoom={14} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer {...OSM} />
        <FixSize />
        <FitOnce points={pts} fitKey={fitKey} />

        {restaurant && (
          <Marker position={[restaurant.lat, restaurant.lng]} icon={restaurantIcon}>
            <Popup>{restaurant.name || "Restaurant"}</Popup>
          </Marker>
        )}
        {customer && (
          <Marker position={[customer.lat, customer.lng]} icon={homeIcon}>
            <Popup>Delivery location</Popup>
          </Marker>
        )}
        {rider && target && (
          <Polyline
            positions={[[rider.lat, rider.lng], [target.lat, target.lng]]}
            pathOptions={{ color: "#e8491d", dashArray: "6 9", weight: 3, opacity: 0.85 }}
          />
        )}
        {rider && (
          <SmoothMarker position={rider} icon={riderIcon}>
            <Popup>Rider</Popup>
          </SmoothMarker>
        )}
      </MapContainer>
    </div>
  );
};

export default LiveMap;