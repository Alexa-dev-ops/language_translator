// backend/routes/index.js

import express from "express";
import authRoutes from "./auth.js";
// 1. Import the new translation routes
import translationRoutes from "./translation.js"; 
import historyRoutes from "./history.js";
import analyticsRoutes from "./analytics.js";

const router = express.Router();

// Combine all routes here
router.use("/auth", authRoutes);

// 2. Mount the translation routes under /translate
// The full path will be: /api/translate
router.use("/translate", translationRoutes); 
router.use("/history", historyRoutes);
router.use("/analytics", analyticsRoutes);

export default router;