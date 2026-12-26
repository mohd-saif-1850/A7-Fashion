import type { Request, Response } from "express";
import Product from "../models/product.model";
import Category from "../models/category.model";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import uploadToCloudinary from "../utils/uploadToCloudinary";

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

const createVariantSlug = (
    name: string,
    color: string,
    categorySlug: string
): string => {
    return createSlug(`${name}-${color}-${categorySlug}`);
};

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const validateCategory = async (categoryId: string) => {
    return Category.findOne({
        _id: categoryId,
        isActive: true,
    });
};

export const createProduct = async (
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

        const {
            name,
            priority,
            category,
            brand,
            color,
            price,
            originalPrice,
            sizes,
            material,
            description,
            design,
            fabric,
            fit,
        } = req.body;

        const files = req.files as Express.Multer.File[];

        if (
            !name ||
            !category ||
            !brand ||
            !color ||
            price === undefined ||
            originalPrice === undefined ||
            !files?.length ||
            !sizes ||
            !description
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required product fields",
            });
        }

        let parsedSizes;

        try {
            parsedSizes = typeof sizes === "string"
                ? JSON.parse(sizes)
                : sizes;
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid sizes format",
            });
        }

        if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid product sizes",
            });
        }

        const categoryExists = await validateCategory(category);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Active category not found",
            });
        }

        const invalidSizes = parsedSizes.some(
            (item: { size: string }) =>
                !categoryExists.sizes.includes(item.size)
        );

        if (invalidSizes) {
            return res.status(400).json({
                success: false,
                message: "One or more sizes are not allowed for this category",
            });
        }

        const slug = createVariantSlug(
            name,
            color,
            categoryExists.slug
        );

        const existingProduct = await Product.findOne({ slug });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "A product with this name, colour and category already exists",
            });
        }

        const uploadedMedia = await uploadToCloudinary(
            files,
            "a7-fashion/products"
        );

        const media = uploadedMedia.map((file) => ({
            ...file,
            resourceType: file.resourceType as "image" | "video",
        }));

        const product = await Product.create({
            name,
            slug,
            priority: priority ?? 0,
            category,
            brand,
            color,
            price,
            originalPrice,
            media,
            sizes: parsedSizes,
            material,
            description,
            design,
            fabric,
            fit,
            isActive: true,
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateProduct = async (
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

        const productId = String(req.params.productId);

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        const updates: Record<string, any> = {};

        const allowedFields = [
            "name",
            "priority",
            "category",
            "brand",
            "color",
            "price",
            "originalPrice",
            "sizes",
            "material",
            "description",
            "design",
            "fabric",
            "fit",
            "isActive",
            "isFeatured",
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (updates.sizes !== undefined) {
            try {
                updates.sizes = typeof updates.sizes === "string"
                    ? JSON.parse(updates.sizes)
                    : updates.sizes;
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Invalid sizes format",
                });
            }

            if (!Array.isArray(updates.sizes) || updates.sizes.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid product sizes",
                });
            }
        }

        const categoryId = updates.category ?? product.category.toString();

        const categoryExists = await validateCategory(categoryId);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Active category not found",
            });
        }

        const sizes = updates.sizes ?? product.sizes;

        const invalidSizes = sizes.some(
            (item: { size: string }) =>
                !categoryExists.sizes.includes(item.size)
        );

        if (invalidSizes) {
            return res.status(400).json({
                success: false,
                message: "One or more sizes are not allowed for this category",
            });
        }

        if (
            updates.name !== undefined ||
            updates.color !== undefined ||
            updates.category !== undefined
        ) {
            const nextName = updates.name ?? product.name;
            const nextColor = updates.color ?? product.color;

            updates.slug = createVariantSlug(
                nextName,
                nextColor,
                categoryExists.slug
            );

            const existingProduct = await Product.findOne({
                slug: updates.slug,
                _id: { $ne: product._id },
            });

            if (existingProduct) {
                return res.status(409).json({
                    success: false,
                    message: "A product with this name, colour and category already exists",
                });
            }
        }

        const files = req.files as Express.Multer.File[];

        if (files?.length) {
            const uploadedMedia = await uploadToCloudinary(
                files,
                "a7-fashion/products"
            );

            const newMedia = uploadedMedia.map((file) => ({
                ...file,
                resourceType: file.resourceType as "image" | "video",
            }));

            updates.media = [
                ...product.media,
                ...newMedia,
            ];
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            productId,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product: updatedProduct,
        });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deleteProduct = async (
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

        const productId = String(req.params.productId);

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        product.isActive = false;
        await product.save();

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProduct = async (
    req: Request,
    res: Response
) => {
    try {
        const productId = String(req.params.productId);

        const filter: Record<string, any> = {
            _id: productId,
            isActive: true,
        };

        const product = await Product.findOne(filter).populate(
            "category",
            "name slug sizes"
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            product,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getAllProducts = async (
    req: Request,
    res: Response
) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 12, 1),
            100
        );

        const skip = (page - 1) * limit;

        const filter: Record<string, any> = {
            isActive: true,
        };

        if (req.query.category) {
            filter.category = req.query.category;
        }

        if (req.query.brand) {
            filter.brand = {
                $regex: escapeRegex(String(req.query.brand)),
                $options: "i",
            };
        }

        if (req.query.search) {
            filter.name = {
                $regex: escapeRegex(String(req.query.search)),
                $options: "i",
            };
        }

        if (
            req.query.minPrice !== undefined ||
            req.query.maxPrice !== undefined
        ) {
            filter.price = {};

            if (req.query.minPrice !== undefined) {
                filter.price.$gte = Number(req.query.minPrice);
            }

            if (req.query.maxPrice !== undefined) {
                filter.price.$lte = Number(req.query.maxPrice);
            }
        }

        const sort: Record<string, 1 | -1> = {
            priority: -1,
            createdAt: -1,
        };

        if (req.query.sort === "price-low") {
            sort.price = 1;
        }

        if (req.query.sort === "price-high") {
            sort.price = -1;
        }

        if (req.query.sort === "newest") {
            sort.createdAt = -1;
        }

        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .populate("category", "name slug")
                .sort(sort)
                .skip(skip)
                .limit(limit),

            Product.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            totalProducts,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / limit),
            products,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const searchProducts = async (
    req: Request,
    res: Response
) => {
    try {
        const query = String(req.query.q || "").trim();

        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 12, 1),
            40
        );

        if (query.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Search query must contain at least 2 characters.",
            });
        }

        if (query.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search query is too long.",
            });
        }

        const regex = new RegExp(escapeRegex(query), "i");

        const matchingCategories = await Category.find({
            name: regex,
            isActive: true,
        }).select("_id").lean();

        const categoryIds = matchingCategories.map(
            (category) => category._id
        );

        const filter = {
            isActive: true,
            $or: [
                { name: regex },
                { brand: regex },
                { color: regex },
                { material: regex },
                { fabric: regex },
                { design: regex },
                { description: regex },
                ...(categoryIds.length
                    ? [{ category: { $in: categoryIds } }]
                    : []),
            ],
        };

        const skip = (page - 1) * limit;

        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .populate("category", "name slug")
                .sort({
                    priority: -1,
                    createdAt: -1,
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            Product.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Products searched successfully.",
            query,
            totalProducts,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / limit),
            products,
        });
    } catch (error) {
        console.error("Product search error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to search products.",
        });
    }
};

export const getAllProductsAdmin = async (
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

        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 12, 1),
            100
        );

        const skip = (page - 1) * limit;

        const filter: Record<string, any> = {};

        if (req.query.isActive !== undefined) {
            filter.isActive = req.query.isActive === "true";
        }

        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .populate("category", "name slug")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            Product.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            totalProducts,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / limit),
            products,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProductVariants = async (
    req: Request,
    res: Response
) => {
    try {
        const productId = String(req.params.productId);

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        }).select("name category");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        const variants = await Product.find({
            name: product.name,
            category: product.category,
            isActive: true,
        })
            .populate("category", "name slug")
            .sort({ color: 1, priority: -1, createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            variants,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getProductAdmin = async (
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

        const productId = String(req.params.productId);

        const product = await Product.findById(productId).populate(
            "category",
            "name slug sizes"
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            product,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getSearchSuggestions = async (
    req: Request,
    res: Response
) => {
    try {
        const query = String(req.query.q || "").trim();

        if (query.length < 2) {
            return res.status(200).json({
                success: true,
                query,
                totalProducts: 0,
                products: [],
            });
        }

        if (query.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search query is too long.",
            });
        }

        const regex = new RegExp(escapeRegex(query), "i");

        const matchingCategories = await Category.find({
            name: regex,
            isActive: true,
        })
            .select("_id")
            .lean();

        const categoryIds = matchingCategories.map(
            (category) => category._id
        );

        const filter = {
            isActive: true,
            $or: [
                { name: regex },
                { brand: regex },
                { color: regex },
                { material: regex },
                { fabric: regex },
                { design: regex },
                { description: regex },
                ...(categoryIds.length
                    ? [{ category: { $in: categoryIds } }]
                    : []),
            ],
        };

        const products = await Product.find(filter)
            .select(
                "name slug brand color price originalPrice media images category"
            )
            .populate("category", "name slug")
            .sort({
                priority: -1,
                createdAt: -1,
            })
            .limit(6)
            .lean();

        return res.status(200).json({
            success: true,
            query,
            totalProducts: products.length,
            products,
        });
    } catch (error) {
        console.error("Search suggestions error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load search suggestions.",
        });
    }
};

export const getNewArrivals = async (
    req: Request,
    res: Response
) => {
    try {
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 8, 1),
            40
        );

        const products = await Product.find({
            isActive: true,
        })
            .populate("category", "name slug")
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean();

        return res.status(200).json({
            success: true,
            totalProducts: products.length,
            products,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};