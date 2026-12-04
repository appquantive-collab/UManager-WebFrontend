# Amplify frontend deployment

## Current hosting and direct page access

The website is deployed from this repository's `main` branch to
`https://voicemunshi.com` and `https://vmwebfrontend.amplify.app`.
The `.amplify.app` host uses Amplify Gen 3. Its repository configuration is
`amplify.jsonc`, not the classic Hosting console's redirect editor.
`spa_fallback: "/index.html"` serves client routes such as `/login`, `/demo`,
and `/app/ai` on direct visits and refreshes. Missing static assets still return
404. The minimal configuration preserves the app's existing build settings.

The production REST API remains `https://api.voicemunshi.com/api` on EC2.
Provider keys and database/signing credentials stay on that server.

References:
- https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html
- https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html

## Earlier deployment notes (classic Amplify Hosting)

The owner connected GitHub to Amplify. Commit `93e4e84` deployed successfully at
`https://vmwebfrontend.amplify.app`. The compiled API origin is EC2, and browser
login navigation, CORS, preflight, health/configuration, and authentication
protection passed. EC2 permits this exact origin. Direct `/login` requests still
return 404 until `amplify-rewrites.json` is saved in the hosting console.

The production frontend is a static Vite build. It talks to the existing EC2
backend at `https://api.voicemunshi.com/api`; Socket.IO uses the same API origin.
No backend, database, or signing credentials belong in the frontend deployment.

## Prepared manual deployment

The initial reviewed ZIP is `../../.native/aws-deploy/VoiceMunshi-Amplify.zip`.
It contains the contents of `dist` directly, including `index.html` at the ZIP
root, public `.well-known` files, and the compiled assets. It contains no `.env`,
source tree, dependencies, or signing configuration. Manual uploads do not run
build commands or apply environment variables to already compiled JavaScript.

In the Amplify console, select Mumbai (`ap-south-1`), create an app with
**Deploy without Git**, app name `voicemunshi-web`, branch `production`, and
upload the prepared ZIP. For an existing app, use **Deploy updates** instead.
After deployment, set **Hosting > Rewrites and redirects** to the JSON from
`amplify-rewrites.json`. This serves React routes from `index.html` while
preserving JavaScript, PDF workers, icons, media, and the web manifest.

Any additional temporary Amplify URL must be added as an exact origin to the EC2
backend's `CORS_ORIGIN` before testing login there. The backend already allows
`https://voicemunshi.com` and `https://www.voicemunshi.com`. Do not enable a
wildcard CORS origin. Connect `voicemunshi.com` in Amplify **Custom domains** and
apply the DNS records Amplify supplies; preserve `api.voicemunshi.com` on EC2.
Google sign-in also needs the final website origin registered with Google.

## CloudShell deployment

For a new app, upload the ZIP and `deploy-amplify-cloudshell.sh` using the
CloudShell **Actions > Upload file** menu, then run:

```sh
AWS_REGION=ap-south-1 bash deploy-amplify-cloudshell.sh VoiceMunshi-Amplify.zip
```

This uses the browser's existing AWS session, creates `voicemunshi-web` with
the SPA rules, uploads the ZIP, and waits for the hosting job. It stops if that
app name already exists. It does not change domain records, backend data, or
existing hosting. Return the printed public URL for exact-origin CORS setup.

## Git-connected continuous deployment

The frontend repository root is `web`, which is its own Git repository. Its
`amplify.yml` installs Node 24, installs locked dependencies, builds against EC2,
and publishes `dist`. The build explicitly sets the public API URL so an older
hosting environment value cannot silently select Render. Configure only public
`VITE_GOOGLE_CLIENT_ID` / `VITE_APPLE_CLIENT_ID` values when needed.
The routing rules still need to be applied to the Amplify app.

Do not disable Vercel or Render during migration. Existing links and older APKs
still use those services until updated clients and the custom domain are tested.

## Public website chat demo

The landing-page widget uses `POST /api/munshi/demo` and
`POST /api/munshi/demo/state`. Deploy the updated backend alongside the website;
the existing `/api/munshi/ask` signup assistant is unchanged. Production uses
`VITE_API_BASE_URL`, or an optional public `VITE_DEMO_API_BASE_URL` override.
AI provider credentials stay in the backend environment.

Locally, run the backend on port 4000 and the frontend on port 5173. Vite proxies
`/api`, `/health`, `/socket.io`, and the `/website-api` demo alias to the local
backend. Development always uses the same-origin `/api`, even when `.env`
contains the public production API URL. The backend needs its existing MongoDB and Groq
configuration. The widget uses only sample shop records, never a real tenant's
accounts, and cannot create bills or change stock.

Each anonymous demo session gets ten successful user messages. MongoDB stores
the counter and conversation in `LandingDemoSession`, with a 30-day expiry.
The browser remembers its random session identifier. Refreshes and concurrent
tabs retain the quota; failed replies and duplicate retries do not spend an
extra message. Message ten shows the final reply and a Start Free Trial link.

Quota checks: from `backend`, run
`node --require tsx/cjs --test tests/landing-demo.test.cjs`.

References:
- https://docs.aws.amazon.com/amplify/hosting/userguide/manual-deploys.html
- https://docs.aws.amazon.com/amplify/hosting/userguide/redirect-rewrite-examples.html
