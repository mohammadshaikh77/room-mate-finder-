import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const buildToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET missing. Set it in your environment variables.");
  }
  return jwt.sign({ sub: userId }, secret, { expiresIn: "7d" });
};

const sanitizeUser = ({ _id, name, email, createdAt, updatedAt }) => ({
  id: _id.toString(),
  name,
  email,
  createdAt,
  updatedAt
});

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters" });
    }
    if (!email || !/.+@.+\..+/.test(email)) {
      return res.status(400).json({ error: "Valid email is required" });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await User.create({
      name: name.trim(),
      email,
      passwordHash
    });

    const token = buildToken(createdUser._id);
    return res.status(201).json({
      token,
      user: sanitizeUser(createdUser)
    });
  } catch (err) {
    console.error("Signup failed", err);
    return res.status(500).json({ error: "Unable to create account" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = buildToken(user._id);
    return res.json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error("Login failed", err);
    return res.status(500).json({ error: "Unable to login" });
  }
});

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
