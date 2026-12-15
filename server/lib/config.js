// Which web addresses may call the API (CORS) and connect to the chat (Socket.IO).
// CLIENT_ORIGIN is one address or several separated by commas, e.g.
//   https://humsafar-web.onrender.com,https://humsafar.tech
// (CORS_ORIGIN is the older name and still works.) In development,
// http://localhost:3000 is always allowed too.
export function allowedOrigins(env = process.env) {
    const listed = (env.CLIENT_ORIGIN || env.CORS_ORIGIN || "")
        .split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean);
    const dev = env.NODE_ENV === "production" ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"];
    return [...new Set([...listed, ...dev])];
}
