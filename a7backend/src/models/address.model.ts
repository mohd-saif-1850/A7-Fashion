import mongoose, { Schema, model, type Document, type Types } from "mongoose";

export interface IAddress extends Document {
    userId: Types.ObjectId;
    fullName: string;
    phoneNumber: string;
    address: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const addressSchema = new Schema<IAddress>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        phoneNumber: {
            type: String,
            required: true,
            trim: true,
        },
        address: {
            type: String,
            required: true,
            trim: true,
        },
        addressLine2: {
            type: String,
            trim: true,
            default: "",
        },
        landmark: {
            type: String,
            trim: true,
            default: "",
        },
        city: {
            type: String,
            required: true,
            trim: true,
        },
        state: {
            type: String,
            required: true,
            trim: true,
        },
        postalCode: {
            type: String,
            required: true,
            trim: true,
        },
        country: {
            type: String,
            required: true,
            trim: true,
            default: "India",
        },
        isDefault: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

addressSchema.index({ userId: 1, isDefault: 1 });

const Address =
    (mongoose.models.Address as mongoose.Model<IAddress>) ||
        model<IAddress>("Address", addressSchema);

export default Address;