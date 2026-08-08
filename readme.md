# The Drafts Refined — Grade 12 Literary Portfolio

A dynamic literary portfolio for **The Drafts Refined**.  
Publish, edit and delete poems, essays and stories, close readings and reflections from a private dashboard.  
Readers can register, bookmark, download pieces, and leave comments that appear in real time.

Original Substack: https://substack.com/@draftsrefined  
Site email: thedraftsrefined@gmail.com

Hosted as a static site on Netlify + backend powered by **Supabase** (free tier).

---

## Portfolio Framing

This site is shaped as a **Grade 12 literary portfolio** (Edexcel Pearson), prepared with a view toward a BA in English Literature:

| Section | Purpose |
|---------|---------|
| **About** | Current stage, focus areas, approach to literature, how to read the work |
| **Poems** | Lyric creative writing |
| **Essays & Stories** | Personal essays, true narratives, and fiction |
| **Close Readings** | Critical notes and textual analysis (between academic response and reading journal) |
| **Reflections** | Shorter open pieces that have not yet settled into finished form |
| **Contact** | Academic / editorial enquiries + public comment wall |

The home page presents **Selected Works**, **Most Read**, and **Reader Favourites** drawn live from the database.

---

## Features

| Feature | Details |
|---------|---------|
| Home | Selected Works · Most Read · Reader Favourites (live from database) |
| Sections | Poems, Close Readings, Reflections, Essays & Stories |
| Contact | Email + Netlify form + real-time public comment wall |
| User accounts | Register / Login (Supabase Auth) |
| Reader tools | Bookmark, Download as .txt, Mark as Read |
| Creator Dashboard | Publish, Edit, Delete any piece + live stats |
| Theme | Light / Dark mode |

---

## One-time Setup (≈ 10–15 minutes)

### 1. Create a free Supabase project
1. Go to https://supabase.com → Start your project  
2. Create a new project (choose a region close to you)  
3. Wait until the project is ready

### 2. Run the database schema
1. In the Supabase dashboard open **SQL Editor**  
2. Copy the entire contents of `schema.sql`  
3. Paste and click **Run**

### 3. Get your API keys
1. Go to **Project Settings → API**  
2. Copy:
   - Project URL  
   - `anon` `public` key  

### 4. Paste the keys into the site
Open `js/config.js` and replace the two placeholders:

```js
const SUPABASE_URL = "https://xxxxxxxx.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";
const CREATOR_EMAIL = "thedraftsrefined@gmail.com";
```

### 5. Create the Creator account
1. Open the site → **Login** → **Register**  
2. Use these exact credentials:

```
Email:    thedraftsrefined@gmail.com
Password: DraftSiya6656
```

3. (Optional) In Supabase → Authentication → Users, confirm the user if email confirmation is required.  
   For easier testing you can disable “Confirm email” under Authentication → Providers → Email.

4. Log in → you will be taken to the **Dashboard**.

### 6. Load your existing Substack posts (optional but recommended)
1. In the Supabase SQL Editor, paste and run the entire contents of `seed-content.sql`  
2. This inserts the three pieces already published on Substack:
   - **What Had Become Of Me...?** (poem)
   - **Life and Death** (poem)
   - **Summary of The Book of Five Rings** (close reading)

You can also publish new pieces directly from the Dashboard at any time.

### 7. Deploy to Netlify
- Drag the whole `the-drafts-refined` folder onto https://app.netlify.com  
- Or connect a GitHub repo  
- The contact form works automatically via Netlify Forms  

No build command is needed.

---

## Local Preview

```bash
# From inside the project folder
npx serve .
# then open http://localhost:3000
```

Without the Supabase keys in `config.js` the site will load but show empty content and refuse logins.

---

## How Real-time Comments Work

- Comments are stored in the `comments` table  
- The contact page subscribes to Supabase Realtime  
- When any logged-in user posts a thought, every open browser receives it instantly and prepends it to the list — no page refresh required  

---

## File Structure

```
the-drafts-refined/
├── index.html
├── css/styles.css
├── js/
│   ├── config.js            ← PUT YOUR SUPABASE KEYS HERE
│   ├── supabase-client.js
│   ├── data.js              ← posts CRUD
│   ├── auth.js              ← auth + bookmarks + realtime comments
│   └── app.js               ← UI logic
├── pages/
│   ├── about.html           ← portfolio framing (Grade 12 → aspiring BA)
│   ├── poems.html
│   ├── notes.html           ← Close Readings
│   ├── thoughts.html        ← Reflections
│   ├── stories.html         ← Essays & Stories
│   ├── contact.html
│   ├── login.html
│   ├── dashboard.html
│   ├── post.html
│   └── profile.html
├── schema.sql
├── seed-content.sql
└── README.md
```

---

## Security Notes

- The `anon` key is safe to put in frontend code (Row Level Security protects the data)  
- Only users whose `profiles.role = 'creator'` can insert/update/delete posts  
- The creator role is automatically assigned when the email matches `thedraftsrefined@gmail.com` at signup time  
- Never commit real passwords to a public repository; the password above is only for your own use when creating the account  

Enjoy refining the drafts — now framed as a living Grade 12 literary portfolio.
