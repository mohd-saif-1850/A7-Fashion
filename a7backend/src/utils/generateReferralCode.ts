import crypto from "crypto"
import User from "../models/user.model";

const generateReferralCode = async (): Promise<string> => {
    let referralCode: string;
    let existingCode;

    do {
        referralCode = crypto
            .randomBytes(5)
            .toString("hex")
            .toUpperCase();

        existingCode = await User.findOne({ referralCode });
    } while (existingCode);

    return referralCode;
};

export default generateReferralCode;