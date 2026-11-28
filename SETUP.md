# The Drafts Refined – Fresh Setup Guide

Follow these steps **in order**. Do not skip any.

---

## STEP 1 – Create a new Supabase project

1. Go to https://supabase.com and sign in
2. Click **New Project**
3. Choose a name (e.g. “the-drafts-refined”)
4. Set a strong database password (save it somewhere)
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
2. Click the tab **“Legacy anon, service_role API keys”**
3. Copy:
   - **Project URL**
   - **anon public** key (starts with `eyJ...`)
4. Open `js/config.js` in Sublime
5. Replace the two placeholders:

```js
const SUPABASE_URL = "https://YOUR-PROJECT-ID.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";
```

6. Save the file (Ctrl+S)

---

## STEP 4 – Turn off email confirmation (important for testing)

1. Supabase → **Authentication** → **Providers** → **Email**
2. Turn **OFF** “Confirm email”
3. Click Save

---

## STEP 5 – Start the website locally

Open a terminal in the `the-drafts-refined` folder and run:

```bash
npx serve .
```

Then open the address it shows (usually http://localhost:3000)

**Do NOT** just double-click index.html – that will break login.

---

## STEP 6 – Create the Creator account

1. On the website click **Login** → **Register**
2. Fill in:

| Field         | Value                        |
|---------------|------------------------------|
| Display Name  | The Drafts (or any name)     |
| Email         | thedraftsrefined@gmail.com   |
| Password      | DraftSiya6656                |

3. Click **Create Account**
4. Log in with the same email and password
5. You should land on the **Dashboard**

---

## STEP 7 – Load your existing posts

1. Go back to Supabase → **SQL Editor** → **New query**
2. Open `seed-content.sql`
3. Copy everything and paste it
4. Click **Run**
5. Refresh your website – the poems and book note will appear

---

## STEP 8 – Deploy to Netlify (when ready)

1. Go to https://app.netlify.com
2. Drag the whole `the-drafts-refined` folder onto the page
3. Your site will be live in seconds

---

### Creator login (after setup)

```
Email:    thedraftsrefined@gmail.com
Password: DraftSiya6656
```

### Need help?
If any step shows a red error, copy the exact message and send it.
