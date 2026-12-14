import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware";
import { createCategory, deleteCategory, getAllCategoriesAdmin, getCategoryAdmin, updateCategory } from "../controllers/category.controller";
import { createProduct, deleteProduct, getAllProductsAdmin, getProductAdmin, updateProduct } from "../controllers/product.controller";
import { uploadMedia } from "../middlewares/upload.middleware";

const router = Router();

router.post("/create-category", verifyJWT, createCategory);
router.patch("/update-category/:categoryId", verifyJWT, updateCategory);
router.patch("/delete-category/:categoryId", verifyJWT, deleteCategory);
router.get("/get-category/:categoryId", verifyJWT, getCategoryAdmin);
router.get("/get-all-category", verifyJWT, getAllCategoriesAdmin);

router.post("/create-product", verifyJWT, uploadMedia, createProduct);
router.patch("/update-product/:productId", verifyJWT, uploadMedia, updateProduct);
router.patch("/delete-product/:productId", verifyJWT, deleteProduct);
router.get("/get-product/:productId", verifyJWT, getProductAdmin);
router.get("/get-all-product", verifyJWT, getAllProductsAdmin);

export default router;