import type { Request, Response } from "express";
import mongoose from "mongoose";
import Review from "../models/review.model";
import Product from "../models/product.model";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

const getUserId = (req: AuthenticatedRequest): string => {
    return String(req.user?._id);
};

const isAdmin = (req: AuthenticatedRequest): boolean => {
    return req.user?.role === "admin";
};

export const createReview = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const { productId, rating, title, comment } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }

        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5",
            });
        }

        if (
            typeof comment !== "string" ||
            comment.trim().length < 5 ||
            comment.trim().length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment must contain between 5 and 2000 characters",
            });
        }

        if (
            title !== undefined &&
            (
                typeof title !== "string" ||
                title.trim().length > 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Review title cannot exceed 100 characters",
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        }).select("_id");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        const existingReview = await Review.findOne({
            product: productId,
            user: userId,
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this product. Please update your existing review.",
            });
        }

        const review = await Review.create({
            product: productId,
            user: userId,
            rating: numericRating,
            title: title?.trim(),
            comment: comment.trim(),
        });

        const populatedReview = await Review.findById(review._id)
            .populate("user", "name profilePicture")
            .populate("product", "name slug media");

        return res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            review: populatedReview,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this product",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateReview = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const reviewId = String(req.params.reviewId);
        const { rating, title, comment } = req.body;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID",
            });
        }

        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found",
            });
        }

        if (review.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: "You can only update your own review",
            });
        }

        const updates: {
            rating?: number;
            title?: string;
            comment?: string;
        } = {};

        if (rating !== undefined) {
            const numericRating = Number(rating);

            if (
                !Number.isInteger(numericRating) ||
                numericRating < 1 ||
                numericRating > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be between 1 and 5",
                });
            }

            updates.rating = numericRating;
        }

        if (title !== undefined) {
            if (
                typeof title !== "string" ||
                title.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid review title",
                });
            }

            updates.title = title.trim();
        }

        if (comment !== undefined) {
            if (
                typeof comment !== "string" ||
                comment.trim().length < 5 ||
                comment.trim().length > 2000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Comment must contain between 5 and 2000 characters",
                });
            }

            updates.comment = comment.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
        }

        Object.assign(review, updates);

        await review.save();

        const updatedReview = await Review.findById(review._id)
            .populate("user", "name profilePicture")
            .populate("product", "name slug media");

        return res.status(200).json({
            success: true,
            message: "Review updated successfully",
            review: updatedReview,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deleteReview = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const reviewId = String(req.params.reviewId);

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID",
            });
        }

        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found",
            });
        }

        if (
            review.user.toString() !== userId &&
            !isAdmin(req)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this review",
            });
        }

        await review.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Review deleted successfully",
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProductReviews = async (
    req: Request,
    res: Response
) => {
    try {
        const productId = String(req.params.productId);

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }

        const page = Math.max(Number(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            50
        );

        const skip = (page - 1) * limit;

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        }).select("_id");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        const filter: Record<string, any> = {
            product: productId,
        };

        if (req.query.rating !== undefined) {
            const rating = Number(req.query.rating);

            if (
                !Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating filter must be between 1 and 5",
                });
            }

            filter.rating = rating;
        }

        let sort: Record<string, 1 | -1> = {
            createdAt: -1,
        };

        if (req.query.sort === "highest") {
            sort = { rating: -1, createdAt: -1 };
        }

        if (req.query.sort === "lowest") {
            sort = { rating: 1, createdAt: -1 };
        }

        const [reviews, totalReviews, statistics] = await Promise.all([
            Review.find(filter)
                .populate("user", "name profilePicture")
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .lean(),

            Review.countDocuments(filter),

            Review.aggregate([
                {
                    $match: {
                        product: new mongoose.Types.ObjectId(productId),
                    },
                },
                {
                    $group: {
                        _id: null,
                        averageRating: { $avg: "$rating" },
                        totalReviews: { $sum: 1 },
                        fiveStars: {
                            $sum: {
                                $cond: [{ $eq: ["$rating", 5] }, 1, 0],
                            },
                        },
                        fourStars: {
                            $sum: {
                                $cond: [{ $eq: ["$rating", 4] }, 1, 0],
                            },
                        },
                        threeStars: {
                            $sum: {
                                $cond: [{ $eq: ["$rating", 3] }, 1, 0],
                            },
                        },
                        twoStars: {
                            $sum: {
                                $cond: [{ $eq: ["$rating", 2] }, 1, 0],
                            },
                        },
                        oneStar: {
                            $sum: {
                                $cond: [{ $eq: ["$rating", 1] }, 1, 0],
                            },
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        averageRating: {
                            $round: ["$averageRating", 1],
                        },
                        totalReviews: 1,
                        fiveStars: 1,
                        fourStars: 1,
                        threeStars: 1,
                        twoStars: 1,
                        oneStar: 1,
                    },
                },
            ]),
        ]);

        const ratingStats = statistics[0] || {
            averageRating: 0,
            totalReviews: 0,
            fiveStars: 0,
            fourStars: 0,
            threeStars: 0,
            twoStars: 0,
            oneStar: 0,
        };

        return res.status(200).json({
            success: true,
            statistics: ratingStats,
            totalReviews,
            currentPage: page,
            totalPages: Math.ceil(totalReviews / limit),
            reviews,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getMyReviews = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);

        const page = Math.max(Number(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            50
        );

        const skip = (page - 1) * limit;

        const [reviews, totalReviews] = await Promise.all([
            Review.find({ user: userId })
                .populate("product", "name slug price media isActive")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Review.countDocuments({ user: userId }),
        ]);

        return res.status(200).json({
            success: true,
            totalReviews,
            currentPage: page,
            totalPages: Math.ceil(totalReviews / limit),
            reviews,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getAllReviewsAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const page = Math.max(Number(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(Number(req.query.limit) || 20, 1),
            100
        );

        const skip = (page - 1) * limit;

        const filter: Record<string, any> = {};

        if (req.query.rating !== undefined) {
            const rating = Number(req.query.rating);

            if (
                !Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid rating filter",
                });
            }

            filter.rating = rating;
        }

        const [reviews, totalReviews] = await Promise.all([
            Review.find(filter)
                .populate("user", "name email")
                .populate("product", "name slug")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Review.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            totalReviews,
            currentPage: page,
            totalPages: Math.ceil(totalReviews / limit),
            reviews,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};