/**
 * Production safety net: many controllers answer with `error.message`.
 * For any 5xx JSON response, replace internal details with a generic message
 * so database/driver/network errors never reach the client. Details are still logged.
 */
const sanitizeServerErrors = (req, res, next) => {
  if (process.env.NODE_ENV !== "production") return next();

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 500 && body && typeof body === "object" && !Array.isArray(body)) {
      console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode}:`, body.message);
      return originalJson({ success: false, message: "Internal Server Error" });
    }
    return originalJson(body);
  };
  next();
};

module.exports = { sanitizeServerErrors };
