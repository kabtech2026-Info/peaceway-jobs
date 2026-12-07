# Job Connect – Cloudflare edition (Peaceway Limited)

Everything from the earlier versions is included: job ads, seeker & employer forms, voice notes, the application form/CV builder, the recruiter dashboard and job posting. **New:** the admin can change the site colours.

**How it fits together**
- **Website:** GitHub Pages, e.g. `https://kabtech2026-info.github.io/peaceway-jobs/`
- **Cloudflare Worker** (`worker/worker.js`): handles forms, logins, the dashboard and SMS.
- **Cloudflare D1** database: holds all records. The Worker creates the tables and sample jobs by itself.
- **Cloudflare R2** bucket `peaceway-jobs` (you already made it): holds private voice notes.

No keep-alive is needed: Cloudflare doesn't pause free Workers, D1 or R2. Your R2 card is already on the account, so nothing new is needed for billing.

## 1. Create the D1 database (2 min)
Cloudflare dashboard → **Storage & databases → D1 SQLite Database → Create** → name it `peaceway-jobs-db`. That's all; you don't need to run any SQL.

## 2. Create the Worker (5 min)
1. **Compute → Workers & Pages → Create → Start with Hello World** → name it `peaceway-jobs-api` → **Deploy**.
2. Click **Edit code**, delete everything, paste the whole of `worker/worker.js`, and click **Deploy**.
3. Go to the Worker's **Settings → Bindings → Add**:
   - **D1 database**: variable name `DB` → `peaceway-jobs-db`
   - **R2 bucket**: variable name `VOICE` → `peaceway-jobs`
4. **Settings → Variables and Secrets → Add**:

   | Name | Type | Value |
   |---|---|---|
   | `SESSION_SECRET` | **Secret** | any long random text (30+ characters), e.g. from a password generator |
   | `ADMIN_SETUP_KEY` | **Secret** | a one-time password for your first login |
   | `COMPANY` | Text | `Peaceway Limited` |
   | `SITE_URL` | Text | `https://kabtech2026-info.github.io/peaceway-jobs` |
   | `CONTACT` | Text | your phone, e.g. `024 000 0000` |

5. Copy the Worker's address (`https://peaceway-jobs-api.<your-name>.workers.dev`) and open it. You should see `"Job Connect API is running."`

## 3. Connect the website
1. In `config.js`, set `API_URL` to the Worker address. Also check `COMPANY`, `CONTACT`, `ADDRESS` and `WHATSAPP_NUMBER`.
2. Create the GitHub repo **`peaceway-jobs`** (public), upload everything, and turn on **Settings → Pages → main / root**.
   If you use another repo or account name, search and replace `kabtech2026-info.github.io/peaceway-jobs` in the files.

## 4. First login & team
1. Open `…/peaceway-jobs/admin.html`. Enter **your email** and the **ADMIN_SETUP_KEY** as the password. This makes you the first admin.
2. The dashboard opens on **⚙️ Settings**. Set your own password under **🔑 My password**.
3. To add staff, use **👥 Team → Add admin** (email + password), and give them the password privately. Remove staff the same way; their access stops immediately.
   8 wrong passwords within 15 minutes locks login for 15 minutes.

## 5. Site colours (new)
Go to **Dashboard → ⚙️ Settings → 🎨 Site colours**:
- Choose a **quick choice** (Forest green, Royal blue, Maroon, Ghana…), or pick any **main colour** and **highlight colour**.
- The **preview** shows the header, buttons and tags. If a main colour is too light for white writing, you'll see a warning; the site switches to dark writing automatically.
- Click **Save colours**. The dashboard changes at once, and every page of the website uses the new colours on the visitor's next page load.
- **Back to default** returns to the original green and gold.
Note: the drawings and the WhatsApp preview pictures keep their own colours.

## 5b. About us, logo & pictures
Go to **Dashboard → ⚙️ Settings → 🏢 About the company**:
- **Heading, What the company does, Services**: type Peaceway's real description and services (one per line), then click **Save About us**. This appears in the **About us** section of the home page.
- **Company logo / Main picture / About us picture**: click **Upload** (or **Replace**) and choose a photo from your phone or computer. Pictures are shrunk automatically and stored in your R2 bucket under `site/`. **Remove** brings back the default drawing.

## 5c. Deleting
- **Job seekers / Employers / Applications:** open the record → **🗑️ Delete this …** at the bottom. On the Job seekers list you can tick several → **🗑️ Delete selected**.
- **Jobs:** on each job card → **🗑️ Delete** (or **Close** to just hide it).
Deleting is permanent. Voice notes and message history for that person are removed too.

## 6. Automatic SMS (optional – Arkesel)
Add `ARKESEL_API_KEY` (**Secret**) and `SMS_SENDER` (your registered sender ID, max 11 characters) in the Worker's Variables. Automatic acknowledgements and the dashboard SMS buttons then switch on by themselves. People who register **by voice** aren't sent an SMS; you call them back.
Email replies open your own email app with the message ready.

## 7. Everyday use
It's the same dashboard as before: Job seekers, Applications, Employers, Jobs (＋ Post a new job), Messages and Settings.
To look at the raw data: Cloudflare → D1 → `peaceway-jobs-db` → **Explore Data**. Voice notes are in R2 → `peaceway-jobs` → `voice/`.

## Free plan limits (plenty for this system)
- **Workers:** 100,000 requests a day.
- **D1:** 5 GB storage and 5 million row reads a day.
- **R2:** 10 GB storage a month, shared with your other buckets. A 3-minute voice note is about 0.7 MB.

## Privacy (Data Protection Act, 2012 – Act 843)
Only admins can read data, and voice notes are private in R2. Keep `SESSION_SECRET` secret; changing it logs everyone out. Delete old records after the retention period in `config.js`, and delete anyone's data on request.
