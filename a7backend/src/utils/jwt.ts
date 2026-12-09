import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user.model";
import redis from "../config/redis";
import apiError from "./apiError";

interface TokenResponse {
    accessToken: string;
    refreshToken: string;
}

const generateAccessAndRefreshTokens = async (
    userId: mongoose.Types.ObjectId
): Promise<TokenResponse> => {
    const user = await User.findById(userId);

    if (!user) {
        throw new apiError(404, "User not found.");
    }

    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
    const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET;

    if (!accessTokenSecret || !refreshTokenSecret) {
        throw new apiError(500, "JWT configuration is missing.");
    }

    const accessToken = jwt.sign(
        {
            _id: user._id.toString(),
            email: user.email,
            role: user.role,
        },
        accessTokenSecret,
        {
            expiresIn: "15m",
        }
    );

    const refreshToken = jwt.sign(
        {
            _id: user._id.toString(),
        },
        refreshTokenSecret,
        {
            expiresIn: "14d",
        }
    );

    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);

    user.refreshToken = hashedRefreshToken;

    await user.save({
        validateBeforeSave: false,
    });

    await redis.set(
        `refreshToken:${user._id}`,
        refreshToken,
        "EX",
        60 * 60 * 24 * 14
    );

    return {
        accessToken,
        refreshToken,
    };
};

export default generateAccessAndRefreshTokens;