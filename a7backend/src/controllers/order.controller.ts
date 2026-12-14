
// import mongoose from "mongoose";
// import type { Response } from "express";
// import User from "../models/user.model";
// import Product from "../models/product.model";
// import Address from "../models/address.model";
// import Order, { type IOrder } from "../models/order.model";
// import redis from "../config/redis";
// import apiError from "../utils/apiError";
// import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

// const getValidOrderId = (value: unknown): string => {
//     if (typeof value !== "string" || !mongoose.isValidObjectId(value)) {
//         throw new apiError(400, "Invalid order ID");
//     }

//     return value;
// };

// const getPagination = (
//     pageValue: unknown,
//     limitValue: unknown,
//     defaultLimit: number,
//     maxLimit: number
// ) => {
//     const requestedPage = Number(pageValue);
//     const requestedLimit = Number(limitValue);

//     const page =
//         Number.isInteger(requestedPage) && requestedPage > 0
//             ? requestedPage
//             : 1;

//     const limit =
//         Number.isInteger(requestedLimit) && requestedLimit > 0
//             ? Math.min(requestedLimit, maxLimit)
//             : defaultLimit;

//     return {
//         page,
//         limit,
//         skip: (page - 1) * limit,
//     };
// };


// const placeOrder = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     let session: mongoose.ClientSession | undefined;
//     let cartKey = "";

//     try {
//         const userId = req.user?._id;

//         if (!userId) {
//             throw new apiError(401, "Unauthorized");
//         }

//         const userObjectId = new mongoose.Types.ObjectId(userId.toString());
//         cartKey = `cart:${userObjectId.toString()}`;

//         const useWallet = req.body.useWallet === true;

//         session = await mongoose.startSession();

//         let createdOrder: any = null;

//         await session.withTransaction(async () => {
//             const user = await User.findById(userObjectId).session(session!);

//             if (!user) {
//                 throw new apiError(404, "User not found");
//             }

//             const address = await Address.findOne({
//                 userId: userObjectId,
//             }).session(session!);

//             if (!address) {
//                 throw new apiError(400, "Please add a shipping address first");
//             }

//             const cart = await redis.hgetall(cartKey);

//             if (!Object.keys(cart).length) {
//                 throw new apiError(400, "Your cart is empty");
//             }

//             const cartItems = Object.entries(cart).map(([field, quantity]) => {
//                 const parts = field.split(":");
//                 const productId = parts[0];
//                 const size = parts[1];

//                 if (!productId || !size) {
//                     throw new apiError(400, "Invalid cart item");
//                 }

//                 if (!mongoose.isValidObjectId(productId)) {
//                     throw new apiError(400, "Invalid product in cart");
//                 }

//                 const parsedQuantity = Number(quantity);

//                 if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
//                     throw new apiError(400, "Invalid product quantity");
//                 }

//                 return {
//                     productId: new mongoose.Types.ObjectId(productId),
//                     size,
//                     quantity: parsedQuantity,
//                 };
//             });

//             const productIds = cartItems.map((item) => item.productId);

//             const products = await Product.find({
//                 _id: { $in: productIds },
//                 isActive: true,
//             }).session(session!);

//             const productMap = new Map(
//                 products.map((product) => [
//                     product._id.toString(),
//                     product,
//                 ])
//             );

//             let subtotal = 0;

//             const orderItems = cartItems.map((item) => {
//                 const product = productMap.get(item.productId.toString());

//                 if (!product) {
//                     throw new apiError(
//                         404,
//                         "One or more products are unavailable"
//                     );
//                 }

//                 const productSize = product.sizes.find(
//                     (size) => size.size === item.size
//                 );

//                 if (!productSize || productSize.stock < item.quantity) {
//                     throw new apiError(
//                         400,
//                         `${product.name} is out of stock for size ${item.size}`
//                     );
//                 }

//                 subtotal += product.price * item.quantity;

//                 const image =
//                     product.media.find(
//                         (media) => media.resourceType === "image"
//                     )?.url || "";

//                 if (!image) {
//                     throw new apiError(
//                         400,
//                         `${product.name} does not have a product image`
//                     );
//                 }

//                 return {
//                     productId: product._id,
//                     name: product.name,
//                     slug: product.slug,
//                     image,
//                     price: product.price,
//                     originalPrice: product.originalPrice,
//                     size: item.size,
//                     quantity: item.quantity,
//                 };
//             });

//             const shippingFee = 0;
//             const discount = 0;
//             const totalAmount = subtotal + shippingFee - discount;

//             let walletAmount = 0;

//             if (useWallet && user.walletBalance > 0) {
//                 const maxWalletUsage = Math.floor(totalAmount * 0.05);

//                 walletAmount = Math.min(
//                     user.walletBalance,
//                     maxWalletUsage
//                 );

//                 if (walletAmount > 0) {
//                     if (user.walletBalance < walletAmount) {
//                         throw new apiError(
//                             400,
//                             "Insufficient wallet balance"
//                         );
//                     }

//                     user.walletBalance -= walletAmount;
//                 }
//             }

//             const payableAmount = totalAmount - walletAmount;

//             const paymentMethod = payableAmount > 0 ? "COD" : "WALLET";
//             const paymentStatus = payableAmount > 0 ? "PENDING" : "PAID";

//             for (const item of cartItems) {
//                 const updatedProduct = await Product.updateOne(
//                     {
//                         _id: item.productId,
//                         isActive: true,
//                         sizes: {
//                             $elemMatch: {
//                                 size: item.size,
//                                 stock: { $gte: item.quantity },
//                             },
//                         },
//                     },
//                     {
//                         $inc: {
//                             "sizes.$[size].stock": -item.quantity,
//                         },
//                     },
//                     {
//                         arrayFilters: [
//                             {
//                                 "size.size": item.size,
//                             },
//                         ],
//                         session: session!,
//                     }
//                 );

//                 if (updatedProduct.modifiedCount === 0) {
//                     throw new apiError(
//                         400,
//                         "Product stock changed. Please try again."
//                     );
//                 }
//             }

//             const [order] = await Order.create(
//                 [
//                     {
//                         userId: userObjectId,
//                         items: orderItems,
//                         shippingAddress: {
//                             fullName: address.fullName,
//                             phoneNumber: address.phoneNumber,
//                             address: address.address,
//                             ...(address.addressLine2 !== undefined && {
//                                 addressLine2: address.addressLine2,
//                             }),
//                             ...(address.landmark !== undefined && {
//                                 landmark: address.landmark,
//                             }),
//                             city: address.city,
//                             state: address.state,
//                             postalCode: address.postalCode,
//                             country: address.country,
//                         },
//                         subtotal,
//                         discount,
//                         shippingFee,
//                         totalAmount,
//                         paymentMethod,
//                         paymentStatus,
//                         orderStatus: "PENDING",
//                         rewards: [],
//                         rewardsProcessed: false,
//                     },
//                 ],
//                 { session: session! }
//             );

//             if (!order) {
//                 throw new apiError(500, "Order creation failed");
//             }

//             if (walletAmount > 0) {
//                 user.walletTransactions.push({
//                     orderId: order._id,
//                     amount: walletAmount,
//                     type: "DEBIT",
//                     createdAt: new Date(),
//                 });
//             }

//             if (walletAmount > 0) {
//                 await user.save({ session: session! });
//             }

//             createdOrder = order;
//         });

//         if (!createdOrder) {
//             throw new apiError(500, "Order creation failed");
//         }

//         try {
//             await redis.del(cartKey);
//         } catch (error) {
//             console.error("Cart clearing failed:", error);
//         }

//         return res.status(201).json({
//             success: true,
//             message: "Order placed successfully",
//             data: createdOrder,
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Place Order Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while placing your order",
//         });
//     } finally {
//         if (session) {
//             await session.endSession();
//         }
//     }
// };


// const cancelOrder = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     let session: mongoose.ClientSession | undefined;

//     try {
//         const userId = req.user?._id;

//         if (!userId) {
//             throw new apiError(401, "Unauthorized");
//         }

//         const userObjectId = new mongoose.Types.ObjectId(userId.toString());
//         const orderId = getValidOrderId(req.params.orderId);

//         session = await mongoose.startSession();

//         let cancelledOrder: any = null;

//         await session.withTransaction(async () => {
//             const cancellableStatuses: IOrder["orderStatus"][] = [
//                 "PENDING",
//                 "CONFIRMED",
//                 "PROCESSING",
//             ];

//             const order = await Order.findOne({
//                 _id: orderId,
//                 userId: userObjectId,
//                 orderStatus: { $in: cancellableStatuses },
//             }).session(session!);

//             if (!order) {
//                 const existingOrder = await Order.findOne({
//                     _id: orderId,
//                     userId: userObjectId,
//                 }).session(session!);

//                 if (!existingOrder) {
//                     throw new apiError(404, "Order not found");
//                 }

//                 throw new apiError(
//                     400,
//                     `This order cannot be cancelled because its status is ${existingOrder.orderStatus}`
//                 );
//             }

//             const updatedOrder = await Order.findOneAndUpdate(
//                 {
//                     _id: order._id,
//                     userId: userObjectId,
//                     orderStatus: { $in: cancellableStatuses },
//                 },
//                 {
//                     $set: {
//                         orderStatus: "CANCELLED",
//                         ...(order.paymentMethod === "WALLET" &&
//                             order.paymentStatus === "PAID" && {
//                                 paymentStatus: "REFUNDED",
//                             }),
//                     },
//                 },
//                 {
//                     new: true,
//                     session: session!,
//                 }
//             );

//             if (!updatedOrder) {
//                 throw new apiError(
//                     400,
//                     "Order could not be cancelled. Please try again."
//                 );
//             }

//             for (const item of order.items) {
//                 const restoredProduct = await Product.updateOne(
//                     {
//                         _id: item.productId,
//                         sizes: {
//                             $elemMatch: {
//                                 size: item.size,
//                             },
//                         },
//                     },
//                     {
//                         $inc: {
//                             "sizes.$[size].stock": item.quantity,
//                         },
//                     },
//                     {
//                         arrayFilters: [
//                             {
//                                 "size.size": item.size,
//                             },
//                         ],
//                         session: session!,
//                     }
//                 );

//                 if (restoredProduct.modifiedCount === 0) {
//                     throw new apiError(
//                         500,
//                         `Could not restore stock for ${item.name}`
//                     );
//                 }
//             }

//             const user = await User.findById(userObjectId).session(session!);

//             if (!user) {
//                 throw new apiError(404, "User not found");
//             }

//             const walletTransactions = user.walletTransactions || [];

//             const debitTransaction = walletTransactions.find(
//                 (transaction) =>
//                     transaction.orderId.toString() === order._id.toString() &&
//                     transaction.type === "DEBIT"
//             );

//             const alreadyRefunded = walletTransactions.some(
//                 (transaction) =>
//                     transaction.orderId.toString() === order._id.toString() &&
//                     transaction.type === "REFUND"
//             );

//             if (debitTransaction && !alreadyRefunded) {
//                 user.walletBalance += debitTransaction.amount;

//                 user.walletTransactions.push({
//                     orderId: order._id,
//                     amount: debitTransaction.amount,
//                     type: "REFUND",
//                     createdAt: new Date(),
//                 });

//                 await user.save({ session: session! });
//             }

//             cancelledOrder = updatedOrder;
//         });

//         if (!cancelledOrder) {
//             throw new apiError(500, "Order cancellation failed");
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Order cancelled successfully",
//             data: cancelledOrder,
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Cancel Order Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while cancelling the order",
//         });
//     } finally {
//         if (session) {
//             await session.endSession();
//         }
//     }
// };


// const getOrder = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     try {
//         const userId = req.user?._id;
//         const orderId = getValidOrderId(req.params.orderId);

//         if (!userId) {
//             throw new apiError(401, "Unauthorized");
//         }

//         const order = await Order.findOne({
//             _id: orderId,
//             userId,
//         });

//         if (!order) {
//             throw new apiError(404, "Order not found");
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Order fetched successfully",
//             data: order,
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Get Order Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while fetching the order",
//         });
//     }
// };

// const getAllOrder = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     try {
//         const userId = req.user?._id;

//         if (!userId) {
//             throw new apiError(401, "Unauthorized");
//         }

//         const { page, limit, skip } = getPagination(
//             req.query.page,
//             req.query.limit,
//             10,
//             50
//         );

//         const [orders, totalOrders] = await Promise.all([
//             Order.find({ userId })
//                 .sort({ createdAt: -1 })
//                 .skip(skip)
//                 .limit(limit),

//             Order.countDocuments({ userId }),
//         ]);

//         return res.status(200).json({
//             success: true,
//             message: "Your orders fetched successfully",
//             data: orders,
//             pagination: {
//                 totalOrders,
//                 currentPage: page,
//                 totalPages: Math.ceil(totalOrders / limit),
//                 limit,
//             },
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Get All Orders Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while fetching your orders",
//         });
//     }
// };

// const getOrderAdmin = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     try {
//         if (req.user?.role !== "admin") {
//             throw new apiError(403, "Admin access required");
//         }

//         const orderId = getValidOrderId(req.params.orderId);

//         const order = await Order.findById(orderId);

//         if (!order) {
//             throw new apiError(404, "Order not found");
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Order fetched successfully",
//             data: order,
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Admin Get Order Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while fetching the order",
//         });
//     }
// };

// const getAllOrderAdmin = async (
//     req: AuthenticatedRequest,
//     res: Response
// ) => {
//     try {
//         if (req.user?.role !== "admin") {
//             throw new apiError(403, "Admin access required");
//         }

//         const { page, limit, skip } = getPagination(
//             req.query.page,
//             req.query.limit,
//             20,
//             100
//         );

//         const filter: Record<string, any> = {};

//         const allowedOrderStatuses = [
//             "PENDING",
//             "CONFIRMED",
//             "PROCESSING",
//             "SHIPPED",
//             "DELIVERED",
//             "COMPLETED",
//             "CANCELLED",
//             "RETURNED",
//         ];

//         const allowedPaymentStatuses = [
//             "PENDING",
//             "PAID",
//             "FAILED",
//             "REFUNDED",
//         ];

//         if (typeof req.query.orderStatus === "string") {
//             if (!allowedOrderStatuses.includes(req.query.orderStatus)) {
//                 throw new apiError(400, "Invalid order status filter");
//             }

//             filter.orderStatus = req.query.orderStatus;
//         }

//         if (typeof req.query.paymentStatus === "string") {
//             if (!allowedPaymentStatuses.includes(req.query.paymentStatus)) {
//                 throw new apiError(400, "Invalid payment status filter");
//             }

//             filter.paymentStatus = req.query.paymentStatus;
//         }

//         if (typeof req.query.userId === "string") {
//             if (!mongoose.isValidObjectId(req.query.userId)) {
//                 throw new apiError(400, "Invalid user ID");
//             }

//             filter.userId = new mongoose.Types.ObjectId(req.query.userId);
//         }

//         const [orders, totalOrders] = await Promise.all([
//             Order.find(filter)
//                 .sort({ createdAt: -1 })
//                 .skip(skip)
//                 .limit(limit),

//             Order.countDocuments(filter),
//         ]);

//         return res.status(200).json({
//             success: true,
//             message: "All orders fetched successfully",
//             data: orders,
//             pagination: {
//                 totalOrders,
//                 currentPage: page,
//                 totalPages: Math.ceil(totalOrders / limit),
//                 limit,
//             },
//         });
//     } catch (error) {
//         if (error instanceof apiError) {
//             return res.status(error.statusCode).json({
//                 success: false,
//                 message: error.message,
//             });
//         }

//         console.error("Admin Get All Orders Error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Something went wrong while fetching orders",
//         });
//     }
// };

// export {
//     placeOrder,
//     cancelOrder,
//     getOrder,
//     getAllOrder,
//     getOrderAdmin,
//     getAllOrderAdmin,
// };