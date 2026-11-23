import random
random.seed(42)
def _p(lst): return random.choice(lst)
def _amt(): return f'Rs {random.choice([500,1000,1500,2000,3000,5000,8000,10000,15000,20000,25000,30000,50000,100000]):,}'
def _ph(): return f'0{random.choice([300,301,302,303,310,311,312,321,333,334,335,341])}-{random.randint(1000000,9999999)}'
def _hrs(): return random.choice(['2','4','6','12','24','48'])
def _mins(): return random.choice(['5','10','15','30'])
BANKS=['HBL','UBL','Meezan Bank','MCB','Bank Alfalah','Faysal Bank','Allied Bank']
GOVTS=['FBR','NADRA','PTA','FIA','SBP','BISP','PEMRA']
CITIES=['Lahore','Karachi','Islamabad','Peshawar','Quetta','Faisalabad','Multan']
JOBS=['Driver','Electrician','AC Technician','Welder','Helper','Security Guard','Cook']
CURR=['AED','SAR','QAR','OMR','KWD']
def _gen(templates, label, n): return [(_p(templates)(), label) for _ in range(n)]

ep_T=[
    lambda: f'Easypaisa: Aapka account {_p(["suspicious activity","unauthorized access","KYC failure"])} ki wajah se block. OTP share karein: {_ph()}',
    lambda: f'JazzCash Alert: Wallet {_p(["suspended","under review","flagged"])}. Share {_p(["PIN","OTP","CNIC last 6"])} to restore: {_ph()}',
    lambda: f'EASYPAISA: {_amt()} pending. {_mins()} min mein OTP nahi diya to cancel. REPLY NOW.',
    lambda: f'JazzCash: Congratulations! {_amt()} prize ready. Claim ke liye PIN share karein: {_ph()}',
    lambda: f'Easypaisa: {_p(["3","5","7"])} failed logins {_p(CITIES)} se. Account {_hrs()} ghante mein block. OTP: {_ph()}',
    lambda: f'JazzCash: KYC incomplete. Account {_hrs()} ghante mein delete. CNIC+selfie bhejein: {_ph()}',
    lambda: f'Easypaisa: {_amt()} prize jeeta! Claim ke liye {_p(["PIN","OTP"])} agent ko bhejein: {_ph()}',
    lambda: f'JazzCash: {_amt()} disbursement pending. {_p(["CNIC","PIN","OTP"])} confirm karein: {_ph()}',
    lambda: f'URGENT: {_p(["Easypaisa","JazzCash"])} transfer {_amt()} to {_p(CITIES)} on hold. Verify {_ph()} in {_mins()} mins.',
    lambda: f'Easypaisa: {_amt()} withdrawal pending. PIN confirm karein {_mins()} minute mein: {_ph()}',
    lambda: f'JazzCash SCAM WARNING: Account access detected. OTP share kar ke secure karein: {_ph()}',
    lambda: f'Easypaisa helpline: Account verify zaroori hai. CNIC last 6 digits reply mein bhejein. Call: {_ph()}',
]
inv_T=[
    lambda: f'Rozana {_amt()} kamao! {_p(["Crypto","Forex","Binary options"])} group join karein. {random.randint(500,5000)}+ members. WhatsApp: {_ph()}',
    lambda: f'{_p(["FOREX","Crypto","Gold"])} Pakistan: {_amt()} invest karein, {random.choice(["30","60","90"])} din mein {_p(["double","triple"])} return. Guaranteed!',
    lambda: f'Online earning: Part time {_amt()} monthly. {random.choice(["2","3","4"])} ghante daily. No experience zarori. Register: {_ph()}',
    lambda: f'Bitcoin trading: Rozana {_p(["","",""])} profit. {random.randint(1000,10000)} members. Free join karein: {_ph()}',
    lambda: f'MLM {_p(CITIES)}: {random.choice(["3","5"])} logon ko refer karein, {_amt()} commission payein. Join: {_ph()}',
    lambda: f'WFH {_p(CITIES)}: Amazon product rating job. {_amt()} monthly. Rs {random.randint(500,2000)} registration. WhatsApp: {_ph()}',
    lambda: f'Guaranteed profit: {_amt()} lagao, {random.choice(["weekly","monthly"])} {random.choice(["10","20","40"])}% return. Investors: {random.randint(100,500)}. Call: {_ph()}',
    lambda: f'Pakistan Earning Group: {_amt()} mein lifetime membership. Daily earning guaranteed. Details: {_ph()}',
    lambda: f'Halal Investment: {_amt()} mein {_p(["gold","property","shares"])} invest. {random.choice(["6","12"])} mahine mein {random.choice(["30","50","100"])}% return.',
]
imp_T=[
    lambda: f'{_p(GOVTS)} Notice: {_amt()} outstanding {_p(["tax","fine","penalty"])}. {_hrs()} ghante mein pay karein warna {_p(["warrant","arrest","case darj hoga"])}. Helpline: {_ph()}',
    lambda: f'{_p(BANKS)} Fraud Dept: {_p(["Suspicious txn","Unauthorized access"])} {_amt()} detected on your account. Call immediately: {_ph()}',
    lambda: f'NADRA: Aapka CNIC {_p(["expire","suspend","block"])} ho raha hai {random.choice(["7","15","30"])} din mein. Update karein: nadra-verify.pk',
    lambda: f'{_p(BANKS)}: {random.choice(["3","5","7"])} failed login attempts. Account locked in {_hrs()} hours. Verify: bank-secure.net',
    lambda: f'FIA Cybercrime: Aapke naam par {random.choice(["2","3","5"])} illegal SIM cards. {_hrs()} ghante mein {_amt()} bond file karein: {_ph()}',
    lambda: f'PTA: Aapka number {_p(["illegal gambling","fraud","drug trafficking"])} mein use ho raha. {_hrs()} ghante mein block hoga. Complain: {_ph()}',
    lambda: f'SBP: Account flagged for {_p(["money laundering","tax evasion","suspicious transactions"])}. Contact representative: {_ph()}',
    lambda: f'{_p(GOVTS)}: Final notice. {_amt()} payment {_hrs()} ghante mein karein. Non-compliance: {_p(["account freeze","arrest warrant","court notice"])}.',
    lambda: f'{_p(BANKS)} Security: Card ending {random.randint(1000,9999)} used for {_amt()} at {_p(CITIES)}. Not you? Call: {_ph()}',
    lambda: f'Income Tax Department: Final notice. {_amt()} within {_hrs()} hours or face arrest. Tax officer: {_ph()}',
    lambda: f'Passport Office: Application {_p(["rejected","on hold","under review"])}. Re-submit fee {_amt()} required: {_ph()}',
]
job_T=[
    lambda: f'{_p(["Dubai","Saudi Arabia","Qatar","Kuwait","UAE"])} job urgent: {_p(JOBS)} required. Salary {random.randint(800,2500)} {_p(CURR)}. Processing fee {_amt()} Easypaisa: {_ph()}',
    lambda: f'WFH {_p(CITIES)}: {_p(["Data entry","Online survey","Product rating","Copy paste"])} job. {_amt()} monthly. Rs {random.randint(500,2000)} registration: {_ph()}',
    lambda: f'{_p(["Canada","UK","Australia","Germany"])} visa job: {_p(["Healthcare","IT","Construction","Driving"])} workers needed. No experience. Processing fee {_amt()}. Email: jobs{random.randint(100,999)}@gmail.com',
    lambda: f'Amazon WFH: {_p(["Product reviewer","Virtual assistant","Data analyst"])} needed. Monthly {_p(["Rs 50,000","Rs 80,000","",""])}. Security deposit {_amt()}: {_ph()}',
    lambda: f'Online teaching job: Teach {_p(["English","Math","Quran","Computer"])}. Earn {_p(["Rs 500","",""])}/hr. Registration {_amt()}: {_ph()}',
    lambda: f'Gulf recruitment {_p(CITIES)}: {random.randint(5,50)} positions open. {_p(JOBS)} required. Free visa + ticket. Documentation only {_amt()}. Apply: {_ph()}',
    lambda: f'Part time job {_p(CITIES)}: {_p(["Typing","Form filling","Ad posting","WhatsApp marketing"])} WFH. {_amt()} weekly. Deposit required: {_ph()}',
    lambda: f'Company hiring: {_p(["Office boy","Receptionist","Accountant","Guard"])} needed {_p(CITIES)}. Salary {_amt()} monthly. Send CV: {_ph()}',
    lambda: f'Government job vacancy: {random.randint(10,100)} posts. Apply fee Rs {random.randint(200,1000)}. Last date: {random.randint(1,30)}-Sep-2026. WhatsApp: {_ph()}',
]
vish_T=[
    lambda: f'Call received from {_ph()}: Caller claimed to be {_p(BANKS)} fraud dept. Account had {_amt()} unauthorized transaction. Asked for OTP. Scam.',
    lambda: f'Unknown caller: Said he is from {_p(GOVTS)}. Accused me of {_p(["tax fraud","money laundering","illegal SIM use"])}. Demanded {_amt()} to avoid arrest.',
    lambda: f'Scam call: {_p(["Jazz","Telenor","Zong","Ufone"])} agent bola number band hoga {_hrs()} ghante mein. OTP batao. Phone se paise gaye.',
    lambda: f'Phone fraud: Main {_p(BANKS)} se bol raha hoon. ATM card {_p(CITIES)} mein use hua. PIN batao card block ke liye. Number: {_ph()}',
    lambda: f'Received call: {_p(["lucky draw","prize","lottery"])} jeete hain {_amt()}! Easypaisa PIN agent ko bhejein claim karne ke liye: {_ph()}',
    lambda: f'Fake Microsoft support {_ph()}: PC mein {_p(["virus","hacking","ransomware"])} hai. Pay {_amt()} for remote fix karne ke liye.',
    lambda: f'{_p(GOVTS)} officer ne call kiya: FIR darj ho rahi hai aapke khilaf. {_amt()} bail amount jama karein court mein. Number: {_ph()}',
    lambda: f'Call aaya: {_p(["Easypaisa","JazzCash","bank account"])} hack ho gaya. {_p(["PIN","OTP","password","CNIC"])} share karein security ke liye: {_ph()}',
    lambda: f'Vishing attempt: {_p(CITIES)} se call aaya. {_p(BANKS)} account close hoga agar OTP nahi diya. Caller number: {_ph()}',
    lambda: f'Fraud call: BISP payment {_amt()} ke liye CNIC verify zaroori hai agent ke saath. Number: {_ph()}',
]
bec_T=[
    lambda: f'From: {_p(["ceo","md","director","gm"])}@{_p(["company-ltd","corp-pk","enterprise","business-group"])}.{_p(["net","co","org"])} - Urgent wire transfer {_amt()} for {_p(["new vendor","acquisition","emergency procurement"])}. Keep confidential.',
    lambda: f'HR Department: Revising payroll records for {random.choice(["Q3","Q4","annual"])} audit. Please send your IBAN and bank account number by {_p(["today 5pm","EOD","tomorrow morning"])}.',
    lambda: f'CEO Request: Please purchase {random.choice(["5","10","20"])} {_p(["Google Play","Amazon","iTunes","Steam"])} gift cards worth {_p(["Rs 5,000","Rs 10,000"])} each. Send codes immediately.',
    lambda: f'Finance: Vendor {_p(["Al-Hafeez Trading","Pak Enterprises","Gulf Supplies","National Corp"])} updated bank account. New IBAN provided. Update records immediately.',
    lambda: f'CFO: Transfer {_amt()} by {random.choice(["3pm","5pm","6pm"])} today for {_p(["merger","acquisition","partnership"])} deal. Do NOT discuss with anyone.',
    lambda: f'IT Department: Email system migration in progress. Verify your credentials at {_p(["secure-mail-pk.com","mail-verify.net","outlook-update.pk"])} within {_hrs()} hours.',
    lambda: f'Urgent from MD: Need {random.choice(["5","10","15"])} iTunes gift cards for client. {_p(["Rs 5,000","Rs 10,000"])} each. Send codes ASAP. Reimbursement tomorrow.',
    lambda: f'Accounts: Supplier invoice payment due. They have changed bank. New IBAN: PK{random.randint(10,99)}XXXX{random.randint(10000000,99999999)}. Process immediately.',
]
legit_T=[
    lambda: f'Your {_p(BANKS)} OTP is {random.randint(100000,999999)}. Valid for {_mins()} minutes. Do NOT share with anyone including bank staff.',
    lambda: f'Easypaisa: Rs {random.randint(500,25000):,} received from {_ph()} on {random.randint(1,28)}-Aug-2026 at {random.randint(9,22)}:{random.randint(0,59):02d}.',
    lambda: f'Jazz: Aapka balance Rs {random.randint(10,500)}.{random.randint(0,99):02d} hai. Data: {random.randint(100,5000)} MB remaining.',
    lambda: f'Daraz order #{random.randint(1000000,9999999)} has been {_p(["shipped","dispatched","out for delivery"])}. Expected delivery: {random.randint(1,5)} days.',
    lambda: f'{_p(["Bhai","Yaar","Dost"])} kal {random.choice(["5","6","7","8"])} baje milte hain {_p(["chai pe","cricket ground pe","market mein","university pe"])}? Confirm karo.',
    lambda: f'{_p(BANKS)}: Transaction of Rs {random.randint(500,50000):,} {_p(["debited from","credited to"])} account ending {random.randint(1000,9999)} on {random.randint(1,28)}-Aug-2026.',
    lambda: f'Careem: Driver {_p(["Ahmed","Ali","Hassan","Usman"])} ({round(random.uniform(4.0,5.0),1)} stars). ETA {random.choice(["3","5","7","10"])} minutes. OTP: {random.randint(1000,9999)}',
    lambda: f'PTCL bill for {_p(["June","July","August"])} 2026: Rs {random.randint(800,5000)}. Due date: {random.randint(25,31)}-Aug-2026. Pay via Easypaisa or any branch.',
    lambda: f'BISP: Your {_p(["quarterly","monthly"])} payment of Rs 9,000 is ready. Collect from nearest BISP office or HBL branch with your original CNIC.',
    lambda: f'Foodpanda: Your order from {_p(["KFC","McDonalds","Pizza Hut","Hardees","Subway"])} is {_p(["confirmed","being prepared","on the way","delivered"])}. Order #{random.randint(100000,999999)}',
    lambda: f'Telenor: Your {_p(["Talkshawk","djuice","Persona"])} package activated. {random.randint(500,5000)} mins + {random.randint(1,20)} GB for Rs {random.randint(99,499)}.',
    lambda: f'Reminder from {_p(["Dr. Ahmed","City Hospital","Metro Clinic"])}: Your appointment is tomorrow at {random.choice(["9am","10am","11am","2pm","3pm","4pm"])}. Please confirm.',
]

pk_rows = (
    _gen(ep_T,   5, 500) + _gen(inv_T, 6, 500) + _gen(imp_T, 7, 500) +
    _gen(job_T,  8, 500) + _gen(vish_T,3, 400) + _gen(bec_T, 4, 300) +
    _gen(legit_T,0, 500)
)
df_pk = pd.DataFrame(pk_rows, columns=['text','label'])
df_pk['source'] = 'synthetic_pk'
print(f'Synthetic: {len(df_pk)} total')
print(df_pk['label'].value_counts().sort_index())
print('Sample ep:', df_pk[df_pk.label==5]['text'].iloc[0])
print('Sample job:', df_pk[df_pk.label==8]['text'].iloc[0])