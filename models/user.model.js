const { DataTypes} = require('sequelize');
const sequelize = require('../database/sequelize-connect')

const User = sequelize.define('User', {
    firstName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    lastName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email:{
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    bio: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null
    },
    profilePicture: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
    },
    role: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'user'
}
}, {});

module.exports = User
