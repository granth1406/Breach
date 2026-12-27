import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const normalizeEmail = (email) =>
    typeof email === "string" ? email.trim().toLowerCase() : "";

const getClientIp = (req) => {
    if (Array.isArray(req.ips) && req.ips.length > 0) {
        return req.ips[0];
    }

    const forwardedFor = req.headers["x-forwarded-for"];

    if (typeof forwardedFor === "string" && forwardedFor.trim()) {
        return forwardedFor.split(",")[0].trim();
    }

    return req.ip || req.socket?.remoteAddress || "unknown-ip";
};

const authRateLimitMessage = {
    success: false,
    message: "Too many requests, please try again later.",
};

export const authIpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(getClientIp(req)),
    message: authRateLimitMessage,
});

export const authIdentityLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
        normalizeEmail(req.body?.email) || ipKeyGenerator(getClientIp(req)),
    message: authRateLimitMessage,
});
