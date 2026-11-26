const express = require('express');
const router = express.Router();

const User = require('../models/user.model');
const ResetPassword = require('../models/reset-password.model');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function generateResetToken() {
    return new Promise((resolve, reject) => {
        crypto.randomBytes(32, (err, buffer) => {
            if (err) {
                reject(err);
            } else {
                resolve(buffer.toString('hex'));
            }
        });
    });
}

router.get('/login', (req, res) => {
    res.render('login', { error: null });
});

router.get('/register', (req, res) => {
    res.render('register', { error: null });
});

router.get('/forget-password', (req, res) => {
    res.render('forget-password');
});

router.get('/forget-password/:token', (req, res) => {
    res.render('password-change', { token: req.params.token });
});


// ======================================
// LOGIN
// ======================================

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const secretKey = 'your_secret_key';

        const user = await User.findOne({ where: { email } });

        if (!user) {
            return res.status(401).render('login', {
                error: 'User not found!'
            });
        }

        if (user.password !== password) {
            return res.status(401).render('login', {
                error: 'The password is incorrect'
            });
        }

        const payload = {
            id: user.id,
            email: user.email
        };

        const token = jwt.sign(payload, secretKey, {
            expiresIn: '3h'
        });

        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 3 * 60 * 60 * 1000,
            path: '/'
        });
        // After successful login
        console.log(`[LOGIN] ${user.firstName} ${user.lastName} (${user.email}) logged in.`);
        return res.redirect('/user/profile');

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).send('Unable to log in.');
    }
});


// ======================================
// LOGOUT
// ======================================

// Logout using POST (the header.ejs form uses this route).
router.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        path: '/'
    });

    res.redirect('/');
});

// Compatibility route for any existing GET /auth/logout links.
router.get('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        path: '/'
    });

    res.redirect('/');
});


// ======================================
// REGISTRATION
// ======================================

router.post('/register', async (req, res) => {
    try {
        const { email, password, firstname, lastname } = req.body;

        const existingUser = await User.findOne({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).render('register', {
                error: 'User already exists!'
            });
        }

        await User.create({
            lastName: lastname,
            firstName: firstname,
            email,
            password
        });

        return res.redirect('/auth/login');

    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).send('Unable to register.');
    }
});


// ======================================
// FORGOT PASSWORD
// ======================================

router.post('/forget-password', async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({
            where: { email }
        });

        if (!user) {
            return res.redirect('/auth/login');
        }

        const token = await generateResetToken();

        await ResetPassword.create({
            email,
            token
        });

        console.log(token);

        return res.send({
            Message: 'OK!'
        });

    } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(500).send('Unable to process password reset.');
    }
});


// ======================================
// RESET PASSWORD
// ======================================

router.post('/forget-password/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const resetPassword = await ResetPassword.findOne({
            where: { token }
        });

        if (!resetPassword) {
            return res.redirect('/auth/login');
        }

        const user = await User.findOne({
            where: { email: resetPassword.email }
        });

        if (!user) {
            return res.redirect('/auth/login');
        }

        user.password = password;
        await user.save();

	await resetPassword.destroy();
        return res.redirect('/auth/login');

    } catch (error) {
        console.error('Password reset error:', error);
        return res.status(500).send('Unable to reset password.');
    }
});

module.exports = router;
