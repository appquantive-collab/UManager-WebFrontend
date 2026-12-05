# Public Google sign-in

The website obtains its OAuth Web client ID from
`https://api.voicemunshi.com/api/auth/config`. The backend verifies Google ID
tokens against that same audience; do not disable audience or signature checks.

## Google Cloud configuration

In the Google Cloud project that owns that client, open **Google Auth Platform
→ Clients → Web application → Authorized JavaScript origins** and add:

```text
https://voicemunshi.com
```

Origins contain a scheme and hostname, not `/login` or another path. If another
host actually serves sign-in without redirecting to the main domain, authorize
that exact origin too. Production and local development should use separate
OAuth clients; a development client needs `http://localhost` and the actual
port, such as `http://localhost:5173`.

For public users, select an **External** audience. Use the production publishing
status when launching publicly. This integration requests only basic Google
identity. Google documents an exception to testing-user restrictions for
Sign in with Google and basic `openid`, email, and profile scopes; do not assume
every authorization error is caused by testing mode.

An actual browser check on the live domain reported:

```text
[GSI_LOGGER]: The given origin is not allowed for the given client ID.
GET https://accounts.google.com/gsi/button → 403
```

That error requires changing the OAuth client in Google Cloud. CORS changes,
adding test users, and editing the application's token checks do not authorize
an origin. After saving, reload the website and confirm that the Google button
loads without this error, then test a real Google account.

## Application behavior

Existing users enter the AI page, or their requested protected page. A new
Google user continues directly to business name and mobile number without a
second Google sign-in, including on a device previously used by another user.
The short-lived signup proof is handed between routes in memory and consumed
on arrival. It is not written to URLs, browser history, or persistent storage.
The backend validates it again when business setup is submitted.

The browser checks use synthetic Google responses and account data, covering
new users on fresh and returning devices, existing-user Google sign-in, and the
existing SMS and email flows. These checks do not authenticate a real Google
account or establish that the Google Cloud configuration has been changed.

References: [Google Identity setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid),
[Google app audiences](https://support.google.com/cloud/answer/15549945?hl=en).
