import type { Response, NextFunction } from "express";
import mongoose from "mongoose";
import Product from "../models/product.model";
import redis from "../config/redis";
import apiError from "../utils/apiError";
import apiResponse from "../utils/apiResponse";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

const getWishlistKey = (userId: string) => `wishlist:${userId}`;

const addToWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId } = req.body;

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return next(new apiError(400, "Invalid product ID."));
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return next(new apiError(404, "Product not found."));
        }

        const wishlistKey = getWishlistKey(userId);

        const alreadyExists = await redis.sismember(
            wishlistKey,
            productId
        );

        if (alreadyExists) {
            return next(
                new apiError(409, "Product is already in your wishlist.")
            );
        }

        await redis.sadd(wishlistKey, productId);

        const totalItems = await redis.scard(wishlistKey);

        return res.status(200).json(
            new apiResponse(200, "Product added to wishlist successfully.", {
                productId,
                totalItems,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const getWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const wishlistKey = getWishlistKey(userId);
        const productIds = await redis.smembers(wishlistKey);

        if (!productIds.length) {
            return res.status(200).json(
                new apiResponse(200, "Wishlist fetched successfully.", {
                    items: [],
                    totalItems: 0,
                })
            );
        }

        const products = await Product.find({
            _id: { $in: productIds },
            isActive: true,
        });

        const productMap = new Map(
            products.map((product) => [
                product._id.toString(),
                product,
            ])
        );

        const items = productIds.flatMap((productId) => {
            const product = productMap.get(productId);

            if (!product) {
                return [];
            }

            return [{
                productId: product._id,
                name: product.name,
                slug: product.slug,
                images: product.media,
                price: product.price,
                originalPrice: product.originalPrice,
                sizes: product.sizes.map((item) => ({
                    size: item.size,
                    stock: item.stock,
                })),
            }];
        });

        const validIds = new Set(
            products.map((product) => product._id.toString())
        );

        const invalidIds = productIds.filter(
            (id) => !validIds.has(id)
        );

        if (invalidIds.length) {
            await redis.srem(wishlistKey, ...invalidIds);
        }

        return res.status(200).json(
            new apiResponse(200, "Wishlist fetched successfully.", {
                items,
                totalItems: items.length,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const removeFromWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId } = req.body;

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return next(new apiError(400, "Invalid product ID."));
        }

        const wishlistKey = getWishlistKey(userId);

        const removed = await redis.srem(
            wishlistKey,
            productId
        );

        if (!removed) {
            return next(
                new apiError(404, "Product not found in wishlist.")
            );
        }

        const totalItems = await redis.scard(wishlistKey);

        return res.status(200).json(
            new apiResponse(200, "Product removed from wishlist successfully.", {
                productId,
                totalItems,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const toggleWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId } = req.body;

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return next(new apiError(400, "Invalid product ID."));
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return next(new apiError(404, "Product not found."));
        }

        const wishlistKey = getWishlistKey(userId);

        const exists = await redis.sismember(
            wishlistKey,
            productId
        );

        let action: "ADDED" | "REMOVED";

        if (exists) {
            await redis.srem(wishlistKey, productId);
            action = "REMOVED";
        } else {
            await redis.sadd(wishlistKey, productId);
            action = "ADDED";
        }

        const totalItems = await redis.scard(wishlistKey);

        return res.status(200).json(
            new apiResponse(
                200,
                action === "ADDED"
                    ? "Product added to wishlist."
                    : "Product removed from wishlist.",
                {
                    productId,
                    action,
                    isWishlisted: action === "ADDED",
                    totalItems,
                }
            )
        );
    } catch (error) {
        return next(error);
    }
};

const clearWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        await redis.del(getWishlistKey(userId));

        return res.status(200).json(
            new apiResponse(200, "Wishlist cleared successfully.", {
                items: [],
                totalItems: 0,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const checkWishlist = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId } = req.params;

        if (
            typeof productId !== "string" ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return next(new apiError(400, "Invalid product ID."));
        }

        const isWishlisted = await redis.sismember(
            getWishlistKey(userId),
            productId
        );

        return res.status(200).json(
            new apiResponse(200, "Wishlist status fetched successfully.", {
                productId,
                isWishlisted: Boolean(isWishlisted),
            })
        );
    } catch (error) {
        return next(error);
    }
};

export {
    addToWishlist,
    getWishlist,
    removeFromWishlist,
    toggleWishlist,
    clearWishlist,
    checkWishlist,
};