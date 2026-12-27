// ==========================
// Imports
// ==========================
import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

// Auth Module
import passport from "passport";
import configurePassport from "./modules/auth/config/passport.js";
import authModule from "./modules/auth/index.js";
import connectDB from "./shared/config/database.js"

// ==========================
// Environment Variables
// ==========================
dotenv.config();

// ==========================
// Express App
// ==========================
const app = express();

app.set("trust proxy", 1);

// ==========================
// Database Connection
// ==========================
await connectDB();

// ==========================
// Middleware
// ==========================
const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
].filter(Boolean);

app.use(
    cors({
        origin: allowedOrigins.length > 0 ? allowedOrigins : true,
        credentials: true,
    })
);

app.use(helmet());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

// Initialize Passport & Strategies
configurePassport();
app.use(passport.initialize());

// ==========================
// Health Check
// ==========================
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "🚀 Breach API is running",
    });
});

// ==========================
// API Routes
// ==========================
app.use(authModule.path, authModule.router);

// Future Modules
// app.use(profileModule.path, profileModule.router);
// app.use(eventModule.path, eventModule.router);
// app.use(articleModule.path, articleModule.router);
// app.use(sourceModule.path, sourceModule.router);
// app.use(evidenceModule.path, evidenceModule.router);
// app.use(searchModule.path, searchModule.router);
// app.use(notificationModule.path, notificationModule.router);
// app.use(aiModule.path, aiModule.router);

// ==========================
// 404 Handler
// ==========================
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

// ==========================
// Global Error Handler
// ==========================
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error",
        ...(process.env.NODE_ENV !== "production" && err.debugOtp ? { debugOtp: err.debugOtp } : {}),
    });
});

// ==========================
// Server
// ==========================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`
=====================================
🚀 Breach API Started Successfully
=====================================
🌐 Port : ${PORT}
📦 Environment : ${process.env.NODE_ENV || "development"}
=====================================
`);
});