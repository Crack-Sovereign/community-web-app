
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');

const requireAuth = async (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.redirect('/auth/login');
    }

    try {
        const decoded = jwt.verify(token, 'your_secret_key');
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.redirect('/auth/login');
        }

        req.currentUser = user;
        next();

    } catch (error) {
        console.error('Authentication error:', error);
        return res.redirect('/auth/login');
    }
};

// Load the logged-in user for all views
const loadUser = async (req, res, next) => {
    try {
        res.locals.user = null;

        const token = req.cookies?.token;

        if (token) {
            const decoded = jwt.verify(token, 'your_secret_key');
            const user = await User.findByPk(decoded.id);

            if (user) {
                res.locals.user = user;
            }
        }

        next();

    } catch (error) {
        res.locals.user = null;
        next();
    }
};

module.exports = {
    requireAuth,
    loadUser
};
