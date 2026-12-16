import type { Request, Response } from "express";
import mongoose from "mongoose";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

import Offer from "../models/offer.model";
import Product from "../models/product.model";
import Order from "../models/order.model";
import redis from "../config/redis";

const ACTIVE_OFFERS_CACHE = "offers:active:list";
const CACHE_EXPIRY = 60;

const getUserId = (req: AuthenticatedRequest): string | null => {
    const userId = req.user?._id;
    return userId ? String(userId) : null;
};

const getActiveOffers = async () => {
    const now = new Date();

    try {
        const cached = await redis.get(ACTIVE_OFFERS_CACHE);

        if (cached) {
            const offers = JSON.parse(cached);

            return offers.filter((offer: any) =>
                new Date(offer.startDate) <= now &&
                new Date(offer.expiryDate) >= now
            );
        }
    } catch (error) {
        console.error("Public offer cache read failed:", error);
    }

    const offers = await Offer.find({
        isActive: true,
        startDate: { $lte: now },
        expiryDate: { $gte: now },
        $or: [
            { usageLimit: null },
            { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
        ],
    })
        .select(
            "code title description discountType discountValue maxDiscount minimumOrderAmount applicableProducts applicableCategories usageLimit usagePerUser usedCount startDate expiryDate firstOrderOnly"
        )
        .populate("applicableProducts", "name slug price")
        .populate("applicableCategories", "name slug")
        .sort({ createdAt: -1 })
        .lean();

    try {
        await redis.set(
            ACTIVE_OFFERS_CACHE,
            JSON.stringify(offers),
            "EX",
            CACHE_EXPIRY
        );
    } catch (error) {
        console.error("Public offer cache write failed:", error);
    }

    return offers;
};

// GET ALL AVAILABLE OFFERS
export const getCustomerOffers = async (
    req: Request,
    res: Response
) => {
    try {
        const offers = await getActiveOffers();

        return res.status(200).json({
            success: true,
            count: offers.length,
            offers,
        });
    } catch (error) {
        console.error("Get customer offers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch offers.",
        });
    }
};

// GET OFFER BY CODE
export const getCustomerOfferByCode = async (
    req: Request,
    res: Response
) => {
    try {
        const code = String(req.params.code || "")
            .trim()
            .toUpperCase();

        if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
            return res.status(400).json({
                success: false,
                message: "Invalid offer code.",
            });
        }

        const now = new Date();

        const offer = await Offer.findOne({
            code,
            isActive: true,
            startDate: { $lte: now },
            expiryDate: { $gte: now },
            $or: [
                { usageLimit: null },
                { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
            ],
        })
            .select(
                "code title description discountType discountValue maxDiscount minimumOrderAmount applicableProducts applicableCategories usageLimit usagePerUser usedCount startDate expiryDate firstOrderOnly"
            )
            .populate("applicableProducts", "name slug price")
            .populate("applicableCategories", "name slug")
            .lean();

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "This offer is not available.",
            });
        }

        return res.status(200).json({
            success: true,
            offer,
        });
    } catch (error) {
        console.error("Get offer by code error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch offer.",
        });
    }
};

// VALIDATE COUPON
export const validateCustomerOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);

        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(401).json({
                success: false,
                message: "Please login to apply an offer.",
            });
        }

        const { code, items, subtotal, shippingFee = 0 } = req.body;

        if (
            typeof code !== "string" ||
            !/^[A-Z0-9_-]{3,30}$/i.test(code.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid offer code.",
            });
        }

        if (
            !Array.isArray(items) ||
            items.length === 0 ||
            items.some((item: any) =>
                !item ||
                !mongoose.isValidObjectId(item.productId) ||
                typeof item.quantity !== "number" ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart items.",
            });
        }

        if (
            typeof shippingFee !== "number" ||
            !Number.isFinite(shippingFee) ||
            shippingFee < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid shipping fee.",
            });
        }

        const productIds = [
            ...new Set(items.map((item: any) => String(item.productId))),
        ];

        const products = await Product.find({
            _id: { $in: productIds },
            isActive: true,
        })
            .select("_id price category")
            .lean();

        if (products.length !== productIds.length) {
            return res.status(400).json({
                success: false,
                message: "One or more cart products are unavailable.",
            });
        }

        const productMap = new Map(
            products.map((product: any) => [
                String(product._id),
                product,
            ])
        );

        const calculatedSubtotal = items.reduce(
            (total: number, item: any) => {
                const product: any = productMap.get(String(item.productId));

                return total + product.price * item.quantity;
            },
            0
        );

        if (
            typeof subtotal !== "number" ||
            !Number.isFinite(subtotal) ||
            Math.abs(subtotal - calculatedSubtotal) > 0.01
        ) {
            return res.status(400).json({
                success: false,
                message: "Cart prices have changed. Please refresh your cart.",
            });
        }

        const normalizedCode = code.trim().toUpperCase();
        const now = new Date();

        const offer = await Offer.findOne({
            code: normalizedCode,
            isActive: true,
            startDate: { $lte: now },
            expiryDate: { $gte: now },
            $or: [
                { usageLimit: null },
                { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
            ],
        });

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "This offer is invalid, expired or unavailable.",
            });
        }

        if (calculatedSubtotal < offer.minimumOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Minimum order amount is ₹${offer.minimumOrderAmount}.`,
            });
        }

        const userUsage = await Order.countDocuments({
            userId,
            couponCode: normalizedCode,
            orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
        });

        if (userUsage >= offer.usagePerUser) {
            return res.status(400).json({
                success: false,
                message: "You have already used this offer the maximum number of times.",
            });
        }

        if (offer.firstOrderOnly) {
            const previousOrders = await Order.countDocuments({
                userId,
                orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
            });

            if (previousOrders > 0) {
                return res.status(400).json({
                    success: false,
                    message: "This offer is available only on your first order.",
                });
            }
        }

        const cartProductIds = new Set(
            products.map((product: any) => String(product._id))
        );

        const cartCategoryIds = new Set(
            products.map((product: any) => String(product.category))
        );

        const hasProductRestrictions = offer.applicableProducts.length > 0;
        const hasCategoryRestrictions = offer.applicableCategories.length > 0;

        if (
            hasProductRestrictions &&
            !offer.applicableProducts.some((id: any) =>
                cartProductIds.has(String(id))
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "This offer is not applicable to your cart products.",
            });
        }

        if (
            hasCategoryRestrictions &&
            !offer.applicableCategories.some((id: any) =>
                cartCategoryIds.has(String(id))
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "This offer is not applicable to your cart categories.",
            });
        }

        let discount = 0;
        let freeShipping = false;

        if (offer.discountType === "percentage") {
            discount = calculatedSubtotal * (offer.discountValue / 100);

            if (offer.maxDiscount !== null) {
                discount = Math.min(discount, offer.maxDiscount);
            }
        } else if (offer.discountType === "fixed") {
            discount = offer.discountValue;
        } else if (offer.discountType === "free_shipping") {
            freeShipping = true;
        }

        discount = Math.min(
            Math.round(discount * 100) / 100,
            calculatedSubtotal
        );

        const finalShippingFee = freeShipping ? 0 : shippingFee;
        const finalTotal = Math.max(
            0,
            calculatedSubtotal - discount + finalShippingFee
        );

        return res.status(200).json({
            success: true,
            message: "Offer applied successfully.",
            offer: {
                code: offer.code,
                title: offer.title,
                discountType: offer.discountType,
                discountValue: offer.discountValue,
            },
            summary: {
                subtotal: calculatedSubtotal,
                discount,
                shippingFee: finalShippingFee,
                totalAmount: finalTotal,
                freeShipping,
            },
        });
    } catch (error) {
        console.error("Validate customer offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to validate offer.",
        });
    }
};