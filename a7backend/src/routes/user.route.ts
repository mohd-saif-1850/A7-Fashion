import { Router } from "express";
import { addAddress, getCurrentUser, loginAccount, logoutAccount, logoutMobileAccount, updateAddress, updateUserDetails, verifyMobileAuthOtp, verifyOTP, verifyReferralCode } from "../controllers/user.controller";
import verifyJWT from "../middlewares/auth.middleware";

const router = Router();

router.post("/login", loginAccount);
router.post("/verify-login-otp", verifyOTP);
router.post("/verify-mobile-auth-otp", verifyMobileAuthOtp);
router.get("/me", verifyJWT, getCurrentUser);
router.post("/add-address", verifyJWT, addAddress);
router.patch("/update-address", verifyJWT, updateAddress);
router.post("/logout", verifyJWT, logoutAccount);
router.post("/logout-mobile-auth", verifyJWT, logoutMobileAccount);

router.post("/add-referral", verifyJWT, verifyReferralCode);

router.patch("/update-user-details", verifyJWT, updateUserDetails);

export default router;