
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import dns from "node:dns";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import noteRoutes from "./routes/noteRoutes.js";
import { downloadNoteFile } from "./controllers/noteController.js";

dotenv.config();

if (!process.env.VERCEL) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const allowedOrigins = [
  "http://localhost:5173",
  "https://student-notes-hub-one.vercel.app",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map(origin => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)
];

app.use(cors({
  origin: allowedOrigins
}));


app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => {
    res.send("Student Notes Hub API is running.");
});

app.get("/uploads/:fileId", downloadNoteFile);

app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.use((error, _req, res, _next) => {
    console.error(error);

    res.status(500).json({
        message: "Internal server error"
    });
});

if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 5000;

    connectDB()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`Server running on port ${PORT}`);
            });
        })
        .catch(error => {
            console.error("Could not start server:", error.message);
            process.exit(1);
        });
}

export default app;
