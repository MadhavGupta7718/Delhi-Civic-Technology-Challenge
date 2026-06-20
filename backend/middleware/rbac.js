// Role-Based Access Control middleware

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
    }
    next();
  };
}

function requireCitizen(req, res, next) {
  if (!req.user || req.user.role !== 'citizen') {
    return res.status(403).json({ error: 'Access denied. Citizen authentication required.' });
  }
  next();
}

function requireAdminOrCMO(req, res, next) {
  if (!req.user || !['admin', 'cmo'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied. Admin or CMO authentication required.' });
  }
  next();
}

function requireCMO(req, res, next) {
  if (!req.user || req.user.role !== 'cmo') {
    return res.status(403).json({ error: 'Access denied. CMO authentication required.' });
  }
  next();
}

module.exports = { requireRole, requireCitizen, requireAdminOrCMO, requireCMO };
