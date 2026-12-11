import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Loader2 } from "lucide-react";
import { homeIcon, DEFAULT_CENTER } from "./mapIcons.js";
import toast from "react-hot-toast";

const Recenter = ({ value }) => {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    map.setView([value.lat, value.lng], first.current ? 15 : map.getZoom());
    first.current = false;
    setTimeout(() => map.invalidateSize(), 200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.lat, value.lng]);
  return null;
};

const ClickToSet = ({ onChange }) => {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
};

// Delivery-point picker: tap the map or drag the pin. Starts at the user's GPS if allowed.
// `value` is always set, so every order carries coordinates and can be tracked live.
const LocationPicker = ({ value, onChange }) => {
  const [locating, setLocating] = useState(false);
  const asked = useRef(false);

  const locate = (silent = false) => {
    if (!navigator.geolocation) {
      if (!silent) toast.error("Your browser doesn't support location. Drag the pin instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        if (!silent) toast.success("Pin moved to your location");
      },
      () => {
        setLocating(false);
        if (!silent) toast.error("Couldn't read your location. Drag the pin to your door instead.");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    locate(true); // try once automatically, quietly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = value || DEFAULT_CENTER;

  return (
    <div>
      <div className="h-56 rounded-xl overflow-hidden border border-ink/15 relative z-0">
        <MapContainer center={[pos.lat, pos.lng]} zoom={15} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
          <Recenter value={pos} />
          <ClickToSet onChange={onChange} />
          <Marker
            position={[pos.lat, pos.lng]}
            icon={homeIcon}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const ll = e.target.getLatLng();
                onChange({ lat: ll.lat, lng: ll.lng });
              },
            }}
          />
        </MapContainer>
      </div>
      <div className="flex items-center justify-between gap-3 mt-2">
        <p className="text-xs text-ink/50">Tap the map or drag the pin to your exact door. Your rider and live ETA use this point.</p>
        <button
          type="button"
          onClick={() => locate(false)}
          disabled={locating}
          className="shrink-0 flex items-center gap-1.5 text-xs border border-ink/15 px-3 py-1.5 rounded-full hover:border-ink/30 disabled:opacity-50"
        >
          {locating ? <Loader2 size={13} className="animate-spin" /> : <LocateFixed size={13} className="text-chili" />}
          Use my location
        </button>
      </div>
    </div>
  );
};

export default LocationPicker;