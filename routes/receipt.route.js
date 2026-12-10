import express from "express";
import { createReceipt, getReceipt, getReceipts, updateReceipt } from "../controllers/receipt.controller.js";
import { verifyToken } from "../middlewares/auth.js";
import { requireAdmin, readScope } from "../middlewares/roles.js";
const router = express.Router();

router.post("/createReceipt", verifyToken, requireAdmin, createReceipt);
router.get("/getReceipts", verifyToken, readScope, getReceipts);
router.get("/getReceipt/:id", verifyToken, readScope, getReceipt);
router.put("/updateReceipt/:id", verifyToken, requireAdmin, updateReceipt);

export default router;
