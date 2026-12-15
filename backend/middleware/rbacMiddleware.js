const ROLE_PERMISSIONS = {
  Admin: ['inventory:read', 'inventory:write', 'inventory:stock:write', 'inventory:delete', 'prompt:execute'],
  'Inventory Manager': ['inventory:read', 'inventory:stock:write'],
  Analyst: ['inventory:read']
};

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  return next();
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const permissions = ROLE_PERMISSIONS[req.user.role] || [];
    if (!permissions.includes(permission)) {
      return res.status(403).json({ error: `Role ${req.user.role} cannot perform ${permission}` });
    }
    return next();
  };
}

module.exports = { ROLE_PERMISSIONS, requireAuth, requirePermission };
