// backend/controllers/authController.js

import dotenv from "dotenv";
// CRITICAL FIX: Load environment variables immediately in this file
// This ensures JWT_SECRET is available when the file executes.
dotenv.config(); 

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import db from "../database.js"; // adjust path if needed

// Define variables using process.env, which is now guaranteed to be loaded
const JWT_SECRET = process.env.JWT_SECRET; 
const JWT_EXPIRES_IN = "7d";

// 💡 ADDED CHECK: Prevent server from running if secret is missing (safety measure)
if (!JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined in the environment.");
  process.exit(1); 
}


// Register new user
export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    // Check if user exists (Using 409 Conflict status for better semantics)
    const existingUser = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM users WHERE email = ? OR username = ?", [email, username], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User with this email or username already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const userId = await new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
        [username, email, hashedPassword],
        function (err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Generate token
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // SUCCESS: 201 Created
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: { id: userId, username, email },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ success: false, message: "Error registering user" });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email and password are required" });

    const user = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM users WHERE email = ?", [email], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    const invalidCredentialsMessage = "Invalid email or password";

    if (!user) return res.status(401).json({ success: false, message: invalidCredentialsMessage });

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid)
      return res.status(401).json({ success: false, message: invalidCredentialsMessage });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // SUCCESS: 200 OK
    res.json({
      success: true,
      message: "Login successful",
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Error logging in" });
  }
};

// Get current user
export const getCurrentUser = async (req, res) => {
  try {
    if (!req.userId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const user = await new Promise((resolve, reject) => {
      db.get("SELECT id, username, email, created_at FROM users WHERE id = ?", [req.userId], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.json({ success: true, user });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ success: false, message: "Error fetching user" });
  }
};