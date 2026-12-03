import Note from "../models/Note.js";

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
  try {
    const { title, subject, department, semester, description } = req.body;
    if (!title || !subject || !req.file) return res.status(400).json({ message: "Title, subject and a PDF file are required." });
    const note = await Note.create({
      title, subject, department, semester, description,
      fileName: req.file.originalname,
      filePath: `/uploads/${req.file.filename}`,
      uploadedBy: req.user._id
    });
    const populated = await note.populate("uploadedBy", "name");
    res.status(201).json({ message: "Note uploaded successfully.", note: populated });
  } catch (error) {
    res.status(500).json({ message: "Upload failed.", error: error.message });
  }
}

export async function deleteNote(req, res) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found." });
    const isOwner = note.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") return res.status(403).json({ message: "You can delete only your own uploads." });
    await note.deleteOne();
    res.json({ message: "Note deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Could not delete note.", error: error.message });
  }
}
