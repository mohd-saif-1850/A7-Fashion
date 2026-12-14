import mongoose, { Schema, model, type Document } from "mongoose";

export interface IUser extends Document {
    name: string;
    email: string;
    phoneNumber: string;
    role: "user" | "admin" | "team";
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    refreshToken: string | null;
    isFirstLogin: boolean;
    referralCode: string;
    referredBy: mongoose.Types.ObjectId | null;
    walletBalance: number;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>(
    {
        name: {
            type: String,
            trim: true,
            minlength: 2,
            maxlength: 30,
            default: "Unknown"
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        phoneNumber: {
            type: String,
            required: true,
            trim: true,
        },
        role: {
            type: String,
            enum: ["user", "admin", "team"],
            default: "user",
        },
        isEmailVerified: {
            type: Boolean,
            default: true,
        },
        isPhoneVerified: {
            type: Boolean,
            default: false,
        },
        isFirstLogin: {
            type: Boolean,
            default: true
        },
        referralCode: {
            type: String,
            unique: true,
            required: true,
            uppercase: true,
            index: true,
        },
        referredBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        walletBalance: {
            type: Number,
            default: 0
        },
        refreshToken: {
            type: String,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const User =
    (mongoose.models.User as mongoose.Model<IUser>) ||
    model<IUser>("User", userSchema);

export default User;