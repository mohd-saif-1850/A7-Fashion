import mongoose, { Schema, model, type Document, type Types } from "mongoose";

export interface IOffer {
    code: string;
    title: string;
    description: string;

    discountType: "percentage" | "fixed" | "free_shipping";
    discountValue: number;
    maxDiscount: number | null;

    minimumOrderAmount: number;

    applicableProducts: Types.ObjectId[];
    applicableCategories: Types.ObjectId[];

    usageLimit: number | null;
    usagePerUser: number;
    usedCount: number;

    startDate: Date;
    expiryDate: Date;

    firstOrderOnly: boolean;
    isActive: boolean;

    createdBy: Types.ObjectId;

    createdAt: Date;
    updatedAt: Date;
}

const offerSchema = new Schema<IOffer>(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        discountType: {
            type: String,
            enum: ["percentage", "fixed", "free_shipping"],
            required: true,
        },

        discountValue: {
            type: Number,
            required: true,
            min: 0,
        },

        maxDiscount: {
            type: Number,
            default: null,
            min: 0,
        },

        minimumOrderAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        applicableProducts: [{
            type: Schema.Types.ObjectId,
            ref: "Product",
        }],

        applicableCategories: [{
            type: Schema.Types.ObjectId,
            ref: "Category",
        }],

        usageLimit: {
            type: Number,
            default: null,
            min: 1,
        },

        usagePerUser: {
            type: Number,
            default: 1,
            min: 1,
        },

        usedCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        startDate: {
            type: Date,
            required: true,
        },

        expiryDate: {
            type: Date,
            required: true,
        },

        firstOrderOnly: {
            type: Boolean,
            default: false,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

offerSchema.index({ isActive: 1, startDate: 1, expiryDate: 1 });
offerSchema.index({ createdAt: -1 });

const Offer =
    mongoose.models.Offer as mongoose.Model<IOffer> ||
    model<IOffer>("Offer", offerSchema);

export default Offer;