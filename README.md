# BK Motors — ERP & Website

Pre-owned bike & scooty showroom software for **BK Motors**, Chandpara Station Road, North 24 Parganas.

| Folder | What | Tech |
|---|---|---|
| `api/` | One backend for everything — ERP and website forms | Plain PHP 8 + MySQL (PDO), no Composer — runs on any cPanel shared hosting |
| `erp/` | ERP web app (all tabs), works on phone browsers too | React + Vite |
| `website/` | Public website `bkmotors.in` | Next.js static export (plain HTML/JS on the server) |

Deployment steps: **[DEPLOY.md](DEPLOY.md)**. GitHub Actions builds the upload bundle on every push to `main`; Railway deploys `main` automatically (see `Dockerfile`).

## How the tabs connect

```
Purchase ──► Stock (stock ID BKM/26/xx created)
Repair (status Paid) ──► Purchase "Repair" column ──► total purchase costing
Sale (type stock ID) ──► vehicle marked Sold
                     ├─► Finance row (finance sale)        profit = disbursement − financed
                     ├─► Name Transfer row (NT amount)     profit = billing − agent payment
                     └─► Insurance row (insurance amount)  profit = billing − agent payment
Every amount paid / received (all tabs + salary) ──► Accounts (cash / selected bank)
Website forms ──► Leads (source: Website)       Stock "Ready to sell" ──► Website listing
```

### Formulas

| | |
|---|---|
| Total purchase costing | vehicle price + brokerage + transport + paid repairs + other (challan **not** included) |
| Purchase due | vehicle price + brokerage + transport + other − paid cash − paid from account |
| Total receivable | vehicle price + name transfer + insurance + others − discount |
| Financed amount | total receivable − down payment |
| Payment due | (down payment for finance / total receivable for cash) − cash − UPI − A/C − later payments |
| Vehicle sell profit | vehicle price + others − discount − total purchase costing *(NT & insurance profit are counted in their own tabs, so they are not double counted)* |
| Monthly profit | sale + finance + insurance + NT profit − expenses (excluding Dividend) − salaries paid |
| Average stock value | total stock value at cost ÷ stock count |
| Avg profit per vehicle | vehicle sale profit ÷ vehicles sold this month |
| Total usable fund | cash + all bank balances |
| Staff final amount | salary ÷ 26 × days present + 50% × daily pay × half days + incentive + previous due − deduction − advance |

## Run locally

```bash
# database
mysql -uroot -e "CREATE DATABASE bkm; CREATE USER 'bkm'@'localhost' IDENTIFIED BY 'bkm'; GRANT ALL ON bkm.* TO 'bkm'@'localhost';"
mysql -uroot bkm < api/database/schema.sql
cp api/config.sample.php api/config.php     # set db_host 127.0.0.1, db bkm/bkm, base_url http://127.0.0.1:8080
php -S 127.0.0.1:8080 -t api api/index.php

python3 api/tests/demo_seed.py               # optional demo data (admin / admin12345)
cd erp && npm install && npm run dev          # http://localhost:5173
cd website && npm install && npm run dev      # http://localhost:3000
```

`api/tests/smoke_test.py` (run on an empty database) checks every flow and formula end to end.

## Print documents

Sales → open a sale → **Invoice & delivery note** prints the Retail Invoice and the Delivery Note in the same layout as the paper books (invoice no. auto-increments; set the starting number in Settings).
