import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";

export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const secret = process.env.JWT_SECRET || "super-secret-jwt-key-darly-2026";
    const decoded = jwt.verify(token, secret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return res
        .status(401)
        .json({ message: "User not found or session invalid" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res
      .status(403)
      .json({ message: "Invalid or expired token", error: err.message });
  }
};
