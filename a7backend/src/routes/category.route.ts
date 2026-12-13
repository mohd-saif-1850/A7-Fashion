import { Router } from "express";
import { getAllCategories, getCategory } from "../controllers/category.controller";

const router = Router();

router.get("/get-category/:categoryId", getCategory);
router.get("/get-all-category", getAllCategories);

export default router;