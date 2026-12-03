# PrepMate 2.0 — AI-Powered Student Workspace

**Plan smarter. Study better. Stay organized.**

PrepMate is a MERN-stack academic productivity platform developed as a final-year Computer Science and Engineering (Artificial Intelligence) project at Chitkara University. It brings personalized AI-assisted study planning, instant doubt resolution, calendar-based task management, notes, learning resources and student portfolios into one workspace.

## Key features

- **Intent-aware Study Planner:** asks relevant follow-up questions about goals, skill level, deadlines and availability before confirming requirements and generating a personalized roadmap.
- **Hybrid session memory:** retains structured planning requirements in MongoDB and combines them with recent conversation messages to manage AI context and token consumption.
- **AI Doubt Solver:** answers standalone academic questions and coding doubts without passing previous conversation history to the model.
- **Interactive study calendar:** displays study activities and supports importing the first week's tasks from a generated study plan.
- **Rich-text notes:** create, edit and organize revision notes using a TipTap editor.
- **Explore Sheets and My Sheets:** discover curated free computer science learning resources and revisit saved resources.
- **Student portfolio:** organize project links and uploaded supporting documents.
- **Account management:** JWT-based authentication, password hashing, email OTP verification and branded emails through Brevo SMTP.
- **Modern workspace:** consistent navigation, responsive layouts, and light and dark themes.
- **Contests and leaderboard:** interface foundations for discovering competitions and displaying student rankings.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, DaisyUI |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| AI | Groq API, GPT-OSS 120B (configurable model) |
| Authentication | JWT, bcryptjs, email OTP |
| Email | Nodemailer, Brevo SMTP |
| Editor and calendar | TipTap, FullCalendar |
| Communication | REST APIs, JSON |

## How the AI works

```mermaid
flowchart TD
    A[Student] --> B[React workspace]
    B --> C[Express REST API]
    C --> D{AI mode}
    D -->|Study Planner| E[Recent messages + stored requirements]
    E <--> F[(MongoDB)]
    E --> G[Clarify and confirm requirements]
    G --> H[Groq API]
    D -->|Doubt Solver| I[Current question only]
    I --> H
    H --> C
    C --> B
    B --> J[Review plan and import calendar tasks]
```

The backend keeps AI credentials server-side. Study Planner uses a rolling context window and persistent planning memory; Doubt Solver sends the current question independently. Generated schedules are presented as structured, readable cards rather than raw JSON.

## Run locally

Prerequisites: Node.js, npm, a MongoDB connection, a Groq API key and Brevo SMTP credentials for email workflows.

Clone the repository:

```bash
git clone https://github.com/raman2105/PrepMate.git
cd PrepMate
```

### Backend

```bash
cd backend
npm install
```

Create `backend/.env` with your own credentials. Example configuration (placeholders only):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret_at_least_32_characters
FRONTEND_ORIGINS=http://localhost:5173
BACKEND_URL=http://localhost:5000
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your_brevo_smtp_login
SMTP_PASS=your_brevo_smtp_key
SENDER_EMAIL=your_verified_sender_email
FEEDBACK_RECEIVER=your_feedback_email
```

```bash
npm run dev
```

### Frontend

Open a second terminal in the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_BACKEND_URL=http://localhost:5000
```

```bash
npm run dev
```

Open http://localhost:5173. Keep the backend running at http://localhost:5000 and adjust the frontend API configuration if using different ports.

**Security:** Keep real credentials in local environment files and never commit them to GitHub. Rotate any credentials that have previously been exposed.

## Current scope and future work

This repository represents PrepMate 2.0, the academic submission version. AI responses should be reviewed by students; no measured improvement in academic performance is claimed. Some resource preferences and calendar import staging use browser storage, and contest and leaderboard interfaces are not fully live services. Google Calendar synchronization, adaptive scheduling, assessments, document-based AI assistance and deeper learning analytics are future enhancements, not features claimed for this version.

## Academic project

**Developer:** Raman Garg  
**Programme:** Computer Science and Engineering (Artificial Intelligence)  
**Institution:** Chitkara University  
**Project:** Co-Op (Industry), Module I
