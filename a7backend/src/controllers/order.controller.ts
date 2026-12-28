import mongoose, { Types } from "mongoose";
import { randomInt, createHash, timingSafeEqual } from "crypto";
import type { Response } from "express";
import User from "../models/user.model";
import Product from "../models/product.model";
import Address from "../models/address.model";
import Order, { type IOrder } from "../models/order.model";
import Offer from "../models/offer.model";
import redis from "../config/redis";
import apiError from "../utils/apiError";
import sendEmail from "../services/sendEmail"
import { confirmOrderLayout } from "../emails/confirmOrderLayout";
import { orderCancelledLayout } from "../emails/orderCancellationLayout";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { randomUUID, createHmac } from "crypto";
import razorpay from "../config/razorpay";

const ORDER_STATUSES: IOrder["orderStatus"][] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "RETURNED",
];

const PAYMENT_STATUSES: IOrder["paymentStatus"][] = [
    "PENDING",
    "PAID",
    "FAILED",
    "REFUNDED",
];

const FIRST_ORDER_REWARD = 100;
const PURCHASE_REWARD = 50;
const REFERRAL_REWARD = 100;
const SHIPPING_FEE = 0;

const OTP_EXPIRY = 600;
const OTP_COOLDOWN = 60;
const OTP_MAX_ATTEMPTS = 5;

const COD_ADVANCE_AMOUNT = 70;
const CHECKOUT_LOCK_TTL = 120;
const PENDING_ORDER_TTL = 15 * 60;

const getValidOrderId = (value: unknown): string => {
    if (typeof value !== "string" || !mongoose.isValidObjectId(value)) {
        throw new apiError(400, "Invalid order ID");
    }

    return value;
};

const getUserId = (req: AuthenticatedRequest): Types.ObjectId => {
    const userId = req.user?._id;

    if (!userId || !mongoose.isValidObjectId(userId.toString())) {
        throw new apiError(401, "Unauthorized");
    }

    return new Types.ObjectId(userId.toString());
};

const requireStaff = (req: AuthenticatedRequest) => {
    if (req.user?.role !== "admin" && req.user?.role !== "team") {
        throw new apiError(403, "Admin or team access required");
    }
};

const getPagination = (
    pageValue: unknown,
    limitValue: unknown,
    defaultLimit: number,
    maxLimit: number
) => {
    const requestedPage = Number(pageValue);
    const requestedLimit = Number(limitValue);

    const page =
        Number.isInteger(requestedPage) && requestedPage > 0
            ? requestedPage
            : 1;

    const limit =
        Number.isInteger(requestedLimit) && requestedLimit > 0
            ? Math.min(requestedLimit, maxLimit)
            : defaultLimit;

    return {
        page,
        limit,
        skip: (page - 1) * limit,
    };
};

const getCartItems = (cart: Record<string, string>) => {
    const entries = Object.entries(cart);

    if (!entries.length) {
        throw new apiError(400, "Your cart is empty");
    }

    return entries.map(([field, quantity]) => {
        const separatorIndex = field.indexOf(":");

        if (separatorIndex === -1) {
            throw new apiError(400, "Invalid cart item");
        }

        const productId = field.slice(0, separatorIndex);
        const size = field.slice(separatorIndex + 1).trim().toUpperCase();
        const parsedQuantity = Number(quantity);

        if (!mongoose.isValidObjectId(productId) || !size) {
            throw new apiError(400, "Invalid product in cart");
        }

        if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
            throw new apiError(400, "Invalid product quantity");
        }

        return {
            productId: new Types.ObjectId(productId),
            size,
            quantity: parsedQuantity,
        };
    });
};

const calculateOfferDiscount = (
    offer: any,
    eligibleAmount: number,
    shippingFee: number
) => {
    if (offer.discountType === "percentage") {
        const calculated = (eligibleAmount * offer.discountValue) / 100;

        return offer.maxDiscount !== null
            ? Math.min(calculated, offer.maxDiscount)
            : calculated;
    }

    if (offer.discountType === "fixed") {
        return Math.min(offer.discountValue, eligibleAmount);
    }

    if (offer.discountType === "free_shipping") {
        return shippingFee;
    }

    return 0;
};

const validateAndReserveOffer = async (
    couponCode: string,
    userId: Types.ObjectId,
    orderItems: any[],
    subtotal: number,
    shippingFee: number,
    session: mongoose.ClientSession
) => {
    const normalizedCode = couponCode.trim().toUpperCase();

    if (!normalizedCode) {
        return {
            discount: 0,
            couponCode: "",
        };
    }

    const now = new Date();

    const offer = await Offer.findOne({
        code: normalizedCode,
        isActive: true,
        startDate: { $lte: now },
        expiryDate: { $gte: now },
    }).session(session);

    if (!offer) {
        throw new apiError(400, "This offer is invalid or has expired");
    }

    if (subtotal < offer.minimumOrderAmount) {
        throw new apiError(
            400,
            `Minimum order amount for this offer is ₹${offer.minimumOrderAmount}`
        );
    }

    const previousOrders = await Order.countDocuments({
        userId,
        orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
    }).session(session);

    if (offer.firstOrderOnly && previousOrders > 0) {
        throw new apiError(
            400,
            "This offer is only available on your first order"
        );
    }

    const previousOfferUsage = await Order.countDocuments({
        userId,
        couponCode: normalizedCode,
        orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
    }).session(session);

    if (previousOfferUsage >= offer.usagePerUser) {
        throw new apiError(400, "You have already used this offer");
    }

    const productRestrictions = offer.applicableProducts.map(
        (id: Types.ObjectId) => id.toString()
    );

    const categoryRestrictions = offer.applicableCategories.map(
        (id: Types.ObjectId) => id.toString()
    );

    const eligibleItems = orderItems.filter((item) => {
        const productMatches =
            productRestrictions.length === 0 ||
            productRestrictions.includes(item.productId.toString());

        const categoryMatches =
            categoryRestrictions.length === 0 ||
            categoryRestrictions.includes(item.categoryId.toString());

        return productMatches && categoryMatches;
    });

    if (!eligibleItems.length) {
        throw new apiError(
            400,
            "This offer is not applicable to the products in your cart"
        );
    }

    const eligibleAmount = eligibleItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const discount = Math.min(
        subtotal + shippingFee,
        calculateOfferDiscount(offer, eligibleAmount, shippingFee)
    );

    if (discount <= 0) {
        throw new apiError(400, "This offer does not provide a valid discount");
    }

    const reservationFilter: Record<string, unknown> = {
        _id: offer._id,
        isActive: true,
        startDate: { $lte: now },
        expiryDate: { $gte: now },
    };

    if (offer.usageLimit !== null) {
        reservationFilter.usedCount = { $lt: offer.usageLimit };
    }

    const reservedOffer = await Offer.findOneAndUpdate(
        reservationFilter,
        { $inc: { usedCount: 1 } },
        { new: true, session }
    );

    if (!reservedOffer) {
        throw new apiError(400, "This offer has reached its usage limit");
    }

    return {
        discount: Math.round(discount * 100) / 100,
        couponCode: normalizedCode,
    };
};

const restoreOrderStock = async (
    order: IOrder,
    session: mongoose.ClientSession
) => {
    for (const item of order.items) {
        const result = await Product.updateOne(
            {
                _id: item.productId,
                sizes: {
                    $elemMatch: {
                        size: item.size,
                    },
                },
            },
            {
                $inc: {
                    "sizes.$[size].stock": item.quantity,
                },
            },
            {
                arrayFilters: [
                    {
                        "size.size": item.size,
                    },
                ],
                session,
            }
        );

        if (result.modifiedCount === 0) {
            throw new apiError(
                500,
                `Could not restore stock for ${item.name}`
            );
        }
    }
};

const releaseOfferUsage = async (
    couponCode: string | null | undefined,
    session: mongoose.ClientSession
) => {
    if (!couponCode) return;

    await Offer.updateOne(
        {
            code: couponCode,
            usedCount: { $gt: 0 },
        },
        {
            $inc: { usedCount: -1 },
        },
        { session }
    );
};

const cancelOrderInsideTransaction = async (
    order: IOrder,
    session: mongoose.ClientSession
): Promise<IOrder> => {
    const allowedStatuses = [
        "PENDING",
        "CONFIRMED",
        "PROCESSING",
    ] as const;

    if (
        !allowedStatuses.includes(
            order.orderStatus as typeof allowedStatuses[number]
        )
    ) {
        throw new apiError(
            400,
            "This order can only be cancelled before it is shipped"
        );
    }

    const updatedOrder = await Order.findOneAndUpdate(
        {
            _id: order._id,
            orderStatus: { $in: [...allowedStatuses] },
        },
        {
            $set: {
                orderStatus: "CANCELLED",
            },
        },
        {
            new: true,
            session,
        }
    ).exec();

    if (!updatedOrder) {
        throw new apiError(400, "This order can no longer be cancelled");
    }

    await restoreOrderStock(order, session);
    await releaseOfferUsage(order.couponCode, session);

    return updatedOrder;
};

const processOrderRewards = async (
    order: IOrder,
    session: mongoose.ClientSession
) => {
    if (order.rewardsProcessed) return;

    if (order.orderStatus !== "COMPLETED") {
        throw new apiError(
            400,
            "Rewards can only be processed for completed orders"
        );
    }

    const user = await User.findById(order.userId).session(session);

    if (!user) {
        throw new apiError(404, "Order customer not found");
    }

    const previousCompletedOrders = await Order.countDocuments({
        userId: order.userId,
        _id: { $ne: order._id },
        orderStatus: "COMPLETED",
    }).session(session);

    const rewards: {
        userId: Types.ObjectId;
        type: "first_order" | "purchase_reward" | "referral_reward" | "shopping_reward";
        amount: number;
    }[] = [];

    if (previousCompletedOrders === 0) {
        rewards.push({
            userId: user._id,
            type: "first_order",
            amount: FIRST_ORDER_REWARD,
        });
    }

    rewards.push({
        userId: user._id,
        type: "purchase_reward",
        amount: PURCHASE_REWARD,
    });

    if (previousCompletedOrders === 0 && user.referredBy) {
        rewards.push({
            userId: user.referredBy,
            type: "referral_reward",
            amount: REFERRAL_REWARD,
        });
    }

    for (const reward of rewards) {
        const result = await User.updateOne(
            { _id: reward.userId },
            { $inc: { walletBalance: reward.amount } },
            { session }
        );

        if (result.modifiedCount === 0) {
            throw new apiError(500, "Could not credit customer rewards");
        }
    }

    order.rewards = rewards;
    order.rewardsProcessed = true;

    await order.save({ session });
};

const getOtpKeys = (orderId: string) => ({
    otp: `order-confirmation:otp:${orderId}`,
    attempts: `order-confirmation:attempts:${orderId}`,
    cooldown: `order-confirmation:cooldown:${orderId}`,
});

const hashOtp = (otp: string) =>
    createHash("sha256").update(otp).digest("hex");

const verifyOtpHash = (otp: string, storedHash: string) => {
    const submittedHash = Buffer.from(hashOtp(otp), "hex");
    const savedHash = Buffer.from(storedHash, "hex");

    return (
        submittedHash.length === savedHash.length &&
        timingSafeEqual(submittedHash, savedHash)
    );
};

const sendCancellationEmail = async (
    order: IOrder,
    customer: { name: string; email: string },
    reason: string
) => {
    const layout = orderCancelledLayout(
        customer.name,
        order._id.toString(),
        order.totalAmount,
        reason,
        order.paymentMethod,
        order.paymentStatus
    );

    return sendEmail({
        email: customer.email,
        subject: "An Update Regarding Your A7 FASHION Order",
        layout,
    });
};

export const placeOrder = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    let session: mongoose.ClientSession | undefined;

    const userId = getUserId(req);
    const userIdString = userId.toString();
    const cartKey = `cart:${userIdString}`;

    const lockKey = `checkout:lock:${userIdString}`;
    const pendingKey = `checkout:pending:${userIdString}`;

    const lockToken = randomUUID();

    let lockAcquired = false;

    const orderHolder: { order: IOrder | null } = {
        order: null,
    };

    const roundMoney = (amount: number) =>
        Math.round((amount + Number.EPSILON) * 100) / 100;

    const releaseLock = async () => {
        if (!lockAcquired) return;

        await redis.eval(
            `
                if redis.call("GET", KEYS[1]) == ARGV[1] then
                    return redis.call("DEL", KEYS[1])
                end

                return 0
            `,
            1,
            lockKey,
            lockToken
        );

        lockAcquired = false;
    };

    const rollbackOrder = async (order: IOrder) => {
        const rollbackSession = await mongoose.startSession();

        try {
            await rollbackSession.withTransaction(async () => {
                const currentOrder = await Order.findOne({
                    _id: order._id,
                    paymentStatus: "PENDING",
                    orderStatus: "PENDING",
                }).session(rollbackSession);

                if (!currentOrder) return;

                await restoreOrderStock(
                    currentOrder,
                    rollbackSession
                );

                await releaseOfferUsage(
                    currentOrder.couponCode,
                    rollbackSession
                );

                if (currentOrder.walletMoneyUsed > 0) {
                    await User.updateOne(
                        { _id: currentOrder.userId },
                        {
                            $inc: {
                                walletBalance: currentOrder.walletMoneyUsed,
                            },
                        },
                        { session: rollbackSession }
                    );
                }

                await Order.deleteOne(
                    { _id: currentOrder._id },
                    { session: rollbackSession }
                );
            });
        } finally {
            await rollbackSession.endSession();
        }
    };

    try {
        const acquired = await redis.set(
            lockKey,
            lockToken,
            "EX",
            CHECKOUT_LOCK_TTL,
            "NX"
        );

        if (!acquired) {
            throw new apiError(
                409,
                "Another checkout request is already in progress. Please wait."
            );
        }

        lockAcquired = true;

        const existingPendingOrder = await redis.get(pendingKey);

        if (existingPendingOrder) {
            const pendingOrder = await Order.findOne({
                _id: existingPendingOrder,
                userId,
                paymentStatus: "PENDING",
                orderStatus: "PENDING",
            });

            if (pendingOrder) {
                throw new apiError(
                    409,
                    "You already have a pending payment. Please complete or cancel it first."
                );
            }

            await redis.del(pendingKey);
        }

        const paymentMethod: unknown = req.body.paymentMethod;
        const useWallet = req.body.useWallet === true;

        if (
            paymentMethod !== "COD" &&
            paymentMethod !== "ONLINE"
        ) {
            throw new apiError(400, "Invalid payment method");
        }

        const cart = await redis.hgetall(cartKey);
        const cartItems = getCartItems(cart);

        if (!cartItems.length) {
            throw new apiError(400, "Your cart is empty");
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            const user = await User.findById(userId).session(session!);

            if (!user) {
                throw new apiError(404, "User not found");
            }

            const address = await Address.findOne({
                userId,
                isDefault: true,
            }).session(session!);

            const shippingAddress = address || await Address.findOne({
                userId,
            })
                .sort({ createdAt: -1 })
                .session(session!);

            if (!shippingAddress) {
                throw new apiError(
                    400,
                    "Please add a shipping address first"
                );
            }

            const products = await Product.find({
                _id: {
                    $in: cartItems.map((item) => item.productId),
                },
                isActive: true,
            }).session(session!);

            const productMap = new Map(
                products.map((product) => [
                    product._id.toString(),
                    product,
                ])
            );

            let subtotal = 0;

            const orderItems = cartItems.map((item) => {
                const product = productMap.get(
                    item.productId.toString()
                );

                if (!product) {
                    throw new apiError(
                        404,
                        "One or more products are unavailable"
                    );
                }

                const productSize = product.sizes.find(
                    (size) =>
                        size.size.toUpperCase() === item.size
                );

                if (
                    !productSize ||
                    productSize.stock < item.quantity
                ) {
                    throw new apiError(
                        400,
                        `${product.name} is out of stock for size ${item.size}`
                    );
                }

                const image = product.media.find(
                    (media) => media.resourceType === "image"
                )?.url;

                if (!image) {
                    throw new apiError(
                        400,
                        `${product.name} does not have a product image`
                    );
                }

                subtotal += product.price * item.quantity;

                return {
                    productId: product._id,
                    categoryId: product.category,
                    name: product.name,
                    slug: product.slug,
                    image,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    size: item.size,
                    quantity: item.quantity,
                };
            });

            subtotal = roundMoney(subtotal);

            const shippingFee = SHIPPING_FEE;

            const couponCode =
                typeof req.body.couponCode === "string"
                    ? req.body.couponCode
                    : "";

            const offerResult = await validateAndReserveOffer(
                couponCode,
                userId,
                orderItems,
                subtotal,
                shippingFee,
                session!
            );

            const discount = offerResult.discount;

            const totalAmount = roundMoney(
                Math.max(0, subtotal + shippingFee - discount)
            );

            if (!Number.isFinite(totalAmount)) {
                throw new apiError(400, "Invalid order amount");
            }

            if (paymentMethod === "COD" && totalAmount <= 0) {
                throw new apiError(
                    400,
                    "COD is not available for a zero-value order"
                );
            }

            const codAdvanceAmount =
                paymentMethod === "COD"
                    ? roundMoney(
                        Math.min(COD_ADVANCE_AMOUNT, totalAmount)
                    )
                    : 0;

            const codRemainingBeforeWallet =
                paymentMethod === "COD"
                    ? roundMoney(totalAmount - codAdvanceAmount)
                    : 0;

            const walletBalance = Math.max(
                0,
                roundMoney(Number(user.walletBalance) || 0)
            );

            const eligibleWalletAmount =
                walletBalance < 100
                    ? walletBalance
                    : roundMoney(walletBalance * 0.5);

            const walletUsageLimit =
                paymentMethod === "COD"
                    ? codRemainingBeforeWallet
                    : totalAmount;

            const walletMoneyUsed = useWallet
                ? roundMoney(
                    Math.min(
                        eligibleWalletAmount,
                        walletUsageLimit
                    )
                )
                : 0;

            if (walletMoneyUsed > 0) {
                const walletUpdate = await User.updateOne(
                    {
                        _id: userId,
                        walletBalance: {
                            $gte: walletMoneyUsed,
                        },
                    },
                    {
                        $inc: {
                            walletBalance: -walletMoneyUsed,
                        },
                    },
                    {
                        session: session!,
                    }
                );

                if (walletUpdate.modifiedCount !== 1) {
                    throw new apiError(
                        409,
                        "Your wallet balance changed. Please try again."
                    );
                }
            }

            const codRemainingAmount =
                paymentMethod === "COD"
                    ? roundMoney(
                        totalAmount -
                        codAdvanceAmount -
                        walletMoneyUsed
                    )
                    : 0;

            for (const item of cartItems) {
                const result = await Product.updateOne(
                    {
                        _id: item.productId,
                        isActive: true,
                        sizes: {
                            $elemMatch: {
                                size: item.size,
                                stock: {
                                    $gte: item.quantity,
                                },
                            },
                        },
                    },
                    {
                        $inc: {
                            "sizes.$[size].stock": -item.quantity,
                        },
                    },
                    {
                        arrayFilters: [
                            { "size.size": item.size },
                        ],
                        session: session!,
                    }
                );

                if (result.modifiedCount === 0) {
                    throw new apiError(
                        400,
                        "Product stock changed. Please refresh your cart and try again."
                    );
                }
            }

            const isWalletOnlyOrder =
                paymentMethod === "ONLINE" &&
                totalAmount - walletMoneyUsed <= 0;

            const [order] = await Order.create(
                [
                    {
                        userId,

                        items: orderItems.map(
                            ({ categoryId, ...item }) => item
                        ),

                        shippingAddress: {
                            fullName: shippingAddress.fullName,
                            phoneNumber: shippingAddress.phoneNumber,
                            address: shippingAddress.address,
                            addressLine2:
                                shippingAddress.addressLine2 || "",
                            landmark:
                                shippingAddress.landmark || "",
                            city: shippingAddress.city,
                            state: shippingAddress.state,
                            postalCode: shippingAddress.postalCode,
                            country: shippingAddress.country,
                        },

                        subtotal,
                        discount,
                        shippingFee,
                        totalAmount,

                        couponCode:
                            offerResult.couponCode || null,

                        paymentMethod,
                        paymentStatus: isWalletOnlyOrder
                            ? "PAID"
                            : "PENDING",
                        orderStatus: isWalletOnlyOrder
                            ? "CONFIRMED"
                            : "PENDING",

                        razorpayOrderId: null,
                        razorpayPaymentId: null,

                        onlinePaidAmount: 0,
                        codAdvanceAmount,
                        codRemainingAmount,

                        walletMoneyUsed,

                        rewards: [],
                        rewardsProcessed: false,
                    },
                ],
                { session: session! }
            );

            if (!order) {
                throw new apiError(
                    500,
                    "Order creation failed"
                );
            }

            orderHolder.order = order;
        });

        const createdOrder = orderHolder.order;

        if (!createdOrder) {
            throw new apiError(
                500,
                "Order creation failed"
            );
        }

        const paymentAmount =
            paymentMethod === "COD"
                ? createdOrder.codAdvanceAmount
                : roundMoney(
                    createdOrder.totalAmount -
                    createdOrder.walletMoneyUsed
                );

        if (paymentMethod === "ONLINE" && paymentAmount <= 0) {
            await redis.del(cartKey);

            return res.status(201).json({
                success: true,
                message: "Order placed successfully using your wallet.",
                data: {
                    order: createdOrder,
                    paymentRequired: false,
                },
            });
        }

        const amountInPaise = Math.round(paymentAmount * 100);

        if (
            !Number.isSafeInteger(amountInPaise) ||
            amountInPaise <= 0
        ) {
            await rollbackOrder(createdOrder);

            throw new apiError(
                400,
                "Invalid payment amount"
            );
        }

        let razorpayOrder;

        try {
            razorpayOrder = await razorpay.orders.create({
                amount: amountInPaise,
                currency: "INR",
                receipt: createdOrder._id.toString(),
                notes: {
                    internalOrderId: createdOrder._id.toString(),
                    userId: userIdString,
                    paymentMethod,
                    walletMoneyUsed: createdOrder.walletMoneyUsed.toString(),
                },
            });

            createdOrder.razorpayOrderId = razorpayOrder.id;

            await createdOrder.save();

            await redis.set(
                pendingKey,
                createdOrder._id.toString(),
                "EX",
                PENDING_ORDER_TTL
            );

            await redis.set(
                `checkout:order:${createdOrder._id.toString()}`,
                JSON.stringify({
                    userId: userIdString,
                    razorpayOrderId: razorpayOrder.id,
                    amount: paymentAmount,
                    paymentMethod,
                }),
                "EX",
                PENDING_ORDER_TTL
            );

            await redis.set(
                `checkout:payment:${razorpayOrder.id}`,
                createdOrder._id.toString(),
                "EX",
                PENDING_ORDER_TTL
            );
        } catch (razorpayError) {
            console.error(
                "Razorpay Order Creation Error:",
                razorpayError
            );

            await rollbackOrder(createdOrder);

            await redis.del(
                pendingKey,
                `checkout:order:${createdOrder._id.toString()}`,
                `checkout:payment:${razorpayOrder?.id || ""}`
            );

            throw new apiError(
                502,
                "Could not initialize payment. Please try again."
            );
        }

        await redis.del(cartKey);

        return res.status(201).json({
            success: true,
            message:
                paymentMethod === "COD"
                    ? "COD order initialized. Please pay the advance amount."
                    : "Online payment initialized successfully.",
            data: {
                order: createdOrder,
                paymentRequired: true,
                payment: {
                    key: process.env.RAZORPAY_KEY_ID,
                    razorpayOrderId: razorpayOrder.id,
                    amount: paymentAmount,
                    currency: "INR",
                },
            },
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Place Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while placing your order",
        });
    } finally {
        if (session) {
            await session.endSession();
        }

        try {
            await releaseLock();
        } catch (lockError) {
            console.error(
                "Checkout Lock Release Error:",
                lockError
            );
        }
    }
};

export const verifyPayment = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const userIdString = userId.toString();

        const razorpayOrderId =
            typeof req.body.razorpay_order_id === "string"
                ? req.body.razorpay_order_id.trim()
                : "";

        const razorpayPaymentId =
            typeof req.body.razorpay_payment_id === "string"
                ? req.body.razorpay_payment_id.trim()
                : "";

        const razorpaySignature =
            typeof req.body.razorpay_signature === "string"
                ? req.body.razorpay_signature.trim()
                : "";

        if (
            !razorpayOrderId ||
            !razorpayPaymentId ||
            !razorpaySignature
        ) {
            throw new apiError(
                400,
                "Payment verification details are missing"
            );
        }

        if (!/^[a-fA-F0-9]{64}$/.test(razorpaySignature)) {
            throw new apiError(400, "Invalid payment signature");
        }

        const order = await Order.findOne({
            userId,
            razorpayOrderId,
        });

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        if (
            order.paymentMethod !== "COD" &&
            order.paymentMethod !== "ONLINE"
        ) {
            throw new apiError(400, "Unsupported payment method");
        }

        if (
            order.orderStatus === "CANCELLED" ||
            order.orderStatus === "RETURNED"
        ) {
            throw new apiError(
                400,
                "Payment cannot be verified for this order"
            );
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (!keySecret) {
            throw new apiError(
                500,
                "Payment configuration error"
            );
        }

        const generatedSignature = createHmac(
            "sha256",
            keySecret
        )
            .update(`${razorpayOrderId}|${razorpayPaymentId}`)
            .digest("hex");

        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

        const receivedBuffer = Buffer.from(
            razorpaySignature,
            "hex"
        );

        if (
            generatedBuffer.length !== receivedBuffer.length ||
            !timingSafeEqual(generatedBuffer, receivedBuffer)
        ) {
            throw new apiError(
                400,
                "Payment signature verification failed"
            );
        }

        const payment = await razorpay.payments.fetch(
            razorpayPaymentId
        );

        if (payment.order_id !== razorpayOrderId) {
            throw new apiError(
                400,
                "Payment does not belong to this order"
            );
        }

        const expectedAmount =
            order.paymentMethod === "COD"
                ? order.codAdvanceAmount
                : Math.max(
                    0,
                    order.totalAmount - order.walletMoneyUsed
                );

        const expectedAmountInPaise = Math.round(
            expectedAmount * 100
        );

        if (
            payment.amount !== expectedAmountInPaise ||
            payment.currency !== "INR"
        ) {
            throw new apiError(
                400,
                "Payment amount or currency does not match the order"
            );
        }

        if (payment.status !== "captured") {
            throw new apiError(
                409,
                `Payment is not captured. Current status: ${payment.status}`
            );
        }

        if (order.razorpayPaymentId) {
            if (order.razorpayPaymentId === razorpayPaymentId) {
                return res.status(200).json({
                    success: true,
                    message: "Payment has already been verified",
                    data: order,
                });
            }

            throw new apiError(
                409,
                "Another payment has already been recorded for this order"
            );
        }

        if (order.paymentStatus !== "PENDING") {
            throw new apiError(
                409,
                "This order is not awaiting payment verification"
            );
        }

        const onlinePaidAmount = expectedAmount;

        const newPaymentStatus: IOrder["paymentStatus"] =
            order.paymentMethod === "COD"
                ? "PARTIALLY_PAID"
                : "PAID";

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                userId,
                razorpayOrderId,
                razorpayPaymentId: null,
                paymentStatus: "PENDING",
                orderStatus: {
                    $nin: ["CANCELLED", "RETURNED"],
                },
            },
            {
                $set: {
                    razorpayPaymentId,
                    onlinePaidAmount,
                    paymentStatus: newPaymentStatus,
                    orderStatus: "CONFIRMED",
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!updatedOrder) {
            const latestOrder = await Order.findById(order._id);

            if (
                latestOrder?.razorpayPaymentId === razorpayPaymentId
            ) {
                return res.status(200).json({
                    success: true,
                    message: "Payment has already been verified",
                    data: latestOrder,
                });
            }

            throw new apiError(
                409,
                "Order payment status changed. Please refresh and try again."
            );
        }

        try {
            await redis.del(
                `checkout:pending:${userIdString}`,
                `checkout:order:${updatedOrder._id.toString()}`,
                `checkout:payment:${razorpayOrderId}`
            );
        } catch (redisError) {
            console.error(
                "Payment Redis Cleanup Error:",
                redisError
            );
        }

        return res.status(200).json({
            success: true,
            message:
                updatedOrder.paymentMethod === "COD"
                    ? "COD advance payment verified successfully"
                    : "Online payment verified successfully",
            data: updatedOrder,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Verify Payment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while verifying payment",
        });
    }
};

export const sendOrderConfirmationOtp = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);

        const order = await Order.findById(orderId);

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        if (order.orderStatus !== "SHIPPED") {
            throw new apiError(
                400,
                "Delivery OTP can only be sent for shipped orders"
            );
        }

        const customer = await User.findById(order.userId);

        if (!customer) {
            throw new apiError(404, "Order customer not found");
        }

        if (!customer.email || !customer.isEmailVerified) {
            throw new apiError(
                400,
                "Customer does not have a verified email address"
            );
        }

        const keys = getOtpKeys(orderId);

        const cooldown = await redis.set(
            keys.cooldown,
            "1",
            "EX",
            OTP_COOLDOWN,
            "NX"
        );

        if (!cooldown) {
            throw new apiError(
                429,
                "Please wait before sending another delivery OTP"
            );
        }

        const otp = randomInt(100000, 1000000).toString();

        await redis.set(
            keys.otp,
            hashOtp(otp),
            "EX",
            OTP_EXPIRY
        );

        await redis.set(
            keys.attempts,
            "0",
            "EX",
            OTP_EXPIRY
        );

        const layout = confirmOrderLayout(
            customer.name,
            order._id.toString(),
            order.totalAmount,
            otp
        );

        const emailResult = await sendEmail({
            email: customer.email,
            subject: "Your A7 FASHION Delivery Verification OTP",
            layout,
        });

        if (!emailResult.success) {
            await redis.del(keys.otp, keys.attempts, keys.cooldown);

            throw new apiError(
                502,
                emailResult.error || "Could not send delivery OTP"
            );
        }

        return res.status(200).json({
            success: true,
            message: "Delivery OTP sent successfully",
            data: {
                orderId: order._id,
                expiresIn: OTP_EXPIRY,
                resendAfter: OTP_COOLDOWN,
            },
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Send Delivery OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while sending the delivery OTP",
        });
    }
};

export const verifyOrderConfirmationOtp = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);

        const otp = typeof req.body.otp === "string"
            ? req.body.otp.trim()
            : "";

        if (!/^\d{6}$/.test(otp)) {
            throw new apiError(400, "Please enter a valid 6-digit OTP");
        }

        const order = await Order.findById(orderId);

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        if (order.orderStatus !== "SHIPPED") {
            throw new apiError(
                400,
                "Delivery OTP can only be verified for shipped orders"
            );
        }

        const keys = getOtpKeys(orderId);
        const storedHash = await redis.get(keys.otp);

        if (!storedHash) {
            throw new apiError(
                400,
                "Delivery OTP has expired or was not generated. Please send a new OTP."
            );
        }

        const attempts = await redis.incr(keys.attempts);

        if (attempts === 1) {
            await redis.expire(keys.attempts, OTP_EXPIRY);
        }

        if (attempts > OTP_MAX_ATTEMPTS) {
            await redis.del(keys.otp, keys.attempts, keys.cooldown);

            throw new apiError(
                429,
                "Too many incorrect attempts. Please generate a new delivery OTP."
            );
        }

        if (!verifyOtpHash(otp, storedHash)) {
            throw new apiError(
                400,
                `Incorrect OTP. ${OTP_MAX_ATTEMPTS - attempts} attempts remaining.`
            );
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: orderId,
                orderStatus: "SHIPPED",
            },
            {
                $set: {
                    orderStatus: "DELIVERED",
                },
            },
            {
                new: true,
            }
        );

        if (!updatedOrder) {
            throw new apiError(
                400,
                "Order status changed. Please refresh and try again."
            );
        }

        await redis.del(keys.otp, keys.attempts, keys.cooldown);

        return res.status(200).json({
            success: true,
            message: "Order delivered successfully",
            data: updatedOrder,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Verify Delivery OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while verifying the delivery OTP",
        });
    }
};

export const cancelOrder = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    let session: mongoose.ClientSession | undefined;

    try {
        const userId = getUserId(req);
        const orderId = getValidOrderId(req.params.orderId);

        session = await mongoose.startSession();

        let cancelledOrder: IOrder | null = null;

        await session.withTransaction(async () => {
            const order = await Order.findOne({
                _id: orderId,
                userId,
            }).session(session!);

            if (!order) {
                throw new apiError(404, "Order not found");
            }

            cancelledOrder = await cancelOrderInsideTransaction(
                order,
                session!
            );
        });

        if (!cancelledOrder) {
            throw new apiError(500, "Order cancellation failed");
        }

        const customer = await User.findById(userId);

        let emailSent = false;

        if (customer) {
            const result = await sendCancellationEmail(
                cancelledOrder,
                customer,
                "You requested the cancellation of this order."
            );

            emailSent = result.success;
        }

        const keys = getOtpKeys(orderId);
        await redis.del(keys.otp, keys.attempts, keys.cooldown);

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            emailSent,
            data: cancelledOrder,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Cancel Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while cancelling the order",
        });
    } finally {
        if (session) await session.endSession();
    }
};

export const cancelOrderAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    let session: mongoose.ClientSession | undefined;

    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);
        const reason =
            typeof req.body.reason === "string"
                ? req.body.reason.trim()
                : "";

        if (reason.length < 5 || reason.length > 500) {
            throw new apiError(
                400,
                "Please provide a cancellation reason between 5 and 500 characters"
            );
        }

        session = await mongoose.startSession();

        const cancelledOrder = await session.withTransaction(
            async (): Promise<IOrder> => {
                const order = await Order.findById(orderId).session(session!);

                if (!order) {
                    throw new apiError(404, "Order not found");
                }

                return await cancelOrderInsideTransaction(
                    order,
                    session!
                );
            }
        );

        if (!cancelledOrder) {
            throw new apiError(500, "Order cancellation failed");
        }

        const customer = await User.findById(cancelledOrder.userId);

        let emailSent = false;
        let emailError: string | undefined;

        if (customer) {
            const result = await sendCancellationEmail(
                cancelledOrder,
                customer,
                reason
            );

            emailSent = result.success;
            emailError = result.error;
        }

        const keys = getOtpKeys(orderId);
        await redis.del(keys.otp, keys.attempts, keys.cooldown);

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            emailSent,
            emailError,
            data: cancelledOrder,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Admin Cancel Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while cancelling the order",
        });
    } finally {
        if (session) await session.endSession();
    }
};

export const getOrder = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const orderId = getValidOrderId(req.params.orderId);

        const order = await Order.findOne({
            _id: orderId,
            userId,
        }).populate("userId", "name email phoneNumber");

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        return res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            data: order,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Get Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching the order",
        });
    }
};

export const getAllOrder = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);

        const { page, limit, skip } = getPagination(
            req.query.page,
            req.query.limit,
            10,
            50
        );

        const filter: Record<string, unknown> = { userId };

        if (typeof req.query.orderStatus === "string") {
            if (
                !ORDER_STATUSES.includes(
                    req.query.orderStatus as IOrder["orderStatus"]
                )
            ) {
                throw new apiError(400, "Invalid order status filter");
            }

            filter.orderStatus = req.query.orderStatus;
        }

        const [orders, totalOrders] = await Promise.all([
            Order.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Order.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Your orders fetched successfully",
            data: orders,
            pagination: {
                totalOrders,
                currentPage: page,
                totalPages: Math.ceil(totalOrders / limit),
                limit,
                hasNextPage: page * limit < totalOrders,
                hasPrevPage: page > 1,
            },
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Get All Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching your orders",
        });
    }
};

export const getOrderAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);

        const order = await Order.findById(orderId)
            .populate("userId", "name email phoneNumber referralCode");

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        return res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            data: order,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Get Order Admin Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching the order",
        });
    }
};

export const getAllOrderAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        requireStaff(req);

        const { page, limit, skip } = getPagination(
            req.query.page,
            req.query.limit,
            20,
            100
        );

        const filter: Record<string, unknown> = {};

        if (typeof req.query.orderStatus === "string") {
            if (
                !ORDER_STATUSES.includes(
                    req.query.orderStatus as IOrder["orderStatus"]
                )
            ) {
                throw new apiError(400, "Invalid order status filter");
            }

            filter.orderStatus = req.query.orderStatus;
        }

        if (typeof req.query.paymentStatus === "string") {
            if (
                !PAYMENT_STATUSES.includes(
                    req.query.paymentStatus as IOrder["paymentStatus"]
                )
            ) {
                throw new apiError(400, "Invalid payment status filter");
            }

            filter.paymentStatus = req.query.paymentStatus;
        }

        if (typeof req.query.userId === "string") {
            if (!mongoose.isValidObjectId(req.query.userId)) {
                throw new apiError(400, "Invalid user ID");
            }

            filter.userId = new Types.ObjectId(req.query.userId);
        }

        if (typeof req.query.couponCode === "string") {
            filter.couponCode = req.query.couponCode.trim().toUpperCase();
        }

        if (typeof req.query.search === "string" && req.query.search.trim()) {
            const search = req.query.search.trim();

            if (mongoose.isValidObjectId(search)) {
                filter._id = new Types.ObjectId(search);
            } else {
                const matchingUsers = await User.find({
                    $or: [
                        { name: { $regex: search, $options: "i" } },
                        { email: { $regex: search, $options: "i" } },
                        { phoneNumber: { $regex: search, $options: "i" } },
                    ],
                }).select("_id");

                filter.userId = {
                    $in: matchingUsers.map((user) => user._id),
                };
            }
        }

        const [orders, totalOrders] = await Promise.all([
            Order.find(filter)
                .populate("userId", "name email phoneNumber")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Order.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "All orders fetched successfully",
            data: orders,
            pagination: {
                totalOrders,
                currentPage: page,
                totalPages: Math.ceil(totalOrders / limit),
                limit,
                hasNextPage: page * limit < totalOrders,
                hasPrevPage: page > 1,
            },
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Get All Admin Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching orders",
        });
    }
};

export const updateOrderStatus = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    let session: mongoose.ClientSession | undefined;

    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);
        const orderStatus = req.body.orderStatus as IOrder["orderStatus"];

        if (!ORDER_STATUSES.includes(orderStatus)) {
            throw new apiError(400, "Invalid order status");
        }

        if (orderStatus === "CANCELLED") {
            throw new apiError(
                400,
                "Use the cancellation endpoint and provide a cancellation reason"
            );
        }

        if (orderStatus === "PENDING") {
            throw new apiError(400, "Orders cannot be moved back to pending");
        }

        session = await mongoose.startSession();

        let updatedOrder: IOrder | null = null;

        await session.withTransaction(async () => {
            const order = await Order.findById(orderId).session(session!);

            if (!order) {
                throw new apiError(404, "Order not found");
            }

            if (
                order.orderStatus === "CANCELLED" ||
                order.orderStatus === "RETURNED"
            ) {
                throw new apiError(400, "This order can no longer be updated");
            }

            if (
                orderStatus === "COMPLETED" &&
                order.paymentMethod === "COD" &&
                order.paymentStatus !== "PAID"
            ) {
                throw new apiError(
                    400,
                    "Mark the COD payment as paid before completing this order"
                );
            }

            order.orderStatus = orderStatus;

            await order.save({ session: session! });

            if (orderStatus === "COMPLETED") {
                await processOrderRewards(order, session!);
            }

            updatedOrder = order;
        });

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: updatedOrder,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Update Order Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while updating the order",
        });
    } finally {
        if (session) await session.endSession();
    }
};

export const updateOrderPaymentStatus = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        requireStaff(req);

        const orderId = getValidOrderId(req.params.orderId);
        const paymentStatus = req.body.paymentStatus as IOrder["paymentStatus"];

        if (!PAYMENT_STATUSES.includes(paymentStatus)) {
            throw new apiError(400, "Invalid payment status");
        }

        const order = await Order.findById(orderId);

        if (!order) {
            throw new apiError(404, "Order not found");
        }

        if (order.paymentMethod !== "COD") {
            throw new apiError(400, "Only COD payments are currently supported");
        }

        if (
            order.orderStatus === "CANCELLED" ||
            order.orderStatus === "RETURNED"
        ) {
            throw new apiError(
                400,
                "Payment status cannot be changed for this order"
            );
        }

        if (paymentStatus === "REFUNDED" || paymentStatus === "FAILED") {
            throw new apiError(
                400,
                "This payment status is not available for COD orders"
            );
        }

        order.paymentStatus = paymentStatus;
        await order.save();

        return res.status(200).json({
            success: true,
            message: "Payment status updated successfully",
            data: order,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Update Payment Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while updating payment status",
        });
    }
};

export const getAvailableOffers = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);
        const now = new Date();

        const [offers, previousOrders] = await Promise.all([
            Offer.find({
                isActive: true,
                startDate: { $lte: now },
                expiryDate: { $gte: now },
            }).sort({ createdAt: -1 }),
            Order.countDocuments({
                userId,
                orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
            }),
        ]);

        const usageCounts = await Order.aggregate([
            {
                $match: {
                    userId,
                    couponCode: { $ne: null },
                    orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
                },
            },
            {
                $group: {
                    _id: "$couponCode",
                    count: { $sum: 1 },
                },
            },
        ]);

        const usageMap = new Map(
            usageCounts.map((item) => [item._id, item.count])
        );

        const availableOffers = offers.filter((offer) => {
            if (offer.firstOrderOnly && previousOrders > 0) return false;

            if (
                offer.usageLimit !== null &&
                offer.usedCount >= offer.usageLimit
            ) {
                return false;
            }

            return (usageMap.get(offer.code) || 0) < offer.usagePerUser;
        });

        return res.status(200).json({
            success: true,
            message: "Available offers fetched successfully",
            data: availableOffers,
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Get Available Offers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching offers",
        });
    }
};

export const validateOffer = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const userId = getUserId(req);

        const couponCode =
            typeof req.body.couponCode === "string"
                ? req.body.couponCode.trim().toUpperCase()
                : "";

        if (!couponCode) {
            throw new apiError(400, "Please enter an offer code");
        }

        const cartKey = `cart:${userId.toString()}`;
        const cart = await redis.hgetall(cartKey);
        const cartItems = getCartItems(cart);

        const products = await Product.find({
            _id: { $in: cartItems.map((item) => item.productId) },
            isActive: true,
        });

        const productMap = new Map(
            products.map((product) => [
                product._id.toString(),
                product,
            ])
        );

        let subtotal = 0;

        const orderItems = cartItems.map((item) => {
            const product = productMap.get(item.productId.toString());

            if (!product) {
                throw new apiError(404, "One or more products are unavailable");
            }

            const productSize = product.sizes.find(
                (size) => size.size.toUpperCase() === item.size
            );

            if (!productSize || productSize.stock < item.quantity) {
                throw new apiError(
                    400,
                    `${product.name} is out of stock for size ${item.size}`
                );
            }

            subtotal += product.price * item.quantity;

            return {
                productId: product._id,
                categoryId: product.category,
                price: product.price,
                quantity: item.quantity,
            };
        });

        const now = new Date();

        const offer = await Offer.findOne({
            code: couponCode,
            isActive: true,
            startDate: { $lte: now },
            expiryDate: { $gte: now },
        });

        if (!offer) {
            throw new apiError(400, "This offer is invalid or has expired");
        }

        if (subtotal < offer.minimumOrderAmount) {
            throw new apiError(
                400,
                `Minimum order amount is ₹${offer.minimumOrderAmount}`
            );
        }

        const previousOrders = await Order.countDocuments({
            userId,
            orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
        });

        if (offer.firstOrderOnly && previousOrders > 0) {
            throw new apiError(
                400,
                "This offer is only available on your first order"
            );
        }

        const previousOfferUsage = await Order.countDocuments({
            userId,
            couponCode,
            orderStatus: { $nin: ["CANCELLED", "RETURNED"] },
        });

        if (previousOfferUsage >= offer.usagePerUser) {
            throw new apiError(400, "You have already used this offer");
        }

        if (
            offer.usageLimit !== null &&
            offer.usedCount >= offer.usageLimit
        ) {
            throw new apiError(400, "This offer has reached its usage limit");
        }

        const productRestrictions = offer.applicableProducts.map(
            (id: Types.ObjectId) => id.toString()
        );

        const categoryRestrictions = offer.applicableCategories.map(
            (id: Types.ObjectId) => id.toString()
        );

        const eligibleItems = orderItems.filter((item) => {
            const productMatches =
                productRestrictions.length === 0 ||
                productRestrictions.includes(item.productId.toString());

            const categoryMatches =
                categoryRestrictions.length === 0 ||
                categoryRestrictions.includes(item.categoryId.toString());

            return productMatches && categoryMatches;
        });

        if (!eligibleItems.length) {
            throw new apiError(400, "This offer is not applicable to your cart");
        }

        const eligibleAmount = eligibleItems.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        const discount = Math.min(
            subtotal + SHIPPING_FEE,
            calculateOfferDiscount(offer, eligibleAmount, SHIPPING_FEE)
        );

        return res.status(200).json({
            success: true,
            message: "Offer applied successfully",
            data: {
                code: offer.code,
                title: offer.title,
                description: offer.description,
                discountType: offer.discountType,
                discount,
                subtotal,
                shippingFee: SHIPPING_FEE,
                totalAmount: Math.max(
                    0,
                    subtotal + SHIPPING_FEE - discount
                ),
            },
        });
    } catch (error) {
        if (error instanceof apiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Validate Offer Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while validating the offer",
        });
    }
};