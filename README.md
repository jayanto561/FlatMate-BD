# FlatMate BD — three React frontends

Three independent React + TypeScript + Vite applications, using Tailwind CSS. The original `frontend/` app is now `client/`.

| Folder | Purpose | Development URL |
| --- | --- | --- |
| `client/` | Public room feed, client onboarding/profile, roommate and sublet posts | http://localhost:5173 |
| `owner/` | Hostel/hotel profile, room inventory, services, student enquiries | http://localhost:5174 |
| `admin/` | Property, room, service, roommate and sublet submission reviews | http://localhost:5175 |

## Start locally

Use Node.js 24 and npm. Dependencies are already installed. On a fresh checkout, run `npm run setup` from the root.

Run each panel in its own terminal from `Jayanto/`:

```sh
npm run dev:client
```

```sh
npm run dev:owner
```

```sh
npm run dev:admin
```

`npm run dev` also starts the client. If an old server is still running from the former `frontend/` directory, stop it with Ctrl+C before restarting. Each app uses a fixed port and reports an error if that port is occupied.

Each folder is independently runnable: `cd owner`, `npm ci`, `npm run dev`, for example. Each has its own package manifest, lockfile, source, build configuration, and `dist/` output. No source imports cross between app folders.

## What is implemented

- Client: 18 published fictional room posts (owner rentals, roommate requests, sublets), public filtering/sorting/detail pages, top-right login entry, four-step profile questionnaire, demo profile editing/clearing, and dashboard feed after demo onboarding. Google sign-in remains explicitly unavailable. Student posts remain pending locally.
- Owner: editable property name/type, address, manager/contact, description and total room count; room creation, seat capacity and availability, rent; service creation and pricing; accepting/declining student enquiries. Changed property/room/service data is marked pending review. Acceptance does not reserve or decrement a seat.
- Admin: searchable review queues by submission type and status, detail inspection, approval, rejection with a required explanation, counts, and session review history.

## Demo boundaries

All three panels have separate in-memory sample datasets. They do not synchronize: an owner submission does not yet appear in the admin app, and an admin decision does not change the client feed. Refreshing resets changes. There is no actual authentication, role enforcement, server storage, messaging, Google integration, or production audit log. Client preferences are not persisted or transmitted. Religion and sharing preferences are optional and do not filter the public feed. Sample listing photos are illustrative external Unsplash images.

Backend instructions remain deferred. The PDF's proposed backend technologies are not implementation decisions. Connect real sessions, permission checks, shared APIs, and persistent storage later.

## Checks and builds

From the root, `npm run check` checks all three applications (TypeScript, lint, formatting, production builds). `npm run build` builds all three. `npm run format` formats all three. These scripts can also be run inside an individual app.

For local production previews, run `npm run build` and then `npm run preview` inside the desired folder. Preview ports are 6173 (client), 6174 (owner), and 6175 (admin). Deploy each `dist/` independently; the client needs SPA fallback to `index.html`. Nothing has been deployed.

See `docs/requirements.md` for the PDF-derived requirements and scope evolution.
