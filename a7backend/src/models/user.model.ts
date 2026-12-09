import mongoose, { Schema, model, type Document } from "mongoose";

export interface IUser extends Document {
    name: string;
    email: string;
    phoneNumber: string;
    role: "user" | "admin" | "team";
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    refreshToken: string | null;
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
            default: ""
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