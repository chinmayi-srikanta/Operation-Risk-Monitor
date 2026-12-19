export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  console.error(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  const code = error.publicCode ?? (status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR");
  const message = status === 500 ? "An unexpected server error occurred" : error.message;
  return res.status(status).json({ error: { code, message } });
}
