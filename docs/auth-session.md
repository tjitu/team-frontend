# Team login session recovery

A cached Supabase session is insufficient to resume the workspace. Login validates the user with Supabase Auth and checks the current token against `/team/me` before navigating. Explicit sign-in uses the same check and clears stale API caches before entering the workspace.

Invalid Auth sessions are cleared locally; other device sessions are not signed out. Temporary Auth/Team failures keep existing sessions and show an error. Membership rejection stays on login with an access message. Expired-session redirects include `reason=session-expired`; login displays the notice and waits for explicit sign-in instead of immediately navigating back to a route that rejected the session. First-time anonymous visits receive the normal login screen.

Next proxy responses preserve all Supabase cookie changes, including token rotation and removal of expired cookie chunks, on redirects and authorization errors. Missing API authentication returns JSON 401. Temporary membership-service failures return 503 instead of creating login redirects. Backend authorization and the existing affiliate agreement gate remain authoritative.

`npm run test:auth` covers 11 cases: cookie preservation, ordinary anonymous login, API authorization, membership rejection, transient outages, owner/admin access, affiliate agreement routing, invalid local sessions, token validation and visible login notices. An isolated Chromium harness also exercises the real LoginForm with rejected membership, invalid cached sessions and explicit expired/access-denied redirects, verifying that the URL remains stable. That harness substitutes identity and backend responses and does not use shared accounts.
