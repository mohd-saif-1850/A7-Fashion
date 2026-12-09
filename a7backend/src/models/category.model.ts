import mongoose, { Schema, Model } from "mongoose";

export interface ICategory {
    name: string;
    slug: string;
    sizes: string[];
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const categorySchema = new Schema<ICategory>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
        },

        slug: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
        },

        sizes: {
            type: [String],
            required: true,
            default: [],
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

const Category: Model<ICategory> =
    (mongoose.models.Category as Model<ICategory>) ||
    mongoose.model<ICategory>("Category", categorySchema);

export default Category;