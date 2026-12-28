import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware";
import { createCategory, deleteCategory, getAllCategoriesAdmin, getCategoryAdmin, updateCategory } from "../controllers/category.controller";
import { createProduct, deleteProduct, getAllProductsAdmin, getProductAdmin, updateProduct } from "../controllers/product.controller";
import { uploadMedia } from "../middlewares/upload.middleware";
import { activateOffer, createOffer, deleteOffer, getAllOffersAdmin, getOfferAdmin, updateOffer } from "../controllers/offer.controller";
import { updateUserRole } from "../controllers/user.controller";
import { getSalesAnalytics } from "../controllers/analytics.controller";

const router = Router();

router.post("/chage-user-role", verifyJWT, updateUserRole);

//Category Routes
router.post("/create-category", verifyJWT, createCategory);
router.patch("/update-category/:categoryId", verifyJWT, updateCategory);
router.patch("/delete-category/:categoryId", verifyJWT, deleteCategory);
router.get("/get-category/:categoryId", verifyJWT, getCategoryAdmin);
router.get("/get-all-category", verifyJWT, getAllCategoriesAdmin);

//Product Routes
router.post("/create-product", verifyJWT, uploadMedia, createProduct);
router.patch("/update-product/:productId", verifyJWT, uploadMedia, updateProduct);
router.patch("/delete-product/:productId", verifyJWT, deleteProduct);
router.get("/get-product/:productId", verifyJWT, getProductAdmin);
router.get("/get-all-product", verifyJWT, getAllProductsAdmin);

//Offer Routes
router.post("/create-offer", verifyJWT, createOffer);
router.get("/get-all-offers", verifyJWT, getAllOffersAdmin);
router.get("/get-offer/:offerId", verifyJWT, getOfferAdmin);
router.patch("/update-offer/:offerId", verifyJWT, updateOffer);
router.patch("/delete-offer/:offerId", verifyJWT, deleteOffer);
router.patch("/activate-offer/:offerId", verifyJWT, activateOffer);

router.get("/analytics/sales", verifyJWT, getSalesAnalytics);

export default router;