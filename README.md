# Escalate
### Civic Complaint Management and Escalation System

**Jurisdiction:** Pune Municipal Corporation (PMC)  
**Repository:** `ranenamrata248/escalate`

## 1. Project Overview

Escalate is a civic complaint management application designed around the idea that citizens should be able to report civic issues and have a transparent way to monitor how those complaints are handled.

The backend provides authentication, complaint submission and retrieval, follow-ups, staff-authorized status updates, escalation tracking, and timeline records.

The project uses a seven-calendar-day Service Level Agreement (SLA) to identify complaints that are due for escalation or overdue.

**Important:** This is an academic software project. It is not an officially integrated Pune Municipal Corporation service, and its SLA is a project rule rather than an official government deadline.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| HTTP client | Axios |
| Backend testing | Jest, Supertest, mongodb-memory-server |

The assessment originally specified Node.js built-in testing with `node --test`. The current implementation uses Jest and Supertest instead. This difference is disclosed rather than represented as completed compliance.

## 3. Project Structure

```text
escalate/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
├── .code0/
├── .gitignore
├── code0-log.md
└── README.md
```

## 4. Backend Functionality

### Authentication
- Citizen registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected complaint routes.
- Authenticated user information is used to identify the complaint owner.

### Complaint Management
- Submit complaints with a title, description, category, and location.
- Retrieve complaints.
- Retrieve an individual complaint by ID.
- Citizens can access their own complaints.
- Officer and administrator roles can access complaints across users.

### Follow-ups
- Citizens can add follow-up messages to their own complaints.
- Follow-ups are recorded in the complaint timeline.
- Follow-ups on resolved complaints are rejected.
- Follow-up descriptions are validated.

### Status Management
- Authorized staff can update complaint status.
- Supported status updates include `IN_PROGRESS` and `RESOLVED`.
- Resolved complaints cannot be reopened through the status-update operation.

### Escalation
- Authorized staff can escalate complaints.
- Escalation progresses through `LEVEL_1`, `LEVEL_2`, `LEVEL_3`, and `TOP_LEVEL`.
- Resolved complaints cannot be escalated.
- Complaints already at the highest level cannot be escalated further.

## 5. Escalation SLA Logic

The escalation service is implemented in:

`server/src/services/escalationStatus.js`

The current SLA is seven calendar days.

The service returns one of the following states:

| State | Meaning |
|---|---|
| `ON_TRACK` | Fewer than seven days have elapsed |
| `DUE_NOW` | Seven days have elapsed |
| `OVERDUE` | More than seven days have elapsed |
| `RESOLVED` | Complaint has been resolved |
| `TOP_LEVEL` | Complaint has reached the highest authority |

Important rules:

1. The SLA is calculated using UTC calendar-day boundaries.
2. The complaint creation date starts the SLA clock.
3. A valid follow-up or escalation event restarts the SLA clock.
4. Resolved complaints do not continue through the escalation countdown.
5. Complaints at the highest escalation level do not continue through the countdown.
6. Invalid date values are rejected instead of silently producing an incorrect status.

The SLA calculation is separated into a service so that it can be tested independently of the API controllers.

## 6. Security and Validation

The implementation follows these important security principles:

- Passwords are hashed rather than stored as plain text.
- Protected routes use authentication middleware.
- Complaint ownership is derived from the authenticated user, not from a user-supplied owner ID.
- Citizens cannot retrieve another citizen's complaint by changing its ID.
- Staff-only operations check the authenticated user's role.
- Request data is validated before database operations.
- Invalid complaint IDs are rejected.
- Resolved complaints cannot be reopened or escalated.
- Environment secrets are kept outside source control.

Never commit `.env`, database credentials, JWT secrets, or other private configuration values.

## 7. Setup and Installation

### Prerequisites

- Node.js and npm
- MongoDB database or MongoDB Atlas connection
- Git

### Clone the repository

```bash
git clone https://github.com/ranenamrata248/escalate.git
cd escalate
```

### Configure the backend

```bash
cd server
npm install
```

Create a `server/.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
NODE_ENV=development
```

Use your own MongoDB connection string and secret. Do not publish this file.

### Start the backend

```bash
npm run dev
```

The backend starts using `src/server.js`.

### Configure and start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Vite displays the local frontend URL in the terminal.

## 8. Testing and Verification

Run the backend test suite:

```bash
cd server
npm test
```

The current verified result:

- Test suites passed: 2
- Tests passed: 55
- Test suites failed: 0
- Tests failed: 0

The test suites cover API behavior and escalation-status logic.

Run the frontend production build:

```bash
cd client
npm run build
```

**Testing note:** The current backend test command uses Jest (`jest --runInBand`). The original assessment requested Node's built-in test runner (`node --test`). This remains a difference from the requested assessment setup and should not be described as having been satisfied.

## 9. Code0 Usage and Assessment Workflow

Code0 was a compulsory part of the Frigga assessment workflow.

The project contains a Code0 task record under:

`.code0/tasks/6b28e78f1b66acaa64cfe4a4.md`

The recorded task focused on completing and verifying the Escalate application, including:

- Reviewing authentication.
- Reviewing complaint persistence and history.
- Reviewing complaint details and follow-ups.
- Reviewing escalation and timeline behavior.
- Reviewing resolution and logout.
- Running backend tests and the frontend production build.
- Fixing confirmed defects only.
- Adding critical regression coverage.
- Preserving existing styling and functionality unless a confirmed defect required a focused change.

The recorded plan was approved, and its task record identifies the critical persistence and status-transition guarantees task as completed.

### Code0 transparency

The presence of a Code0 plan or task record does not mean every source file was generated by Code0.

Code0 CLI authorization issues affected the workflow. Consequently, the project documentation distinguishes recorded Code0 planning from implementation and verification work. No unsupported claim is made that Code0 generated the entire application or that every assessment requirement was completed through it.

The development log is maintained separately in `code0-log.md`.

## 10. Known Limitations and Scope

- The current React frontend implements registration, login, authentication restoration, and logout.
- The authenticated frontend currently displays a welcome/account screen; a complete citizen complaint dashboard is not yet implemented.
- Complaint management, follow-up, status updates, and escalation are available in the backend API.
- The project does not have an official PMC integration.
- The seven-day SLA is a project-defined rule, not a government-mandated deadline.
- The current test runner differs from the assessment's requested Node built-in test runner.

These limitations are stated to make the implementation and verification status clear.

## 11. Project Objective

Escalate aims to demonstrate how a structured civic complaint workflow can improve accountability through authenticated complaint ownership, traceable timeline events, role-based operations, and transparent SLA-based escalation status.

