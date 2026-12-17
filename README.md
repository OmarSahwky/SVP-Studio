# SVP Studio

A bilingual photography and video production website for a studio in Dubai. Clients can browse the portfolio, compare monthly and annual packages, and submit a brief. Staff can update prices, publish media and track inquiries from the admin dashboard.

**[Live website](https://svpstudio.pages.dev/)** · Arabic / English · JavaScript · Cloudflare Workers · D1 · R2

## Try it locally

With Node.js 24 or newer, run the following from the project root. No package installation or cloud account is required.

```sh
npm start
```

Open [the home page](http://localhost:3000), [create a demo account](http://localhost:3000/account) or [sign in as an administrator](http://localhost:3000/admin) with the temporary password printed in your terminal. Use localhost in Chrome or Edge. The server listens on IPv4 loopback only.

1. Select a package and send a brief using fictional contact details.
2. Sign in to the dashboard and mark the request as contacted.
3. Change the price, then refresh the public page to see the update.
4. Upload a photo you own, switch languages and filter the gallery by category.

The demo starts with an empty gallery. All local records and uploads disappear when the process stops. Outgoing mail is disabled. The live site is a real service, so please use the local demo for test submissions.

## How it works

```mermaid
flowchart LR
  UI[Arabic and English pages] --> API[Worker API]
  API --> DB[(D1 records)]
  API --> Media[R2 uploads]
  API --> Mail[Apps Script]
  Mail --> Studio[Studio notifications]
  Mail --> Client[Welcome email]
```

The live Cloudflare Pages frontend forwards API traffic to a separately hosted Worker. This portfolio edition serves the frontend and API together for local development. The production proxy, client records, studio media, account identifiers and credentials are excluded.

### Engineering decisions

- **Price consistency.** The server checks the quoted price against the current package before it accepts a request. A stale quote returns HTTP 409.
- **Reliable intake.** Each valid brief is stored before the notification starts. Email failure leaves the request available in the dashboard.
- **Separate sessions.** Staff and clients use different cookies. The server checks the admin session and a CSRF token before allowing staff changes.
- **Media handling.** Uploads have type and size checks. Video delivery supports byte ranges. Interface motion and language preferences are saved locally.
- **Email delivery.** Registration triggers distinct studio and client messages. Provider acceptance does not guarantee inbox placement.

## Repository guide

| Path | Purpose |
| --- | --- |
| public/ | HTML, CSS, JavaScript, translations and licensed fonts |
| worker/index.js | Fetch handler, API routes, validation and sessions |
| drizzle/ | Ordered SQL migrations with no production data |
| scripts/ | Asset bundler and local SQLite and media adapters |
| integrations/Code.gs | Example Google Apps Script mail handler |
| tests/ | Integration coverage with SQLite and simulated mail delivery |

## Tests

```sh
npm test
```

The suite checks admin authorization, email setup and one-time confirmation, registration, package pricing, consent, and request persistence when the mail provider fails. GitHub Actions runs the suite on pushes and pull requests.

## Deployment notes

This is a portfolio snapshot. Publishing the repository does not update the live service. For an independent Worker, run `npm run build`, bundle `worker/index.js`, apply the SQL migrations in filename order, and bind D1 as `DB` and R2 as `BUCKET`. Set a private `STUDIO_ADMIN` and a random 32-byte hex `MAIL_WRAP_KEY` on the server. For optional email, configure `MAIL_ENDPOINT` with your own Apps Script deployment, set `STUDIO_EMAIL` and `SVP_MAIL_SECRET` in Script Properties, and pair the same 64-character hex secret in the admin panel. Keep these values out of Git. Review access controls, quotas and data retention before hosting your own copy.

## Credits

Portfolio by Omar Mahmoud Mohamed Shawky. Developed with AI assistance. Studio branding and live portfolio media belong to their respective owners. See [font licenses](public/vendor/google-fonts/LICENSES.txt).
