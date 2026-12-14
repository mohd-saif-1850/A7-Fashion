import mongoose, { Schema, Model, Types } from "mongoose";

interface IProductSize {
    size: string;
    stock: number;
}

interface IProductMedia {
    url: string;
    publicId: string;
    resourceType: "image" | "video";
    format: string;
}

export interface IProduct {
    name: string;
    slug: string;
    priority: number;
    category: Types.ObjectId;
    brand: string;
    color: string;
    price: number;
    originalPrice: number;
    media: IProductMedia[];
    sizes: IProductSize[];
    material?: string;
    description: string;
    design?: string;
    fabric?: string;
    fit?: string;
    isActive: boolean;
    isFeatured: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const productSchema = new Schema<IProduct>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        priority: {
            type: Number,
            default: 0,
        },

        category: {
            type: Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        brand: {
            type: String,
            required: true,
            trim: true,
        },

        color: {
            type: String,
            required: true,
            trim: true,
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        originalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        media: [
            {
                url: {
                    type: String,
                    required: true,
                },
                publicId: {
                    type: String,
                    required: true,
                },
                resourceType: {
                    type: String,
                    enum: ["image", "video"],
                    required: true,
                },
                format: {
                    type: String,
                    required: true,
                },
            },
        ],

        sizes: [
            {
                size: {
                    type: String,
                    required: true,
                },

                stock: {
                    type: Number,
                    required: true,
                    min: 0,
                    default: 0,
                },
            },
        ],

        material: {
            type: String,
            trim: true,
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        design: {
            type: String,
            trim: true,
        },

        fabric: {
            type: String,
            trim: true,
        },

        fit: {
            type: String,
            trim: true,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        isFeatured: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

const Product: Model<IProduct> =
    (mongoose.models.Product as Model<IProduct>) ||
    mongoose.model<IProduct>("Product", productSchema);

export default Product;