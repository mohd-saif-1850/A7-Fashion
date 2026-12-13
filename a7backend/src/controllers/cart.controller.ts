import type { Response, NextFunction } from "express";
import mongoose from "mongoose";
import Product from "../models/product.model";
import redis from "../config/redis";
import apiError from "../utils/apiError";
import apiResponse from "../utils/apiResponse";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

const getCartKey = (userId: string) => `cart:${userId}`;

const addToCart = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId, size, quantity = 1 } = req.body;

        if (
            !productId ||
            !mongoose.Types.ObjectId.isValid(productId) ||
            !size ||
            typeof size !== "string" ||
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            return next(new apiError(400, "Invalid cart details."));
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return next(new apiError(404, "Product not found."));
        }

        const selectedSize = product.sizes.find(
            (item) => item.size.toLowerCase() === size.trim().toLowerCase()
        );

        if (!selectedSize) {
            return next(new apiError(400, "Selected size is unavailable."));
        }

        const cartKey = getCartKey(userId);
        const cartField = `${productId}:${selectedSize.size}`;

        const existingQuantity = Number(
            await redis.hget(cartKey, cartField) || 0
        );

        if (existingQuantity + quantity > selectedSize.stock) {
            return next(
                new apiError(
                    400,
                    `Only ${selectedSize.stock} items available in size ${selectedSize.size}.`
                )
            );
        }

        await redis.hincrby(cartKey, cartField, quantity);

        return res.status(200).json(
            new apiResponse(200, "Product added to cart successfully.", {
                productId,
                size: selectedSize.size,
                quantity: existingQuantity + quantity,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const getCart = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const cartKey = getCartKey(userId);
        const cartData = await redis.hgetall(cartKey);

        if (!Object.keys(cartData).length) {
            return res.status(200).json(
                new apiResponse(200, "Cart fetched successfully.", {
                    items: [],
                    totalItems: 0,
                    subtotal: 0,
                })
            );
        }

        const productIds = [
            ...new Set(
                Object.keys(cartData).map((item) => item.split(":")[0])
            ),
        ];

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

        const items = Object.entries(cartData).flatMap(
            ([field, value]) => {
                const parts = field.split(":");

                const productId = parts[0];
                const size = parts[1];

                if (!productId || !size) return [];

                const product = productMap.get(productId);

                if (!product) return [];

                const selectedSize = product.sizes.find(
                    (item) => item.size === size
                );

                if (!selectedSize) return [];

                const quantity = Number(value);

                return [{
                    productId: product._id,
                    name: product.name,
                    slug: product.slug,
                    images: product.images,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    size,
                    quantity,
                    stock: selectedSize.stock,
                    itemTotal: product.price * quantity,
                }];
            }
        );

        const totalItems = items.reduce(
            (total, item) => total + item.quantity,
            0
        );

        const subtotal = items.reduce(
            (total, item) => total + item.itemTotal,
            0
        );

        return res.status(200).json(
            new apiResponse(200, "Cart fetched successfully.", {
                items,
                totalItems,
                subtotal,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const updateCart = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId, size, quantity } = req.body;

        if (
            !productId ||
            !mongoose.Types.ObjectId.isValid(productId) ||
            !size ||
            typeof size !== "string" ||
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            return next(new apiError(400, "Invalid cart details."));
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return next(new apiError(404, "Product not found."));
        }

        const selectedSize = product.sizes.find(
            (item) => item.size.toLowerCase() === size.trim().toLowerCase()
        );

        if (!selectedSize) {
            return next(new apiError(400, "Selected size is unavailable."));
        }

        if (quantity > selectedSize.stock) {
            return next(
                new apiError(
                    400,
                    `Only ${selectedSize.stock} items available in size ${selectedSize.size}.`
                )
            );
        }

        const cartKey = getCartKey(userId);
        const cartField = `${productId}:${selectedSize.size}`;

        const existingItem = await redis.hexists(cartKey, cartField);

        if (!existingItem) {
            return next(new apiError(404, "Product not found in cart."));
        }

        await redis.hset(cartKey, cartField, quantity);

        return res.status(200).json(
            new apiResponse(200, "Cart updated successfully.", {
                productId,
                size: selectedSize.size,
                quantity,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const removeFromCart = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const { productId, size } = req.body;

        if (
            !productId ||
            !mongoose.Types.ObjectId.isValid(productId) ||
            !size ||
            typeof size !== "string"
        ) {
            return next(new apiError(400, "Invalid cart details."));
        }

        const cartKey = getCartKey(userId);
        const cartField = `${productId}:${size.trim()}`;

        const removed = await redis.hdel(cartKey, cartField);

        if (!removed) {
            return next(new apiError(404, "Product not found in cart."));
        }

        return res.status(200).json(
            new apiResponse(200, "Product removed from cart successfully.", {
                productId,
                size,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const clearCart = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id?.toString();

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        await redis.del(getCartKey(userId));

        return res.status(200).json(
            new apiResponse(200, "Cart cleared successfully.", {
                items: [],
                totalItems: 0,
                subtotal: 0,
            })
        );
    } catch (error) {
        return next(error);
    }
};

export {
    addToCart,
    getCart,
    updateCart,
    removeFromCart,
    clearCart,
};