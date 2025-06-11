import express from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { getAllPrice, updatePrice, createPrice } from "../controllers/priceController.js";
const router = express.Router();

router.post("/create-price", authenticate, createPrice);
router.get("/all-price",authenticate, getAllPrice);
router.put("/update-price",authenticate, authorize(["admin"]), updatePrice);

export default router;