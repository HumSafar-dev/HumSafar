"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [23.0225, 72.5714]; // Ahmedabad, as a sane fallback center

// Colored divIcons instead of Leaflet's default marker images, which avoids
// the classic bundler-breaks-the-default-icon-path problem entirely.
function pinIcon(color) {
  return L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 0 2px rgba(0,0,0,0.5);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

const OFFERING_ICON = pinIcon("#059669"); // emerald — offering a ride
const JOINING_ICON = pinIcon("#2563eb"); // blue — looking to join

export default function MapView({ requests }) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={13}
      scrollWheelZoom
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {requests.map((r) => (
        <Marker
          key={r.id}
          position={[r.source.lat, r.source.lng]}
          icon={r.role === "offering" ? OFFERING_ICON : JOINING_ICON}
        >
          <Popup>
            <strong>{r.name}</strong>
            <br />
            {r.role === "offering" ? "Offering a ride" : "Looking to join"} ·{" "}
            {r.mode}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
