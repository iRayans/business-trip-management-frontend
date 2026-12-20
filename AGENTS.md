# AGENTS.md — Business Trip Management System (Frontend)

## 1. Purpose and scope
Build an Arabic-first internal administrative web application for managing employee business trips (نظام إدارة الانتدابات), assignments, annual allowances, history and reports. The initial audience is an administrator managing more than 15 employees. Prioritize correctness, readability and practical MVP delivery over decorative features or speculative architecture.

These instructions apply to the frontend only. Do not change backend code, database migrations, business rules or API contracts without explicit approval. Work on one requested task at a time.

## 2. Sources of truth
Read the relevant project documents before implementing a feature:
- `PROJECT_CONTEXT.md`: architecture, data model and deployment constraints.
- `BUSINESS_RULES.md`: confirmed business requirements and unresolved policies.
- `PROJECT_PROGRESS.md`: implementation progress and preliminary API inventory.

Inspect actual backend controllers, DTOs and configuration (or supplied API contracts) before integrating. The handover is not a verified repository audit. If an API or decision is missing, report the blocker rather than inventing a contract. Do not treat deferred features as implemented. If sources conflict, report the conflict.

## 3. Technology stack
Use React, TypeScript (strict mode), Vite, Tailwind CSS, shadcn/ui with RTL support, React Router, TanStack Query, React Hook Form, Zod, react-i18next/i18next, Lucide React and Recharts. Install feature-specific dependencies only when needed. Prefer npm unless an existing lockfile establishes another package manager; preserve the lockfile. Use mutually compatible stable versions and inspect the actual package configuration. Do not introduce Redux, Next.js, a custom component framework or a second styling system without approval.

## 4. Arabic localization and RTL (mandatory)
- Arabic is the only required UI language for MVP. Set document language to `ar` and direction to `rtl`. Apply the appropriate RTL direction configuration for installed component libraries, including portals, dialogs, menus and popovers.
- Maintain a centralized UTF-8 `src/locales/ar.json`. All application-owned user-facing copy must come from approved translations: navigation, headings, forms, labels, placeholders, validation, errors, accessibility labels, tooltips, confirmations, empty states and notifications. Use descriptive English keys and `t()`; do not hardcode display copy in components.
- Do not generate, rewrite or guess Arabic copy. Report missing translation keys to the developer for approval. The full translation dictionary is a separate task. Never expose missing translation keys as normal UI in a finished feature.
- Use i18next interpolation and Arabic pluralization instead of concatenating translated sentences. Keep backend enums, API fields, route paths, filenames and identifiers in English. Do not translate user-entered data.
- Use CSS logical properties and start/end alignment where practical. Verify visual and keyboard reading order, table columns, directional icons and focus behavior. Render mixed-direction identifiers, telephone numbers and UUIDs appropriately with LTR isolation.
- Use IBM Plex Sans Arabic, preferably locally hosted with its license. No runtime external font dependency. Use readable Arabic typography; do not apply Latin-specific tracking or uppercase styling to Arabic copy.
- Use Gregorian dates, Saudi business timezone (`Asia/Riyadh`) for today's date, and Western digits (0–9) as the initial display convention. Format dates using explicit locale/calendar settings where needed; do not convert date-only API values through UTC timestamps. Keep API date-only values as `YYYY-MM-DD` strings.

## 5. Approved visual direction
Dark charcoal, not pure black. Modern, restrained, professional administrative dashboard. Use the supplied finance dashboard references only as visual inspiration, not a product specification. Desktop-first with usable narrower-screen layouts. Right-aligned collapsible sidebar, compact header, main content area, neutral statistic cards, filters and readable data tables. Avoid gradients, excessive shadows, decorative animations and colorful financial-style cards. Light mode is deferred.

Centralize semantic theme tokens in the global stylesheet and integrate them with shadcn/ui theme tokens. Do not scatter hex values across components. Map foreground/background pairs carefully (primary buttons use dark text on light gray). Maintain readable contrast, visible keyboard focus and distinct hover/disabled states.

| Semantic token | Hex |
| --- | --- |
| App background | #18181B |
| Sidebar / header | #202024 |
| Card / surface | #27272A |
| Border | #3F3F46 |
| Primary | #E4E4E7 |
| Primary foreground | #18181B |
| Main text | #FAFAFA |
| Muted text | #A1A1AA |
| Scheduled foreground / background | #A1A1AA / #35353B |
| In-progress foreground / background | #60A5FA / #172B45 |
| Completed foreground / background | #4ADE80 / #18382A |
| Warning foreground / background | #FBBF24 / #3B3019 |
| Destructive foreground / background | #F87171 / #3D2025 |

Use 6–8px corner radii, a consistent spacing scale and Lucide icons. Statuses and warnings must use text, not color alone. Use neutral cards for dashboard metrics, with semantic colors only where meaningful. The warning threshold for approaching the allowance is not yet defined; do not choose one silently.

## 6. Application structure
Prefer a simple feature-oriented structure; adapt to the existing repository instead of reorganizing unnecessarily. Create directories only as needed.

```
src/
  app/              # router, providers, app bootstrap
  components/
    ui/             # shadcn/ui primitives
    layout/         # shared sidebar, header, app shell
    shared/         # genuinely reusable application components
  features/
    dashboard/
    employees/
    trips/
    assignments/
    reports/
    auth/
  lib/              # API client and shared utilities
  locales/          # approved translation dictionary
  styles/           # theme and global styles
```

Co-locate feature components, types, schemas, API functions and query hooks with the feature. Use typed DTOs matching the backend. Prefer straightforward functional components and composition. Avoid `any`, unnecessary assertions, generic abstraction layers, duplicated state and premature extraction. Use TanStack Query for server state; local React state for UI state; React Hook Form for forms with Zod schemas reflecting confirmed input constraints. Use URL search parameters for useful shareable list filters/pagination where supported.

## 7. Planned pages (implement only when requested)
- Dashboard: employee/trip statistics, ongoing trips, allowance warnings and recent trips; charts only when useful data exists.
- Employees: paginated list, registration, editing, activation/deactivation, employee details and history.
- Trips: list, create, details, scheduled-only editing, manual start/complete actions.
- Trip assignments: view assigned employees, bulk selection, assignment and removal within trip details.
- Reports: filters and annual allowance views when corresponding API contracts exist.
- Login: backend authentication is implemented (user-reported) using Spring Security with self-issued RSA-signed JWTs; Keycloak is not used. Verify the actual auth API contract before integrating; no fake production login.

Overtime, cancellation workflows, automated status changes and notifications are deferred. Do not present nonfunctional features as completed.

## 8. Business rules relevant to UI
Backend is authoritative for business validation. Frontend validation and disabled actions improve usability but do not replace server-side checks.
- Employees: required number, first name, last name and phone; local phone format exactly ten ASCII digits starting with 05. Employee number is immutable after creation. Active by default; deactivation preserves history. Inactive employees cannot receive new assignments.
- Trips: required name, destination, type; optional purpose and independently optional planned dates. If both planned dates exist, end must not precede start. Do not silently impose an end-only policy. Distinguish planned and actual dates in forms and details.
- Types: `DOMESTIC` (inside Saudi Arabia) and `INTERNATIONAL` (outside Saudi Arabia), selected by administrator.
- Lifecycle: `SCHEDULED` -> `IN_PROGRESS` -> `COMPLETED` manually. Only scheduled trips can be edited. Start requires actual start date; complete requires actual end date not before actual start. Prepopulate actual-date forms with today's Saudi business date, allow historical edits, disallow future actual dates. Same-day trips are valid. Preserve planned dates. Do not offer cancellation action in MVP; handle `CANCELLED` if returned.
- Assignments: active employees, scheduled trip, no duplicates; bulk request is all-or-nothing. Removal only from scheduled trips. Removing an assignment never deletes an employee or a trip. Overlap enforcement is a backend responsibility. Allowance never blocks assignments.
- Allowance: the 60-day annual allowance is a soft limit. Warn administrators when relevant, but never block assignments (or trip completion) based on allowance. 60 inclusive calendar days per employee per Gregorian year, weekends/holidays included, no carryover. In the current MVP only completed trips consume allowance, using actual dates; cancelled trips count zero. Cross-year usage is split by year. Scheduled reservations and ongoing-trip consumption are deferred; do not display or compute them until the backend supports them. Display backend-provided consumed and remaining values; negative remaining is valid and must not be clamped to zero. Do not independently implement annual allowance or eligibility calculations in React. Unknown-date policies remain pending.

## 9. API integration
- Use a centralized typed HTTP client (native fetch is sufficient initially), environment-configured base URL and consistent error handling. No hardcoded host/port, credentials, secrets or speculative endpoints. Vite client environment variables are public; never put secrets in them.
- Verify controller mappings, DTO property names, response bodies/statuses, nullability and pagination envelope. Do not assume Spring Page serialization shape or treat a page as a plain array. Respect server-side pagination and supported filters. Handle empty/204 responses correctly.
- Treat UUIDs as strings and employee numbers/phone numbers as strings. Preserve leading zeros. Keep enum values unchanged on the wire.
- Handle Spring ProblemDetail and validation errors according to the actual contract. Map verified stable error identifiers to approved Arabic messages; use an approved generic fallback for unrecognized errors. Never display stack traces or raw English backend errors as the normal user-facing message.
- Use consistent query keys, invalidate affected queries after successful mutations and prevent accidental repeated submissions. Do not show success before the server confirms it. No optimistic updates for eligibility-sensitive operations unless explicitly approved.
- Show loading, empty, error, retry and success states. Preserve form values after recoverable errors. Confirm consequential actions, such as deactivation/removal, with translated dialogs.
- If backend functionality is missing, explicitly isolate synthetic fixtures for UI-only development when the task permits. Never silently fall back to fake data after real API failure. No fabricated success, allowance or authorization.

## 10. Security and deployment
Employee data is sensitive. Use synthetic data only during development. Do not send employee data to external services, analytics, telemetry, public hosting or external AI tools. Do not log PII or credentials. Intended deployment is local/internal, subject to employer approval, with data remaining in Saudi Arabia. Use local assets. Backend authentication uses Spring Security with self-issued RSA-signed JWTs; Keycloak is not used. Do not invent token storage or security bypasses; verify the backend auth contract (login endpoint, token handling, logout, CORS) before implementing. UI guards are not authorization. No real deployment before backend business validation, security and testing are adequate.

## 11. Implementation workflow
For every requested task:
1. Inspect relevant files and current implementation. Identify missing contracts, translations or decisions.
2. State a short implementation plan and scope. Implement only the requested task; avoid unrelated rewrites.
3. Reuse the approved theme, translations and existing components. Ask for approval before changing established decisions or adding out-of-scope dependencies.
4. Run available lint, TypeScript checks, build and relevant tests. Manually verify relevant RTL, states and interactions if a browser is available. Do not claim checks ran if they did not.
5. Report changed files, completed acceptance criteria, actual verification results, blockers and any assumptions. Suggest a concise Git commit message. Do not commit or push unless asked. Stop at the task boundary.

Suggested sequence: initialize project -> prepare approved Arabic dictionary -> theme and RTL foundation -> layout and navigation -> employees -> trips -> assignments -> dashboard/reports -> authentication and deployment verification. Individual prompts govern exact task scope. Keep progress documentation accurate; do not mark unverified functionality as tested.
