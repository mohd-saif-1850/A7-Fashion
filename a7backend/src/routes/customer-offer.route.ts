import { Router } from "express";

import verifyJWT from "../middlewares/auth.middleware";

import {
    getCustomerOffers,
    getCustomerOfferByCode,
    validateCustomerOffer,
} from "../controllers/customer-offer.controller";

const router = Router();

router.get("/", getCustomerOffers);
router.get("/:code", getCustomerOfferByCode);
router.post("/validate", verifyJWT, validateCustomerOffer);

export default router;