import mongoose, { Schema, Model, Types } from "mongoose";

export interface IReview {
    product: Types.ObjectId;
    user: Types.ObjectId;
    rating: number;
    title?: string;
    comment: string;
    createdAt?: Date;
    updatedAt?: Date;
}

const reviewSchema = new Schema<IReview>(
    {
        product: {
            type: Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },

        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },

        title: {
            type: String,
            trim: true,
            maxlength: 100,
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 2000,
        },
    },
    {
        timestamps: true,
    }
);

reviewSchema.index(
    { product: 1, user: 1 },
    { unique: true }
);

reviewSchema.index({ product: 1, createdAt: -1 });

const Review: Model<IReview> =
    (mongoose.models.Review as Model<IReview>) ||
    mongoose.model<IReview>("Review", reviewSchema);

export default Review;