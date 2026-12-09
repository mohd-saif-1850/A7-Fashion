import type { Response } from "express";
import Category from "../models/category.model";
import Product from "../models/product.model";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";

const isAdmin = (req: AuthenticatedRequest): boolean => {
    return req.user?.role === "admin";
};

const createSlug = (name: string): string => {
    return name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
};

export const createCategory = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const { name, sizes } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            !Array.isArray(sizes) ||
            sizes.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Category name and sizes are required",
            });
        }

        const slug = createSlug(name);

        const existingCategory = await Category.findOne({ slug });

        if (existingCategory) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }

        const category = await Category.create({
            name: name.trim(),
            slug,
            sizes,
            isActive: true,
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            category,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateCategory = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const categoryId = String(req.params.categoryId);
        const { name, sizes, isActive } = req.body;

        const category = await Category.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Category name is invalid",
                });
            }

            const slug = createSlug(name);

            const existingCategory = await Category.findOne({
                slug,
                _id: { $ne: category._id },
            });

            if (existingCategory) {
                return res.status(409).json({
                    success: false,
                    message: "Category already exists",
                });
            }

            category.name = name.trim();
            category.slug = slug;
        }

        if (sizes !== undefined) {
            if (!Array.isArray(sizes) || sizes.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Sizes must be a non-empty array",
                });
            }

            category.sizes = sizes;
        }

        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isActive must be a boolean",
                });
            }

            category.isActive = isActive;
        }

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            category,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deleteCategory = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const categoryId = String(req.params.categoryId);

        const category = await Category.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        const productExists = await Product.exists({
            category: category._id,
        });

        if (productExists) {
            category.isActive = false;
            await category.save();

            return res.status(200).json({
                success: true,
                message: "Category deactivated because products are assigned to it",
                category,
            });
        }

        await Category.findByIdAndDelete(categoryId);

        return res.status(200).json({
            success: true,
            message: "Category deleted successfully",
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getCategory = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const categoryId = String(req.params.categoryId);

        const category = await Category.findOne({
            _id: categoryId,
            isActive: true,
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        return res.status(200).json({
            success: true,
            category,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getAllCategories = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        const categories = await Category.find({
            isActive: true,
        }).sort({
            createdAt: -1,
        });

        return res.status(200).json({
            success: true,
            count: categories.length,
            categories,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getAllCategoriesAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const categories = await Category.find().sort({
            createdAt: -1,
        });

        return res.status(200).json({
            success: true,
            count: categories.length,
            categories,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getCategoryAdmin = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const categoryId = String(req.params.categoryId);

        const category = await Category.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        return res.status(200).json({
            success: true,
            category,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};