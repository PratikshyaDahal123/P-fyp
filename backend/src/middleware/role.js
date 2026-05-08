/**
 * Restrict access to specific roles.
 * Usage: authorize('admin') or authorize('admin', 'dietitian')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
};

/**
 * Ensure dietitian profile is approved by admin before they can act.
 */
const requireApprovedDietitian = (req, res, next) => {
  if (req.user.role === 'dietitian' && !req.user.dietitianProfile?.isApproved) {
    return res.status(403).json({
      success: false,
      message: 'Your dietitian profile is pending admin approval.',
    });
  }
  next();
};

export { authorize, requireApprovedDietitian };
