# Operational Risk Monitoring System

A full-stack web application for monitoring, managing, and tracking operational risk events in an organization. The system enables users to record operational events, manage alerts, maintain audit logs, and securely access the platform through JWT-based authentication.

---

## Features

### Authentication
- User registration and login
- Secure password hashing using bcrypt
- JWT-based authentication
- Protected routes for authenticated users
- Logout functionality

### Dashboard
- Overview of operational risk activities
- Displays key operational metrics
- Modern responsive UI

### Event Management
- Create operational events
- View all events
- Update existing events
- Delete events
- Search events by title

Each event contains:
- Title
- Description
- Severity
- Risk Score
- Source
- Created By
- Created Time

### Alerts
- Displays generated operational alerts
- View
  - Event Name
  - Severity
  - Risk Score
  - Status
- Resolve alerts
- Automatic status updates

### Audit Logs
Maintains a history of important user actions including:
- Event creation
- Event updates
- Event deletion
- Alert resolution

Each log records:
- User
- Action
- Timestamp

---

## Tech Stack

### Frontend
- React.js
- React Router
- Axios
- Tailwind CSS
- Lucide React Icons

### Backend
- Node.js
- Express.js
- PostgreSQL
- JWT Authentication
- bcrypt

### Database
- PostgreSQL

---

## Project Structure

```
Operational-Risk-Monitoring/
│
├── client/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── App.jsx
│
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── config/
│   └── server.js
│
└── README.md
```

---

## Database Tables

### Users
- id
- name
- email
- password_hash
- role

### Operational Events
- id
- title
- description
- severity
- risk_score
- source
- created_by
- created_at

### Alerts
- id
- event_id
- status
- created_at

### Audit Logs
- id
- user_id
- action
- created_at

---

## REST API Endpoints

### Authentication

| Method | Endpoint |
|---------|----------|
| POST | /api/auth/register |
| POST | /api/auth/login |

### Events

| Method | Endpoint |
|---------|----------|
| GET | /api/events |
| POST | /api/events |
| PUT | /api/events/:id |
| DELETE | /api/events/:id |

### Alerts

| Method | Endpoint |
|---------|----------|
| GET | /api/alerts |
| PUT | /api/alerts/:id |

### Audit Logs

| Method | Endpoint |
|---------|----------|
| GET | /api/audit-logs |

---

## Installation

### Clone the repository

```bash
git clone https://github.com/yourusername/Operational-Risk-Monitoring.git
```

### Backend

```bash
cd server
npm install
```

Create a `.env` file:

```
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
PORT=3000
```

Start the backend:

```bash
npm run dev
```

---

### Frontend

```bash
cd client
npm install
npm run dev
```

The application will be available at:

```
http://localhost:5173
```

---

## Security Features

- Password hashing using bcrypt
- JWT Authentication
- Protected API routes
- Authorization middleware
- Secure database queries using parameterized SQL

---

## Future Enhancements

- Role-Based Access Control (Admin/Analyst)
- Email notifications for critical alerts
- Dashboard charts and analytics
- Advanced filtering and sorting
- Export reports to PDF/CSV
- Pagination
- Docker deployment

---

## Screenshots

### Login
(Add screenshot)

### Dashboard
(Add screenshot)

### Events
(Add screenshot)

### Alerts
(Add screenshot)

### Audit Logs
(Add screenshot)

---

## Author

**Chinmayi Srikanta**

GitHub: https://github.com/yourusername