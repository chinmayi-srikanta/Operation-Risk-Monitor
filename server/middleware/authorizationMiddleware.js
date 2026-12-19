export const ROLES = Object.freeze({
  ADMIN: "ADMIN",
  RESPONDER: "RESPONDER",
  VIEWER: "VIEWER",
});

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission to perform this action" } });
    }
    next();
  };
}
