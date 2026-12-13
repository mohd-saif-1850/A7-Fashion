import type { Request, Response, NextFunction } from "express";
import redis from "../config/redis";
import apiResponse from "../utils/apiResponse";

interface RateLimiterOptions {
    windowSeconds: number;
    maxRequests: number;
    keyPrefix?: string;
    message?: string;
    keyGenerator?: (req: Request) => string;
}

const rateLimitScript = `
    local current = redis.call("INCR", KEYS[1])

    if current == 1 then
        redis.call("EXPIRE", KEYS[1], ARGV[1])
    end

    local ttl = redis.call("TTL", KEYS[1])

    return { current, ttl }
`;

const rateLimiter = ({
    windowSeconds,
    maxRequests,
    keyPrefix = "rate-limit",
    message = "Too many requests. Please try again later.",
    keyGenerator,
}: RateLimiterOptions) => {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const authenticatedReq = req as Request & {
                user?: { _id?: unknown };
            };

            const identifier = keyGenerator
                ? keyGenerator(req)
                : authenticatedReq.user?._id?.toString() ||
                  req.ip ||
                  req.socket.remoteAddress ||
                  "unknown";

            const redisKey = `${keyPrefix}:${identifier}`;

            const result = await redis.eval(
                rateLimitScript,
                1,
                redisKey,
                windowSeconds
            ) as [number, number];

            const [current, ttl] = result;

            const remaining = Math.max(0, maxRequests - current);

            res.setHeader("RateLimit-Limit", maxRequests);
            res.setHeader("RateLimit-Remaining", remaining);
            res.setHeader("RateLimit-Reset", ttl);

            if (current > maxRequests) {
                res.setHeader("Retry-After", ttl);

                return res.status(429).json(
                    new apiResponse(429, message, {
                        retryAfter: ttl,
                    })
                );
            }

            return next();
        } catch (error) {
            return next(error);
        }
    };
};

const globalLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 120,
    keyPrefix: "global",
});

const authLimiter = rateLimiter({
    windowSeconds: 15 * 60,
    maxRequests: 10,
    keyPrefix: "auth",
    message: "Too many authentication attempts. Try again after 15 minutes.",
});

const otpLimiter = rateLimiter({
    windowSeconds: 15 * 60,
    maxRequests: 5,
    keyPrefix: "otp",
    message: "Too many OTP attempts. Please try again later.",
});

const cartLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 40,
    keyPrefix: "cart",
});

const productLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 100,
    keyPrefix: "products",
});

const categoryLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 60,
    keyPrefix: "categories",
});

const adminLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 100,
    keyPrefix: "admin",
});

const checkoutLimiter = rateLimiter({
    windowSeconds: 60,
    maxRequests: 10,
    keyPrefix: "checkout",
});

export {
    globalLimiter,
    authLimiter,
    otpLimiter,
    cartLimiter,
    productLimiter,
    categoryLimiter,
    adminLimiter,
    checkoutLimiter,
};