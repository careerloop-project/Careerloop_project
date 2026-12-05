# CareerLoop

CareerLoop web app with:
- Vela Marine-preserved landing page (`public/index.html` + original CSS/JS/assets)
- Backend API (Node/Express + SQLite) for auth and listings
- Jobs/internships and events pages
- Admin page for listing management
- Interview prep redirect to `http://interview.careerloop.co.in/`

## Quick start

```bash
cp .env.example .env
# set JWT_SECRET and ADMIN_PASSWORD
npm install
npm run db:seed
npm run dev
```

Open http://localhost:3000

## Key pages
- `/` landing page
- `/jobs.html` jobs & internships (live from API)
- `/events.html` events (live from API)
- `/login.html` / `/register.html` auth
- `/account.html` signed-in account
- `/admin.html` admin listing management (admin role required)
- `/interview.html` redirects to `http://interview.careerloop.co.in/`

## API
- `POST /api/auth/register` `{name,email,password}`
- `POST /api/auth/login` `{email,password}`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/jobs?q=&type=job|internship&limit=&offset=`
- `POST/PATCH/DELETE /api/jobs/:id` (admin)
- `GET /api/events?q=&limit=&offset=`
- `POST/PATCH/DELETE /api/events/:id` (admin)
- `GET /api/health`

## Tests / checks
```bash
npm test
npm run security:audit
# with server running:
npm run security:smoke
```

## Production
- See `security/SECURITY.md` for required hardening and security test workflow.
- Docker deploy: `docker compose up --build -d` (set env vars, put behind HTTPS).
- For million-user scale: run stateless app replicas behind LB/CDN; move from SQLite to managed PostgreSQL for high write concurrency; add Redis/shared rate-limit store, observability, and load testing (`k6/smoke.js`).

## Notes
- The landing page preserves the supplied Vela Marine structure/visual behavior; content was adapted for CareerLoop.
- Do not claim live employer feeds/reviews/salary data; listings are managed via the admin API.
