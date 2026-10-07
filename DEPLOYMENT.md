# Deployment guide

## Public preview (GitHub Pages)

The repository automatically publishes a static preview from the `main` branch. The preview uses `static-demo.js` to keep fictional account progress in the visitor's browser. It does not send reflections or progress to a server and it does not provide durable cross-device accounts.

This mode is appropriate for demonstrations, curriculum review and interface testing.

## Full local server

Run `python server.py` and open `http://127.0.0.1:8799`. This mode uses `data/growth.sqlite3` for student/parent links, sessions, completed lessons, activity records, optional buddy settings and companion choices.

The database directory is excluded from Git. Keep backups separately and never commit a live student database.

## School or public server

The current server intentionally binds to localhost and is not production-ready. A real deployment should be treated as a separate implementation phase. At minimum:

1. place the app behind HTTPS and a production web server;
2. use a persistent managed database rather than an ephemeral filesystem;
3. set secure, HttpOnly cookies and review CSRF, rate-limiting and session expiry;
4. provide administrator-controlled account creation, recovery and deactivation;
5. define backups, data retention, deletion and breach-response procedures;
6. complete school review of consent, parent access and safeguarding;
7. run accessibility, load, security and privacy testing;
8. remove or replace fictional demonstration accounts.

Free application hosts commonly use ephemeral filesystems, so a local SQLite database may disappear after a restart. Do not present such a deployment as permanent student storage.

## GitHub Pages workflow

`.github/workflows/pages.yml` builds a Pages artifact containing only the browser assets and lesson catalogues. Python source, tests and local data are not part of the Pages artifact. Every push to `main` updates the preview automatically.
