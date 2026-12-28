import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import redis from "../config/redis";
import apiError from "../utils/apiError";
import apiResponse from "../utils/apiResponse";
import sendEmail from "../services/sendEmail";
import { verifyPhoneLayout } from "../emails/verifyEmailLayout";
import { loginAccountValidator, shippingAddressValidator, updateUserDetailsValidator, verifyOTPValidator } from "../validation/user.validation";
import User from "../models/user.model";
import generateAccessAndRefreshTokens from "../utils/jwt";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import Address from "../models/address.model";
import generateReferralCode from "../utils/generateReferralCode"
import mongoose from "mongoose";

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

        const otpKey = `otp:${email}`;
        const otp = crypto.randomInt(100000, 1000000).toString();

        const otpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        const emailResult = await sendEmail({
            email,
            subject: "Verify your A7 Fashion account",
            layout: verifyPhoneLayout(
                existingUser?.phoneNumber || phoneNumber,
                otp
            ),
        });

        if (!emailResult.success) {
            return next(
                new apiError(
                    500,
                    emailResult.error || "Failed to send verification email."
                )
            );
        }

        await redis.set(
            otpKey,
            JSON.stringify({
                otpHash,
                phoneNumber: existingUser ? existingUser.phoneNumber : phoneNumber,
            }),
            "EX",
            600
        );

        return res.status(200).json(
            new apiResponse(200, "Verification code sent successfully.", {
                email,
                expiresIn: 600,
                isExistingUser: !!existingUser,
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

        const { email, otp } = validation.data;

        const otpKey = `otp:${email}`;
        const storedOtpData = await redis.get(otpKey);

        if (!storedOtpData) {
            return next(
                new apiError(400, "Verification code expired or not found.")
            );
        }

        const { otpHash, phoneNumber } = JSON.parse(storedOtpData);

        const submittedOtpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        const storedBuffer = Buffer.from(otpHash);
        const submittedBuffer = Buffer.from(submittedOtpHash);

        if (
            storedBuffer.length !== submittedBuffer.length ||
            !crypto.timingSafeEqual(storedBuffer, submittedBuffer)
        ) {
            return next(
                new apiError(400, "Invalid verification code.")
            );
        }

        let user = await User.findOne({ email });
        let isNewUser = false;

        if (!user) {
            const newReferralCode = await generateReferralCode()
            user = await User.create({
                email,
                phoneNumber,
                role: "user",
                isEmailVerified: true,
                isPhoneVerified: false,
                referralCode: newReferralCode.toString()
            });

            isNewUser = true;
        }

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
                maxAge: 14 * 24 * 60 * 60 * 1000,
            })
            .cookie("refreshToken", refreshToken, {
                ...cookieOptions,
                maxAge: 14 * 24 * 60 * 60 * 1000,
            })
            .json(
                new apiResponse(200, isNewUser ? "Account created successfully." : "Login successful.", {
                    user: {
                        _id: user._id,
                        name: user.name,
                        email: user.email,
                        phoneNumber: user.phoneNumber,
                        role: user.role,
                        isNew: isNewUser,
                    },
                })
            );
    } catch (error) {
        return next(error);
    }
};

export const verifyMobileAuthOtp = async (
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

        const { email, otp } = validation.data;

        const otpKey = `otp:${email}`;
        const storedOtpData = await redis.get(otpKey);

        if (!storedOtpData) {
            return next(
                new apiError(400, "Verification code expired or not found.")
            );
        }

        const { otpHash, phoneNumber } = JSON.parse(storedOtpData);

        const submittedOtpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        const storedBuffer = Buffer.from(otpHash);
        const submittedBuffer = Buffer.from(submittedOtpHash);

        if (
            storedBuffer.length !== submittedBuffer.length ||
            !crypto.timingSafeEqual(storedBuffer, submittedBuffer)
        ) {
            return next(
                new apiError(400, "Invalid verification code.")
            );
        }

        let user = await User.findOne({ email });
        let isNewUser = false;

        if (!user) {
            const referralCode = await generateReferralCode();

            user = await User.create({
                email,
                phoneNumber,
                role: "user",
                isEmailVerified: true,
                isPhoneVerified: false,
                referralCode: referralCode.toString()
            });

            isNewUser = true;
        }

        const { accessToken, refreshToken } =
            await generateAccessAndRefreshTokens(user._id);

        await redis.del(otpKey);

        return res.status(200).json(
            new apiResponse(
                200,
                isNewUser
                    ? "Account created successfully."
                    : "Login successful.",
                {
                    user: {
                        _id: user._id,
                        name: user.name,
                        email: user.email,
                        phoneNumber: user.phoneNumber,
                        role: user.role,
                        isNew: isNewUser
                    },
                    accessToken,
                    refreshToken
                }
            )
        );
    } catch (error) {
        return next(error);
    }
};

const verifyReferralCode = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user._id;
        const { referralCode } = req.body;

        if (!referralCode) {
            throw new apiError(400, "Referral code is required!");
        }

        const user = await User.findById(userId);

        if (!user) {
            throw new apiError(404, "User not found!");
        }

        if (!user.isFirstLogin) {
            throw new apiError(400, "User already finished referral process!");
        }

        const referralCodeUser = await User.findOne({
            referralCode: referralCode.toUpperCase().trim(),
        });

        if (!referralCodeUser) {
            throw new apiError(404, "Invalid referral code!");
        }

        if (referralCodeUser._id.toString() === user._id.toString()) {
            throw new apiError(400, "You cannot use your own referral code!");
        }

        if (user.referredBy) {
            throw new apiError(400, "Referral code already applied!");
        }

        user.referredBy = referralCodeUser._id;
        user.isFirstLogin = false;

        await user.save();

        return res.status(200).json(
            new apiResponse(200, "Referral code applied successfully!", {
                user: {
                    _id: user._id,
                    referralCode: user.referralCode,
                    referredBy: user.referredBy,
                    isFirstLogin: user.isFirstLogin,
                },
            })
        );
    } catch (error) {
        return next(error);
    }
};

const getCurrentUser = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id;

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const user = await User.findById(userId).select(
            "name email phoneNumber role isEmailVerified isPhoneVerified referralCode referredBy walletBalance isFirstLogin createdAt updatedAt"
        );

        if (!user) {
            return next(new apiError(404, "User not found."));
        }

        return res.status(200).json(
            new apiResponse(200, "User fetched successfully.", {
                user,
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

const updateAddress = async (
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

        const existingAddress = await Address.findOne({ userId });

        if (!existingAddress) {
            return next(new apiError(404, "Address not found."));
        }

        user.name = fullName;
        await user.save();

        const updatedAddress = await Address.findOneAndUpdate(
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
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        return res.status(200).json(
            new apiResponse(200, "Address updated successfully.", {
                address: updatedAddress,
            })
        );
    } catch (error) {
        return next(error);
    }
};

const updateUserDetails = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = updateUserDetailsValidator.safeParse(req.body);

        if (!validation.success) {
            return next(
                new apiError(
                    400,
                    "Invalid user details.",
                    validation.error.issues
                )
            );
        }

        const userId = req.user?._id;

        if (!userId) {
            return next(new apiError(401, "Unauthorized."));
        }

        const user = await User.findById(userId);

        if (!user) {
            return next(new apiError(404, "User not found."));
        }

        const { name, phoneNumber } = validation.data;

        if (name !== undefined) {
            user.name = name;
        }

        if (phoneNumber !== undefined && phoneNumber !== user.phoneNumber) {
            user.phoneNumber = phoneNumber;
            user.isPhoneVerified = false;
        }

        await user.save();

        return res.status(200).json(
            new apiResponse(200, "User details updated successfully.", {
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    phoneNumber: user.phoneNumber,
                    role: user.role,
                    isEmailVerified: user.isEmailVerified,
                    isPhoneVerified: user.isPhoneVerified,
                    referralCode: user.referralCode,
                    walletBalance: user.walletBalance,
                },
            })
        );
    } catch (error) {
        return next(error);
    }
};

const logoutAccount = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id;

        if (userId) {
            await User.findByIdAndUpdate(userId, {
                $set: { refreshToken: null },
            });
        }

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict" as const,
            path: "/",
        };

        res.clearCookie("accessToken", cookieOptions);
        res.clearCookie("refreshToken", cookieOptions);

        return res.status(200).json(
            new apiResponse(200, "Logged out successfully.", {})
        );
    } catch (error) {
        return next(error);
    }
};

export const logoutMobileAccount = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user?._id;

        if (!userId) {
            return next(
                new apiError(401, "Unauthorized access.")
            );
        }

        await User.findByIdAndUpdate(userId, {
            $set: {
                refreshToken: null
            }
        });

        return res.status(200).json(
            new apiResponse(
                200,
                "Logged out successfully.",
                {}
            )
        );
    } catch (error) {
        return next(error);
    }
};

export const updateUserRole = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user || req.user.role !== "admin") {
            throw new apiError(403, "Only admins can update user roles.");
        }

        const { email, role } = req.body;

        type UserRole = "user" | "team" | "admin";

        const allowedRoles: UserRole[] = ["user", "team", "admin"];

        if (!email || typeof email !== "string") {
            throw new apiError(400, "User email is required.");
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            throw new apiError(400, "Please provide a valid email address.");
        }

        if (
            typeof role !== "string" ||
            !allowedRoles.includes(role as UserRole)
        ) {
            throw new apiError(
                400,
                "Invalid role. Allowed roles are user, team, and admin."
            );
        }

        const newRole = role as UserRole;

        const targetUser = await User.findOne({
            email: normalizedEmail,
        });

        if (!targetUser) {
            throw new apiError(404, "User not found.");
        }

        if (req.user._id.toString() === targetUser._id.toString()) {
            throw new apiError(
                400,
                "You cannot change your own role."
            );
        }

        if (targetUser.role === newRole) {
            throw new apiError(
                400,
                `This user already has the ${newRole} role.`
            );
        }

        if (targetUser.role === "admin" && newRole !== "admin") {
            const adminCount = await User.countDocuments({
                role: "admin",
            });

            if (adminCount <= 1) {
                throw new apiError(
                    400,
                    "You cannot demote the last admin."
                );
            }
        }

        const previousRole = targetUser.role;

        targetUser.role = newRole;

        await targetUser.save();

        return res.status(200).json(
            new apiResponse(200, "User role updated successfully.", {
                user: {
                    _id: targetUser._id,
                    name: targetUser.name,
                    email: targetUser.email,
                    previousRole,
                    role: targetUser.role,
                },
            })
        );
    } catch (error) {
        return next(error);
    }
};

export { 
    loginAccount, 
    verifyOTP, 
    addAddress,
    updateAddress,
    verifyReferralCode,
    updateUserDetails,
    getCurrentUser,
    logoutAccount
};