
const express = require('express');
const router = express.Router();

const { Op } = require('sequelize');

const Post = require('../models/post.model');
const User = require('../models/user.model');


// Public community feed + search
router.get('/', async (req, res) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search.trim().slice(0, 100)
            : '';

        const where = {};

        if (search) {
            where[Op.or] = [
                {
                    title: {
                        [Op.like]: `%${search}%`
                    }
                },
                {
                    content: {
                        [Op.like]: `%${search}%`
                    }
                }
            ];
        }

        const posts = await Post.findAll({
            where,
            include: [{
                model: User,
                attributes: ['id', 'firstName', 'lastName']
            }],
            order: [['createdAt', 'DESC']]
        });

        res.render('posts-feed', {
            posts,
            search
        });

    } catch (error) {
        console.error('Load posts error:', error);
        res.status(500).send('Unable to load posts.');
    }
});


// Public single post
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findByPk(req.params.id, {
            include: [{
                model: User,
                attributes: ['id', 'firstName', 'lastName']
            }]
        });

        if (!post) {
            return res.status(404).send('Post not found.');
        }

        res.render('public-posts', {
            post
        });

    } catch (error) {
        console.error('Load post error:', error);
        res.status(500).send('Unable to load post.');
    }
});

module.exports = router;
