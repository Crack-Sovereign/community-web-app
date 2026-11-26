require('dotenv').config();

const express = require('express');
const sequelize = require('./database/sequelize-connect');
const authRoutes = require('./routes/auth.route');
const userRoutes = require('./routes/user.route');
const homeRoutes = require('./routes/home.route');
const postRoutes = require('./routes/post.route');
const adminRoutes = require('./routes/admin.route');


const cookieParser = require('cookie-parser');
const path = require('path');

const { loadUser } = require('./middlewares/auth.middleware');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(express.static('public'));
app.use(express.static(path.join(__dirname, 'statics')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Load authenticated user for all views
app.use(loadUser);

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);
app.use('/posts', postRoutes);
app.use('/', homeRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync();

        console.log('Connection has been established successfully');
        console.log(`Listening on port ${PORT}`);

    } catch (error) {
        console.error('Unable to connect to the database', error);
    }
});
