import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware";
import { getAllProducts, getNewArrivals, getProduct, getProductVariants, getSearchSuggestions, searchProducts } from "../controllers/product.controller";

const router = Router();

router.get("/get-product/:productId", getProduct);
router.get("/get-all-product", getAllProducts);

router.get("/search", searchProducts);
router.get(
    "/get-product-variants/:productId",
    getProductVariants
);
router.get("/search-suggestions", getSearchSuggestions);
router.get("/new-arrivals", getNewArrivals);

export default router;