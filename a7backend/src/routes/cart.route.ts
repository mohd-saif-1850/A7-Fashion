import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware";
import { addToCart, clearCart, getCart, removeFromCart, updateCart } from "../controllers/cart.controller";

const router = Router();

router.post("/add-to-cart", verifyJWT, addToCart);
router.get("/get-cart", verifyJWT, getCart);
router.patch("/update-cart", verifyJWT, updateCart);
router.patch("/remove-from-cart", verifyJWT, removeFromCart);
router.delete("/clear-cart", verifyJWT, clearCart);

export default router;