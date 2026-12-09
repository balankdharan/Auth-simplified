// Account-level permission guard. Owners implicitly hold every permission for
// their own account; members must have been granted it explicitly.
export const checkPermission = (permission) => (req, res, next) => {
  const { user } = req;
  if (user.accountType === "owner") return next();
  if (user.permissions?.includes(permission)) return next();
  return res.status(403).json({
    message: `You don't have permission to access this. Requires permission: ${permission}`,
  });
};
