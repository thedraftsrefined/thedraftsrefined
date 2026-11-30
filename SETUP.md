# The Drafts Refined – Fresh Setup Guide (owner only)

Follow these steps **in order** when reconstituting the project as the site owner.  
This guide does **not** share login passwords. Choose and store credentials privately.

This repository is public for **viewing the source only**. It is not an invitation to collaborate or to use shared admin access.

---

## STEP 1 – Create a new Supabase project

1. Go to https://supabase.com and sign in  
2. Click **New Project**  
3. Choose a name (e.g. “the-drafts-refined”)  
4. Set a strong **database** password and save it in a password manager (not in this repo)  
5. Choose a region close to you  
6. Click **Create new project** and wait ~1–2 minutes  

---

## STEP 2 – Run the database schema

1. In the left sidebar click **SQL Editor**  
2. Click **New query**  
3. Open the file `schema.sql` from this folder  
4. Copy **everything** (Ctrl+A → Ctrl+C)  
5. Paste into the Supabase editor  
6. Click the green **Run** button  
7. You should see: **Success. No rows returned**  

---

## STEP 3 – Put your keys into the website

1. In Supabase go to **Project Settings** (gear icon) → **API**  
2. Copy:
   - **Project URL**
   - **anon public** key (starts with `eyJ...`)  
3. Open `js/config.js`  
4. Set:

```js
const SUPABASE_URL = "https://YOUR-PROJECT-ID.supabase.co";
const SUPABASE_ANON_KEY = "eyJ...";
const CREATOR_EMAIL = "your-creator-email@example.com";
```

5. Save the file  

Do not commit real keys or passwords to a public repository.

---

## STEP 4 – Turn off email confirmation (optional, local testing)

1. Supabase → **Authentication** → **Providers** → **Email**  
2. Turn **OFF** “Confirm email” if you want immediate login while testing  
3. Click Save  

---

## STEP 5 – Start the website locally

Open a terminal in the `the-drafts-refined` folder and run:

```bash
npx serve .
```

Then open the address it shows (usually http://localhost:3000).

**Do not** open `index.html` by double-clicking — login will not work that way.

---

## STEP 6 – Create the Creator account

1. On the website click **Login** → **Register**  
2. Register with:
   - The **same email** you set as `CREATOR_EMAIL` in `config.js`
   - A **strong password** you choose yourself (store it privately — never in this repo)
   - Any display name you prefer  
3. Click **Create Account**  
4. In Supabase **SQL Editor**, mark the profile as creator:

```sql
update public.profiles
set is_creator = true
where email = 'your-creator-email@example.com';
```

If the profile row does not exist yet:

```sql
insert into public.profiles (id, email, display_name, is_creator)
select id, email, coalesce(raw_user_meta_data->>'name', 'Tesorin'), true
from auth.users
where email = 'your-creator-email@example.com'
on conflict (id) do update set is_creator = true;
```

5. Log out and log back in — you should reach the **Dashboard**

---

## STEP 7 – Load your existing posts

1. Go to Supabase → **SQL Editor** → **New query**  
2. Open `seed-content.sql`  
3. Copy everything and paste it  
4. Click **Run**  
5. Refresh the website — poems, essay, close reading, and reflections should appear  

---

## STEP 8 – Deploy to Netlify (when ready)

1. Go to https://app.netlify.com  
2. Connect the GitHub repository, or drag the project folder onto the page  
3. No build command is required  

---

### Credentials

- **Never** store the creator password in README, SETUP, commits, or issues.  
- Use a password manager.  
- If a password was ever published in an older version of these docs, change it in Supabase → Authentication → Users and treat the old value as compromised.

### Need help?

If any step shows a red error, copy the exact message (without pasting secrets) and keep it for your own debugging notes.
