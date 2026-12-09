// Single source of truth for frontend gating — mirrors backend middleware.
// (Real security lives in the backend; this only drives UI.)
export function canAccess(user, { roles, permission, ownerOnly } = {}) {
  if (!user) return false;
  if (ownerOnly && user.accountType !== "owner") return false;
  if (roles && !roles.includes(user.role)) return false;
  if (permission && user.accountType !== "owner" && !user.permissions?.includes(permission)) {
    return false;
  }
  return true;
}
