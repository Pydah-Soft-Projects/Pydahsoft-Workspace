const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Not authenticated' }
      });
    }

    const userRole = (req.user.role || '').toLowerCase();

    if (userRole === 'superadmin') {
      return next();
    }

    // Treat 'manager' as equivalent to 'superior' so custom manager roles work seamlessly
    const normalizedAllowed = new Set(roles.map((r) => r.toLowerCase()));
    if (normalizedAllowed.has('superior')) {
      normalizedAllowed.add('manager');
    }

    if (normalizedAllowed.size > 0 && !normalizedAllowed.has(userRole)) {
      return res.status(403).json({
        success: false,
        error: {
          message: `User role '${req.user.role}' is not authorized to access this resource`
        }
      });
    }

    next();
  };
};

const authorizePermission = (permissionKey, requireWrite = false) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Not authenticated' }
      });
    }

    const userRole = (req.user.role || '').toLowerCase();
    if (userRole === 'superadmin' || userRole === 'superior' || userRole === 'manager') {
      return next();
    }

    const perms = req.user.permissions || {};
    const val = perms[permissionKey];

    if (val === 'none' || val === false) {
      return res.status(403).json({
        success: false,
        error: {
          message: `Access denied. Feature '${permissionKey}' is disabled for your account`
        }
      });
    }

    const isMutation = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method);
    if ((requireWrite || isMutation) && val === 'read') {
      return res.status(403).json({
        success: false,
        error: {
          message: `Read-only access granted for '${permissionKey}'. You do not have write privileges`
        }
      });
    }

    next();
  };
};

module.exports = { authorize, authorizePermission };
