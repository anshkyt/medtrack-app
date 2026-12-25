# MedTrack

MedTrack is a medication schedule and dose tracker built with React and Flask.

## Run locally with Flask

1. In the repository root, create and activate a Python virtual environment, then run `pip install -r backend/requirements.txt`.
2. From the repository root, run `python backend/app.py`. Flask creates a local SQLite database when first started.
3. From `frontend`, run `npm ci` and `npm start`. Open http://localhost:3000 and create an account. The development frontend defaults to http://localhost:5000/api.

## Build and deploy the demo

From `frontend`, run `npm ci` and `npm run build`. Serve the `build` directory with the route rules in `frontend/vercel.json`. When importing the repository into Vercel, set the Root Directory to `frontend` and select the Create React App framework.

Production builds open the demo when `REACT_APP_API_URL` is unset. The demo starts with fictional sample records and saves edits in the current browser. It has no accounts or syncing. Use fictional records in demo mode.

To use accounts with a hosted backend, set `REACT_APP_API_URL` at build time to the HTTPS Flask API URL ending in `/api`. Hosting the Flask API requires a durable database, a server-only JWT secret and production-appropriate privacy and security settings.
