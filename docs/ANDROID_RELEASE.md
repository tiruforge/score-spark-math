# Android release pipeline (GitHub Actions → Google Play draft)

This repo can build the Play Store bundle for you. No PWABuilder website visit,
no Android Studio. The workflow lives at `.github/workflows/android-release.yml`.

## What it does

1. Waits until your Netlify deploy is serving the latest `manifest.json`.
2. Generates `twa-manifest.json` from your own web manifest (`scripts/generate-twa-manifest.mjs`).
3. Runs **Bubblewrap** — the exact engine PWABuilder uses — to regenerate the Android project.
4. Runs `scripts/android-play-warnings.mjs` to clear the Play Console warnings
   (edge-to-edge, deprecated status/nav bar APIs, orientation lock, R8 + resource shrinking).
5. Builds and signs the AAB with your existing upload key.
6. Uploads it to Google Play as a **draft** on the chosen track. Nothing goes live automatically.
7. Also attaches the `.aab` as a workflow artifact so you can download it manually.

## One-time setup

### 1. Repo secrets
GitHub → your repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | What to put in it |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Your existing upload keystore, base64-encoded. Run `base64 -w0 android.keystore` (macOS: `base64 -i android.keystore`) and paste the output. |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_PASSWORD` | Key password (often the same) |
| `ANDROID_KEY_ALIAS` | Key alias (PWABuilder's default is `my-key-alias`) |
| `PLAY_SERVICE_ACCOUNT_JSON` | Contents of the Google Play service-account JSON (see below) |

> Use the **same keystore** you signed release 6 with. A different key means Play rejects the upload.
> If you used PWABuilder's generated key, it's inside the `signing.keystore` file in the zip it gave you.

### 2. Repo variable (optional)
**Settings → Secrets and variables → Actions → Variables** → `VERSION_CODE_OFFSET`.
Set it high enough that `offset + commit count` is above your last uploaded
version code (release 6). `100` is the default and is usually fine.

### 3. Google Play service account
1. Play Console → **Setup → API access → Create new service account** (opens Google Cloud).
2. In Google Cloud: create a service account, then **Keys → Add key → JSON**. Download it.
3. Back in Play Console → **Users and permissions** → invite that service-account email →
   grant **Release apps to testing tracks** (and *Release to production* if you want that track).
4. Paste the whole JSON file contents into the `PLAY_SERVICE_ACCOUNT_JSON` secret.

## Running it

GitHub → **Actions → Android Release (TWA → Play draft) → Run workflow**:
- **version_name**: e.g. `1.0.0.6`
- **track**: `internal` (recommended first), `alpha`, `beta`, or `production`

Or push a tag: `git tag v1.0.0.6 && git push --tags`.

When it finishes, go to Play Console → **Releases** → your track → the draft is
waiting there for review and rollout.

## Troubleshooting

| Error | Fix |
| --- | --- |
| `Version code N has already been used` | Raise `VERSION_CODE_OFFSET`. |
| `Your Android App Bundle is signed with the wrong key` | The keystore secret isn't the original upload key. |
| `The caller does not have permission` | Service account not invited in Play Console, or missing release permission. |
| Manifest fetch step times out | Netlify hasn't finished deploying — re-run the workflow. |
| Digital Asset Links / URL bar visible in app | `public/.well-known/assetlinks.json` must contain the SHA-256 fingerprint of the **Play app signing key** (Play Console → Setup → App integrity). |
