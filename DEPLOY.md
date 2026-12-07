# Deploying BK Motors on Linux shared hosting (cPanel)

## Live setup (bkmotors.net on BigRock) — automatic

- Push to `main` → GitHub Actions ("Build deploy bundle") builds website + ERP + admin and force-pushes the result to the `hosting-build` branch.
- The BigRock cPanel account runs `~/bkm-deploy.sh` from cron every 5 minutes. When `hosting-build` has a new commit it syncs it into `~/bkmotors.net/` and runs `api/database/migrate.php`.
- Never touched by deploys: `api/config.php` (DB details), `api/uploads/` (photos), the database data.
- Go live right away instead of waiting: cPanel → Terminal → `bash ~/bkm-deploy.sh force`
- Deploy log: `~/bkm-deploy.log`

The manual steps below are for a fresh server.

Everything runs on ordinary shared hosting: **PHP 8.0+ and MySQL / MariaDB**. No Node.js is needed on the server.

```
bkmotors.in            → public website        (public_html/)
bkmotors.in/api        → PHP API               (public_html/api/)
erp.bkmotors.in        → ERP web app           (subdomain folder, e.g. erp.bkmotors.in/)
```

## 1. Get the built files

On GitHub open **Actions → "Build deploy bundle" → latest run** and download:

- `bkmotors-upload-bundle` → contains `public_html/` and `erp/`

(If the domain is not `bkmotors.in`, first set a repository variable **API_URL**, e.g. `https://yourdomain.in/api`, in Settings → Secrets and variables → Actions → Variables, then re-run the workflow.)

## 2. Database

1. cPanel → **MySQL® Databases**: create a database and a user, give the user **ALL PRIVILEGES** on it.
2. cPanel → **phpMyAdmin** → select the database → **Import** → choose `api/database/schema.sql` → Go.

## 3. Upload

1. cPanel → **File Manager** → `public_html/` → upload everything inside the bundle's `public_html/` folder (website files + `api/`).
2. Create the subdomain **erp.bkmotors.in** (cPanel → Domains). Upload the bundle's `erp/` folder contents into the subdomain's folder.
3. In `public_html/api/`: copy `config.sample.php` to **`config.php`** and fill in the database name, user and password from step 2. Keep `base_url` as `https://bkmotors.in/api`.
4. Make sure `public_html/api/uploads/` is writable (permission **755**).
5. cPanel → **MultiPHP Manager**: PHP **8.1 or newer** for the domain.
6. Turn on **SSL** (cPanel → SSL/TLS Status → Run AutoSSL).

## 4. First login

Open **https://erp.bkmotors.in** → it shows *First time setup* → create the admin user ID and password (min 8 characters).

Then in **Settings**:
- Opening balance of Cash and every bank (balance on the day you start).
- Phone, WhatsApp, address, Google Maps embed link, "next invoice number".
- Upload logos for finance partners, insurance partners and brands; upload gallery photos.

Staff: **Staff & Salary → Register New Staff** and give a mobile login password. Staff log in on the ERP (phone browser) with their **Staff ID** (e.g. `BKM/STF/101`) and can only mark today's attendance.


## Quick checks if something does not work

| Problem | Fix |
|---|---|
| ERP says "No internet / server not reachable" | Open `https://bkmotors.in/api/public/site` in a browser — it must show JSON. If you see 404, `.htaccess` was not uploaded (enable "Show hidden files" in File Manager). |
| "config.php missing" | Step 3.3 |
| "Server error" | cPanel → Errors / `public_html/api/error_log` |
| Logged out immediately on some hosts | Already handled (token also sent as `X-Auth-Token`). If it persists, ask the host to allow the `Authorization` header. |
| Website shows old phone number for a second | Normal — the page shows defaults, then loads live values from Settings. |
| Photos don't upload | `api/uploads/` must be writable; photos must be JPG/PNG/WEBP under 8 MB. |

## Backups

cPanel → **Backup** → download a database backup every week, and the `public_html/api/uploads/` folder once a month.
