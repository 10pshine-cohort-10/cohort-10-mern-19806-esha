# margin.

**Make room for thought.** A writing studio for your notes, built as the capstone project for the
10Pearls SHINE Cohort 10 MERN (Node.js + React.js) internship by Esha Ashfaq.

Write on lined, dotted, grid or blank paper, keep every note on a shelf that is only yours, and find any page in a second.

## Features

* Sign up, log in and log out, with a secure httpOnly cookie
* Each user only ever sees their own notes
* Create, read, update and delete notes
* Rich text: headings, bold, italic, underline, strikethrough, lists, checklists, quotes, undo and redo
* Four paper styles and five templates (journal, meeting, trip, groceries, study plan)
* Bookshelf with shelves, favourites and search
* Pino logging for requests, errors and user activity (passwords, tokens and note text are never logged)
* One global error handler with clear, friendly messages
* Tests: Mocha + Chai on the server, Jest + React Testing Library on the client
* SonarQube settings for code quality

## Tech stack

| Part | Tools |
| --- | --- |
| Client | React, Vite, TypeScript, React Router, TipTap |
| Server | Node.js, Express, TypeScript, zod, bcrypt, JSON Web Tokens, helmet |
| Database | PostgreSQL (plain SQL with the `pg` package) |
| Logging | Pino, pino-http |
| Testing | Mocha, Chai, Supertest, c8 (server); Jest, React Testing Library (client) |
| Quality | SonarQube or SonarCloud, CodeRabbit reviews on pull requests |

## Run it on your computer (Windows, macOS or Linux)

You need **Node.js 20 or newer** and **PostgreSQL**.

### 1. Create the two databases

Open **SQL Shell (psql)** or **pgAdmin** and run:

```sql
CREATE DATABASE margin;
CREATE DATABASE margin_test;
```

`margin` is for the app. `margin_test` is used only by the tests, which empty it each time.

### 2. Add your settings

Copy `server/.env.example` to `server/.env` and fill in your PostgreSQL password:

```
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/margin
TEST_DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/margin_test
JWT_SECRET=any_long_random_text_of_at_least_32_characters
```

Make a strong secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 3. Install, create the tables, add demo notes

From the project folder:

```bash
npm run install:all
npm run setup:db
```

`setup:db` creates the tables and a demo account: **demo@margin.app** / **margin123**.

### 4. Start the app

Open two terminals in the project folder:

```bash
npm run dev:server     # API on http://localhost:4000
npm run dev:client     # app on http://localhost:5173
```

Open **http://localhost:5173**.

## Tests

```bash
npm test              # server and client tests
npm run coverage      # tests plus coverage reports (used by SonarQube)
```

Current results: **server 39 passing**, **client 28 passing**.

## SonarQube

1. Run `npm run coverage` so both coverage reports exist.
2. Pick one way to scan:
   * **SonarCloud (no install):** sign in at sonarcloud.io with GitHub, import this repository, set
     `sonar.organization` in `sonar-project.properties`, and follow its "analyze with CLI" steps.
   * **SonarQube on your laptop (Docker):**
     ```bash
     docker run -d --name sonarqube -p 9000:9000 sonarqube:community
     ```
     Open http://localhost:9000 (login admin / admin, then change it), create a project with the key
     `EshaAshfaq-ITstudent_margin`, generate a token, then run from the project folder:
     ```bash
     npx sonarqube-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.token=YOUR_TOKEN
     ```
3. The default "Sonar way" quality profile checks the JavaScript and TypeScript code.

## Project structure

```
client/   React app (landing, auth, bookshelf, studio, profile)
server/   Express API (routes → controllers → services → repositories)
sonar-project.properties
AGENTS.md / CLAUDE.md   project rules and decisions
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/signup` | create an account |
| POST | `/api/auth/login` | log in |
| POST | `/api/auth/logout` | log out |
| GET | `/api/auth/me` | the logged in user |
| GET | `/api/notes?search=&favorite=&shelf=` | my notes |
| POST | `/api/notes` | new note |
| GET / PUT / DELETE | `/api/notes/:id` | read, update or delete one of my notes |

## Git workflow

`main` is stable, `develop` is where work comes together, and every change arrives through a
`feature/`, `fix/`, `docs/`, `test/` or `chore/` branch and a pull request into `develop`,
reviewed by CodeRabbit.
