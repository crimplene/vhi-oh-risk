# Occupational Health Workbench

A React proof of concept for creating occupational health role profiles, assessing role hazards, calculating risk scores, generating rule-based recommendations, and routing profiles for clinical review.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```sh
npm install
npm run dev
```

## Validate

```sh
npm run build
npm run lint
```

## Run with Docker

Build and run with Docker:

```sh
docker build -t vhi-oh-risk:local .
docker run --rm -p 8080:80 vhi-oh-risk:local
```

Or run with Docker Compose:

```sh
docker compose up --build
```

Then open `http://localhost:8080`.

## Included workflows

- Dashboard metrics for created, submitted, and pending profiles
- Profile list, search, details, and editing
- Five-step role profile wizard
- Automatic hazard generation from selected role categories
- Control and exposure-frequency risk scoring
- Functional assessment level assignment
- Mock rule-based clinical recommendations
- Clinical review actions: approve, request clarification, or specialist review
- Specialist review resolution rules (must resolve to approved/clarification)
- Profile audit trail for save/submit/review events
- Hazard catalogue and seeded Maintenance Technician scenario
- Local browser persistence via localStorage

All data is mocked and stored locally in browser localStorage for this POC. The application does not use a database, API, or authentication. Recommendations are demonstrations only and are not clinical advice.
