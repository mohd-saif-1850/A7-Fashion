import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import Order from "../models/order.model";
import apiError from "../utils/apiError";
import apiResponse from "../utils/apiResponse";

export const getSalesAnalytics = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user || req.user.role !== "admin") {
            throw new apiError(403, "Only admins can access sales analytics.");
        }

        const now = new Date();

        const defaultStartDate = new Date(now);
        defaultStartDate.setDate(defaultStartDate.getDate() - 29);
        defaultStartDate.setHours(0, 0, 0, 0);

        const startDate = req.query.startDate
            ? new Date(String(req.query.startDate))
            : defaultStartDate;

        const endDate = req.query.endDate
            ? new Date(String(req.query.endDate))
            : now;

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            startDate > endDate
        ) {
            throw new apiError(400, "Invalid analytics date range.");
        }

        const dateFilter = {
            createdAt: {
                $gte: startDate,
                $lte: endDate,
            },
        };

        const successfulSalesFilter = {
            ...dateFilter,
            orderStatus: {
                $in: ["DELIVERED", "COMPLETED"],
            },
        };

        const [
            salesSummary,
            dailySales,
            topProducts,
            orderStatusBreakdown,
            paymentMethodBreakdown,
            totalOrders,
        ] = await Promise.all([
            Order.aggregate([
                {
                    $match: successfulSalesFilter,
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: "$totalAmount",
                        },
                        totalOrders: {
                            $sum: 1,
                        },
                        totalItemsSold: {
                            $sum: {
                                $sum: "$items.quantity",
                            },
                        },
                        totalDiscount: {
                            $sum: "$discount",
                        },
                        totalShippingFee: {
                            $sum: "$shippingFee",
                        },
                        averageOrderValue: {
                            $avg: "$totalAmount",
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        totalRevenue: 1,
                        totalOrders: 1,
                        totalItemsSold: 1,
                        totalDiscount: 1,
                        totalShippingFee: 1,
                        averageOrderValue: {
                            $round: ["$averageOrderValue", 2],
                        },
                    },
                },
            ]),

            Order.aggregate([
                {
                    $match: successfulSalesFilter,
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: "Asia/Kolkata",
                            },
                        },
                        revenue: {
                            $sum: "$totalAmount",
                        },
                        orders: {
                            $sum: 1,
                        },
                        itemsSold: {
                            $sum: {
                                $sum: "$items.quantity",
                            },
                        },
                    },
                },
                {
                    $sort: {
                        _id: 1,
                    },
                },
                {
                    $project: {
                        _id: 0,
                        date: "$_id",
                        revenue: 1,
                        orders: 1,
                        itemsSold: 1,
                    },
                },
            ]),

            Order.aggregate([
                {
                    $match: successfulSalesFilter,
                },
                {
                    $unwind: "$items",
                },
                {
                    $group: {
                        _id: "$items.productId",
                        name: {
                            $first: "$items.name",
                        },
                        image: {
                            $first: "$items.image",
                        },
                        quantitySold: {
                            $sum: "$items.quantity",
                        },
                        revenue: {
                            $sum: {
                                $multiply: [
                                    "$items.price",
                                    "$items.quantity",
                                ],
                            },
                        },
                    },
                },
                {
                    $sort: {
                        quantitySold: -1,
                    },
                },
                {
                    $limit: 10,
                },
                {
                    $project: {
                        _id: 0,
                        productId: "$_id",
                        name: 1,
                        image: 1,
                        quantitySold: 1,
                        revenue: 1,
                    },
                },
            ]),

            Order.aggregate([
                {
                    $match: dateFilter,
                },
                {
                    $group: {
                        _id: "$orderStatus",
                        count: {
                            $sum: 1,
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        status: "$_id",
                        count: 1,
                    },
                },
            ]),

            Order.aggregate([
                {
                    $match: successfulSalesFilter,
                },
                {
                    $group: {
                        _id: "$paymentMethod",
                        count: {
                            $sum: 1,
                        },
                        revenue: {
                            $sum: "$totalAmount",
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        method: "$_id",
                        count: 1,
                        revenue: 1,
                    },
                },
            ]),

            Order.countDocuments(dateFilter),
        ]);

        const summary = salesSummary[0] || {
            totalRevenue: 0,
            totalOrders: 0,
            totalItemsSold: 0,
            totalDiscount: 0,
            totalShippingFee: 0,
            averageOrderValue: 0,
        };

        return res.status(200).json(
            new apiResponse(200, "Sales analytics fetched successfully.", {
                period: {
                    startDate,
                    endDate,
                },
                summary: {
                    ...summary,
                    totalOrdersPlaced: totalOrders,
                },
                dailySales,
                topProducts,
                orderStatusBreakdown,
                paymentMethodBreakdown,
            })
        );
    } catch (error) {
        return next(error);
    }
};