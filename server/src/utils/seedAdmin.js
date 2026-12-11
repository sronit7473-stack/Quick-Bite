import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";

const run = async () => {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    await User.updateOne({ _id: existing._id }, { role: "admin", isActive: true });
    console.log(` ${email} already existed and is now an admin`);
  } else {
    await User.create({
      name: "Admin",
      email,
      password: await bcrypt.hash(ADMIN_PASSWORD, 10),
      phone: "0000000000",
      role: "admin",
    });
    console.log(` Admin created: ${email}`);
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(" Seed failed:", err.message);
  process.exit(1);
});
