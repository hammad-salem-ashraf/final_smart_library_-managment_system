# Smart Library

Enterprise institutional Library Management System built with Node.js, Express, MySQL, Bootstrap 5, and JavaScript.

## Features

- Four-role RBAC: administrator, librarian, student, and staff
- MySQL relational catalog, inventory, circulation, reservations, fines, and payments
- Transactional borrow and return workflows
- Audit logging and login history
- Role dashboards, catalog search, reporting, notifications, settings, and user management
- Responsive light/dark interface
- Modular REST API and reusable backend services

## Requirements

- Node.js 20+
- MySQL 8+

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set MySQL credentials.
3. Initialize the database: `npm run db:init`
4. Start: `npm start`
5. Open `http://localhost:3000`

Default administrator:

- Email: `admin@library.local`
- Password: `Admin@123`

Change the default password immediately after deployment.

## Scripts

- `npm start` - run the server
- `npm run dev` - run with Node watch mode
- `npm run db:init` - create schema and seed baseline data
- `npm test` - run smoke tests

## Security

Set a strong `SESSION_SECRET`, use HTTPS in production, restrict database credentials, and keep dependencies updated. The application uses HTTP-only sessions, role middleware, password hashing, parameterized SQL, Helmet, and audit records.
