// Platform-level role guard (owners). Members never pass role checks above
// "user" — their access is governed by permissions instead.
export const checkRole = (...allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: `You don't have permission to access this. Requires role: ${allowedRoles.join(" or ")}`,
    });
  }
  next();
};
