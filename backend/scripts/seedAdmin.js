import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

dotenv.config();

async function seedAdmin() {
  try {
    const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
    }
    if (ADMIN_PASSWORD.length < 12) throw new Error("Use an admin password with at least 12 characters.");
    await mongoose.connect(MONGO_URI);

    const email = ADMIN_EMAIL.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const admin = await User.findOneAndUpdate(
      { email },
      { name: ADMIN_NAME || "Admin", email, password: hashedPassword, role: "admin" },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    console.log(`Admin account ready: ${admin.email}`);
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
seedAdmin();
