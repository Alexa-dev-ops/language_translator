const db = require("../models");

exports.getHistory = async (req, res) => {
  try {
    const { userId } = req.user; // from JWT middleware
    const history = await db.all(
      "SELECT source_text, translated_text, source_lang, target_lang, created_at FROM translations WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: "Error fetching history", error });
  }
};
