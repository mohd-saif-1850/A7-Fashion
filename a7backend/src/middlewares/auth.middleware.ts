import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model";
import apiError from "../utils/apiError";

export interface AuthenticatedRequest extends Request {
    user?: any;
    file?: any;
}

const verifyJWT = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const authorization = req.headers.authorization;

        const accessToken =
            req.cookies?.accessToken ||
            (authorization?.startsWith("Bearer ")
                ? authorization.split(" ")[1]
                : undefined);

        if (!accessToken) {
            return next(new apiError(401, "Unauthorized."));
        }

        const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;

        if (!accessTokenSecret) {
            return next(
                new apiError(500, "JWT configuration is missing.")
            );
        }

        const decoded = jwt.verify(
            accessToken,
            accessTokenSecret
        ) as {
            _id: string;
        };

        const user = await User.findById(decoded._id).select(
            "-refreshToken"
        );

        if (!user) {
            return next(new apiError(401, "Invalid access token."));
        }

        req.user = user;

        return next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            return next(new apiError(401, "Access token expired."));
        }

        if (error instanceof jwt.JsonWebTokenError) {
            return next(new apiError(401, "Invalid access token."));
        }

        return next(error);
    }
};

export default verifyJWT;