# Passkeys (Face ID / fingerprint / device PIN)

Students turn it on in **Settings → Sign-in and security**; the teacher uses the **Passkey** button on the dashboard.
The sign-in page then offers a button named for the device (Face ID, Touch ID, fingerprint or face, Windows Hello, or passkey). Passwords keep working.

## Deploy

1. Cloudflare → Workers & Pages → `vertex-worker` → Settings → Variables and Secrets → Add.
   Type **Secret**, name `PASSKEY_SECRET`, value: 40+ random characters. Deploy.
   Do not change it later: every existing passkey would stop working.
2. Confirm `TEACHER_UID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` are there as **Secrets**
   (a deploy from Git removes plain-text variables that are not in `wrangler.jsonc`).
3. `wrangler.jsonc` holds `PASSKEY_ORIGINS`: each full site address, comma separated, no trailing slash.
   It is set to `https://vertex-tutorial.vercel.app` and `https://cbt.cognita.com.ng`.
4. Push to GitHub. Workers Builds (Settings → Builds) or `npx wrangler deploy` publishes the Worker.

No npm install, database migration or Firestore index is needed.

## Firestore rules

`passkeys` and `passkeyChallenges` are used only by the Worker. Add:

```
match /passkeys/{id}          { allow read, write: if false; }
match /passkeyChallenges/{id} { allow read, write: if false; }
```

Rules are OR-ed: a catch-all `match /{document=**}` that allows access would still apply, so check for one.

## Google Cloud IAM

The `FIREBASE_CLIENT_EMAIL` service account must be able to read Auth users
(role **Firebase Authentication Admin**; the default `firebase-adminsdk-…` account already can).

## Behaviour worth knowing

- Tapping the button for an account with no passkey on this website shows setup steps (no device prompt), then offers setup right after the password sign-in.
- `login/start` therefore returns `enrolled`. Trade-off: someone who types an email can learn whether it has a passkey. It is rate limited, and unknown accounts answer the same as accounts without one.
- Adding or removing a passkey needs a sign-in from the last 5 minutes (the app asks for the password).
- A password reset or change switches off that account's passkeys; set them up again.
- Disabled, deleted, pending and removed accounts cannot sign in with a passkey.
- A passkey works only on the domain where it was set up. A student who uses both addresses sets it up once on each.
- Vercel preview addresses cannot use passkeys.
- `worker-webauthn-lib.js` is `@simplewebauthn/server` bundled. To update:
  `npm i @simplewebauthn/server esbuild`, re-export the four functions imported by `worker-passkeys.js`
  from an entry file, then `npx esbuild entry.js --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=worker-webauthn-lib.js`.
