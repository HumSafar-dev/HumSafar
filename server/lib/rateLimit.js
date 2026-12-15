// A small rate limiter with no package: counts requests per person (or per address
// when nobody is signed in) in a fixed window. It lives in this server's memory, so
// it resets on restart and isn't shared between servers. That is enough for one free instance.

export function createLimiter({ max, windowMs, now = () => Date.now() }) {
    const hits = new Map(); // key -> { count, resetAt }

    function sweep(t) {
        for (const [key, h] of hits) if (h.resetAt <= t) hits.delete(key);
    }

    // { ok: true } or { ok: false, retryAfterSec }
    function check(key) {
        const t = now();
        if (hits.size > 1000) sweep(t);
        let h = hits.get(key);
        if (!h || h.resetAt <= t) {
            h = { count: 0, resetAt: t + windowMs };
            hits.set(key, h);
        }
        if (h.count >= max) return { ok: false, retryAfterSec: Math.max(1, Math.ceil((h.resetAt - t) / 1000)) };
        h.count += 1;
        return { ok: true };
    }

    return { check, size: () => hits.size };
}

// Express middleware: at most `max` requests per `windowMs` per signed-in person (req.user.uid) or address.
export function rateLimit({ max, windowMs, now }) {
    const limiter = createLimiter({ max, windowMs, now });
    return (req, res, next) => {
        const result = limiter.check(req.user?.uid || req.ip || "unknown");
        if (result.ok) return next();
        res.set("Retry-After", String(result.retryAfterSec));
        res.status(429).json({
            error: `You're doing that too often. Please try again in ${result.retryAfterSec} second${result.retryAfterSec === 1 ? "" : "s"}.`,
            code: "rate_limited",
        });
    };
}
