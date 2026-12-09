import express from "express";
import multer from "multer";
import { protect } from "../middleware/authMiddleware.js";
import { getNotes, uploadNote, deleteNote } from "../controllers/noteController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") return cb(new Error("Only PDF files are allowed."));
    cb(null, true);
  }
});

router.get("/", protect, getNotes);
router.post("/", protect, upload.single("file"), uploadNote);
router.delete("/:id", protect, deleteNote);
export default router;
