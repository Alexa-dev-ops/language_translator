// backend/controllers/translationController.js

import translate from '@vitalets/google-translate-api';
import db from '../models/index.js'; // Ensure this path is correct

// Set the default target language to English, as required
const TARGET_LANG = 'en';

export const translateText = async (req, res) => {
    // We expect the frontend to send the text in the request body
    const { text, userId } = req.body; 

    if (!text) {
        return res.status(400).json({ success: false, message: 'Text to translate is required.' });
    }

    try {
        // 1. Use the package to translate
        const result = await translate(text, { to: TARGET_LANG });

        const sourceText = result.from.text.value || text; // Use source text from result or original
        const translatedText = result.text;
        const sourceLang = result.from.language.iso;
        
        // 2. Save the translation history (Optional, but good practice)
        if (userId) {
            await new Promise((resolve, reject) => {
                db.run(
                    "INSERT INTO translations (user_id, source_text, translated_text, source_lang, target_lang) VALUES (?, ?, ?, ?, ?)",
                    [userId, sourceText, translatedText, sourceLang, TARGET_LANG],
                    function (err) {
                        if (err) reject(err);
                        else resolve(this.lastID);
                    }
                );
            });
        }

        // 3. Send the result back to the frontend
        res.status(200).json({
            success: true,
            translatedText,
            sourceLang,
            targetLang: TARGET_LANG,
            sourceText: sourceText
        });

    } catch (error) {
        console.error("Translation Error:", error);
        res.status(500).json({ success: false, message: 'Translation service failed.' });
    }
};