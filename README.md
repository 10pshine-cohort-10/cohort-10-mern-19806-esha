<p align="center">
  <img src="docs/logo.svg" width="88" alt="margin. logo">
</p>

<h1 align="center">margin.</h1>

<p align="center"><strong>Make room for thought.</strong><br>
A writing studio for your notes, with real paper feel.</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-782F40?style=flat-square">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express-747B58?style=flat-square">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-18-292622?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-5A2230?style=flat-square">
  <img alt="Tests" src="https://img.shields.io/badge/tests-89%20passing-FFD23F?style=flat-square">
</p>

![margin. landing page](docs/screenshots/landing.png)

margin. is a full stack notes app built as the capstone project for the **10Pearls SHINE Cohort 10**
MERN + Node.js internship. Write on lined, dotted, grid or blank paper, keep every note on a shelf
that is only yours, and find any page in a second.

## Screenshots

| Bookshelf | Writing studio |
| --- | --- |
| ![Bookshelf with shelves, favourites and search](docs/screenshots/bookshelf.png) | ![Writing studio with rich text on lined paper](docs/screenshots/studio.png) |
| **Your bookshelf:** shelves, favourites, search and a shelf of note spines | **The writing studio:** headings, lists, checklists and quotes on lined paper |
| ![Log in page](docs/screenshots/login.png) | ![A trip plan on grid paper](docs/screenshots/studio-grid.png) |
| **Log in and sign up** with friendly, instant checks | **Four paper styles** and five ready templates |

<p align="center">
  <img src="docs/screenshots/use-cases.png" width="820" alt="Use cases: plan your vacation, daily journaling, grocery list">
</p>

<p align="center">
  <img src="docs/screenshots/mobile.png" width="260" alt="margin. on a phone">
  <br><em>Works on phones too</em>
</p>

## Features

**Notes**
* Create, read, update and delete notes
* Rich text: headings, bold, italic, underline, strikethrough, bullet and numbered lists, checklists, quotes, undo and redo
* Lined, dotted, grid and blank paper
* Templates: daily journal, meeting notes, trip plan, grocery list, study plan
* Shelves, favourites and search across every page
* Save with the button or Ctrl + S, with a warning before leaving unsaved changes
* Two tabs cannot silently overwrite the same note: the older one is told to reload

**Security**
* Sign up, log in and log out with a JWT in an httpOnly cookie
* Passwords hashed with bcrypt, never returned or logged
* Every note query is checked against its owner; someone else's note returns 404
* Input validation with zod, rate limited login, helmet and a strict CORS list

**Quality**
* Pino logging for requests, responses, errors and user activity, with passwords, tokens and note text redacted
* One global error handler with clear, friendly messages
* 52 server tests (Mocha, Chai, Supertest) and 37 client tests (Jest, React Testing Library)
* SonarQube settings and CodeRabbit reviews on pull requests

## Tech stack

| Part | Tools |
| --- | --- |
| Client | React, Vite, TypeScript, React Router, TipTap |
| Server | Node.js, Express, TypeScript, zod, bcrypt, JSON Web Tokens, helmet |
| Database | PostgreSQL with plain parameterised SQL (`pg`) |
| Logging | Pino, pino-http |
| Testing | Mocha, Chai, Supertest, c8 (server); Jest, React Testing Library (client) |
| Quality | SonarQube or SonarCloud, CodeRabbit |

## How it is built

```
Browser (React)  ──/api──▶  Express routes ─▶ controllers ─▶ services ─▶ repositories ─▶ PostgreSQL
                              │                                │
                              ├─ auth guard (JWT cookie)       └─ ownership checks
                              ├─ zod validation
                              ├─ Pino request logging
                              └─ global error handler
```

Each layer only talks to the one below it, and SQL lives only in the repositories.

## Run it on your computer (Windows, macOS or Linux)

You need **Node.js 22.18 or newer** (or 24) and **PostgreSQL**. Check with `node -v`.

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

`setup:db` creates the tables and a demo account, **demo@margin.app**. Set its password with `DEMO_PASSWORD` in `server/.env`, or leave it empty and a random one is printed in the terminal.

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

Current results: **server 52 passing**, **client 37 passing**.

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

## Author

Built by **Esha Ashfaq** ([GitHub](https://github.com/EshaAshfaq-ITstudent) · [LinkedIn](https://linkedin.com/in/eshaa-ashfaq))
for the 10Pearls SHINE Cohort 10 internship.
