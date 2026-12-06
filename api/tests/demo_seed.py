"""Fills an EMPTY database with demo data (for showing the client). Never run on the live database.
   python3 api/tests/demo_seed.py http://127.0.0.1:8080
Creates admin / admin12345 and staff login BKM/STF/101 / staff123.
"""
import datetime as dt, json, random, sys, urllib.request, urllib.error

BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://127.0.0.1:8080'
TOKEN = None
random.seed(7)


def call(method, path, data=None):
    req = urllib.request.Request(BASE + '/' + path, method=method, data=json.dumps(data).encode() if data is not None else None,
                                 headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + TOKEN} if TOKEN else {})})
    try:
        with urllib.request.urlopen(req) as r:
            return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path}: {e.read().decode()}')


TOKEN = call('POST', 'setup', {'username': 'admin', 'name': 'Admin', 'password': 'admin12345'})['token']
meta = call('GET', 'meta')
acc = {a['name']: a['id'] for a in meta['accounts']}
fp = {f['name']: f['id'] for f in meta['finance_partners']}
banks = [acc['Bandhan Bank'], acc['IDFC First Bank'], acc['IndusInd Bank'], acc['PNB Bank']]
for name, ob in [('Cash', 350000), ('Bandhan Bank', 420000), ('IDFC First Bank', 260000), ('IndusInd Bank', 120000), ('PNB Bank', 150000)]:
    call('PUT', f'accounts/{acc[name]}', {'opening_balance': ob})

today = dt.date.today()
d = lambda days_ago: (today - dt.timedelta(days=days_ago)).isoformat()

MODELS = [
    ('Bike', 'Royal Enfield Classic 350', 'Stealth Black', 105000, 138000), ('Bike', 'Yamaha FZ-S V3', 'Cyan', 64500, 88000),
    ('Bike', 'Bajaj Pulsar 150', 'Red', 46500, 68000), ('Scooty', 'Honda Activa 6G', 'Pearl White', 42000, 59000),
    ('Bike', 'KTM Duke 250', 'Orange', 118000, 152000), ('Scooty', 'TVS Jupiter', 'Grey', 47500, 65000),
    ('Bike', 'Honda Shine 125', 'Blue', 44500, 61000), ('Scooty', 'Suzuki Access 125', 'Matt Black', 39500, 58000),
    ('Bike', 'TVS Apache RTR 160', 'White', 58500, 85000), ('Scooty', 'Hero Pleasure+', 'Red', 38500, 53000),
    ('Bike', 'Hero Xtreme 125R', 'Black', 60000, 82500), ('Bike', 'Yamaha MT 15 V2', 'Pastel Dark Grey', 98000, 128000),
    ('Scooty', 'Ather 450X', 'Space Grey', 70000, 92000), ('Bike', 'Bajaj Pulsar NS 200', 'Blue', 72000, 96000),
    ('Scooty', 'Honda Dio', 'Sports Red', 36000, 52000), ('Bike', 'Honda Unicorn 160', 'Black', 58000, 78000),
]
PEOPLE = [('Jayanta Sarkar', 'Gobardanga'), ('Rakesh Mondal', 'Habra'), ('Sumana Das', 'Barasat'), ('Arup Ghosh', 'Bongaon'), ('Priya Saha', 'Ashoknagar'),
          ('Bikash Paul', 'Gobardanga'), ('Tanmoy Biswas', 'Habra'), ('Moumita Roy', 'Barasat'), ('Sanjib Halder', 'Machhlandapur'), ('Rimpa Dey', 'Gaighata'),
          ('Kamal Mondal', 'Bagda'), ('Sourav Pal', 'Habra')]
phone = lambda i: f'9{(733100000 + i * 13579) % 1000000000:09d}'

vehicles = []
for i, (typ, model, colour, price, tag) in enumerate(MODELS):
    age = 75 - i * 4
    paid_acc = random.choice(banks)
    cash = random.choice([10000, 20000, 30000])
    v = call('POST', 'vehicles', {
        'purchase_date': d(age), 'vehicle_type': typ, 'make_model': model, 'colour': colour, 'reg_number': f'WB{random.choice([2, 6, 8, 12, 24, 26])}A{chr(65 + i)}{4000 + i * 377}',
        'reg_year': random.choice([2020, 2021, 2022, 2023]), 'owner_sl': random.choice([1, 1, 2]), 'km_run': random.randint(6000, 32000),
        'engine_no': f'E{random.randint(10000, 99999)}', 'chassis_no': f'C{random.randint(10000, 99999)}', 'fuel': 'Electric' if 'Ather' in model else 'Petrol',
        'source_from': random.choice(['Broker', 'Owner', 'Exchange', 'User']), 'seller_name': PEOPLE[(i + 5) % len(PEOPLE)][0], 'seller_phone': phone(i + 40),
        'vehicle_price': price, 'brokerage': 1000, 'transport': 500, 'other_expenses': random.choice([0, 300, 500]), 'unpaid_challan': random.choice([0, 0, 1500]),
        'paid_cash': cash, 'paid_account': price + 1500 - cash, 'account_id': paid_acc,
        'doc_owner': 'Yes', 'doc_rc': 'Yes', 'doc_tax': random.choice(['Yes', 'No']), 'insurance_validity': (today + dt.timedelta(days=random.randint(60, 400))).isoformat(),
        'noc': random.choice(['Yes', 'No', 'Just foreclosed', 'Need to withdraw']), 'status': 'In repair'})
    rep = random.choice([800, 1200, 1800, 2200, 3500])
    call('POST', 'repairs', {'stock_code': v['stock_code'], 'repair_date': d(age - 2), 'garage': random.choice(['In-house', 'Shree Auto Garage', 'Ma Tara Motors']),
                             'work_type': random.choice(['Full servicing', 'Brake shoe + oil', 'Battery + horn', 'Clutch plate + chain set', 'Tyre change']),
                             'expenses': rep, 'paid_cash': rep, 'status': 'Paid'})
    call('PUT', f"vehicles/{v['id']}", {'tag_price': tag, 'min_price': tag - 6000, 'finance_down': None if i % 5 == 4 else round(tag * 0.3, -3),
                                        'status': 'Ready to sell', 'description': f'{model} in {colour.lower()}, well maintained, papers clear.'})
    vehicles.append((v, tag))

# Sell the first 10, spread over the last two months
for i, (v, tag) in enumerate(vehicles[:10]):
    name, addr = PEOPLE[i]
    fin = i % 2 == 1
    price = tag + random.choice([-2000, 0, 1000])
    nt, ins = random.choice([1500, 2000, 2500]), random.choice([1500, 1800, 2200])
    total = price + nt + ins
    down = round(total * 0.35, -3) if fin else 0
    upfront = down if fin else total
    paid = upfront - (random.choice([0, 0, 5000, 8000]) if i > 5 else 0)
    cashpart = min(paid, random.choice([10000, 20000, 30000]))
    s = call('POST', 'sales', {
        'stock_code': v['stock_code'], 'sale_date': d(55 - i * 5), 'customer_name': name, 'address': addr, 'phone': phone(i),
        'vehicle_price': price, 'nt_amount': nt, 'insurance_amount': ins, 'others': 0, 'odo_at_sale': v['km_run'],
        'finance_partner_id': (fp['IDFC First'] if i % 4 == 1 else fp['Shriram Finance']) if fin else None,
        'down_payment': down, 'emi': round((total - down) * 1.2 / 24) if fin else None, 'tenure': 24 if fin else None,
        'recv_cash': cashpart, 'recv_upi': paid - cashpart, 'upi_account_id': acc['Bandhan Bank'],
        'next_payment_date': (today + dt.timedelta(days=5 + i)).isoformat() if paid < upfront else None,
        'handover': {'rc': 'Copy', 'insurance': True, 'key': True, 'invoice': True}})
    if fin:
        f = [r for r in call('GET', 'finances?per_page=50')['rows'] if r['sale_id'] == s['id']][0]
        done = i < 7
        call('PUT', f"finances/{f['id']}", {'disbursement_amount': round(s['financed_amount'] * 1.075), 'status': 'Completed' if done else 'Pending',
                                            'disbursement_date': d(50 - i * 5) if done else None, 'account_id': random.choice(banks) if done else None})
    n = [r for r in call('GET', 'name-transfers?per_page=50')['rows'] if r['sale_id'] == s['id']][0]
    ndone = i < 5
    call('PUT', f"name-transfers/{n['id']}", {'job_assigned': random.choice(['Sujit (agent)', 'Rana (agent)']), 'job_to_do': 'TO/HPA' if fin else 'TO/CASH',
                                              'hpa_with': 'IDFC First' if fin else None, 'to_status': 'Completed' if ndone else random.choice(['Submitted', 'Pending', 'Challan']),
                                              'agent_payment': round(nt * 0.6), 'payment_status': 'Completed' if ndone else 'Pending', 'paid_from_account_id': acc['Cash'] if ndone else None})
    n = [r for r in call('GET', 'insurances?per_page=50')['rows'] if r['sale_id'] == s['id']][0]
    call('PUT', f"insurances/{n['id']}", {'insurance_type': random.choice(['Comprehensive', 'Third party', 'Zero dep']), 'agent': 'Sujit Insurance Point',
                                          'status': 'Completed', 'agent_payment': round(ins * 0.62), 'payment_status': 'Paid', 'paid_from_account_id': acc['Cash']})

call('POST', 'name-transfers', {'outside': True, 'entry_date': d(10), 'o_vehicle_type': 'Scooty', 'o_model': 'Suzuki Access 125', 'o_reg_no': 'WB06AH3321',
                                'o_customer': 'Sujit Kar', 'o_phone': phone(30), 'job_to_do': 'TO/CASH', 'to_status': 'Challan', 'billing_amount': 2500,
                                'billing_received_account_id': acc['Cash'], 'agent_payment': 1500, 'payment_status': 'Pending'})
call('PUT', f"vehicles/{vehicles[11][0]['id']}", {'status': 'Booked'})

for i, (name, addr) in enumerate(PEOPLE):
    call('POST', 'leads', {'lead_date': d(i * 3), 'name': name, 'address': addr, 'phone': phone(i + 60), 'purpose': random.choice(meta['options']['lead_purpose'][:5]),
                           'source': random.choice(meta['options']['lead_source']), 'preferred_model': random.choice(MODELS)[1], 'budget': random.choice([60000, 75000, 140000]),
                           'purchase_mode': random.choice(['Cash', 'Finance', 'Not sure']), 'status': random.choice(['New', 'In process', 'Need follow-up', 'Negotiation', 'Booked', 'Lost'])})

for days_ago, typ, amt, a, to in [(28, 'Rent', 8000, 'Bandhan Bank', 'Landlord'), (27, 'Electric bill', 2300, 'Cash', 'WBSEDCL'), (20, 'Pantry', 650, 'Cash', 'Local shop'),
                                  (15, 'Fuel', 1200, 'Cash', 'Petrol pump'), (12, 'Showroom maintenance', 3500, 'PNB Bank', 'Painter'), (5, 'Official & stationery', 780, 'Cash', 'Stationery'),
                                  (2, 'Rent', 8000, 'Bandhan Bank', 'Landlord'), (1, 'Fuel', 900, 'Cash', 'Petrol pump')]:
    call('POST', 'expenses', {'expense_date': d(days_ago), 'expense_type': typ, 'amount': amt, 'account_id': acc[a], 'paid_to': to})

staff = []
for n, des, sal in [('Sujoy Das', 'Sales Manager', 22000), ('Rina Saha', 'Accountant', 16000), ('Manash Sarkar', 'Sales & Maintenance Executive', 13700), ('Pintu Mondal', 'Mechanic', 15000)]:
    staff.append(call('POST', 'staff', {'name': n, 'designation': des, 'monthly_salary': sal, 'joining_date': '2025-04-01', 'phone': phone(len(staff) + 80), 'password': 'staff123'}))
for st in staff:
    day = today.replace(day=1)
    while day < today:
        status = 'WO' if day.weekday() == 1 else random.choices(['P', 'A', 'HD'], [22, 1, 1])[0]
        call('PUT', 'attendance', {'staff_id': st['id'], 'att_date': day.isoformat(), 'status': status,
                                   'in_time': '09:58' if status != 'WO' and status != 'A' else '', 'out_time': ('14:10' if status == 'HD' else '19:30') if status in ('P', 'HD') else ''})
        day += dt.timedelta(days=1)
print('Demo data ready. Login: admin / admin12345 · staff: BKM/STF/101 / staff123')
