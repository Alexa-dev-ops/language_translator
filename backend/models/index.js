// backend/models/index.js

import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

// Handle ESM __dirname properly
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store database one level above this file → backend/translator_db.sqlite
const dbPath = path.resolve(__dirname, "../translator_db.sqlite");

// Ensure directory exists (usually already does)
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
  console.log("📁 Created database directory:", dbDir);
}

// Connect to SQLite database
// Use sqlite3.verbose() in development for better error reporting
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
  if (err) {
    console.error("🔴 Failed to connect to database:", err.message);
  } else {
    console.log("✅ Connected to SQLite database at:", dbPath);
  }
});

// Create tables if they don’t exist
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,  
      email TEXT NOT NULL UNIQUE,      
      password TEXT NOT NULL,         
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
      if (err) console.error("Error creating users table:", err.message);
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS translations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,          
      source_text TEXT NOT NULL,
      translated_text TEXT NOT NULL,
      source_lang TEXT,
      target_lang TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `, (err) => {
      if (err) console.error("Error creating translations table:", err.message);
  });

  console.log("Tables ensured: users, translations");
});

export default db;