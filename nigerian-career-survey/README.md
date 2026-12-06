# Nigerian Career Survey

A static HTML, CSS and JavaScript survey website backed directly by your existing Supabase project. It is designed for deployment on Vercel and does not require npm, a build step, or a custom backend.

## Project structure

```text
nigerian-career-survey/
├── index.html                 # Public registration page (root)
├── admin/
│   ├── login.html             # Admin sign-in
│   └── index.html             # Protected admin dashboard
├── css/
│   └── styles.css             # All styling is kept outside HTML
├── js/
│   ├── config.js              # Supabase project URL and anon key
│   ├── registration.js        # Registration form logic
│   ├── admin-login.js         # Admin authentication
│   └── admin-dashboard.js     # Records, search and PDF export
├── sql/
│   └── setup.sql              # Tables, constraints and RLS policies
└── README.md
```

## 1. Set up the existing Supabase project

1. Open the Supabase project you want to use.
2. Open **SQL Editor**.
3. Open `sql/setup.sql`, copy its complete contents, and run it in the SQL Editor.
4. Confirm that both tables exist under **Table Editor**:
   - `nigerian_career_registration`
   - `nigerian_career_registration_admin`

The SQL enables Row Level Security (RLS). Anonymous visitors can insert survey responses but cannot read the submissions. Only signed-in users whose Auth UID is in the admin table can read submissions.

## 2. Configure the website

Open `js/config.js` and replace the placeholders:

```js
window.SUPABASE_CONFIG = {
  url: 'https://YOUR-PROJECT-REF.supabase.co',
  anonKey: 'YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY'
};
```

Use the Project URL and the anon/public key (or the new publishable key if your project uses it) from **Supabase Dashboard → Project Settings → API**.

**Never put your `service_role` or secret key in this file.** Browser JavaScript is visible to visitors. The anon/public key is intended for browser use when RLS is correctly configured.

## 3. Create an administrator

Admin accounts are created through Supabase Auth, not through a public registration page.

1. In Supabase Dashboard, open **Authentication → Users**.
2. Choose **Add user** / **Create new user**.
3. Enter the administrator's email and a strong password. Confirm the user if your project requires email confirmation.
4. Copy the new user's UUID from the Auth Users list.
5. Open **SQL Editor** and run this statement, replacing the UUID with the actual Auth user UUID:

```sql
insert into public.nigerian_career_registration_admin (user_id)
values ('PASTE-AUTH-USER-UUID-HERE');
```

Only users with a matching row in `nigerian_career_registration_admin` are authorised to access the dashboard data. Creating an Auth user alone does not grant admin access.

## 4. Run locally

You do not need npm. Open the project folder in a code editor and use a simple static server or your editor's Live Server extension. You can also deploy to Vercel and test the live site. Some browsers restrict JavaScript modules or network requests when opening files directly with a `file://` URL, so a local static server is recommended.

## 5. Deploy to Vercel

1. Push this folder to a GitHub repository, or import the folder into Vercel.
2. In Vercel, choose **Other** / static site if asked for a framework.
3. Leave the build command empty.
4. Leave the output directory as the project root (`.`).
5. Deploy.

The public form will be at the root URL. Admin sign-in will be at `/admin/login.html`, and the dashboard will be at `/admin/` (or `/admin/index.html`).

## Included behaviour

- One full-name field; gender choices are Male and Female.
- Social media handle is the only optional form field.
- Current monthly salary appears and becomes required only when Employment status is Employed.
- For Unemployed submissions, salary is stored as SQL `NULL`.
- Admin sign-in uses Supabase Auth email/password.
- Admin access is checked against the admin table both after login and before loading dashboard records.
- Dashboard includes total, employed and unemployed counts, search, refresh, a responsive records view and PDF export.
- PDF export uses a landscape A3 page with wrapped table cells, repeated table headings and page numbering.

## Important security notes

- The website uses the Supabase anon/public key in the browser. This is normal for a static Supabase app; RLS is what protects the data.
- Do not disable RLS on either table.
- Do not add a public `SELECT`, `UPDATE` or `DELETE` policy to the registrations table.
- Do not expose a service-role or secret key in frontend files or commit one to GitHub.
- The PDF is generated in the administrator's browser from the records they are authorised to read.
- The public form currently permits multiple submissions from the same email. If you need duplicate prevention, spam controls or CAPTCHA, those should be added deliberately with an appropriate secure design.
