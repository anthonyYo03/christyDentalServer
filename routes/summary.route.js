import express from "express";
import { getSummaryMonths, getMonthSummary } from "../controllers/summary.controller.js";
import { verifyToken } from "../middlewares/auth.js";
import { readScope } from "../middlewares/roles.js";
const router = express.Router();

router.get("/months", verifyToken, readScope, getSummaryMonths);
router.get("/month/:month", verifyToken, readScope, getMonthSummary);

export default router;
