import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

import Offer from "../models/offer.model";
import Product from "../models/product.model";
import Category from "../models/category.model";
import redis from "../config/redis";

const ACTIVE_OFFERS_CACHE = "offers:active:list";
const ADMIN_OFFERS_CACHE = "offers:admin:list";

const isAdmin = (req: AuthenticatedRequest): boolean => {
    return req.user?.role === "admin";
};

const invalidateOfferCache = async () => {
    try {
        await redis.del(ACTIVE_OFFERS_CACHE, ADMIN_OFFERS_CACHE);
    } catch (error) {
        console.error("Offer cache invalidation failed:", error);
    }
};

const validateOfferData = (data: any) => {
    const {
        code,
        title,
        discountType,
        discountValue,
        maxDiscount,
        minimumOrderAmount,
        usageLimit,
        usagePerUser,
        startDate,
        expiryDate,
        applicableProducts,
        applicableCategories,
    } = data;

    if (code !== undefined) {
        if (
            typeof code !== "string" ||
            !/^[A-Z0-9_-]{3,30}$/i.test(code.trim())
        ) {
            return "Offer code must contain 3-30 letters, numbers, hyphens or underscores.";
        }
    }

    if (title !== undefined) {
        if (
            typeof title !== "string" ||
            title.trim().length < 3 ||
            title.trim().length > 100
        ) {
            return "Offer title must contain between 3 and 100 characters.";
        }
    }

    if (
        discountType !== undefined &&
        !["percentage", "fixed", "free_shipping"].includes(discountType)
    ) {
        return "Invalid discount type.";
    }

    if (discountValue !== undefined) {
        if (
            typeof discountValue !== "number" ||
            !Number.isFinite(discountValue) ||
            discountValue < 0
        ) {
            return "Invalid discount value.";
        }

        if (
            discountType === "percentage" &&
            (discountValue <= 0 || discountValue > 100)
        ) {
            return "Percentage discount must be between 1 and 100.";
        }

        if (
            discountType === "fixed" &&
            discountValue <= 0
        ) {
            return "Fixed discount must be greater than zero.";
        }

        if (
            discountType === "free_shipping" &&
            discountValue !== 0
        ) {
            return "Free shipping discount value must be zero.";
        }
    }

    if (
        maxDiscount !== undefined &&
        maxDiscount !== null &&
        (!Number.isFinite(maxDiscount) || maxDiscount < 0)
    ) {
        return "Maximum discount must be a valid non-negative amount.";
    }

    if (
        minimumOrderAmount !== undefined &&
        (!Number.isFinite(minimumOrderAmount) || minimumOrderAmount < 0)
    ) {
        return "Minimum order amount must be a valid non-negative amount.";
    }

    if (
        usageLimit !== undefined &&
        usageLimit !== null &&
        (!Number.isInteger(usageLimit) || usageLimit < 1)
    ) {
        return "Usage limit must be a positive integer or null.";
    }

    if (
        usagePerUser !== undefined &&
        (!Number.isInteger(usagePerUser) || usagePerUser < 1)
    ) {
        return "Usage per user must be a positive integer.";
    }

    if (startDate !== undefined && !Number.isFinite(new Date(startDate).getTime())) {
        return "Invalid offer start date.";
    }

    if (expiryDate !== undefined && !Number.isFinite(new Date(expiryDate).getTime())) {
        return "Invalid offer expiry date.";
    }

    if (applicableProducts !== undefined) {
        if (
            !Array.isArray(applicableProducts) ||
            applicableProducts.some((id: string) => !mongoose.isValidObjectId(id))
        ) {
            return "Invalid applicable products.";
        }
    }

    if (applicableCategories !== undefined) {
        if (
            !Array.isArray(applicableCategories) ||
            applicableCategories.some((id: string) => !mongoose.isValidObjectId(id))
        ) {
            return "Invalid applicable categories.";
        }
    }

    return null;
};

const validateOfferDates = (
    startDate: Date,
    expiryDate: Date
): boolean => {
    return (
        Number.isFinite(startDate.getTime()) &&
        Number.isFinite(expiryDate.getTime()) &&
        expiryDate > startDate
    );
};

// CREATE OFFER
export const createOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        const {
            code,
            title,
            description,
            discountType,
            discountValue,
            maxDiscount,
            minimumOrderAmount,
            applicableProducts,
            applicableCategories,
            usageLimit,
            usagePerUser,
            startDate,
            expiryDate,
            firstOrderOnly,
        } = req.body;

        if (
            !code ||
            !title ||
            !discountType ||
            discountValue === undefined ||
            !startDate ||
            !expiryDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required offer details.",
            });
        }

        const validationError = validateOfferData(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError,
            });
        }

        if (!validateOfferDates(new Date(startDate), new Date(expiryDate))) {
            return res.status(400).json({
                success: false,
                message: "Expiry date must be after the start date.",
            });
        }

        if (
            discountType === "free_shipping" &&
            maxDiscount !== undefined &&
            maxDiscount !== null
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum discount is not applicable to free shipping.",
            });
        }

        if (
            applicableProducts?.length &&
            await Product.countDocuments({ _id: { $in: applicableProducts } }) !== applicableProducts.length
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more selected products do not exist.",
            });
        }

        if (
            applicableCategories?.length &&
            await Category.countDocuments({ _id: { $in: applicableCategories } }) !== applicableCategories.length
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more selected categories do not exist.",
            });
        }

        const normalizedCode = code.trim().toUpperCase();

        const existingOffer = await Offer.findOne({
            code: normalizedCode,
        });

        if (existingOffer) {
            return res.status(409).json({
                success: false,
                message: "An offer with this code already exists.",
            });
        }

        const offer = await Offer.create({
            code: normalizedCode,
            title: title.trim(),
            description: description?.trim() || "",
            discountType,
            discountValue,
            maxDiscount: discountType === "percentage"
                ? maxDiscount ?? null
                : null,
            minimumOrderAmount: minimumOrderAmount ?? 0,
            applicableProducts: applicableProducts || [],
            applicableCategories: applicableCategories || [],
            usageLimit: usageLimit ?? null,
            usagePerUser: usagePerUser ?? 1,
            usedCount: 0,
            startDate: new Date(startDate),
            expiryDate: new Date(expiryDate),
            firstOrderOnly: firstOrderOnly ?? false,
            isActive: true,
            createdBy: req.user?._id,
        });

        await invalidateOfferCache();

        return res.status(201).json({
            success: true,
            message: "Offer created successfully.",
            offer,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An offer with this code already exists.",
            });
        }

        console.error("Create offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create offer.",
        });
    }
};

// UPDATE OFFER
export const updateOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        const offerId = String(req.params.offerId);

        if (!mongoose.isValidObjectId(offerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid offer ID.",
            });
        }

        const offer = await Offer.findOne({
            _id: offerId
        });

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "Offer not found.",
            });
        }

        const allowedFields = [
            "code",
            "title",
            "description",
            "discountType",
            "discountValue",
            "maxDiscount",
            "minimumOrderAmount",
            "applicableProducts",
            "applicableCategories",
            "usageLimit",
            "usagePerUser",
            "startDate",
            "expiryDate",
            "firstOrderOnly",
            "isActive",
        ];

        const updates: any = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid update fields provided.",
            });
        }

        const validationError = validateOfferData(updates);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError,
            });
        }

        const nextStartDate = updates.startDate
            ? new Date(updates.startDate)
            : offer.startDate;

        const nextExpiryDate = updates.expiryDate
            ? new Date(updates.expiryDate)
            : offer.expiryDate;

        if (!validateOfferDates(nextStartDate, nextExpiryDate)) {
            return res.status(400).json({
                success: false,
                message: "Expiry date must be after the start date.",
            });
        }

        const nextDiscountType = updates.discountType ?? offer.discountType;

        if (
            nextDiscountType === "free_shipping" &&
            updates.maxDiscount !== undefined &&
            updates.maxDiscount !== null
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum discount is not applicable to free shipping.",
            });
        }

        if (
            nextDiscountType === "free_shipping" &&
            offer.maxDiscount !== null &&
            updates.maxDiscount === undefined
        ) {
            updates.maxDiscount = null;
        }

        if (
            updates.applicableProducts &&
            await Product.countDocuments({
                _id: { $in: updates.applicableProducts },
            }) !== updates.applicableProducts.length
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more selected products do not exist.",
            });
        }

        if (
            updates.applicableCategories &&
            await Category.countDocuments({
                _id: { $in: updates.applicableCategories },
            }) !== updates.applicableCategories.length
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more selected categories do not exist.",
            });
        }

        if (updates.code !== undefined) {
            updates.code = updates.code.trim().toUpperCase();

            const existingOffer = await Offer.findOne({
                code: updates.code,
                _id: { $ne: offer._id },
            });

            if (existingOffer) {
                return res.status(409).json({
                    success: false,
                    message: "An offer with this code already exists.",
                });
            }
        }

        if (updates.title !== undefined) {
            updates.title = updates.title.trim();
        }

        if (updates.description !== undefined) {
            updates.description = updates.description.trim();
        }

        Object.assign(offer, updates);

        await offer.save();

        await invalidateOfferCache();

        return res.status(200).json({
            success: true,
            message: "Offer updated successfully.",
            offer,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An offer with this code already exists.",
            });
        }

        console.error("Update offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update offer.",
        });
    }
};

// DEACTIVATE OFFER
export const deleteOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        const offerId = String(req.params.offerId);

        if (!mongoose.isValidObjectId(offerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid offer ID.",
            });
        }

        const offer = await Offer.findById(offerId);

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "Offer not found.",
            });
        }

        offer.isActive = false;

        await offer.save();

        await invalidateOfferCache();

        return res.status(200).json({
            success: true,
            message: "Offer deactivated successfully.",
            offer,
        });
    } catch (error: any) {
        console.error("Delete offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to deactivate offer.",
        });
    }
};

// GET ALL OFFERS - ADMIN
export const getAllOffersAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        let offers;

        try {
            const cachedOffers = await redis.get(ADMIN_OFFERS_CACHE);

            if (cachedOffers) {
                offers = JSON.parse(cachedOffers);
            }
        } catch (error) {
            console.error("Offer cache read failed:", error);
        }

        if (!offers) {
            offers = await Offer.find()
                .populate("applicableProducts", "name slug")
                .populate("applicableCategories", "name slug")
                .sort({ createdAt: -1 })
                .lean();

            try {
                await redis.set(
                    ADMIN_OFFERS_CACHE,
                    JSON.stringify(offers),
                    "EX",
                    60
                );
            } catch (error) {
                console.error("Offer cache write failed:", error);
            }
        }

        return res.status(200).json({
            success: true,
            count: offers.length,
            offers,
        });
    } catch (error) {
        console.error("Get offers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch offers.",
        });
    }
};

// GET SINGLE OFFER - ADMIN
export const getOfferAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        const offerId = String(req.params.offerId);

        if (!mongoose.isValidObjectId(offerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid offer ID.",
            });
        }

        const offer = await Offer.findById(offerId)
            .populate("applicableProducts", "name slug")
            .populate("applicableCategories", "name slug");

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "Offer not found.",
            });
        }

        return res.status(200).json({
            success: true,
            offer,
        });
    } catch (error) {
        console.error("Get offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch offer.",
        });
    }
};

export const activateOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required.",
            });
        }

        const offerId = String(req.params.offerId);

        if (!mongoose.isValidObjectId(offerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid offer ID.",
            });
        }

        const offer = await Offer.findById(offerId);

        if (!offer) {
            return res.status(404).json({
                success: false,
                message: "Offer not found.",
            });
        }

        if (offer.isActive) {
            return res.status(400).json({
                success: false,
                message: "This offer is already active.",
            });
        }

        offer.isActive = true;
        await offer.save();

        await invalidateOfferCache();

        return res.status(200).json({
            success: true,
            message: "Offer activated successfully.",
            offer,
        });
    } catch (error) {
        console.error("Activate offer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to activate offer.",
        });
    }
};