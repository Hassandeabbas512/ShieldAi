/**
 * ShieldAI Gamification + Assessment Data
 *
 * Badges, achievement levels, daily challenges, and pre/post
 * training assessments for measuring learning effectiveness.
 */

// === BADGES ===

export interface Badge {
  id: string;
  name: string;
  nameUrdu: string;
  description: string;
  descriptionUrdu: string;
  icon: string;
  category: string;
  points: number;
}

export const BADGES: Badge[] = [
  { id: 'first-detective', name: 'First Detective', nameUrdu: 'Pehla Detective', description: 'Complete your first Scam Detective scenario', descriptionUrdu: 'Pehla Scam Detective complete karo', icon: '🔍', category: 'detective', points: 50 },
  { id: 'streak-3', name: 'Sharp Eye', nameUrdu: 'Tez Nazar', description: '3 correct choices in a row', descriptionUrdu: '3 sahi faisla lagatar', icon: '🔥', category: 'streak', points: 75 },
  { id: 'streak-7', name: 'Scam Shield', nameUrdu: 'Scam Shield', description: '7 correct choices in a row', descriptionUrdu: '7 sahi faisla lagatar', icon: '🛡️', category: 'streak', points: 150 },
  { id: 'all-categories', name: 'Category Master', nameUrdu: 'Category Master', description: 'Complete at least one module in every category', descriptionUrdu: 'Har category mein ek module complete karo', icon: '🏆', category: 'completion', points: 200 },
  { id: 'detective-master', name: 'Detective Master', nameUrdu: 'Detective Master', description: 'Find all red flags in 5 detective scenarios', descriptionUrdu: '5 detective scenarios mein sab red flags dhundo', icon: '🕵️', category: 'detective', points: 150 },
  { id: 'legit-expert', name: 'Evidence Expert', nameUrdu: 'Evidence Expert', description: 'Correctly identify 3 legitimate messages as safe', descriptionUrdu: '3 asli messages ko safe correctly pehchano', icon: '✅', category: 'discernment', points: 100 },
  { id: 'no-mistakes', name: 'Flawless', nameUrdu: 'Be-daagh', description: 'Complete a module with zero wrong choices', descriptionUrdu: 'Bina kisi ghalat faisle ke module complete karo', icon: '💎', category: 'perfection', points: 100 },
  { id: 'daily-7', name: 'Weekly Warrior', nameUrdu: 'Weekly Warrior', description: 'Complete daily challenges 7 days in a row', descriptionUrdu: '7 din lagatar daily challenge complete karo', icon: '📅', category: 'consistency', points: 175 },
  { id: 'pre-assessment', name: 'Pre-Test Done', nameUrdu: 'Pre-Test Mukammal', description: 'Complete the pre-training assessment', descriptionUrdu: 'Pre-training assessment complete karo', icon: '📝', category: 'assessment', points: 50 },
  { id: 'post-assessment', name: 'Graduate', nameUrdu: 'Graduate', description: 'Complete the post-training assessment', descriptionUrdu: 'Post-training assessment complete karo', icon: '🎓', category: 'assessment', points: 100 },
  { id: 'improved-score', name: 'Improved!', nameUrdu: 'Behtar!', description: 'Score higher on post-test than pre-test', descriptionUrdu: 'Post-test mein pre-test se behtar score karo', icon: '📈', category: 'assessment', points: 150 },
  { id: 'all-modules', name: 'Grand Master', nameUrdu: 'Grand Master', description: 'Complete all 10 interactive modules', descriptionUrdu: 'Saare 10 modules complete karo', icon: '👑', category: 'completion', points: 500 },
];

// === ACHIEVEMENT LEVELS ===

export interface Level {
  level: number;
  name: string;
  nameUrdu: string;
  icon: string;
  pointsRequired: number;
}

export const LEVELS: Level[] = [
  { level: 1, name: 'Beginner', nameUrdu: 'Shuruati', icon: '🟢', pointsRequired: 0 },
  { level: 2, name: 'Aware', nameUrdu: 'Jaankar', icon: '🔵', pointsRequired: 100 },
  { level: 3, name: 'Alert', nameUrdu: 'Hoshiar', icon: '🟡', pointsRequired: 250 },
  { level: 4, name: 'Detective', nameUrdu: 'Detective', icon: '🟠', pointsRequired: 500 },
  { level: 5, name: 'Guardian', nameUrdu: 'Guardian', icon: '🔴', pointsRequired: 800 },
  { level: 6, name: 'Expert', nameUrdu: 'Expert', icon: '🟣', pointsRequired: 1200 },
  { level: 7, name: 'Grand Master', nameUrdu: 'Grand Master', icon: '👑', pointsRequired: 2000 },
];

export function getLevelFromPoints(points: number): Level {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (points >= lvl.pointsRequired) current = lvl;
  }
  return current;
}

export function getNextLevel(points: number): Level | null {
  for (const lvl of LEVELS) {
    if (points < lvl.pointsRequired) return lvl;
  }
  return null;
}

// === DAILY CHALLENGES ===

export interface DailyChallenge {
  id: string;
  title: string;
  titleUrdu: string;
  description: string;
  descriptionUrdu: string;
  type: 'detective' | 'scenario' | 'quiz';
  scenarioId: string;
  points: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

// Daily challenges rotate based on day of year
export const DAILY_CHALLENGES: DailyChallenge[] = [
  { id: 'daily-1', title: 'Spot the Fake Bank SMS', titleUrdu: 'Fake bank SMS pehchano', description: 'Can you find all 4 red flags in this bank impersonation message?', descriptionUrdu: 'Kya aap is bank fraud message ke 4 red flags dhund sakte hain?', type: 'detective', scenarioId: 'det-bank-1', points: 30, difficulty: 'Beginner' },
  { id: 'daily-2', title: 'OTP or Scam?', titleUrdu: 'OTP ya scam?', description: 'Someone is asking for your OTP. What do you do?', descriptionUrdu: 'Koi aapse OTP maang raha hai. Aap kya karenge?', type: 'scenario', scenarioId: 'otp-theft', points: 25, difficulty: 'Beginner' },
  { id: 'daily-3', title: 'Legitimate or Scam?', titleUrdu: 'Asli ya fraud?', description: 'Is this JazzCash message real or fake?', descriptionUrdu: 'Yeh JazzCash message asli hai ya fake?', type: 'detective', scenarioId: 'det-legit-2', points: 35, difficulty: 'Intermediate' },
  { id: 'daily-4', title: 'FBR on the Phone', titleUrdu: 'FBR phone par', description: 'FBR is calling about unpaid taxes. Identify the red flags.', descriptionUrdu: 'FBR tax ke baare mein call kar raha hai. Red flags pehchano.', type: 'detective', scenarioId: 'det-fbr-1', points: 40, difficulty: 'Intermediate' },
  { id: 'daily-5', title: 'Dubai Dream Job', titleUrdu: 'Dubai dream job', description: 'A WhatsApp job offer arrived. Is it real?', descriptionUrdu: 'WhatsApp par job offer aaya hai. Asli hai?', type: 'scenario', scenarioId: 'job-scam', points: 30, difficulty: 'Intermediate' },
  { id: 'daily-6', title: 'Too Good To Be True', titleUrdu: 'Bahut accha lag raha hai?', description: 'Crypto trading with guaranteed returns. Spot the manipulation.', descriptionUrdu: 'Crypto trading guaranteed returns. Manipulation pehchano.', type: 'detective', scenarioId: 'det-investment-1', points: 45, difficulty: 'Advanced' },
  { id: 'daily-7', title: 'Love or Money?', titleUrdu: 'Mohabbat ya paise?', description: 'Your online partner needs money urgently.', descriptionUrdu: 'Aapka online partner ko turant paise chahiye.', type: 'scenario', scenarioId: 'romance-scam', points: 40, difficulty: 'Advanced' },
];

export function getTodaysChallenge(): DailyChallenge {
  const dayOfYear = Math.floor(Date.now() / 86400000);
  return DAILY_CHALLENGES[dayOfYear % DAILY_CHALLENGES.length];
}

// === ASSESSMENTS ===

export interface AssessmentQuestion {
  id: string;
  category: string;
  question: string;
  questionUrdu: string;
  options: string[];
  optionsUrdu: string[];
  correctAnswer: number;
  explanation: string;
  explanationUrdu: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export const PRE_ASSESSMENT: AssessmentQuestion[] = [
  {
    id: 'pre-1', category: 'OTP', difficulty: 'easy',
    question: 'Someone calls saying they are from Easypaisa and need your OTP to deposit money. What do you do?',
    questionUrdu: 'Koi call kar ke Easypaisa se bolta hai aur OTP maangta hai. Aap kya karenge?',
    options: ['Share the OTP to receive money', 'Hang up and call 39222', 'Ask for their employee ID first', 'Share only last 4 digits'],
    optionsUrdu: ['OTP bata do', 'Phone rakh do aur 39222 par call karo', 'Pehle employee ID poocho', 'Sirf aakhri 4 digit batao'],
    correctAnswer: 1,
    explanation: 'Never share OTP with anyone. Easypaisa never calls to ask for OTP. Hang up and call 39222 to verify.',
    explanationUrdu: 'OTP kabhi kisi ke saath share nahi karna. Easypaisa OTP ke liye call nahi karta.',
  },
  {
    id: 'pre-2', category: 'Bank Impersonation', difficulty: 'easy',
    question: 'You receive an SMS from "HBL" with a link to verify your account. What is the safest action?',
    questionUrdu: '"HBL" se SMS aata hai jis mein account verify karne ka link hai. Sabse safe kya hai?',
    options: ['Click the link and verify', 'Call 111-111-111 (HBL helpline)', 'Reply with your account number', 'Forward to a friend'],
    optionsUrdu: ['Link par click karo', '111-111-111 (HBL helpline) par call karo', 'Account number reply karo', 'Dost ko forward karo'],
    correctAnswer: 1,
    explanation: 'Banks never send verification links via SMS. Always call the official helpline to check.',
    explanationUrdu: 'Bank SMS mein verify link nahi bhejti. Official helpline par call karo.',
  },
  {
    id: 'pre-3', category: 'Prize Scam', difficulty: 'easy',
    question: 'A WhatsApp message says you won Rs 10 lakh but must pay Rs 5,000 fee first. This is:',
    questionUrdu: 'WhatsApp message kehta hai aap Rs 10 lakh jeete, pehle Rs 5,000 fee do. Yeh kya hai?',
    options: ['A real prize - pay the fee', 'A scam - never pay fees for prizes', 'Ask for proof first', 'Negotiate the fee'],
    optionsUrdu: ['Asli inaam - fee do', 'Scam - inaam ke liye fee nahi', 'Pehle proof maango', 'Fee kam karo'],
    correctAnswer: 1,
    explanation: 'Real prizes never require processing fees. You cannot win a lottery you never entered.',
    explanationUrdu: 'Asli inaam ke liye fee nahi chahiye. Jis lottery mein daala nahi woh nahi jeet sakte.',
  },
  {
    id: 'pre-4', category: 'Job Scam', difficulty: 'medium',
    question: 'A recruiter on WhatsApp offers a Dubai job but asks for Rs 12,000 documentation fee upfront. You should:',
    questionUrdu: 'WhatsApp par recruiter Dubai job deta hai par Rs 12,000 documentation fee pehle maangta hai. Aap kya karenge?',
    options: ['Pay the fee - it is a great opportunity', 'Ask for company website and verify on UAE government portal', 'Send your CNIC but not the fee', 'Negotiate the fee amount'],
    optionsUrdu: ['Fee do - mauka accha hai', 'Company website maango aur UAE portal par verify karo', 'CNIC bhejo par fee nahi', 'Fee kam karne ki koshish karo'],
    correctAnswer: 1,
    explanation: 'Real employers never ask for money before hiring. Verify on the UAE Ministry of Human Resources portal.',
    explanationUrdu: 'Asli employer paise pehle nahi maangta. UAE government portal par verify karo.',
  },
  {
    id: 'pre-5', category: 'Legitimate Messages', difficulty: 'medium',
    question: 'Which of these SMS messages is most likely LEGITIMATE (not a scam)?',
    questionUrdu: 'In mein se kaunsa SMS asli (scam nahi) hone ke chances zyada hain?',
    options: ['URGENT: Click link to verify account', 'Your OTP is 847291. Do not share with anyone. Transaction: Rs 5,000 to Gul Electronics.', 'You won Rs 10 lakh! Pay Rs 5,000 fee to claim.', 'Your account is blocked. Call 0300-XXXXXXX now.'],
    optionsUrdu: ['URGENT: Link par click karo', 'OTP 847291 hai. Kisi ko batana mat. Transaction: Rs 5,000 Gul Electronics.', 'Rs 10 lakh jeete! Rs 5,000 fee do.', 'Account block hai. 0300-XXXXXXX abhi call karo.'],
    correctAnswer: 1,
    explanation: 'Real OTP messages tell you NOT to share, include transaction details, and never ask you to click links.',
    explanationUrdu: 'Asli OTP messages share nahi karne ko kehte hain, transaction details hoti hain, link nahi hota.',
  },
  {
    id: 'pre-6', category: 'Govt Impersonation', difficulty: 'medium',
    question: 'Someone calls claiming to be from FBR and says you will be arrested in 2 hours if you do not pay. What do you do?',
    questionUrdu: 'Koi FBR se bol kar ke kehta hai 2 ghante mein arrest ho jayega agar pay nahi kiya. Aap kya karenge?',
    options: ['Pay immediately to avoid arrest', 'Hang up and visit FBR office', 'Ask for their employee ID', 'Pay half now'],
    optionsUrdu: ['Turant pay karo', 'Phone rakh do aur FBR office jao', 'Employee ID poocho', 'Aadha abhi do'],
    correctAnswer: 1,
    explanation: 'FBR never demands instant phone payment or threatens arrest. Real notices come by mail with 15+ days to respond.',
    explanationUrdu: 'FBR phone par instant payment nahi maangta. Asli notice mail mein 15+ din ke saath aati hai.',
  },
  {
    id: 'pre-7', category: 'Tech Support', difficulty: 'hard',
    question: 'Someone calls saying your internet has a virus and asks you to install AnyDesk for remote access. You should:',
    questionUrdu: 'Koi call kar ke kehta hai internet mein virus hai aur AnyDesk install kar ke remote access de do. Aap kya karenge?',
    options: ['Install AnyDesk and give access', 'Hang up - no one calls about viruses', 'Ask them to send instructions by email', 'Install but do not give full access'],
    optionsUrdu: ['AnyDesk install karo', 'Phone rakh do - koi virus ke liye call nahi karta', 'Email mein instructions maango', 'Install paro full access mat do'],
    correctAnswer: 1,
    explanation: 'No tech company calls about viruses. They cannot detect viruses remotely. Never give remote access to unknown callers.',
    explanationUrdu: 'Koi tech company virus ke liye call nahi karti. Remote access kabhi mat do.',
  },
  {
    id: 'pre-8', category: 'Romance Scam', difficulty: 'hard',
    question: 'An online partner you have never met in person asks for Rs 35,000 for a visa fee. What is the safest response?',
    questionUrdu: 'Online partner jise aap kabhi miley nahi, Rs 35,000 visa fee maangta hai. Sabse safe kya hai?',
    options: ['Send the money - they will return it', 'Offer to pay the embassy directly', 'Ask for a video call to verify identity first', 'Both B and C are good options'],
    optionsUrdu: ['Paise bhej do - wapas karega', 'Embassy ko direct pay karne ki peshkash karo', 'Pehle video call karke verify karo', 'B aur C dono sahi hain'],
    correctAnswer: 3,
    explanation: 'Never send money to someone you have not met. Offer to pay directly (not to them) and ask for a video call. If they refuse both, it is a scam.',
    explanationUrdu: 'Jise miley nahi usko paise nahi bhejne. Direct pay karne ki peshkash karo aur video call karo.',
  },
];

// Post-assessment has the same questions in different order to measure improvement
export const POST_ASSESSMENT: AssessmentQuestion[] = [
  {
    id: 'post-1', category: 'OTP', difficulty: 'easy',
    question: 'You receive a call from someone claiming to be JazzCash support. They say you need to share your PIN to reactivate your account. What do you do?',
    questionUrdu: 'JazzCash support ka daawa karne wala call aata hai. PIN share karne ke liye kehta hai. Aap kya karenge?',
    options: ['Share the PIN to reactivate', 'Hang up and call 4444 (JazzCash helpline)', 'Share only the last 2 digits', 'Ask for their name first'],
    optionsUrdu: ['PIN bata do', 'Phone rakh do aur 4444 par call karo', 'Sirf 2 digit batao', 'Pehle naam poocho'],
    correctAnswer: 1,
    explanation: 'JazzCash never asks for your PIN via call. PIN is only entered in the app. Call 4444 to verify.',
    explanationUrdu: 'JazzCash PIN call par nahi maangta. PIN sirf app mein. 4444 par call karo.',
  },
  {
    id: 'post-2', category: 'Bank Impersonation', difficulty: 'easy',
    question: 'An SMS from "Meezan Bank" contains a link to verify your identity. The URL is meezanbank-secure.net. This is:',
    questionUrdu: '"Meezan Bank" se SMS mein link hai. URL meezanbank-secure.net hai. Yeh kya hai?',
    options: ['Real Meezan Bank website', 'A scam - real domain is meezanbank.com', 'Need to check by clicking', 'Probably safe if it has the bank name'],
    optionsUrdu: ['Asli Meezan Bank', 'Scam - asli domain meezanbank.com hai', 'Click kar ke check karo', 'Bank naam hai toh safe hai'],
    correctAnswer: 1,
    explanation: 'The real Meezan Bank domain is meezanbank.com. Scammers use look-alike domains with extra words like -secure.net.',
    explanationUrdu: 'Asli Meezan Bank domain meezanbank.com hai. Scammer look-alike domain use karte hain.',
  },
  {
    id: 'post-3', category: 'Prize Scam', difficulty: 'easy',
    question: 'You get a WhatsApp message: "You won Rs 5 lakh! Pay Rs 2,000 tax to claim." You never entered any contest. This is:',
    questionUrdu: 'WhatsApp: "Rs 5 lakh jeete! Rs 2,000 tax do." Aap ne koi contest mein hissa nahi liya. Yeh kya hai?',
    options: ['Real - pay the tax and claim', 'A scam - you cannot win a contest you never entered', 'Forward to check if others got it too', 'Reply asking for details'],
    optionsUrdu: ['Asli - tax do aur claim karo', 'Scam - jis contest mein daala nahi woh nahi jeet sakte', 'Forward karo dekho kisi aur ko mila', 'Reply kar ke details maango'],
    correctAnswer: 1,
    explanation: 'You cannot win a lottery you never entered. Real prizes do not require tax payments via WhatsApp.',
    explanationUrdu: 'Jis lottery mein daala nahi woh nahi jeet sakte. Asli inaam mein WhatsApp tax nahi hota.',
  },
  {
    id: 'post-4', category: 'Job Scam', difficulty: 'medium',
    question: 'A recruiter sends a WhatsApp message offering a Canada job with no interview, just Rs 50,000 processing fee. The biggest red flag is:',
    questionUrdu: 'Recruiter WhatsApp par Canada job offer karta hai bina interview, sirf Rs 50,000 fee. Sabse bara red flag kya hai?',
    options: ['No interview required', 'The salary mentioned', 'Using WhatsApp instead of email', 'The country (Canada)'],
    optionsUrdu: ['Bina interview', 'Salary', 'WhatsApp email ki jagah', 'Country (Canada)'],
    correctAnswer: 0,
    explanation: 'Real international jobs always require interviews. No legitimate employer hires without an interview.',
    explanationUrdu: 'Asli international jobs mein interview hota hai. Bina interview hiring nahi hoti.',
  },
  {
    id: 'post-5', category: 'Legitimate Messages', difficulty: 'medium',
    question: 'Which message is LEGITIMATE (safe)?',
    questionUrdu: 'Kaunsa message asli (safe) hai?',
    options: ['Your account is suspended. Click here: bank-verify.net', 'Easypaisa: Rs 2,500 received from 0300-1234567. Balance: Rs 4,750. Txn ID: EP123. Helpline: 39222', 'Congratulations! You won a prize. Pay Rs 1,000 to claim.', 'URGENT: Verify your CNIC or account closes in 1 hour. Call 0301-XXXXXXX'],
    optionsUrdu: ['Account suspend. Link click karo', 'Easypaisa: Rs 2,500 received. Balance: Rs 4,750. Txn ID: EP123. Helpline: 39222', 'Mubarak! Inaam jeeta. Rs 1,000 do.', 'URGENT: CNIC verify karo warna account band. 0301-XXXXXXX'],
    correctAnswer: 1,
    explanation: 'The Easypaisa message has: sender number, timestamp, balance, transaction ID, and official helpline (39222). These are signs of a real message.',
    explanationUrdu: 'Easypaisa message mein: sender, time, balance, txn ID, aur official helpline (39222) hai.',
  },
  {
    id: 'post-6', category: 'Govt Impersonation', difficulty: 'medium',
    question: 'NADRA calls saying your CNIC is being misused and you must pay Rs 5,000 to update records. The best action is:',
    questionUrdu: 'NADRA call kar ke kehta hai CNIC misuse ho raha hai, Rs 5,000 do record update karne ke liye. Best action kya hai?',
    options: ['Pay to protect your identity', 'Visit the nearest NADRA office in person to verify', 'Share your CNIC number over the phone', 'Pay half and visit later'],
    optionsUrdu: ['Pay karo identity bachane ke liye', 'NADRA office jao verify karne', 'Phone par CNIC bata do', 'Aadha pay karo baad mein jao'],
    correctAnswer: 1,
    explanation: 'Government offices verify in person, never by phone. Never pay government fees to personal numbers or via phone calls.',
    explanationUrdu: 'Sarkari office in person verify karta hai. Phone par fee nahi pay karna.',
  },
  {
    id: 'post-7', category: 'Tech Support', difficulty: 'hard',
    question: 'A caller claims to be from Microsoft and says your PC has a virus. They want you to visit a website to "fix" it. The correct response is:',
    questionUrdu: 'Caller Microsoft ka daawa karta hai, PC mein virus hai. Website par ja ke "fix" karne ke liye kehta hai. Sahi response kya hai?',
    options: ['Visit the website they provide', 'Hang up - Microsoft never calls about viruses', 'Ask for the website URL and check it', 'Visit but do not download anything'],
    optionsUrdu: ['Website visit karo', 'Phone rakh do - Microsoft virus ke liye call nahi karta', 'URL maango aur check karo', 'Visit karo par download mat karo'],
    correctAnswer: 1,
    explanation: 'Microsoft never makes unsolicited calls about viruses. The "fix website" would install actual malware on your device.',
    explanationUrdu: 'Microsoft kabhi virus ke liye call nahi karta. Fix website malware install karega.',
  },
  {
    id: 'post-8', category: 'Romance Scam', difficulty: 'hard',
    question: 'You have been chatting with someone online for 3 months but never met. They now need Rs 50,000 for a medical emergency. They have refused video calls twice. This is:',
    questionUrdu: '3 mahine se online chat kar rahe ho par miley nahi. Ab Rs 50,000 medical emergency ke liye chahiye. Video call 2 baar mana kar diya. Yeh kya hai?',
    options: ['A real emergency - help them', 'Likely a romance scam - never send money to someone you have not met', 'Ask for medical bills as proof', 'Send a smaller amount to help'],
    optionsUrdu: ['Asli emergency - madad karo', 'Romance scam - miley nahi usko paise nahi bhejne', 'Medical bills maango proof ke liye', 'Choti amount bhej do'],
    correctAnswer: 1,
    explanation: 'Refusing video calls + asking for money + never met = classic romance scam. Real partners can video call. Never send money to someone you have not met in person.',
    explanationUrdu: 'Video call mana + paise maangna + miley nahi = romance scam. Paise kabhi nahi bhejne.',
  },
];