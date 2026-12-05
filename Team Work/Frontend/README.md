# USMS Frontend (Hurghada University Portal)

Angular frontend of the University Student Management System (USMS) for Hurghada University, Team Zomoroda.
The UI/UX is final and approved. It is ported from the React prototype without design changes.

## Requirements

- Node.js 22 or newer (developed with Node 24)
- npm 11

## Install

```bash
npm install
```

## Run

```bash
npm start            # ng serve on http://localhost:4200
```

`ng serve` forwards every request under `/api` to `http://localhost:5000` (the .NET backend).
See `proxy.conf.json`.

## Build

```bash
npm run build        # production build into dist/usms-frontend
```

## Test

```bash
npm test             # unit tests (Vitest)
```

## Folders

| Path | Purpose |
|---|---|
| `src/app/core/` | App-wide services |
| `src/app/core/api/` | `ApiClient` (the only class that uses `HttpClient`), `ApiError` mapping, auth interceptor |
| `src/app/core/auth/` | `AuthService` (session), `PermissionsService`, route guards, `roleHome` |
| `src/app/core/notifications/` | `NotificationsService` (the bell list, from the API) |
| `src/app/core/lookups/` | `LookupsService` (lookup lists such as the colleges) |
| `src/app/core/errors/` | `AppErrorHandler` and `ErrorScreenService`: unexpected errors open the error screen (D26); API errors are only logged |
| `src/app/core/demo-colleges/` | The demo colleges layer (`demoColleges` flag, D118): fixed sample data for four colleges on the University Admin pages |
| `src/app/features/_placeholder/` | Temporary page used by the role routes that are not built yet. Deleted when the last page replaces it |
| `src/app/shared/` | Reusable standalone components ported from the prototype (one folder each), including the Not found page and the error screen |
| `src/app/layout/` | Portal shell (sidebar, top bar, notifications, mobile navigation), the nav config and the lazy signed-in routes |
| `src/app/features/auth/` | Login page and the University ID check (`roleFromId`) |
| `src/app/features/student/` | Student portal pages |
| `src/app/features/instructor/` | Instructor portal pages |
| `src/app/features/college-admin/` | College Admin portal pages |
| `src/app/features/university-admin/` | University Admin portal pages |
| `src/app/features/college-admin/testing/` | Test fixture only (F6.3): the fake API the College and University Admin specs run on, moved from the deleted dev mock. Not in the app bundle |
| `src/app/models/` | TypeScript interfaces and enums that match the database |
| `src/environments/` | `apiBaseUrl` and the `demoColleges` flag (development and production) |
| `src/styles/` | Global CSS ported from the prototype (see below) |
| `public/` | Static files served from the site root: `favicon.png` (HU logo), `robots.txt`, `img/` |
| `public/img/` | College logos and campus photos, served at `/img/<file name>` |

## Global styles

The look comes only from the prototype CSS (no Tailwind, no UI library).
The files are loaded from `angular.json` in this order, which is the cascade order of the approved prototype:

1. `src/styles/portal-enhancements.css`
2. `src/styles/student-portal.css`
3. `src/styles/index.css` (prototype `index.css` with Tailwind replaced by plain CSS)
4. `src/styles/student-fixes.css`
5. `src/styles/instructor.css`
6. `src/styles/college.css`
7. `src/styles/university.css`
8. `src/styles/theme.css` (Hurghada theme: colours, glass cards, motion)
9. `src/styles/usms-additions.css` (approved additions, not from the prototype: the floating notification panel and the mobile navigation drawer)

Keep the class names and the order unchanged. Files 1 to 8 are copies of the prototype CSS; put any approved change in file 9 only. Fonts (Marcellus and Albert Sans) are loaded in `src/index.html`.

## Icons

Icons use `@lucide/angular` (the official Lucide package for Angular).
