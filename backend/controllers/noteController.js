import mongoose from "mongoose";
import Note from "../models/Note.js";

function getNoteFilesBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "noteFiles" });
}

export async function getNotes(req, res) {
  try {
    const { search = "", subject = "" } = req.query;
    const filter = {};
    if (subject) filter.subject = new RegExp(subject, "i");
    if (search) {
      filter.$or = [
        { title: new RegExp(search, "i") },
        { subject: new RegExp(search, "i") },
        { department: new RegExp(search, "i") },
        { semester: new RegExp(search, "i") }
      ];
    }
    const notes = await Note.find(filter).populate("uploadedBy", "name").sort({ createdAt: -1 });
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch notes.", error: error.message });
  }
}

export async function uploadNote(req, res) {
  let uploadedFileId;
  try {
    const { title, subject, department, semester, description } = req.body;
    if (!title || !subject || !req.file) return res.status(400).json({ message: "Title, subject and a PDF file are required." });
    const bucket = getNoteFilesBucket();
    const safeFileName = req.file.originalname.replace(/[\x00-\x1f\x7f"\\]/g, "_");
    const fileUpload = bucket.openUploadStream(safeFileName, { contentType: "application/pdf" });
    uploadedFileId = fileUpload.id;
    await new Promise((resolve, reject) => {
      fileUpload.once("error", reject);
      fileUpload.once("finish", resolve);
      fileUpload.end(req.file.buffer);
    });

    const note = await Note.create({
      title, subject, department, semester, description,
      fileName: req.file.originalname,
      filePath: `/uploads/${uploadedFileId}`,
      uploadedBy: req.user._id
    });
    const populated = await note.populate("uploadedBy", "name");
    res.status(201).json({ message: "Note uploaded successfully.", note: populated });
  } catch (error) {
    if (uploadedFileId) {
      try {
        await getNoteFilesBucket().delete(uploadedFileId);
      } catch (cleanupError) {
        console.error("Could not clean up uploaded file after note creation failed:", cleanupError);
      }
    }
    res.status(500).json({ message: "Upload failed.", error: error.message });
  }
}

export async function downloadNoteFile(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
    return res.status(404).json({ message: "File not found." });
  }

  try {
    const bucket = getNoteFilesBucket();
    const fileId = new mongoose.Types.ObjectId(req.params.fileId);
    const [file] = await bucket.find({ _id: fileId }).toArray();
    if (!file) return res.status(404).json({ message: "File not found." });

    const safeFileName = file.filename.replace(/[\x00-\x1f\x7f"\\]/g, "_");
    res.setHeader("Content-Type", file.contentType || "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${safeFileName}"`);

    const download = bucket.openDownloadStream(fileId);
    download.on("error", next);
    download.pipe(res);
  } catch (error) {
    next(error);
  }
}

export async function deleteNote(req, res) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found." });
    const isOwner = note.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") return res.status(403).json({ message: "You can delete only your own uploads." });
    const fileId = note.filePath.split("/").pop();
    if (mongoose.Types.ObjectId.isValid(fileId)) {
      await getNoteFilesBucket().delete(new mongoose.Types.ObjectId(fileId));
    }
    await note.deleteOne();
    res.json({ message: "Note deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Could not delete note.", error: error.message });
  }
}
