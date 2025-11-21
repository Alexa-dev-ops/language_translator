import express from "express";
import { register, login } from "../controllers/authController.js";

const router = express.Router();

// Signup route
router.post("/signup", register);

// Login route
router.post("/login", login);

// Export default (important for ESM imports)
export default router;
