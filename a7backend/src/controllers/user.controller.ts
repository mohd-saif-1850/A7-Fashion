import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import redis from "../config/redis";
import apiError from "../utils/apiError";
import apiResponse from "../utils/apiResponse";
import sendEmail from "../services/sendEmail";
import { verifyPhoneLayout } from "../emails/verifyEmailLayout";
import { loginAccountValidator, shippingAddressValidator, verifyOTPValidator } from "../validation/user.validation";
import User from "../models/user.model";
import generateAccessAndRefreshTokens from "../utils/jwt";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import Address from "../models/address.model";

const loginAccount = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = loginAccountValidator.safeParse(req.body);

        if (!validation.success) {
            return next(
                new apiError(
                    400,
                    "Invalid email or phone number.",
                    validation.error.issues
                )
            );
        }

        const { email, phoneNumber } = validation.data;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return next(
                new apiError(409, "An account with this email already exists.")
            );
        }

        const otpKey = `otp:${email}`;
        const otp = crypto.randomInt(100000, 1000000).toString();

        const otpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        const emailResult = await sendEmail({
            email,
            subject: "Verify your A7 Fashion account",
            layout: verifyPhoneLayout(phoneNumber, otp),
        });

        if (!emailResult.success) {
            return next(
                new apiError(
                    500,
                    emailResult.error || "Failed to send verification email."
                )
            );
        }

        await redis.set(otpKey, otpHash, "EX", 600);

        return res.status(200).json(
            new apiResponse(200, "Verification code sent successfully.", {
                email,
                expiresIn: 600,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const verifyOTP = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = verifyOTPValidator.safeParse(req.body);

        if (!validation.success) {
            return next(
                new apiError(
                    400,
                    "Invalid email, phone number, or verification code.",
                    validation.error.issues
                )
            );
        }

        const { email, phoneNumber, otp } = validation.data;

        const otpKey = `otp:${email}`;
        const storedOtpHash = await redis.get(otpKey);

        if (!storedOtpHash) {
            return next(
                new apiError(400, "Verification code expired or not found.")
            );
        }

        const submittedOtpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        const storedBuffer = Buffer.from(storedOtpHash);
        const submittedBuffer = Buffer.from(submittedOtpHash);

        if (
            storedBuffer.length !== submittedBuffer.length ||
            !crypto.timingSafeEqual(storedBuffer, submittedBuffer)
        ) {
            return next(
                new apiError(400, "Invalid verification code.")
            );
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            await redis.del(otpKey);

            return next(
                new apiError(409, "An account with this email already exists.")
            );
        }

        const user = await User.create({
            email,
            phoneNumber,
            role: "user",
            isEmailVerified: true,
            isPhoneVerified: false,
        });

        const { accessToken, refreshToken } =
            await generateAccessAndRefreshTokens(user._id);

        const isProduction = process.env.NODE_ENV === "production";

        const cookieOptions = {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" as const : "lax" as const,
            path: "/",
        };

        await redis.del(otpKey);

        return res
            .status(200)
            .cookie("accessToken", accessToken, {
                ...cookieOptions,
                maxAge: 15 * 60 * 1000,
            })
            .cookie("refreshToken", refreshToken, {
                ...cookieOptions,
                maxAge: 14 * 24 * 60 * 60 * 1000,
            })
            .json(
                new apiResponse(200, "Account created successfully.", {
                    user: {
                        _id: user._id,
                        name: user.name,
                        email: user.email,
                        phoneNumber: user.phoneNumber,
                        role: user.role,
                    },
                })
            );
    } catch (error) {
        return next(error);
    }
};

const addAddress = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = shippingAddressValidator.safeParse(req.body);

        if (!validation.success) {
            return next(
                new apiError(
                    400,
                    "Invalid address details.",
                    validation.error.issues
                )
            );
        }

        const userId = req.user?._id;

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const {
            fullName,
            phoneNumber,
            address,
            city,
            state,
            postalCode,
            country,
        } = validation.data;

        const { addressLine2, landmark } = req.body;

        const user = await User.findById(userId);

        if (!user) {
            return next(new apiError(404, "User not found."));
        }

        user.name = fullName;
        await user.save();

        const savedAddress = await Address.findOneAndUpdate(
            { userId },
            {
                $set: {
                    fullName,
                    phoneNumber,
                    address,
                    addressLine2: addressLine2 || "",
                    landmark: landmark || "",
                    city,
                    state,
                    postalCode,
                    country,
                    isDefault: true,
                },
                $setOnInsert: {
                    userId,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json(
            new apiResponse(200, "Address saved successfully.", {
                address: savedAddress,
            })
        );
    } catch (error) {
        return next(error);
    }
};

export { loginAccount, verifyOTP, addAddress };