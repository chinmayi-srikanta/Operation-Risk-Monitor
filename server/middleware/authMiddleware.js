import jwt from "jsonwebtoken";
import pool from "../config/db.js";

export const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "No token provided" } });
    }

    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid token" } });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid token" } });
    }

    try {
      const result = await pool.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [decoded.id]
      );
      if (result.rowCount === 0) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "User no longer exists" } });
      }
      req.user = result.rows[0];
      return next();
    } catch (error) {
      return next(error);
    }
};
