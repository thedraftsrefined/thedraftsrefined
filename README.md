# The Drafts Refined — Literary Portfolio

A dynamic literary portfolio for **The Drafts Refined**.  
Publish, edit and delete poems, essays and stories, close readings and reflections from a private dashboard.  
Readers can register, bookmark, download pieces, and leave comments that appear in real time.

Original Substack: https://substack.com/@draftsrefined  

Hosted as a static site on Netlify + backend powered by **Supabase** (free tier).

---

## Portfolio Framing

A literary portfolio by **Tesorin**.

| Section | Purpose |
|---------|---------|
| **About** | Focus areas, approach to literature, how to read the work |
| **Poems** | Lyric creative writing |
| **Essays & Stories** | Personal essays, true narratives, and fiction |
| **Close Readings** | Critical notes and textual analysis (between academic response and reading journal) |
| **Reflections** | Shorter open pieces that have not yet settled into finished form |
| **Contact** | Editorial enquiries + public comment wall |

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

## Repository note

This repository is **public for viewing only**.  
It is not an invitation to collaborate, fork for contribution, or share credentials.  
Source is visible so the structure of the portfolio can be studied; publishing and admin access remain private to the site owner.

Do **not** commit real passwords, service-role keys, or personal login details to this repository.

---

## One-time Setup (owner only)

Setup steps below are for the site owner reconstituting the project. Visitors do not need them.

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
Open `js/config.js` and set:

```js
const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
const SUPABASE_ANON_KEY = "your-anon-key";
const CREATOR_EMAIL = "your-creator-email@example.com";
```

Never commit real keys or passwords. Prefer environment variables or a private local override if you keep a public mirror of the repo.

### 5. Create the Creator account
1. Open the site → **Login** → **Register**  
2. Register with the **same email** you set as `CREATOR_EMAIL` in `config.js`  
3. Choose a strong password and store it somewhere private (password manager) — **not** in this repository  
4. (Optional) In Supabase → Authentication → Users, confirm the user if email confirmation is required.  
   For local testing you can disable “Confirm email” under Authentication → Providers → Email.  
5. In Supabase SQL Editor, ensure the profile is marked as creator:

```sql
update public.profiles
set is_creator = true
where email = 'your-creator-email@example.com';
```

6. Log in → you should reach the **Dashboard**.

### 6. Load seed content (optional)
1. In the Supabase SQL Editor, paste and run the entire contents of `seed-content.sql`  
2. This inserts the archive pieces (poems, essay, close reading, reflections)

You can also publish new pieces from the Dashboard at any time.

### 7. Deploy to Netlify
- Connect this GitHub repo, or drag the project folder onto https://app.netlify.com  
- No build command is required  
- Contact form works via Netlify Forms when enabled

---

## Local Preview

```bash
# From inside the project folder
npx serve .
# then open http://localhost:3000
```

Without valid Supabase keys in `config.js` the site will load but show empty content and refuse logins.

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
│   ├── config.js            ← Supabase URL + anon key + creator email (no passwords)
│   ├── supabase-client.js
│   ├── data.js              ← posts CRUD
│   ├── auth.js              ← auth + bookmarks + realtime comments
│   └── app.js               ← UI logic
├── pages/
│   ├── about.html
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
- Only profiles with `is_creator = true` can insert, update, or delete posts  
- Creator access is tied to the email set in `CREATOR_EMAIL` and the matching profile flag — never document the account password in the repo  
- Do not commit service-role keys, database passwords, or login credentials  
- This public repository is for reading the source, not for shared admin access  

Enjoy refining the drafts — a living literary portfolio by Tesorin.
