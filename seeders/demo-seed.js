
require('dotenv').config();

const fs = require('fs');
const path = require('path');

const sequelize = require('../database/sequelize-connect');
const User = require('../models/user.model');
const Post = require('../models/post.model');

const uploadsDir = path.join(__dirname, '..', 'uploads');
const postsDir = path.join(uploadsDir, 'posts');
const defaultPassword = 'DemoUser123!';

const users = [
    {
        firstName: 'Alex',
        lastName: 'Morgan',
        email: 'alex@demo.local',
        password: defaultPassword,
        role: 'user',
        bio: 'Web developer interested in technology and open-source projects.',
        profilePicture: 'uploads/demo-alex.svg'
    },
    {
        firstName: 'Sarah',
        lastName: 'Chen',
        email: 'sarah@demo.local',
        password: defaultPassword,
        role: 'user',
        bio: 'Designer, photographer, and creative problem solver.',
        profilePicture: 'uploads/demo-sarah.svg'
    },
    {
        firstName: 'David',
        lastName: 'Wilson',
        email: 'david@demo.local',
        password: defaultPassword,
        role: 'user',
        bio: 'Technology enthusiast and lifelong learner.',
        profilePicture: 'uploads/demo-david.svg'
    },
    {
        firstName: 'Admin',
        lastName: 'Demo',
        email: 'admin@demo.local',
        password: 'DemoAdmin123!',
        role: 'admin',
        bio: 'Demo administrator account.',
        profilePicture: 'uploads/demo-admin.svg'
    }
];

const posts = [
    {
        author: 'alex@demo.local',
        title: 'Welcome to Our Community!',
        content: 'Welcome everyone! This is a place to share ideas, discuss technology, and connect with other people. Looking forward to seeing what everyone creates.'
    },
    {
        author: 'sarah@demo.local',
        title: 'Why Good Design Matters',
        content: 'Good design is not just about appearance. It is about making things easier to understand, more accessible, and more enjoyable to use.'
    },
    {
        author: 'david@demo.local',
        title: 'My Journey into Programming',
        content: 'Learning to code has taught me patience, problem-solving, and the importance of consistent practice. Every small project is another step forward.'
    },
    {
        author: 'alex@demo.local',
        title: 'Getting Started with Node.js',
        content: 'Node.js makes it possible to build server-side applications using JavaScript. Express is a great framework to start building web applications.'
    },
    {
        author: 'sarah@demo.local',
        title: 'A Few Thoughts on Creativity',
        content: 'Creativity often comes from experimenting, making mistakes, and looking at familiar problems from a different perspective.'
    },
    {
        author: 'david@demo.local',
        title: 'The Importance of Learning Together',
        content: 'Sharing knowledge helps everyone grow. Sometimes explaining a concept to someone else is the best way to understand it yourself.'
    },
    {
        author: 'alex@demo.local',
        title: 'Building My First Web Application',
        content: 'Building a complete application involves much more than writing code. Database design, authentication, file handling, and user experience all matter.'
    },
    {
        author: 'admin@demo.local',
        title: 'Community Guidelines',
        content: 'Be respectful, share constructive feedback, protect personal information, and help make this community a welcoming place for everyone.'
    }
];

function escapeXml(value) {
    return value.replace(/[<>&"']/g, char => ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;'
    })[char]);
}

function createAvatar(name, initials, color) {
    return `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="${color}"/>
        <circle cx="200" cy="145" r="75" fill="#ffffff" opacity=".9"/>
        <path d="M65 400 Q65 245 200 245 Q335 245 335 400" fill="#ffffff" opacity=".9"/>
        <text x="200" y="365" text-anchor="middle" font-size="32" fill="${color}" font-family="Arial">${escapeXml(initials)}</text>
    </svg>`;
}

function createCover(title, index) {
    const colors = [
        ['#2563eb', '#7c3aed'],
        ['#0891b2', '#0f766e'],
        ['#ea580c', '#be123c'],
        ['#4f46e5', '#9333ea'],
        ['#0f766e', '#15803d'],
        ['#9333ea', '#db2777'],
        ['#0369a1', '#2563eb'],
        ['#475569', '#1e293b']
    ];

    const [start, end] = colors[index % colors.length];

    return `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
        <defs>
            <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${start}"/>
                <stop offset="100%" stop-color="${end}"/>
            </linearGradient>
        </defs>
        <rect width="1200" height="630" fill="url(#background)"/>
        <circle cx="1050" cy="100" r="230" fill="#ffffff" opacity=".08"/>
        <circle cx="150" cy="600" r="260" fill="#ffffff" opacity=".08"/>
        <text x="90" y="280" font-family="Arial" font-size="65" font-weight="bold" fill="#ffffff">
            ${escapeXml(title)}
        </text>
        <text x="95" y="365" font-family="Arial" font-size="30" fill="#ffffff" opacity=".85">
            Community Web Application
        </text>
    </svg>`;
}

async function seed() {
    try {
        fs.mkdirSync(postsDir, { recursive: true });

        const avatars = [
            ['demo-alex.svg', 'AM', '#2563eb'],
            ['demo-sarah.svg', 'SC', '#db2777'],
            ['demo-david.svg', 'DW', '#0f766e'],
            ['demo-admin.svg', 'AD', '#475569']
        ];

        for (const [filename, initials, color] of avatars) {
            const filePath = path.join(uploadsDir, filename);
            if (!fs.existsSync(filePath)) {
                fs.writeFileSync(filePath, createAvatar(initials, initials, color));
            }
        }

        const userMap = {};

        for (const userData of users) {
            const [user] = await User.findOrCreate({
                where: { email: userData.email },
                defaults: userData
            });

            userMap[user.email] = user;
        }

        for (let i = 0; i < posts.length; i++) {
            const postData = posts[i];
            const author = userMap[postData.author];
            const filename = `demo-cover-${i + 1}.svg`;
            const imagePath = `/uploads/posts/${filename}`;
            const filePath = path.join(postsDir, filename);

            if (!fs.existsSync(filePath)) {
                fs.writeFileSync(
                    filePath,
                    createCover(postData.title, i)
                );
            }

            await Post.findOrCreate({
                where: {
                    title: postData.title,
                    userId: author.id
                },
                defaults: {
                    title: postData.title,
                    content: postData.content,
                    coverImage: imagePath,
                    userId: author.id
                }
            });
        }

        console.log('Demo data created successfully!');
        console.log('Users: 4');
        console.log('Posts: 8');
        console.log('Images: 12');
        console.log('');
        console.log('Demo user password:', defaultPassword);
        console.log('Admin email: admin@demo.local');
        console.log('Admin password: DemoAdmin123!');
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

seed();
