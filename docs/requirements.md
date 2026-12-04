# Requirements and scope

Source: all 10 pages and 18 sections of `FlatMate_BD_Formal_foysal.pdf`, version 1.0, November 2026. The PDF is project reference material; its proposed technologies do not override the request to prepare React and defer the backend.

## Initial platform

| Requirement | Frontend entry point | Planned workflow |
| --- | --- | --- |
| FR-01 | `/account` | Register, log in, reset password, select role, manage account |
| FR-02 | `/profile` | Profile, lifestyle, budget, visibility, optional sensitive preferences and removal |
| FR-03 | `/listings` | Owner/sharer listings, BDT rent and utilities, facilities, seats, images, dates, requirements, moderation |
| FR-04 | `/search` | Area, budget, room, availability and facilities; institutions/workplaces; configured maps and distances |
| FR-05 | `/matches` | Hard filters; weighted preference alignment; explanations, essential/flexible preferences, feedback |
| FR-06 | `/verification` | Phone OTP, face/liveness, identity review, consent and status |
| FR-07 | `/communication`, `/safety` | Room requests, chat, notifications, reporting and blocking |
| FR-08 | `/admin` | Accounts, listings, complaints, verification review, settings, audit records |

The table above records the original PDF module plan. The updated client request replaces the module overview with three panels: client (`/`), owner (`/owner`), and super admin (`/admin`). The client feed combines owner rental posts with student roommate and sublet posts. `/post` and `/rooms/:id` support demo submission and browsing; approval and rejection update in-memory state. Other original module routes are not yet implemented. One account system will support owner, seeker, and sharer roles with backend-authorized administration. No browser-side role assignment will grant privileges.

## Matching and location

Start with hard budget, location, and availability filters, then configurable weighted scoring: `100 × sum(weight × similarity) / sum(weight)`. Handle missing preferences and zero total weight when implementing. Show major similarities and differences; scores estimate alignment and do not guarantee compatibility. Sensitive preferences remain optional and user-controlled. Label straight-line versus route distances; mapping and institution providers remain unselected.

## Verification and non-functional requirements

Phone, face, and document verification are distinct workflows with pending, verified, rejected, and resubmission states. Verification does not guarantee character, safety, or property ownership. No government NID access is assumed. Private identity records must be separated from public profiles, with consent, access restrictions, retention/deletion, secure transport/storage, and audit trails. No sensitive data is collected by this starter.

The eventual platform must provide responsive and keyboard-friendly interfaces, readable contrast, error handling, consistent states, acceptable search performance, modular architecture, and practical automated tests. Backend permissions are required independently of frontend routing.

## Data and backend decisions deferred

The PDF proposes users, profiles, preferences, verifications, properties, room listings and requirements, institutions, matches, requests, messages, reviews, reports, notifications, and future expenses. These are not a finalized schema. API contracts, session handling, validation, database constraints, uploads, pagination, real-time delivery, providers, and deployment need later backend decisions.

## Phases and exclusions

The document sequences planning/design, core platform, verification, matching/location, communication, and testing/deployment. This work prepares the frontend environment for those phases.

Initial scope excludes rent payments/escrow, guaranteed property or identity legality, legal advice/contracts, criminal background checks, and guaranteed real-time property availability. Chatbots, fraud detection, expense splitting, agreement templates, reputation/reviews, rent estimation, voice/Bangla support, and emergency contacts remain future enhancements. The risks identified in the source include fake listings, data exposure, recommendation bias, limited training data, provider constraints, and offline safety.

## Client onboarding update

Public visitors can browse all approved posts and room details without an account. Client login starts a four-step first-time profile flow: basic details and rent budget, lifestyle, roommate preferences, then review and login. Google authentication is deferred; the current completion action creates an in-memory demo profile only. Optional religion and cross-religion sharing preferences remain private to the profile view and are not used to suppress listings. The user can edit or clear answers. The eventual backend should authenticate returning clients and require onboarding only when their profile is incomplete.

## Three-application structure

The latest request separates the frontend into independent `client/`, `owner/`, and `admin/` applications. Client `/dashboard` shows the public feed after demo profile completion. Owner and admin tools are no longer routes in the client application. Owners manage property details, room inventory, service pricing, and student enquiries. Admins review properties, rooms, services, roommate posts, and sublet posts, with rejection reasons and local review history. All three datasets remain independent in-memory previews pending backend integration.

## Matching implementation update

The revised Word documentation has been adopted for the matching module. This update supersedes the earlier demo-only statements above for authentication, matching profiles, room publication and room moderation. Firebase Auth and Firestore provide these workflows; FastAPI and a separate Python matching service are not required. All apps share the matching schema, forms and engine through `shared/`.

Public browsing queries approved live listings. Private preference documents are keyed by Firebase UID. Listing costs distinguish rent, utilities and deposit, with per-seat/per-room pricing, capacity, available seats and dates. Essential preferences use exact matching; unknown essential values exclude the room. Soft preference scoring uses weights (smoking 4, sleep 3, cleanliness 3, guests 2, noise 3, meal 2, gas 1, facilities 2). Ordinal similarity is `1 - abs(a-b)/4`; facility similarity is the fraction of requested facilities present. Missing values reduce evaluated-weight coverage and are not treated as matches. No applicable weight means no score. Shared-room mutual scores use the lower directional score when both directions have evidence. Ties use coverage, rent, then stable listing ID. Total monthly budgets include stated utilities and exclude one-time deposits.

Landlord personal preferences are not scored for ordinary rentals. Religion is not part of the new matching schema. Existing optional religion fields in the unused legacy onboarding component do not participate in matching. Public matching listings include household conditions and desired roommate conditions, not private user-profile documents.

Admin access requires an Auth custom claim, with Firestore rules enforcing authority independently of routes. Listing edits require renewed moderation. Owner property/service/enquiry screens and legacy admin submission queues remain demonstrations; the Live listings sections are connected. Server-side image uploads, chat, bookings, advanced AI and real-world ranking validation remain future work. Synthetic data generation and local ranking tests support development; relevance-based ranking metrics require human labels.
