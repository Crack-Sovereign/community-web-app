const express = require('express');
const router = express.Router();

const User = require('../models/user.model');
const Post = require('../models/post.model');

const { requireAuth } = require('../middlewares/auth.middleware');

const path = require('path');
const fs = require('fs');


// ======================================
// ADMIN AUTHORIZATION
// ======================================

async function requireAdmin(req, res, next) {
    try {
        if (!req.currentUser || req.currentUser.role !== 'admin') {
            return res.status(403).send('Access denied. Admin privileges required.');
        }

        next();
    } catch (error) {
        console.error('Admin authorization error:', error);
        res.status(500).send('Authorization error.');
    }
}

router.use(requireAuth, requireAdmin);


// ======================================
// HELPER: DELETE POST COVER
// ======================================

async function deletePostCover(imagePath) {
    if (!imagePath) return;

    const uploadDirectory = path.resolve(
        __dirname,
        '..',
        'uploads',
        'posts'
    );

    const filename = path.basename(imagePath);
    const filePath = path.resolve(uploadDirectory, filename);

    if (path.dirname(filePath) !== uploadDirectory) {
        return;
    }

    try {
        await fs.promises.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Post cover deletion error:', error);
        }
    }
}


// ======================================
// DASHBOARD
// ======================================

router.get('/', async (req, res) => {
    try {
        const totalUsers = await User.count();
        const totalPosts = await Post.count();
        const totalAdmins = await User.count({
            where: { role: 'admin' }
        });

        const recentUsers = await User.findAll({
            attributes: [
                'id',
                'firstName',
                'lastName',
                'email',
                'role',
                'createdAt'
            ],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        const recentPosts = await Post.findAll({
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        res.render('admin/dashboard', {
            title: 'Admin Dashboard',
            user: req.currentUser,
            totalUsers,
            totalPosts,
            totalAdmins,
            recentUsers,
            recentPosts
        });

    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).send('Unable to load admin dashboard.');
    }
});


// ======================================
// USER MANAGEMENT
// ======================================

router.get('/users', async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: [
                'id',
                'firstName',
                'lastName',
                'email',
                'role',
                'createdAt'
            ],
            order: [['createdAt', 'DESC']]
        });

        res.render('admin/users', {
            title: 'Manage Users',
            user: req.currentUser,
            users
        });

    } catch (error) {
        console.error('Admin users error:', error);
        res.status(500).send('Unable to load users.');
    }
});


// ======================================
// CHANGE USER ROLE
// ======================================

router.post('/users/:id/role', async (req, res) => {
    try {
        const { role } = req.body;

        if (!['user', 'admin'].includes(role)) {
            return res.status(400).send('Invalid role.');
        }

        const targetUser = await User.findByPk(req.params.id);

        if (!targetUser) {
            return res.status(404).send('User not found.');
        }

        // Prevent changing your own role.
        if (targetUser.id === req.currentUser.id) {
            return res.status(400).send('You cannot change your own role.');
        }

        await targetUser.update({ role });

        res.redirect('/admin/users');

    } catch (error) {
        console.error('Change user role error:', error);
        res.status(500).send('Unable to change user role.');
    }
});


// ======================================
// DELETE USER
// ======================================

router.post('/users/:id/delete', async (req, res) => {
    try {
        const targetUser = await User.findByPk(req.params.id);

        if (!targetUser) {
            return res.status(404).send('User not found.');
        }

        // Prevent deleting your own account.
        if (targetUser.id === req.currentUser.id) {
            return res.status(400).send('You cannot delete your own account.');
        }

        // Find the user's posts before deleting them.
        const userPosts = await Post.findAll({
            where: { userId: targetUser.id }
        });

        for (const post of userPosts) {
            await post.destroy();

            if (post.coverImage) {
                await deletePostCover(post.coverImage);
            }
        }

        await targetUser.destroy();

        res.redirect('/admin/users');

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).send('Unable to delete user.');
    }
});


// ======================================
// POST MANAGEMENT
// ======================================

router.get('/posts', async (req, res) => {
    try {
        const posts = await Post.findAll({
            order: [['createdAt', 'DESC']]
        });

        const users = await User.findAll({
            attributes: ['id', 'firstName', 'lastName']
        });

        const userMap = new Map(
            users.map(user => [
                String(user.id),
                `${user.firstName} ${user.lastName}`
            ])
        );

        const postsWithAuthors = posts.map(post => ({
            ...post.toJSON(),
            authorName: userMap.get(String(post.userId)) || 'Deleted User'
        }));

        res.render('admin/posts', {
            title: 'Manage Posts',
            user: req.currentUser,
            posts: postsWithAuthors
        });

    } catch (error) {
        console.error('Admin posts error:', error);
        res.status(500).send('Unable to load posts.');
    }
});


// ======================================
// DELETE POST
// ======================================

router.post('/posts/:id/delete', async (req, res) => {
    try {
        const post = await Post.findByPk(req.params.id);

        if (!post) {
            return res.status(404).send('Post not found.');
        }

        const coverImage = post.coverImage;

        await post.destroy();

        if (coverImage) {
            await deletePostCover(coverImage);
        }

        res.redirect('/admin/posts');

    } catch (error) {
        console.error('Admin delete post error:', error);
        res.status(500).send('Unable to delete post.');
    }
});


module.exports = router;