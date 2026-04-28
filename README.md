# Graduation Project Platform

A full-stack graduation project management platform built for coordinating students and supervisors through one shared workspace. The system supports authentication, team creation and joining, project tracking, task assignment, file sharing, discussions, deadline reminders, and role-based dashboards.

## Overview

This repository contains two main applications:

- `Frontend`: a React + Tailwind CSS web client for students and supervisors
- `backend`: a Node.js + Express API with MongoDB, JWT authentication, Socket.IO, reminder jobs, and Google Drive file integration

## Key Features

- Role-based authentication for students and supervisors
- Team creation and team joining via team code
- Student dashboard with:
  - task overview
  - progress tracking
  - file sharing
  - discussion area
  - final discussion date visibility
- Supervisor dashboard with:
  - supervised teams overview
  - project status monitoring
  - discussion follow-up
  - team details and capacity settings
- Task management:
  - create tasks
  - assign teammates
  - update status
  - track deadlines and reminders
- Project discussions and collaboration
- File upload, listing, download, and deletion
- Google Drive-backed project file storage
- Scheduled email reminders for due tasks
- JWT-protected backend APIs
- Real-time communication support with Socket.IO

## Tech Stack

### Frontend

- React 18
- Tailwind CSS
- Socket.IO Client
- JWT Decode

### Backend

- Node.js
- Express
- MongoDB + Mongoose
- JWT
- Socket.IO
- Nodemailer
- Node-Cron
- Multer
- Google APIs / Google Drive

## Repository Structure

```text
Graduation project/
  backend/
    controllers/         Express route handlers
    jobs/                Scheduled reminder jobs
    middleware/          Auth, upload, and role guards
    models/              MongoDB models
    routes/              API route definitions
    services/            Socket and Google Drive integrations
    utils/               Shared helpers
    server.js            Backend entry point

  Frontend/
    src/                 React application source
    public/              Static assets
    build/               Frontend production build output (ignored)
    dist/                Additional build artifacts (ignored)
```

## Main Backend Modules

- Authentication and users
- Projects and team membership
- Dashboard aggregation
- Tasks and progress tracking
- Discussions
- Project files
- Supervisor management

## Environment Variables

Create `backend/.env` using the following variables:

```env
MONGO_URI=
JWT_SECRET=
EMAIL_USER=
EMAIL_PASS=
GDRIVE_ROOT_FOLDER_ID=
```

An example template is included in [backend/.env.example](D:\مشروع التخرج\Graduation project\backend\.env.example).

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env`, then start the server:

```bash
node server.js
```

The backend runs on:

```text
http://localhost:5000
```

### 2. Frontend

```bash
cd Frontend
npm install
npm start
```

The frontend runs on:

```text
http://localhost:3000
```

## API Highlights

Examples of available backend areas:

- `POST /register`
- `POST /login`
- `GET /dashboard`
- `POST /task`
- `GET /tasks`
- `POST /projects/create`
- `POST /projects/join`
- `GET /projects/my-project`
- `GET /discussions/:projectId`
- `POST /api/projects/:projectId/files/upload`

## Security Notes

- Sensitive runtime files are intentionally excluded from source control:
  - `backend/.env`
  - `backend/credentials.json`
  - `backend/token.json`
- If you plan to deploy this project, rotate any secrets that were previously used in local development.

## Development Notes

- The frontend currently contains hardcoded local API calls to `http://localhost:5000` for local development.
- A deployed Socket.IO endpoint is referenced in `Frontend/src/socket.js`.
- Some folder names and conventions are preserved as they exist in the original graduation project codebase.

## Suggested Next Improvements

- Add centralized API configuration for local and production environments
- Replace hardcoded URLs with environment-based configuration
- Add automated tests for core flows
- Add deployment instructions for the frontend and backend
- Add architecture and database diagrams

## License

This project is shared for educational and portfolio purposes.
