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
    html: `<div style="width:18px;height:18px;background:${color};border:3px solid #000;box-shadow:3px 3px 0 #000;"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

const OFFERING_ICON = pinIcon("#FF3EA5"); // pink — offering a ride
const JOINING_ICON = pinIcon("#3D5AFE"); // blue — looking to join

export default function MapView({ requests }) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={13}
      scrollWheelZoom
      className="h-full w-full"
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
