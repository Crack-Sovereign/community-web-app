
const express = require('express');
const router = express.Router();

const User = require('../models/user.model');
const Post = require('../models/post.model');

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const { requireAuth } = require('../middlewares/auth.middleware');


// ======================================
// UPLOAD CONFIGURATION
// ======================================

// Post cover uploads

const postUploadDirectory = path.join(__dirname, '..', 'uploads', 'posts');

fs.mkdirSync(postUploadDirectory, { recursive: true });

const postStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, postUploadDirectory);
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, `${crypto.randomUUID()}${extension}`);
    }
});

const allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const allowedExtensions = [
    '.jpg',
    '.jpeg',
    '.png',
    '.webp'
];

const uploadPostCover = multer({
    storage: postStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            allowedMimeTypes.includes(file.mimetype) &&
            allowedExtensions.includes(extension)
        ) {
            return cb(null, true);
        }

        cb(new Error('Only JPEG, PNG and WebP images are allowed.'));
    }
});


// Safely delete a post cover from uploads/posts only.

const deletePostCover = async (imagePath) => {
    if (!imagePath) return;

    const filename = path.basename(imagePath);
    const filePath = path.resolve(postUploadDirectory, filename);

    if (path.dirname(filePath) !== postUploadDirectory) {
        return;
    }

    try {
        await fs.promises.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Cover deletion error:', error);
        }
    }
};


// Profile picture uploads

const profileUploadDirectory = path.join(__dirname, '..', 'uploads');

fs.mkdirSync(profileUploadDirectory, { recursive: true });

const profileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, profileUploadDirectory);
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        cb(
            null,
            `profile-${crypto.randomUUID()}${extension}`
        );
    }
});

const uploadProfilePicture = multer({
    storage: profileStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            allowedMimeTypes.includes(file.mimetype) &&
            allowedExtensions.includes(extension)
        ) {
            return cb(null, true);
        }

        cb(new Error('Only JPEG, PNG and WebP images are allowed.'));
    }
});


// ======================================
// POST MANAGEMENT
// ======================================


// GET: Display all posts belonging to the logged-in user

router.get('/posts', requireAuth, async (req, res) => {
    try {
        const posts = await Post.findAll({
            where: { userId: req.currentUser.id },
            order: [['createdAt', 'DESC']]
        });

        res.render('posts', {
            title: 'My Posts',
            user: req.currentUser,
            posts
        });

    } catch (error) {
        console.error('Fetch posts error:', error);
        res.status(500).send('Unable to load posts.');
    }
});


// GET: Display Create Post page

router.get('/posts/create', requireAuth, (req, res) => {
    res.render('create-post', {
        title: 'Create Post',
        user: req.currentUser
    });
});


// POST: Create a new post

router.post(
    '/posts/create',
    requireAuth,
    uploadPostCover.single('coverImage'),
    async (req, res) => {
        try {
            const { title, content } = req.body;

            if (!title?.trim() || !content?.trim()) {
                if (req.file) {
                    await deletePostCover(`/uploads/posts/${req.file.filename}`);
                }

                return res.status(400).send('Title and content are required.');
            }

            const coverImage = req.file
                ? `/uploads/posts/${req.file.filename}`
                : null;

            await Post.create({
                title: title.trim(),
                content: content.trim(),
                coverImage,
                userId: req.currentUser.id
            });

            res.redirect('/user/posts');

        } catch (error) {
            console.error('Create post error:', error);

            if (req.file) {
                await deletePostCover(`/uploads/posts/${req.file.filename}`);
            }

            res.status(500).send('Unable to create post.');
        }
    }
);


// GET: View an individual post

router.get('/posts/:id', requireAuth, async (req, res) => {
    try {
        const post = await Post.findOne({
            where: {
                id: req.params.id,
                userId: req.currentUser.id
            }
        });

        if (!post) {
            return res.status(404).send('Post not found.');
        }

        res.render('view-post', {
            title: post.title,
            user: req.currentUser,
            post
        });

    } catch (error) {
        console.error('View post error:', error);
        res.status(500).send('Unable to load post.');
    }
});


// GET: Display Edit Post page

router.get('/posts/edit/:id', requireAuth, async (req, res) => {
    try {
        const post = await Post.findOne({
            where: {
                id: req.params.id,
                userId: req.currentUser.id
            }
        });

        if (!post) {
            return res.status(404).send('Post not found.');
        }

        res.render('edit-post', {
            title: 'Edit Post',
            user: req.currentUser,
            post
        });

    } catch (error) {
        console.error('Load edit post error:', error);
        res.status(500).send('Unable to load edit page.');
    }
});


// POST: Update an existing post

router.post(
    '/posts/edit/:id',
    requireAuth,
    uploadPostCover.single('coverImage'),
    async (req, res) => {
        try {
            const { title, content } = req.body;

            const newImagePath = req.file
                ? `/uploads/posts/${req.file.filename}`
                : null;

            if (!title?.trim() || !content?.trim()) {
                if (newImagePath) {
                    await deletePostCover(newImagePath);
                }

                return res.status(400).send('Title and content are required.');
            }

            const post = await Post.findOne({
                where: {
                    id: req.params.id,
                    userId: req.currentUser.id
                }
            });

            if (!post) {
                if (newImagePath) {
                    await deletePostCover(newImagePath);
                }

                return res.status(404).send('Post not found.');
            }

            const oldImagePath = post.coverImage;

            await post.update({
                title: title.trim(),
                content: content.trim(),
                ...(newImagePath && { coverImage: newImagePath })
            });

            // Delete the old image only after a successful database update.

            if (newImagePath && oldImagePath) {
                await deletePostCover(oldImagePath);
            }

            res.redirect(`/user/posts/${post.id}`);

        } catch (error) {
            console.error('Update post error:', error);

            if (req.file) {
                await deletePostCover(`/uploads/posts/${req.file.filename}`);
            }

            res.status(500).send('Unable to update post.');
        }
    }
);


// POST: Delete an existing post

router.post('/posts/delete/:id', requireAuth, async (req, res) => {
    try {
        const post = await Post.findOne({
            where: {
                id: req.params.id,
                userId: req.currentUser.id
            }
        });

        if (!post) {
            return res.status(404).send('Post not found.');
        }

        const coverImage = post.coverImage;

        await post.destroy();

        if (coverImage) {
            await deletePostCover(coverImage);
        }

        res.redirect('/user/posts');

    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).send('Unable to delete post.');
    }
});


// ======================================
// PROFILE MANAGEMENT
// ======================================


// GET: Display Edit Profile page

router.get('/edit', requireAuth, (req, res) => {
    res.render('edit', {
        title: 'Edit Profile',
        user: req.currentUser
    });
});


// POST: Update Profile

router.post('/edit', requireAuth, async (req, res) => {
    try {
        const { firstName, lastName, bio } = req.body;

        if (!firstName?.trim() || !lastName?.trim()) {
            return res.status(400).send('First name and last name are required.');
        }

        await req.currentUser.update({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            bio: bio?.trim() || null
        });

        res.redirect('/user/profile');

    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).send('Unable to update profile.');
    }
});


// POST: Upload Profile Picture

router.post(
    '/upload',
    requireAuth,
    uploadProfilePicture.single('profile_picture'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).send('Please select an image.');
            }

            await req.currentUser.update({
                profilePicture: `uploads/${req.file.filename}`
            });

            res.redirect('/user/profile');

        } catch (error) {
            console.error('Profile upload error:', error);

            if (req.file) {
                try {
                    await fs.promises.unlink(req.file.path);
                } catch (deleteError) {
                    console.error('Profile image cleanup error:', deleteError);
                }
            }

            res.status(500).send('Unable to upload profile picture.');
        }
    }
);


// ======================================
// PASSWORD MANAGEMENT
// ======================================


// GET: Display Change Password page

router.get('/change-password', requireAuth, (req, res) => {
    res.render('change-password', {
        title: 'Change Password',
        user: req.currentUser
    });
});


// POST: Change Password

router.post('/change-password', requireAuth, async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).send('All fields are required.');
        }

        if (currentPassword !== req.currentUser.password) {
            return res.status(400).send('Current password is incorrect.');
        }

        if (newPassword.length < 8) {
            return res.status(400).send('New password must be at least 8 characters.');
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).send('New passwords do not match.');
        }

        await req.currentUser.update({
            password: newPassword
        });

        res.redirect('/user/profile');

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).send('Unable to change password.');
    }
});


// ======================================
// PUBLIC USER PROFILE
// ======================================

router.get('/profile/:id', async (req, res) => {
    try {
        const profileUser = await User.findByPk(req.params.id, {
            attributes: [
                'id',
                'firstName',
                'lastName',
                'role',
                'bio',
                'profilePicture',
                'createdAt'
            ]
        });

        if (!profileUser) {
            return res.status(404).send('User not found.');
        }

        const posts = await Post.findAll({
            where: { userId: profileUser.id },
            order: [['createdAt', 'DESC']]
        });

        return res.render('public-profile', {
            profileUser,
            posts
        });

    } catch (error) {
        console.error('Public profile error:', error);
        return res.status(500).send('Unable to load profile.');
    }
});


// ======================================
// PRIVATE PROFILE PAGE
// ======================================

router.get('/profile', requireAuth, async (req, res) => {
    try {
        const user = req.currentUser;

        const posts = await Post.findAll({
            where: { userId: user.id },
            order: [['createdAt', 'DESC']]
        });

        return res.render('profile', {
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role || 'User',
                createdAt: user.createdAt,
                bio: user.bio,
                profilePicture: user.profilePicture
            },
            posts
        });

    } catch (error) {
        console.error('Profile page error:', error);
        return res.status(500).send('Server error');
    }
});


// ======================================
// MULTER ERROR HANDLING
// ======================================

router.use((error, req, res, next) => {
    if (
        error instanceof multer.MulterError ||
        error.message?.includes('Only JPEG')
    ) {
        return res.status(400).send(error.message);
    }

    next(error);
});


module.exports = router;
