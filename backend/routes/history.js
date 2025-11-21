// backend/routes/history.js
import express from "express";
import jwt from "jsonwebtoken";
import db from "../models/index.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// GET /api/history - Get user's translation history
router.get("/", async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Unauthorized: Token missing." });
    }

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;

        // Get pagination parameters
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // Get total count
        const totalCount = await new Promise((resolve, reject) => {
            db.get(
                "SELECT COUNT(*) as count FROM translations WHERE user_id = ?",
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row.count);
                }
            );
        });

        // Get translations with pagination
        const translations = await new Promise((resolve, reject) => {
            db.all(
                `SELECT * FROM translations 
                 WHERE user_id = ? 
                 ORDER BY created_at DESC 
                 LIMIT ? OFFSET ?`,
                [userId, limit, offset],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });

        res.json({
            translations,
            pagination: {
                page,
                limit,
                total: totalCount,
                totalPages: Math.ceil(totalCount / limit)
            }
        });

    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: "Unauthorized: Invalid or expired token." });
        }
        console.error("History fetch error:", error);
        res.status(500).json({ error: "Failed to fetch translation history" });
    }
});

// DELETE /api/history - Clear user's translation history
router.delete("/", async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Unauthorized: Token missing." });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;

        await new Promise((resolve, reject) => {
            db.run(
                "DELETE FROM translations WHERE user_id = ?",
                [userId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });

        res.json({ message: "Translation history cleared successfully" });

    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: "Unauthorized: Invalid or expired token." });
        }
        console.error("History clear error:", error);
        res.status(500).json({ error: "Failed to clear translation history" });
    }
});

export default router;