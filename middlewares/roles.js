import User from '../models/user.model.js';

// Lets only admins through, e.g. router.post('/createShare', verifyToken, requireAdmin, ...)
// Must come after verifyToken, which reads the role from the login token.
export const requireAdmin = (req, res, next) => {
  if (req.roles !== 'admin') {
    return res.status(403).json({ message: 'Only an admin can do this' });
  }
  next();
};

// Whose data a "get" route reads, saved as req.read_user_ids:
// - an admin reads their own data
// - an observer can't add anything, so they read the data of the admin account(s)
// Must come after verifyToken.
export const readScope = async (req, res, next) => {
  try {
    if (req.roles === 'admin') {
      req.read_user_ids = [req.user_id];
    } else {
      const admins = await User.findAll({ where: { roles: 'admin' }, attributes: ['user_id'] });
      req.read_user_ids = admins.map(admin => admin.user_id);
    }
    next();
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: `An error occurred while checking your access ${error}` });
  }
};
