# Community Web Application

A Node.js-based community web application built with Express.js, EJS, Sequelize, and MariaDB.

The project provides a platform where users can create accounts, manage their profiles, publish posts, and interact with a public community feed.

## Features

- User registration and login
- JWT-based authentication using cookies
- Password reset functionality
- User profile management
- Profile picture uploads
- Create, edit, and delete posts
- Public community feed
- Post cover image uploads
- Search and browse posts
- Admin dashboard
- User and post management

## Technologies

- **Backend:** Node.js, Express.js
- **Frontend:** EJS, Bootstrap, CSS
- **Database:** MariaDB / MySQL
- **ORM:** Sequelize
- **Authentication:** JSON Web Tokens (JWT)
- **File Uploads:** Multer

## Requirements

- Node.js
- npm
- MariaDB or MySQL

## Installation

Clone the repository:

```bash
git clone https://github.com/Crack-Sovereign/community-web-app.git
cd community-web-app
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure your database credentials in `.env`:

```env
DB_NAME=modern
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost
```

Make sure the database and database user exist before starting the application.

## Running the Application

Start the application:

```bash
npm start
```

For development:

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

## Project Structure

```text
community-web-app/
├── database/
├── middlewares/
├── models/
├── routes/
├── statics/
│   ├── css/
│   └── img/
├── uploads/
├── views/
│   └── admin/
├── .env.example
├── .gitignore
├── index.js
├── package.json
└── README.md
```

## Learning Objectives

This project was developed as a practical exercise in:

- Backend development with Node.js and Express
- Database integration using Sequelize
- Authentication and authorization
- File upload handling
- Server-side rendering with EJS
- Organizing a multi-route web application

## Security Notice

This is an educational project and is not intended for production deployment.

Some security mechanisms and configurations are simplified for learning purposes. Review authentication, password storage, secret management, file uploads, and input validation before deploying it publicly.

## License

No license has been specified yet.
