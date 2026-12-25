import { Router } from "express";
import {
    placeOrder,
    cancelOrder,
    cancelOrderAdmin,
    getOrder,
    getAllOrder,
    getOrderAdmin,
    getAllOrderAdmin,
    updateOrderStatus,
    updateOrderPaymentStatus,
    getAvailableOffers,
    validateOffer,
    sendOrderConfirmationOtp,
    verifyOrderConfirmationOtp,
    verifyPayment,
} from "../controllers/order.controller";
import verifyJWT from "../middlewares/auth.middleware";

const router = Router();

router.use(verifyJWT);

router.post("/place", placeOrder);

router.post("/verify-payment", verifyPayment);

router.get("/my-orders", getAllOrder);
router.get("/:orderId", getOrder);
router.patch("/:orderId/cancel", cancelOrder);

router.get("/offers/available", getAvailableOffers);
router.post("/offers/validate", validateOffer);

router.post(
    "/admin/:orderId/send-confirmation-otp",
    sendOrderConfirmationOtp
);

router.post(
    "/admin/:orderId/verify-confirmation-otp",
    verifyOrderConfirmationOtp
);

router.patch(
    "/admin/:orderId/cancel",
    cancelOrderAdmin
);

router.get("/admin/all", getAllOrderAdmin);
router.get("/admin/:orderId", getOrderAdmin);

router.patch(
    "/admin/:orderId/status",
    updateOrderStatus
);

router.patch(
    "/admin/:orderId/payment-status",
    updateOrderPaymentStatus
);

export default router;