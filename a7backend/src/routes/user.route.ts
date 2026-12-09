import { Router } from "express";
import { addAddress, loginAccount, verifyOTP } from "../controllers/user.controller";
import verifyJWT from "../middlewares/auth.middleware";

const router = Router();

router.post("/login", loginAccount);
router.post("/verify-login-otp", verifyOTP);
router.post("/add-address", verifyJWT, addAddress);


export default router;