-- BK Motors ERP + Website — MySQL / MariaDB schema
-- Import this once from cPanel → phpMyAdmin → Import.
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(120) NOT NULL,
  role ENUM('admin','staff','website') NOT NULL DEFAULT 'staff',
  staff_id INT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  token CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS settings (
  k VARCHAR(80) PRIMARY KEY,
  v MEDIUMTEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Cash + every bank account. Balances = opening_balance + ledger in − ledger out.
CREATE TABLE IF NOT EXISTS accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  type ENUM('cash','bank') NOT NULL DEFAULT 'bank',
  opening_balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Finance companies (selling mode options) — editable in Settings.
CREATE TABLE IF NOT EXISTS finance_partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per vehicle = Purchase tab + Stock tab (1:1).
CREATE TABLE IF NOT EXISTS vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  stock_code VARCHAR(20) NOT NULL UNIQUE,          -- BKM/26/34
  purchase_date DATE NOT NULL,
  vehicle_type ENUM('Bike','Scooty','Car') NOT NULL,
  brand VARCHAR(40) NULL,
  model VARCHAR(80) NULL,
  make_model VARCHAR(120) NOT NULL,
  colour VARCHAR(40) NULL,
  reg_number VARCHAR(20) NULL,
  reg_year SMALLINT NULL,
  reg_date DATE NULL,
  engine_no VARCHAR(40) NULL,
  chassis_no VARCHAR(40) NULL,
  owner_sl TINYINT NULL,
  km_run INT NULL,
  fuel VARCHAR(20) NOT NULL DEFAULT 'Petrol',
  -- purchased from
  source_from VARCHAR(20) NULL,                    -- Broker/Owner/Exchange/Used/Other
  seller_name VARCHAR(120) NULL,
  seller_phone VARCHAR(15) NULL,
  -- costing
  vehicle_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  unpaid_challan DECIMAL(12,2) NOT NULL DEFAULT 0, -- NOT part of costing
  brokerage DECIMAL(12,2) NOT NULL DEFAULT 0,
  transport DECIMAL(12,2) NOT NULL DEFAULT 0,
  other_expenses DECIMAL(12,2) NOT NULL DEFAULT 0,
  -- payment
  paid_cash DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid_account DECIMAL(12,2) NOT NULL DEFAULT 0,
  account_id INT NULL,
  -- documents
  doc_owner ENUM('Yes','No') NOT NULL DEFAULT 'No',
  doc_rc ENUM('Yes','No') NOT NULL DEFAULT 'No',
  doc_tax ENUM('Yes','No') NOT NULL DEFAULT 'No',
  insurance_validity DATE NULL,
  noc VARCHAR(30) NULL,
  -- stock (manual)
  tag_price DECIMAL(12,2) NULL,
  min_price DECIMAL(12,2) NULL,
  finance_down DECIMAL(12,2) NULL,                 -- NULL = only cash
  status VARCHAR(20) NOT NULL DEFAULT 'In repair', -- Available/Ready to sell/In repair/Unserviceable/Booked/Sold
  -- website
  show_on_website TINYINT(1) NOT NULL DEFAULT 1,
  photos TEXT NULL,                                -- JSON array of upload paths
  description TEXT NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (status), INDEX (purchase_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_code VARCHAR(20) NOT NULL UNIQUE,           -- LED/26/94
  lead_date DATE NOT NULL,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(200) NULL,
  phone VARCHAR(10) NOT NULL,
  purpose VARCHAR(40) NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'Walk-in',
  preferred_model VARCHAR(120) NULL,
  budget DECIMAL(12,2) NULL,
  purchase_mode VARCHAR(20) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'New',
  vehicle_id INT NULL,
  extra TEXT NULL,                                 -- JSON: website-only fields (photos, test ride date, income…)
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (lead_date), INDEX (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS repairs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  repair_date DATE NOT NULL,
  garage VARCHAR(120) NULL,
  work_type VARCHAR(200) NULL,
  expenses DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid_cash DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid_bank DECIMAL(12,2) NOT NULL DEFAULT 0,
  account_id INT NULL,
  status ENUM('Paid','Due','Hold') NOT NULL DEFAULT 'Due',
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (vehicle_id), INDEX (repair_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL UNIQUE,
  invoice_no VARCHAR(20) NOT NULL UNIQUE,
  sale_date DATE NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  address VARCHAR(200) NULL,
  phone VARCHAR(10) NULL,
  vehicle_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  nt_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  insurance_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  others DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,       -- discount / round off
  odo_at_sale INT NULL,
  finance_partner_id INT NULL,                     -- NULL = Cash sale
  down_payment DECIMAL(12,2) NOT NULL DEFAULT 0,
  emi DECIMAL(12,2) NULL,
  tenure SMALLINT NULL,
  recv_cash DECIMAL(12,2) NOT NULL DEFAULT 0,
  recv_upi DECIMAL(12,2) NOT NULL DEFAULT 0,
  upi_account_id INT NULL,
  recv_account DECIMAL(12,2) NOT NULL DEFAULT 0,
  account_id INT NULL,
  next_payment_date DATE NULL,
  loan_agreement_no VARCHAR(60) NULL,
  handover TEXT NULL,                              -- JSON: rc (OG/Copy), insurance, tax, puc, key, invoice
  lead_id INT NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (sale_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Balance collected after the sale day (for "payment needs to collect").
CREATE TABLE IF NOT EXISTS sale_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  pay_date DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  account_id INT NOT NULL,
  note VARCHAR(255) NULL,
  INDEX (sale_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Staff's own private notes on rows (stock / sale / name transfer)
CREATE TABLE IF NOT EXISTS user_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  entity VARCHAR(20) NOT NULL,
  entity_id INT NOT NULL,
  note TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_note (user_id, entity, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Purchase-side payments made later: balance to the seller ('due') or paying off the vehicle's unpaid challan ('challan').
CREATE TABLE IF NOT EXISTS purchase_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  kind ENUM('due','challan') NOT NULL DEFAULT 'due',
  pay_date DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  account_id INT NULL,               -- NULL = challan waived off / revoked (no cash or bank movement)
  note VARCHAR(255) NULL,
  INDEX (vehicle_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Shared vehicle snapshot columns for Outside entries in Finance / NT / Insurance.
CREATE TABLE IF NOT EXISTS finances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NULL UNIQUE,
  entry_date DATE NOT NULL,
  o_vehicle_type VARCHAR(10) NULL, o_model VARCHAR(120) NULL, o_reg_no VARCHAR(20) NULL,
  o_reg_year SMALLINT NULL, o_owner_sl TINYINT NULL,
  o_customer VARCHAR(120) NULL, o_address VARCHAR(200) NULL, o_phone VARCHAR(10) NULL,
  finance_partner_id INT NULL,
  financed_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  disbursement_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('Pending','Completed') NOT NULL DEFAULT 'Pending',
  disbursement_date DATE NULL,
  account_id INT NULL,
  note TEXT NULL,
  INDEX (entry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS name_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NULL UNIQUE,
  entry_date DATE NOT NULL,
  o_vehicle_type VARCHAR(10) NULL, o_model VARCHAR(120) NULL, o_reg_no VARCHAR(20) NULL,
  o_reg_year SMALLINT NULL, o_owner_sl TINYINT NULL,
  o_customer VARCHAR(120) NULL, o_address VARCHAR(200) NULL, o_phone VARCHAR(10) NULL,
  job_assigned VARCHAR(120) NULL,
  job_to_do VARCHAR(20) NULL,
  hpt_with VARCHAR(80) NULL,
  hpa_with VARCHAR(80) NULL,
  to_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  billing_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  billing_received_account_id INT NULL,            -- Outside only: where the customer's money went
  agent_payment DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  paid_from_account_id INT NULL,
  note TEXT NULL,
  INDEX (entry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS insurances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NULL UNIQUE,
  entry_date DATE NOT NULL,
  o_vehicle_type VARCHAR(10) NULL, o_model VARCHAR(120) NULL, o_reg_no VARCHAR(20) NULL,
  o_reg_year SMALLINT NULL, o_owner_sl TINYINT NULL,
  o_customer VARCHAR(120) NULL, o_address VARCHAR(200) NULL, o_phone VARCHAR(10) NULL,
  insurance_type VARCHAR(20) NULL,
  hpa_with VARCHAR(80) NULL,
  agent VARCHAR(120) NULL,
  status ENUM('Pending','Completed') NOT NULL DEFAULT 'Pending',
  billing_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  billing_received_account_id INT NULL,
  agent_payment DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid_from_account_id INT NULL,
  payment_status ENUM('Paid','Due') NOT NULL DEFAULT 'Due',
  note TEXT NULL,
  INDEX (entry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_date DATE NOT NULL,
  expense_type VARCHAR(40) NOT NULL,
  other_type VARCHAR(80) NULL,
  amount DECIMAL(12,2) NOT NULL,
  account_id INT NOT NULL,
  paid_to VARCHAR(120) NULL,
  note TEXT NULL,
  INDEX (expense_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Every rupee in/out. Rows with source <> 'manual' are generated automatically.
CREATE TABLE IF NOT EXISTS ledger (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entry_date DATE NOT NULL,
  direction ENUM('in','out') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  account_id INT NOT NULL,
  source VARCHAR(20) NOT NULL,                     -- purchase/repair/sale/sale_payment/finance/nt/insurance/expense/salary/manual
  source_id INT NULL,
  ref VARCHAR(40) NULL,                            -- stock code etc.
  purpose VARCHAR(120) NULL,
  note TEXT NULL,
  transfer_group VARCHAR(32) NULL,
  INDEX (entry_date), INDEX (source, source_id), INDEX (account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_code VARCHAR(20) NOT NULL UNIQUE,          -- BKM/STF/101
  name VARCHAR(120) NOT NULL,
  address VARCHAR(200) NULL,
  phone VARCHAR(10) NULL,
  joining_date DATE NULL,
  designation VARCHAR(80) NULL,
  monthly_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  working_days TINYINT NOT NULL DEFAULT 26,
  notice_period VARCHAR(40) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  att_date DATE NOT NULL,
  status ENUM('P','A','WO','HD') NOT NULL,
  in_time TIME NULL,
  out_time TIME NULL,
  marked_by_admin TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY (staff_id, att_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS salaries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  month CHAR(7) NOT NULL,                          -- 2026-11
  incentive DECIMAL(12,2) NOT NULL DEFAULT 0,
  previous_due DECIMAL(12,2) NOT NULL DEFAULT 0,
  deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
  advance DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_status ENUM('Pending','Paid','Hold') NOT NULL DEFAULT 'Pending',
  payment_date DATE NULL,
  paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  account_id INT NULL,
  note TEXT NULL,
  UNIQUE KEY (staff_id, month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS gallery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category ENUM('Handovers','Showroom','Videos') NOT NULL DEFAULT 'Handovers',
  path VARCHAR(255) NULL,
  video_url VARCHAR(255) NULL,
  caption VARCHAR(200) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Logos shown on the website (finance partners, insurance partners, brands).
CREATE TABLE IF NOT EXISTS partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kind ENUM('finance','insurance','brand') NOT NULL,
  name VARCHAR(80) NOT NULL,
  logo VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------- default data ----------
INSERT INTO accounts (name, type, sort_order) VALUES
 ('Cash','cash',0),('Bandhan Bank','bank',1),('IDFC First Bank','bank',2),('IndusInd Bank','bank',3),('PNB Bank','bank',4);

INSERT INTO finance_partners (name) VALUES ('IDFC First'),('Shriram Finance'),('Bike Bazar');

INSERT INTO partners (kind, name, sort_order) VALUES
 ('finance','IDFC First Bank',1),('finance','Shriram Finance',2),('finance','Bike Bazar',3),
 ('insurance','Bajaj Allianz',1),('insurance','Tata AIG',2),
 ('brand','Royal Enfield',1),('brand','KTM',2),('brand','Honda',3),('brand','Yamaha',4),('brand','Hero',5),('brand','Bajaj',6);

INSERT INTO settings (k, v) VALUES
 ('business_name','BK Motors'),
 ('tagline','Your Trust, Our Responsibility.'),
 ('phone','+91 84363 25990'),
 ('whatsapp','918436325990'),
 ('email','info.bkmotors@gmail.com'),
 ('whatsapp_link','https://wa.me/message/TUK2GFSILYKIO1'),
 ('facebook','https://www.facebook.com/share/1A2TVj8czT/'),
 ('youtube','https://youtube.com/@bkmotors.2020'),
 ('map_link','https://maps.app.goo.gl/7zip3zAjoKQJqnB18'),
 ('address','Chandpara Station Road, Near 2 No. Rail Gate, North 24 Parganas, West Bengal – 743245'),
 ('timings','Mon – Sun · 10:00 AM – 8:00 PM'),
 ('map_embed',''),
 ('stat_delivered','1800+'),
 ('stat_rc_days','7'),
 ('offer_title','Exchange bonus this month'),
 ('offer_text','Exchange your old two-wheeler and get an extra bonus on its price.'),
 ('emi_rate','14'),
 ('emi_processing','6'),
 ('emi_insurance','1200'),
 ('invoice_next','SI/26/001');
