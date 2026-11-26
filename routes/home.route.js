const express = require('express');
const router = express.Router();

const User = require('../models/user.model');
const Post = require('../models/post.model');

// About page
router.get('/about', (req, res) => {
    res.render('about');
});

// Public User Directory
router.get('/users', async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'firstName', 'lastName'],
            order: [['firstName', 'ASC']]
        });

        res.render('users', { users });

    } catch (error) {
        console.error('Load users error:', error);
        res.status(500).send('Internal Server Error');
    }
});

// Homepage
router.get('/', async (req, res) => {
    try {
        const posts = await Post.findAll({
            include: [{
                model: User,
                attributes: ['id', 'firstName', 'lastName']
            }],
            order: [['createdAt', 'DESC']],
            limit: 6
        });

        res.render('home', {
            title: 'My Community',
            posts
        });

    } catch (error) {
        console.error('Homepage error:', error);
        res.status(500).send('Unable to load homepage.');
    }
});

module.exports = router;