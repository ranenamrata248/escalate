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

Backend tests are implemented using Jest and Supertest. Run them from the server directory with `npm test`.

## 3. Project Structure

```text
escalate/
â”œâ”€â”€ client/
â”‚   â”œâ”€â”€ public/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ api/
â”‚   â”‚   â”œâ”€â”€ assets/
â”‚   â”‚   â”œâ”€â”€ App.jsx
â”‚   â”‚   â”œâ”€â”€ App.css
â”‚   â”‚   â””â”€â”€ main.jsx
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ server/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ config/
â”‚   â”‚   â”œâ”€â”€ controllers/
â”‚   â”‚   â”œâ”€â”€ middleware/
â”‚   â”‚   â”œâ”€â”€ models/
â”‚   â”‚   â”œâ”€â”€ routes/
â”‚   â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ tests/
â”‚   â”‚   â”œâ”€â”€ app.js
â”‚   â”‚   â””â”€â”€ server.js
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ .code0/
â”œâ”€â”€ .gitignore
â”œâ”€â”€ code0-log.md
â””â”€â”€ README.md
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

**Testing note:** Backend tests use Jest (`jest --runInBand`) and Supertest for API testing. Run `npm test` from the `server` directory.


## 9. Application Screenshots

### Homepage
![Homepage](screenshots/homepage.png.png)

### Login
![Login](screenshots/login.png.png)

### Registration
![Registration](screenshots/register.png.png)

### Complaint Form
![Complaint Form](screenshots/complaint-form.png.png)

### My Complaints
![My Complaints](screenshots/mycomplaint.png.png)

### Complaint Details
![Complaint Details](screenshots/details.png.png)

### Follow-up
![Follow-up](screenshots/follow-up.png.png)

### Follow-up Request
![Follow-up Request](screenshots/follow-up-request.png.png)

### Backend Tests
![Backend Tests](screenshots/backend-tests.png.png)
## 10. Code0 Usage and Assessment Workflow

Code0 was part of the Frigga assessment workflow. A task record is maintained at:

`.code0/tasks/6b28e78f1b66acaa64cfe4a4.md`

### Recorded tasks and independent verification

1. **Authentication and ownership**
   - Task record scope: Authentication requirements.
   - Independent check: Reviewed backend authentication and complaint ownership implementation.
   - Outcome: Backend authentication and authenticated-user complaint ownership were implemented.

2. **Complaint persistence and history**
   - Task record scope: Complaint persistence and history.
   - Independent check: Ran backend Jest and Supertest tests.
   - Outcome: The recorded backend test run passed 55 tests across 2 suites.

3. **Complaint details and follow-ups**
   - Task record scope: Complaint details and follow-up behavior.
   - Independent check: Reviewed backend routes and available frontend workflows.
   - Outcome: Complaint and follow-up functionality is implemented in the backend API.

4. **Escalation and timeline**
   - Task record scope: Escalation, timeline, and status transitions.
   - Independent check: Ran the backend test suite and reviewed escalation-status logic.
   - Outcome: Backend verification passed. The task record identifies critical persistence and status-transition guarantees as completed.

5. **Build and regression verification**
   - Task record scope: Backend testing and frontend production-build verification.
   - Independent check: Ran the backend Jest test suite and frontend production build.
   - Outcome: Backend tests passed (55 tests); frontend production build passed.

### Code0 execution limitation

Code0 CLI execution was blocked by a 403 authorization error.

Exact error:

`not authorized to use this Copilot feature`

Request ID:

`53847f96-3502-4ec7-8811-420f0c16985e`

The recorded task plan and its completion status are distinguished from actual CLI execution. No claim is made that Code0 generated the entire application or executed the verification commands.

### AI tool disclosure

ChatGPT and Claude were also used for project planning, development assistance, and README drafting.

The development and verification record is maintained separately in `code0-log.md`.

## 11. Known Limitations and Scope

- The React frontend supports citizen registration, login, authentication restoration, and logout.
- Authenticated citizens can submit complaints, view their complaints, open complaint details, and submit follow-up messages.
- Staff-facing frontend workflows for status updates and escalation are not implemented; those operations are available through the backend API.
- The project does not have an official PMC integration.
- The seven-day SLA is a project-defined rule, not a government-mandated deadline.


These limitations are stated to make the implementation and verification status clear.

## 12. Project Objective

Escalate aims to demonstrate how a structured civic complaint workflow can improve accountability through authenticated complaint ownership, traceable timeline events, role-based operations, and transparent SLA-based escalation status.
