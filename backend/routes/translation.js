// backend/routes/translation.js

import express from "express";
import axios from "axios";
import jwt from "jsonwebtoken";
import db from "../models/index.js"; 

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET; 

// Translation services without auto-detect complexity
const TRANSLATION_SERVICES = [
    {
        name: "LibreTranslate1",
        url: "https://translate.argosopentech.com/translate",
        method: "POST",
        transformRequest: (text, source, target) => ({
            q: text,
            source: source,
            target: target,
            format: "text"
        }),
        transformResponse: (data) => data.translatedText
    },
    {
        name: "LibreTranslate2", 
        url: "https://libretranslate.de/translate",
        method: "POST",
        transformRequest: (text, source, target) => ({
            q: text,
            source: source,
            target: target,
            format: "text"
        }),
        transformResponse: (data) => data.translatedText
    },
    {
        name: "MyMemory",
        url: "https://api.mymemory.translated.net/get",
        method: "GET", 
        transformRequest: (text, source, target) => ({
            q: text,
            langpair: `${source}|${target}`
        }),
        transformResponse: (data) => {
            if (data.responseStatus === 200 && data.responseData) {
                return data.responseData.translatedText;
            }
            return null;
        }
    }
];

// Mock translations for common phrases
const MOCK_TRANSLATIONS = {
    "hello": {
        "es": "hola", "fr": "bonjour", "de": "hallo", "it": "ciao", "pt": "olá", 
        "ru": "привет", "ja": "こんにちは", "zh": "你好", "ar": "مرحبا", "hi": "नमस्ते"
    },
    "thank you": {
        "es": "gracias", "fr": "merci", "de": "danke", "it": "grazie", "pt": "obrigado",
        "ru": "спасибо", "ja": "ありがとう", "zh": "谢谢", "ar": "شكرا", "hi": "धन्यवाद"
    },
    "goodbye": {
        "es": "adiós", "fr": "au revoir", "de": "auf wiedersehen", "it": "arrivederci",
        "pt": "adeus", "ru": "до свидания", "ja": "さようなら", "zh": "再见", 
        "ar": "مع السلامة", "hi": "अलविदा"
    },
    "yes": {
        "es": "sí", "fr": "oui", "de": "ja", "it": "sì", "pt": "sim",
        "ru": "да", "ja": "はい", "zh": "是", "ar": "نعم", "hi": "हाँ"
    },
    "no": {
        "es": "no", "fr": "non", "de": "nein", "it": "no", "pt": "não",
        "ru": "нет", "ja": "いいえ", "zh": "不", "ar": "لا", "hi": "नहीं"
    }
};

router.post("/", async (req, res) => {
  const { text, source, target } = req.body;
  
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
      return res.status(401).json({ message: "Unauthorized: Token missing." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;
    
    // --- Validation ---
    if (!text || !source || !target) {
        return res.status(400).json({ message: "Text, source language, and target language are required." });
    }

    if (source === target) {
        return res.status(400).json({ message: "Source and target languages cannot be the same." });
    }

    if (text.length > 5000) {
        return res.status(400).json({ message: "Text exceeds 5000 character limit." });
    }

    console.log(`Translating: "${text.substring(0, 50)}..." from ${source} to ${target}`);

    let translated = "";
    let serviceUsed = "none";

    // Try each translation service
    for (const service of TRANSLATION_SERVICES) {
        try {
            console.log(`Trying ${service.name}...`);
            
            let response;
            if (service.method === "POST") {
                response = await axios.post(
                    service.url,
                    service.transformRequest(text, source, target),
                    { 
                        timeout: 10000,
                        headers: { 'Content-Type': 'application/json' }
                    }
                );
            } else {
                const params = service.transformRequest(text, source, target);
                const queryString = new URLSearchParams(params).toString();
                response = await axios.get(`${service.url}?${queryString}`, {
                    timeout: 10000
                });
            }

            translated = service.transformResponse(response.data);
            
            if (translated && translated.trim() && translated !== text) {
                console.log(`Translation successful with ${service.name}`);
                serviceUsed = service.name;
                break;
            }
        } catch (error) {
            console.log(`${service.name} failed:`, error.message);
            continue;
        }
    }

    // Fallback to mock translations
    if (!translated || translated === text) {
        console.log("Trying mock translations...");
        const lowerText = text.toLowerCase().trim();
        
        if (MOCK_TRANSLATIONS[lowerText] && MOCK_TRANSLATIONS[lowerText][target]) {
            translated = MOCK_TRANSLATIONS[lowerText][target];
            serviceUsed = "mock";
            console.log("Used mock translation");
        } else {
            translated = text; // Return original text
            serviceUsed = "fallback";
            console.log("⚠️ No translation available");
        }
    }

    // Save to database
    try {
        await new Promise((resolve, reject) => {
            db.run(
                "INSERT INTO translations (user_id, source_text, translated_text, source_lang, target_lang) VALUES (?, ?, ?, ?, ?)",
                [userId, text, translated, source, target],
                function (err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    } catch (dbError) {
        console.error("Database save error:", dbError);
    }

    res.status(200).json({ 
        translated, 
        sourceLang: source,
        targetLang: target,
        service: serviceUsed
    });
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: "Unauthorized: Invalid or expired token." });
    }
    
    console.error("Translation processing error:", error);
    res.status(500).json({ error: "Translation failed due to a server error." });
  }
});

export default router;