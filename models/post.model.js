
const { DataTypes } = require('sequelize');
const sequelize = require('../database/sequelize-connect');
const User = require('./user.model');

const Post = sequelize.define('Post', {
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    coverImage: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null
    }
});

User.hasMany(Post, {
    foreignKey: {
        name: 'userId',
        allowNull: false
    },
    onDelete: 'CASCADE'
});

Post.belongsTo(User, {
    foreignKey: {
        name: 'userId',
        allowNull: false
    }
});

module.exports = Post;
