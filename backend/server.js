import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// 1. 🔑 CRITICAL FIX: Load environment variables FIRST
dotenv.config();

// 2. 🔑 CRITICAL FIX: Add JWT check to prevent silent 500 errors if key is missing
if (!process.env.JWT_SECRET) {
  console.error(" FATAL: JWT_SECRET IS UNDEFINED. Check your .env file and process.env.JWT_SECRET.");
  process.exit(1); 
}

// 3. 🗄️ Database Import (Moved down to ensure environment is ready)
import db from "./models/index.js"; 

const app = express();
const PORT = process.env.PORT || 3000;

// ESM-safe directory resolution
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define database folder and file
const dbDir = path.resolve(__dirname); 
const dbPath = path.join(dbDir, "translator_db.sqlite");

console.log("Database path:", dbPath);

// --- Database File Existence Check ---
if (!fs.existsSync(dbPath)) {
  console.log("Creating new SQLite database file...");
  fs.writeFileSync(dbPath, ""); 
}

// Confirm database initialization
db.serialize(() => {
  console.log("Database connection established and ready.");
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const frontendPath = path.join(__dirname, "../frontend");
console.log("Serving static files from:", frontendPath);
app.use(express.static(frontendPath));

// API Routes
import apiRoutes from "./routes/index.js";
app.use("/api", apiRoutes);

app.get("/login", (req, res) => {
  res.sendFile(path.join(frontendPath, "login.html"));
});

app.get("/signup", (req, res) => {
  res.sendFile(path.join(frontendPath, "signup.html"));
});

app.get("/", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html")); 
});


app.get(/.*/, (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});


app.use((err, req, res, next) => {
  console.error("Server Error Stack:", err.stack);
  res.status(500).json({ success: false, message: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API base URL: http://localhost:${PORT}/api`);
});