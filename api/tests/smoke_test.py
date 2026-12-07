"""End-to-end check of the API flows and formulas.
Run against an EMPTY database:  python3 api/tests/smoke_test.py http://127.0.0.1:8080
"""
import json, sys, urllib.request, urllib.error

BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://127.0.0.1:8080'
TOKEN = None
fails = 0


def call(method, path, data=None, expect=200):
    req = urllib.request.Request(BASE + '/' + path, method=method,
                                 data=json.dumps(data).encode() if data is not None else None,
                                 headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + TOKEN} if TOKEN else {})})
    try:
        with urllib.request.urlopen(req) as r:
            code, body = r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        code, body = e.code, json.loads(e.read() or b'null')
    if code != expect:
        raise AssertionError(f'{method} {path} → {code} {body}')
    return body


def check(label, got, want):
    global fails
    ok = abs(float(got) - float(want)) < 0.01 if isinstance(want, (int, float)) else got == want
    print(('  ok   ' if ok else '  FAIL ') + f'{label}: {got}' + ('' if ok else f' (want {want})'))
    if not ok:
        fails += 1


TOKEN = call('POST', 'setup', {'username': 'admin', 'name': 'Admin', 'password': 'admin12345'})['token']
meta = call('GET', 'meta')
acc = {a['name']: a['id'] for a in meta['accounts']}
fp = {f['name']: f['id'] for f in meta['finance_partners']}
cash, bandhan, idfc = acc['Cash'], acc['Bandhan Bank'], acc['IDFC First Bank']

print('Opening balances')
call('PUT', f'accounts/{cash}', {'opening_balance': 200000})
call('PUT', f'accounts/{bandhan}', {'opening_balance': 300000})

print('Purchase → stock')
v = call('POST', 'vehicles', {'purchase_date': '2026-11-02', 'vehicle_type': 'Scooty', 'make_model': 'Honda Activa 6G', 'colour': 'Pearl White',
                             'reg_number': 'wb26 ak 4412', 'reg_year': 2022, 'owner_sl': 1, 'km_run': 18200, 'source_from': 'Owner',
                             'seller_name': 'Priya Saha', 'seller_phone': '9800090213', 'vehicle_price': 42000, 'unpaid_challan': 1500,
                             'brokerage': 1000, 'transport': 500, 'other_expenses': 0, 'paid_cash': 13500, 'paid_account': 30000,
                             'account_id': idfc, 'doc_owner': 'Yes', 'doc_rc': 'Yes', 'doc_tax': 'Yes', 'insurance_validity': '2027-08-12',
                             'noc': 'Yes', 'status': 'In repair', 'engine_no': 'E61071', 'chassis_no': 'C14290'})
check('stock code', v['stock_code'], 'BKM/26/01')
check('brand guessed', v['brand'], 'Honda')
check('costing (challan excluded)', v['total_costing'], 43500)
check('purchase due', v['purchase_due'], 0)

print('Repair (paid) → costing')
r = call('POST', 'repairs', {'stock_code': 'BKM/26/01', 'repair_date': '2026-11-03', 'garage': 'In-house', 'work_type': 'Servicing + polish',
                            'expenses': 1800, 'paid_cash': 800, 'paid_bank': 1000, 'account_id': bandhan, 'status': 'Paid'})
check('repair due', r['due'], 0)
v = call('GET', f"vehicles/{v['id']}")
check('repair column', v['repair_cost'], 1800)
check('costing after repair', v['total_costing'], 45300)
call('POST', 'repairs', {'stock_code': 'BKM/26/01', 'expenses': 500, 'paid_cash': 600, 'status': 'Paid'}, expect=400)
call('POST', 'repairs', {'stock_code': 'BKM/26/01', 'expenses': 500, 'paid_cash': 100, 'status': 'Paid'}, expect=400)

print('Stock tab (manual prices)')
v = call('PUT', f"vehicles/{v['id']}", {'tag_price': 62000, 'min_price': 58000, 'finance_down': 20000, 'status': 'Ready to sell'})
check('status', v['status'], 'Ready to sell')

print('Public website sees it, without cost')
pub = call('GET', 'public/vehicles')
check('public count', pub['total'], 1)
check('no min price leaked', 'min_price' in json.dumps(pub) or 'costing' in json.dumps(pub), False)
check('price', pub['rows'][0]['price'], 62000)

print('Website enquiry → lead')
call('POST', 'public/enquiry', {'kind': 'test_ride', 'name': 'Rakesh Mondal', 'phone': '9733102000', 'vehicle_id': v['id'], 'test_ride_date': '2026-11-05'})
call('POST', 'public/enquiry', {'kind': 'sell', 'name': 'Dipankar Saha', 'phone': '98123', 'model': 'Unicorn'}, expect=400)
leads = call('GET', 'leads')
check('lead source', leads['rows'][0]['source'], 'Website')
check('lead purpose', leads['rows'][0]['purpose'], 'Test ride')

print('Finance sale')
s = call('POST', 'sales', {'stock_code': 'BKM/26/01', 'sale_date': '2026-11-13', 'customer_name': 'Rakesh Mondal', 'address': 'Habra', 'phone': '9733102000',
                          'vehicle_price': 60000, 'nt_amount': 2000, 'insurance_amount': 1500, 'others': 500, 'discount': 0,
                          'finance_partner_id': fp['IDFC First'], 'down_payment': 22000, 'emi': 2170, 'tenure': 24,
                          'recv_cash': 10000, 'recv_upi': 4000, 'upi_account_id': bandhan, 'next_payment_date': '2026-12-05',
                          'lead_id': leads['rows'][0]['id'], 'handover': {'rc': 'Copy', 'insurance': True, 'key': True}})
check('invoice no SI/YY/001', s['invoice_no'], 'SI/' + __import__('datetime').date.today().strftime('%y') + '/001')
check('total receivable', s['total_receivable'], 64000)
check('financed', s['financed_amount'], 42000)
check('payment due', s['payment_due'], 8000)
check('sell profit (NT/ins excluded)', s['profit'], 60000 + 500 - 45300)
check('vehicle sold', call('GET', f"vehicles/{v['id']}")['status'], 'Sold')
check('public hides sold', call('GET', 'public/vehicles')['total'], 0)
call('POST', 'sales', {'stock_code': 'BKM/26/01', 'customer_name': 'X', 'phone': '9733102000', 'vehicle_price': 1}, expect=400)

print('Auto rows in Finance / NT / Insurance')
fin = call('GET', 'finances')['rows'][0]
check('finance financed amount', fin['financed_amount'], 42000)
nt = call('GET', 'name-transfers')['rows'][0]
check('NT billing from sale', nt['billing_amount'], 2000)
ins = call('GET', 'insurances')['rows'][0]
check('insurance billing from sale', ins['billing_amount'], 1500)
fin = call('PUT', f"finances/{fin['id']}", {'disbursement_amount': 45200, 'status': 'Completed', 'disbursement_date': '2026-11-15', 'account_id': bandhan})
check('finance profit', fin['profit'], 3200)
nt = call('PUT', f"name-transfers/{nt['id']}", {'job_to_do': 'TO/HPA', 'hpa_with': 'IDFC First', 'to_status': 'Submitted', 'agent_payment': 1200, 'payment_status': 'Completed', 'paid_from_account_id': cash})
check('NT profit', nt['profit'], 800)
ins = call('PUT', f"insurances/{ins['id']}", {'insurance_type': 'Comprehensive', 'agent_payment': 930, 'payment_status': 'Paid', 'paid_from_account_id': cash, 'status': 'Completed'})
check('insurance profit', ins['profit'], 570)

print('Outside name transfer')
o = call('POST', 'name-transfers', {'outside': True, 'entry_date': '2026-11-17', 'o_vehicle_type': 'Scooty', 'o_model': 'Suzuki Access 125',
                                    'o_reg_no': 'WB06AH3321', 'o_customer': 'Tanmoy Biswas', 'o_phone': '9300055012', 'job_to_do': 'TO/CASH',
                                    'billing_amount': 2500, 'billing_received_account_id': cash, 'agent_payment': 1500, 'payment_status': 'Pending'})
check('outside stock id', o['stock_code'], 'Outside')
check('outside profit', o['profit'], 1000)
track = call('GET', 'public/rc-track?reg=WB26AK4412&phone=9733102000')
check('rc track step', track['step'], 2)
call('GET', 'public/rc-track?reg=WB26AK4412&phone=9999999999', expect=404)

print('Balance collected later')
s = call('POST', f"sales/{s['id']}/payments", {'pay_date': '2026-11-20', 'amount': 8000, 'account_id': cash})
check('due cleared', s['payment_due'], 0)
call('POST', f"sales/{s['id']}/payments", {'amount': 1, 'account_id': cash}, expect=400)

print('Expenses (dividend excluded from profit)')
call('POST', 'expenses', {'expense_date': '2026-11-01', 'expense_type': 'Rent', 'amount': 8000, 'account_id': bandhan, 'paid_to': 'Landlord'})
call('POST', 'expenses', {'expense_date': '2026-11-08', 'expense_type': 'Fuel', 'amount': 1200, 'account_id': cash})
call('POST', 'expenses', {'expense_date': '2026-11-09', 'expense_type': 'Dividend', 'amount': 5000, 'account_id': cash})

print('Staff, attendance, salary')
st = call('POST', 'staff', {'name': 'Manash Sarkar', 'designation': 'Sales & Maintenance Executive', 'monthly_salary': 13700, 'joining_date': '2026-04-01', 'password': 'staff123'})
check('staff code', st['staff_code'], 'BKM/STF/101')
for d in range(1, 25):
    call('PUT', 'attendance', {'staff_id': st['id'], 'att_date': f'2026-11-{d:02d}', 'status': 'P'})
call('PUT', 'attendance', {'staff_id': st['id'], 'att_date': '2026-11-25', 'status': 'HD'})
sal = call('PUT', f"salaries/{st['id']}/2026-11", {'incentive': 800, 'previous_due': 500, 'advance': 1000})
check('attendance pay (13700/26*24)', sal['attendance_pay'], 12646)
check('half day pay', sal['half_day_pay'], 263)
check('final', sal['final_amount'], 12646 + 263 + 800 + 500 - 1000)
sal = call('PUT', f"salaries/{st['id']}/2026-11", {'payment_status': 'Paid', 'account_id': idfc, 'payment_date': '2026-11-30'})
check('paid amount defaults to final', sal['paid_amount'], 13209)

print('Staff login can only mark own attendance')
admin_token = TOKEN
TOKEN = call('POST', 'auth/login', {'username': 'BKM/STF/101', 'password': 'staff123'})['token']
sl = call('GET', 'sales')
check('staff sees sales without profit', 'profit' in sl['rows'][0] or 'total_costing' in sl['rows'][0], False)
ntl = call('GET', 'name-transfers')
check('staff NT without profit', 'profit' in ntl['rows'][0] or 'month_profit' in ntl['summary'], False)
stk = call('GET', 'vehicles?view=stock')
check('staff stock without costing', 'total_costing' in stk['rows'][0], False)
call('GET', 'vehicles', expect=403)
call('GET', 'finances', expect=403)
call('GET', 'report', expect=403)
call('GET', 'reports/balance-sheet', expect=403)
call('PUT', f"sales/{sl['rows'][0]['id']}", {'note': 'x'}, expect=403)
call('POST', 'name-transfers', {}, expect=403)
call('GET', 'expenses', expect=403); call('GET', 'leads'); call('GET', 'repairs', expect=403)
call('PUT', f"my-notes/sale/{sl['rows'][0]['id']}", {'note': 'staff own note'})
check('staff sees own note', call('GET', 'sales')['rows'][0]['note'], 'staff own note')
call('POST', f"vehicles/{stk['rows'][0]['id']}/photos", {}, expect=400)
check('suggest works for staff', len(call('GET', 'vehicles/suggest?q=BKM')) > 0, True)
call('POST', 'attendance/mark', {'action': 'in'})
call('POST', 'attendance/mark', {'action': 'in'}, expect=400)
call('POST', 'attendance/mark', {'action': 'out'})
TOKEN = admin_token

print('Accounts')
call('POST', 'ledger', {'type': 'transfer', 'amount': 50000, 'from_account_id': cash, 'to_account_id': acc['PNB Bank'], 'purpose': 'Cash deposit'})
led = call('GET', 'ledger?per_page=100')
bal = {a['name']: float(a['balance']) for a in led['summary']['accounts']}
# cash: 200000 −13500 −800 +10000 −1200(NT agent) −930(ins) +2500(outside NT) +8000 −1200 −5000 −50000
check('cash balance', bal['Cash'], 200000 - 13500 - 800 + 10000 - 1200 - 930 + 2500 + 8000 - 1200 - 5000 - 50000)
check('bandhan balance', bal['Bandhan Bank'], 300000 - 1000 + 4000 + 45200 - 8000)
check('idfc balance', bal['IDFC First Bank'], -30000 - 13209)
check('pnb balance', bal['PNB Bank'], 50000)
auto = [l for l in led['rows'] if l['source'] != 'manual'][0]
call('DELETE', f"ledger/{auto['id']}", expect=400)

print('Purchase due & challan payments')
pv = call('GET', 'vehicles?per_page=50')['rows']
v0 = next(v for v in pv if v['purchase_due'] > 0 or True)
call('PUT', f"vehicles/{v0['id']}", {'unpaid_challan': 1500, 'paid_cash': 0, 'paid_account': 0})
v0 = call('GET', f"vehicles/{v0['id']}/payments")
due0 = v0['purchase_due']
call('POST', f"vehicles/{v0['id']}/payments", {'kind': 'challan', 'amount': 2000, 'account_id': cash}, expect=400)
r1 = call('POST', f"vehicles/{v0['id']}/payments", {'kind': 'challan', 'amount': 500, 'account_id': cash, 'pay_date': '2026-11-20'})
led0 = len(call('GET', 'ledger?per_page=200&from=2026-01-01&to=2026-12-31')['rows'])
r1 = call('POST', f"vehicles/{v0['id']}/payments", {'kind': 'challan', 'amount': 1000, 'account_id': 'waive', 'pay_date': '2026-11-20', 'note': 'customer paid'})
check('challan cleared (paid 500 + waived 1000)', r1['challan_due'], 0)
check('waive moves no money', len(call('GET', 'ledger?per_page=200&from=2026-01-01&to=2026-12-31')['rows']), led0)
call('POST', f"vehicles/{v0['id']}/payments", {'kind': 'due', 'amount': 1, 'account_id': 'waive'}, expect=400)
r2 = call('POST', f"vehicles/{v0['id']}/payments", {'kind': 'due', 'amount': 1000, 'account_id': cash, 'pay_date': '2026-11-20'})
check('due reduced', r2['purchase_due'], due0 - 1000)
check('filter due', any(x['id'] == v0['id'] for x in call('GET', 'vehicles?payment=Due&per_page=50')['rows']), due0 - 1000 > 0)
pays = call('GET', f"vehicles/{v0['id']}/payments")['payments']
for pp in pays: call('DELETE', f"vehicles/{v0['id']}/payments/{pp['id']}")
call('PUT', f"vehicles/{v0['id']}", {'unpaid_challan': 0})
call('POST', 'vehicles', {'purchase_date': '2099-01-01', 'vehicle_type': 'Bike', 'make_model': 'X'}, expect=400)

print('Book reports')
for rt in ['sales', 'purchases', 'vehicle-profit', 'daybook', 'cashflow', 'pnl']:
    call('GET', f'reports/{rt}?from=2026-11-01&to=2026-11-30')
vp = call('GET', 'reports/vehicle-profit?from=2026-11-01&to=2026-11-30')
check('vehicle-wise sale profit = monthly', vp['totals']['sale_profit'], 15200)
pnl = call('GET', 'reports/pnl?from=2026-11-01&to=2026-11-30')
check('P&L net = report net', pnl['net_profit'], 15200 + 3200 + 570 + 1800 - 9200 - 13209)
bs = call('GET', 'reports/balance-sheet')
check('balance sheet balances', round(bs['total_assets'], 2), round(bs['total_liabilities'], 2))
call('GET', 'reports/party?q=Rakesh')

print('Report & dashboard (Nov 2026)')
rep = call('GET', 'report?from=2026-11-01&to=2026-11-30')
t = rep['totals']
check('sale profit', t['sale_profit'], 15200)
check('finance profit', t['finance_profit'], 3200)
check('ins profit', t['insurance_profit'], 570)
check('nt profit (incl outside)', t['nt_profit'], 1800)
check('expenses excl dividend', t['expenses'], 9200)
check('salaries', t['salaries'], 13209)
check('net', t['net_profit'], 15200 + 3200 + 570 + 1800 - 9200 - 13209)
check('table total = box total', sum(m['net_profit'] for m in rep['months']), t['net_profit'])

print('Sale delete restores stock; disbursed finance blocks it')
call('DELETE', f"sales/{s['id']}", expect=400)

print('\n' + ('ALL PASSED' if fails == 0 else f'{fails} FAILED'))
sys.exit(1 if fails else 0)
