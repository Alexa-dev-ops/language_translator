// backend/routes/analytics.js
import express from "express";
import jwt from "jsonwebtoken";
import db from "../models/index.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// GET /api/analytics - Get user's translation analytics
router.get("/", async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Unauthorized: Token missing." });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;

        // Get total translations count
        const totalTranslations = await new Promise((resolve, reject) => {
            db.get(
                "SELECT COUNT(*) as count FROM translations WHERE user_id = ?",
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row.count);
                }
            );
        });

        // Get today's translations count
        const todayCount = await new Promise((resolve, reject) => {
            db.get(
                `SELECT COUNT(*) as count FROM translations 
                 WHERE user_id = ? AND date(created_at) = date('now')`,
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row.count);
                }
            );
        });

        // Get most used target language
        const mostUsedLang = await new Promise((resolve, reject) => {
            db.get(
                `SELECT target_lang, COUNT(*) as count 
                 FROM translations 
                 WHERE user_id = ? 
                 GROUP BY target_lang 
                 ORDER BY count DESC 
                 LIMIT 1`,
                [userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row ? row.target_lang : 'N/A');
                }
            );
        });

        // Get translations per language breakdown
        const langBreakdown = await new Promise((resolve, reject) => {
            db.all(
                `SELECT target_lang, COUNT(*) as count 
                 FROM translations 
                 WHERE user_id = ? 
                 GROUP BY target_lang 
                 ORDER BY count DESC`,
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows || []);
                }
            );
        });

        // Get weekly activity
        const weeklyActivity = await new Promise((resolve, reject) => {
            db.all(
                `SELECT date(created_at) as date, COUNT(*) as count 
                 FROM translations 
                 WHERE user_id = ? AND created_at >= date('now', '-7 days')
                 GROUP BY date(created_at) 
                 ORDER BY date DESC`,
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows || []);
                }
            );
        });

        res.json({
            totalTranslations,
            todayCount,
            mostUsedLang,
            langBreakdown,
            weeklyActivity,
            lastUpdated: new Date().toISOString()
        });

    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: "Unauthorized: Invalid or expired token." });
        }
        console.error("Analytics fetch error:", error);
        res.status(500).json({ error: "Failed to fetch analytics" });
    }
});

export default router;