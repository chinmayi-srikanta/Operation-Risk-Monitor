// import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { ROLES } from "../middleware/authorizationMiddleware.js";

const VALID_ROLES = new Set(Object.values(ROLES));

function validUserInput({ name, email, password, role }) {
  if (typeof name !== "string" || !name.trim()) return "Name is required";
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) return "A valid email is required";
  if (typeof password !== "string" || password.length < 12) return "Password must be at least 12 characters";
  if (role !== undefined && !VALID_ROLES.has(role)) return "Role must be ADMIN, RESPONDER, or VIEWER";
  return null;
}

export const createUser = async (req, res, next) => {
  const validationError = validUserInput(req.body);
  if (validationError) return res.status(400).json({ message: validationError });

  try {
    const { name, email, password, role = ROLES.VIEWER } = req.body;
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email.trim().toLowerCase()]);
    if (existing.rowCount > 0) return res.status(409).json({ message: "Email already exists" });

    // const passwordHash = await bcrypt.hash(password, 10);
    const passwordHash = password;
    const result = await pool.query(
      `INSERT INTO users(name, email, password_hash, role)
       VALUES($1, $2, $3, $4) RETURNING id, name, email, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), passwordHash, role]
    );
    const user = result.rows[0];
    await pool.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [req.user.id, `Created user ${user.id}`]);
    res.status(201).json(user);
  } catch (err) { next(err); }
};

export const listUsers = async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id, name, email, role, created_at FROM users ORDER BY id");
    res.json(result.rows);
  } catch (err) { next(err); }
};

export const changeUserRole = async (req, res, next) => {
  const { role } = req.body;
  if (!VALID_ROLES.has(role)) return res.status(400).json({ message: "Role must be ADMIN, RESPONDER, or VIEWER" });

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const targetResult = await client.query("SELECT id, role FROM users WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (targetResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "User not found" });
    }

    const target = targetResult.rows[0];
    if (target.role === ROLES.ADMIN && role !== ROLES.ADMIN) {
      const admins = await client.query("SELECT id FROM users WHERE role = 'ADMIN' FOR UPDATE");
      if (admins.rowCount === 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({ message: "The last ADMIN cannot be demoted" });
      }
    }

    const result = await client.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, created_at",
      [role, req.params.id]
    );
    await client.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [req.user.id, `Changed user ${req.params.id} role to ${role}`]);
    await client.query("COMMIT");
    res.json(result.rows[0]);
  } catch (err) {
    if (client) await client.query("ROLLBACK");
    next(err);
  } finally {
    client?.release();
  }
};
