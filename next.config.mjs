// Safe defaults for every page. No Content-Security-Policy and no Cross-Origin-Opener-Policy:
// Google sign-in (a popup), the map tiles and the web fonts would need careful allow-lists first.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The ride screens use the location (SOS) and the ID upload may use the camera.
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
