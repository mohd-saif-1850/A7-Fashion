import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware";
import { getAllProducts, getProduct } from "../controllers/product.controller";

const router = Router();

router.get("/get-product/:productId", getProduct);
router.get("/get-all-product", getAllProducts);

export default router;