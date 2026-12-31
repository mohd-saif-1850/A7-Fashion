import { Router } from "express";
import {
    createReview,
    updateReview,
    deleteReview,
    getProductReviews,
    getMyReviews,
    getAllReviewsAdmin,
} from "../controllers/review.controller";
import verifyJWT from "../middlewares/auth.middleware";

const router = Router();

router.get("/product/:productId", getProductReviews);

router.post("/", verifyJWT, createReview);

router.get("/my-reviews", verifyJWT, getMyReviews);

router.patch("/:reviewId", verifyJWT, updateReview);

router.delete("/:reviewId", verifyJWT, deleteReview);

router.get("/admin/all", verifyJWT, getAllReviewsAdmin);

export default router;