import { Router } from "express";
import {
    addToWishlist,
    getWishlist,
    removeFromWishlist,
    toggleWishlist,
    clearWishlist,
    checkWishlist,
} from "../controllers/wishlist.controller";
import verifyJWT from "../middlewares/auth.middleware";

const router = Router();

router.use(verifyJWT);

router.post("/add", addToWishlist);
router.get("/", getWishlist);
router.post("/remove", removeFromWishlist);
router.post("/toggle", toggleWishlist);
router.delete("/clear", clearWishlist);
router.get("/check/:productId", checkWishlist);

export default router;