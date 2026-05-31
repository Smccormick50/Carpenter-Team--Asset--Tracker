# Green Team Asset Tracker — Complete Setup

Total time: ~20 minutes the first time. After that, it just works.

You'll need:
- A Google account (the one that should "own" the data)
- The 3 files included with this guide: `Code.gs`, `index.html`, `green_team_inventory.csv`

---

## Step 1 — Create the Google Sheet (2 min)

1. Open https://sheets.google.com → click **Blank** to make a new sheet.
2. Rename it to **"Green Team Assets"** (click "Untitled spreadsheet" at the top).
3. Import your inventory:
   - Click **File → Import**
   - Choose the **Upload** tab → drop in `green_team_inventory.csv`
   - **Import location:** Replace current sheet
   - **Separator type:** Comma
   - Click **Import data**
4. You should now see all 46 tools with headers in row 1.
5. **Copy the Sheet ID** from the URL bar. It's the long string between `/d/` and `/edit`:
   ```
   https://docs.google.com/spreadsheets/d/THIS_PART_IS_THE_ID/edit
   ```
6. Paste it somewhere temporary (Notes app, sticky note, whatever).

---

## Step 2 — Create the Drive folder for photos (1 min)

1. Open https://drive.google.com
2. Click **+ New → Folder** → name it **"Green Team Asset Photos"**
3. Double-click the folder to open it.
4. **Copy the Folder ID** from the URL:
   ```
   https://drive.google.com/drive/folders/THIS_PART_IS_THE_ID
   ```
5. Save it next to the Sheet ID.

---

## Step 3 — Set up the Apps Script backend (8 min)

This is the program that does all the reading/writing to your Sheet and Drive.

### 3a. Create the project
1. Open https://script.google.com → click **New project**
2. Top-left: rename "Untitled project" to **"Asset Tracker Backend"**
3. You'll see a code editor with some default code. **Select all and delete it.**
4. Open the included **`Code.gs`** file on your computer → copy everything → paste into the empty Apps Script editor.

### 3b. Fill in your IDs
At the top of the script, you'll see:
```javascript
const SHEET_ID  = 'PASTE_YOUR_SHEET_ID_HERE';
const FOLDER_ID = 'PASTE_YOUR_FOLDER_ID_HERE';
```
Replace each `PASTE_...` with the IDs you saved in Steps 1 and 2. Keep the single quotes around them.

**Optional but recommended:** Set a password by changing this line:
```javascript
const APP_PASSWORD = '';
```
to something like:
```javascript
const APP_PASSWORD = 'greenteam2025';
```
This makes the app ask for a password before anyone can use it. Pick something memorable but not obvious.

### 3c. Save the project
Press **Ctrl+S** (Windows) or **Cmd+S** (Mac). Or click the floppy-disk icon.

### 3d. Deploy as a web app
1. Top-right: click **Deploy → New deployment**
2. Click the gear icon ⚙ next to "Select type" → choose **Web app**
3. Fill in:
   - **Description:** `v1` (or anything)
   - **Execute as:** **Me** (your email shown here)
   - **Who has access:** **Anyone** (the password protects it)
4. Click **Deploy**.

### 3e. First-time authorization
You'll see a permissions popup. This is normal.
1. Click **Authorize access**
2. Pick the same Google account that owns the Sheet/Folder
3. You'll see **"Google hasn't verified this app"** — this is normal because you haven't paid Google to verify your personal script. It's safe.
4. Click **Advanced** (small link at bottom) → **Go to Asset Tracker Backend (unsafe)**
5. Review the permissions → click **Allow**

### 3f. Copy your Web App URL
After it deploys, you'll see a **Web app URL** ending in `/exec`. Copy it. This is the URL the app will talk to.

It looks like: `https://script.google.com/macros/s/AKfycbz.../exec`

Save it with your other IDs.

---

## Step 4 — Host the HTML (2 min)

The app file (`index.html`) needs a real web address. You can't just double-click it — browsers block sign-in from local files.

**Easiest option — Netlify Drop** (no account, no signup):

1. Open https://app.netlify.com/drop
2. Drag your `index.html` file from your computer onto the page.
3. Wait ~5 seconds. You'll get a URL like `https://random-name-abc123.netlify.app`
4. **Save this URL.** This is what you and your team will open in browsers.
5. Optionally click "Claim your site" (free, lets you rename it to something cleaner like `greenteam.netlify.app`).

**Other free options if you prefer:** GitHub Pages, Cloudflare Pages, your own server.

---

## Step 5 — First run (1 min)

1. Open your Netlify URL (from Step 4) in your browser.
2. You'll see the setup screen with the McCoy's logo.
3. Fill in:
   - **Your Name:** Whatever you go by (e.g. "Mike")
   - **Apps Script Web App URL:** Paste your `/exec` URL from Step 3f
4. Click **Test Connection** — should show a green "Connected · v1.2" message.
5. If you set a password in Step 3b, a password field appears. Fill it in.
6. Click **Connect**.
7. Your 46 tools should load. You're done.

---

## Step 6 — Install on your phone

**iPhone (Safari):**
1. Open your Netlify URL in Safari
2. Tap the Share button (square with up-arrow)
3. Scroll down → **Add to Home Screen**
4. Tap **Add**

**Android (Chrome):**
1. Open your Netlify URL in Chrome
2. Tap the ⋮ menu → **Install app** or **Add to Home Screen**

The app now opens fullscreen like a native app. Tapping **+** lets you take a photo right from your camera.

---

## Step 7 — Adding teammates later

Send each teammate:
1. The Netlify URL
2. The password (if you set one)

On their phone or computer, they:
1. Open the URL
2. Enter their name
3. Paste the same Apps Script URL
4. Enter the password
5. They're in

Everyone sees the same data because everyone talks to the same Apps Script → same Sheet.

Edits are tracked by name, so you'll see "Mike added 7300120" or "Sarah retired 7300055" in the History view.

---

## Daily Use Cheat Sheet

**Add a tool**
- Tap the yellow **+** button → fill in fields → take photo → Save

**Edit a tool**
- Tap the card → Edit → make changes → Save

**Retire / Mark lost**
- Tap the card → Edit → change Status dropdown → Save

**Find a specific tool**
- Use the search bar (asset ID, brand, model, or description)

**View only retired or lost items**
- Use the "Show" dropdown at the top → pick Retired, Lost, or All

**See who changed what**
- Tap the ⋮ menu → View Edit History

**Refresh data**
- Tap the circular arrow icon in the top bar

---

## Updating the App Later

**If you change `Code.gs`** (e.g. add features):
1. Paste the new code in the Apps Script editor → Save
2. **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**
3. The URL stays the same. Your team doesn't need to do anything.

**Gotcha:** Skipping "New version" means your changes won't go live, even though it shows as deployed.

**If you change `index.html`:**
1. Drop the new file onto your Netlify URL again (or `https://app.netlify.com/drop`)
2. Your team reloads the page next time they open it.

---

## Troubleshooting

**"Could not reach URL" on Test Connection**
- Double-check the URL ends in `/exec` (not `/dev`)
- Make sure the deployment is set to **Anyone** (not "Anyone with Google account")
- Try opening the `/exec` URL directly in a browser — you should see something like `{"ok":true,"hasPassword":true,"version":"1.2"}`

**"Authorization required" error**
- Go back to Step 3d-3e and re-authorize the deployment
- Make sure you signed in with the same account that owns the Sheet

**Photos uploaded but don't show in the app**
- Open the photo in Google Drive. Right-click → Share → Make sure it's "Anyone with the link can view"
- If you're using a Google Workspace (company) account and admin blocks link-sharing, you may need to use a personal Gmail account instead.

**Photos take forever to save**
- The app compresses photos to max 1600px before upload, but Apps Script is slow on the upload itself. Expect 3-5 seconds per photo on cellular, faster on WiFi.

**"Asset ID already exists" when you didn't add a duplicate**
- IDs are exact-match. `7300010` and `07300010` are different. Check the format.

**Want to wipe everything and start over**
- In the app menu: **Reset Setup** (clears the saved URL on your device, doesn't touch your data)
- To wipe data: delete rows in the Google Sheet directly, empty the Drive photos folder

**Forgot the password / want to change it**
- Edit `Code.gs` → change the `APP_PASSWORD` value → save → Deploy → Manage deployments → New version
- Tell the team the new password

---

## What's where

| File | Purpose | Lives at |
|---|---|---|
| `Code.gs` | The backend (reads/writes Sheet & Drive) | https://script.google.com |
| `index.html` | The app interface | Your Netlify URL |
| The Google Sheet | All your asset data | https://sheets.google.com |
| Drive folder | All photo files | https://drive.google.com |
| ChangeLog tab | Auto-created audit trail | Inside the same Google Sheet |

If you ever lose track, you own all of it under your Google account. Nothing is locked into a third-party service.
