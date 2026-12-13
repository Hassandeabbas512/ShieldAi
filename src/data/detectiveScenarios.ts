/**
 * ShieldAI Scam Detective Scenarios
 *
 * Users tap on suspicious words/phrases within messages to identify
 * red flags. Includes both scam AND legitimate messages so users
 * learn evidence-based decisions, not blind classification.
 */

export type RedFlagType = 'urgency' | 'authority' | 'link' | 'request' | 'threat' | 'tooGood' | 'impersonation' | 'payment' | 'emotional' | 'generic';

export interface RedFlag {
  text: string;
  type: RedFlagType;
  explanation: string;
  explanationUrdu: string;
}

export interface DetectiveScenario {
  id: string;
  icon: string;
  category: string;
  title: string;
  titleUrdu: string;
  type: 'sms' | 'whatsapp' | 'call' | 'email';
  sender: string;
  message: string;
  time: string;
  isScam: boolean;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  redFlags: RedFlag[];
  safeIndicators?: { text: string; explanation: string }[];
  coachingTip: string;
  coachingTipUrdu: string;
}

export const RED_FLAG_TYPE_META: Record<RedFlagType, { label: string; icon: string; color: string }> = {
  urgency: { label: 'Urgency / Pressure', icon: '⏰', color: '#EF4444' },
  authority: { label: 'Fake Authority', icon: '👑', color: '#8B5CF6' },
  link: { label: 'Suspicious Link', icon: '🔗', color: '#3B82F6' },
  request: { label: 'Info / Credential Request', icon: '🔒', color: '#F59E0B' },
  threat: { label: 'Threat / Intimidation', icon: '🚨', color: '#DC2626' },
  tooGood: { label: 'Too Good To Be True', icon: '🎁', color: '#EC4899' },
  impersonation: { label: 'Impersonation', icon: '🎭', color: '#6366F1' },
  payment: { label: 'Payment Request', icon: '💰', color: '#F97316' },
  emotional: { label: 'Emotional Manipulation', icon: '💔', color: '#E11D48' },
  generic: { label: 'Generic / Suspicious', icon: '⚠️', color: '#F59E0B' },
};

export const DETECTIVE_SCENARIOS: DetectiveScenario[] = [
  {
    id: 'det-bank-1', icon: '🏦', category: 'Bank Impersonation',
    title: 'Suspicious Bank SMS', titleUrdu: 'Bank ka suspicious SMS',
    type: 'sms', sender: 'HBL Alert', time: '2:34 PM', isScam: true, difficulty: 'Beginner',
    message: 'URGENT: Your HBL account has been suspended due to suspicious activity. Verify immediately or your account will be permanently closed. Click here: http://hbl-verify-pk.net/secure',
    redFlags: [
      { text: 'URGENT', type: 'urgency', explanation: 'Scammers use urgency to make you panic and act without thinking. Real banks do not send urgent SMS demanding immediate action.', explanationUrdu: 'Scam log urgency use karte hain taake aap ghabra kar bina soche action lein.' },
      { text: 'suspended', type: 'threat', explanation: 'Threat of account suspension creates fear. Banks send formal written notices.', explanationUrdu: 'Account suspend karna dar paida karta hai. Bank formal notice bhejti hai.' },
      { text: 'permanently closed', type: 'threat', explanation: 'Escalating the threat to increase pressure. This is a manipulation tactic.', explanationUrdu: 'Permanent closure ka dar pressure barhata hai. Yeh manipulation hai.' },
      { text: 'http://hbl-verify-pk.net/secure', type: 'link', explanation: 'This URL looks like HBL but is NOT hbl.com.pk. The real HBL domain is hbl.com.pk.', explanationUrdu: 'Yeh URL HBL jaisa lagta hai par asli domain hbl.com.pk hai.' },
    ],
    coachingTip: 'Always check the domain name in links. Real bank URLs end in the official domain (hbl.com.pk, not hbl-verify-pk.net).',
    coachingTipUrdu: 'Link mein domain name hamesha check karo.',
  },
  {
    id: 'det-legit-1', icon: '✅', category: 'Legitimate Message',
    title: 'Real Bank OTP', titleUrdu: 'Asli bank OTP',
    type: 'sms', sender: 'HBL', time: '4:12 PM', isScam: false, difficulty: 'Beginner',
    message: 'Your HBL OTP is 847291. Valid for 5 minutes. Do not share this code with anyone including HBL staff. This code is for your transaction of Rs 5,000 to Gul Electronics.',
    redFlags: [],
    safeIndicators: [
      { text: 'Your HBL OTP is 847291', explanation: 'Standard OTP format with a 6-digit code and clear purpose.' },
      { text: 'Do not share this code with anyone', explanation: 'Real banks tell you NOT to share. Scammers ask you TO share.' },
      { text: 'transaction of Rs 5,000 to Gul Electronics', explanation: 'Real OTPs include transaction details so you know what you are approving.' },
    ],
    coachingTip: 'Real OTP messages tell you NOT to share, include transaction details, and never ask you to click links.',
    coachingTipUrdu: 'Asli OTP messages batate hain ke share nahi karna, transaction details hoti hain.',
  },
  {
    id: 'det-easypaisa-1', icon: '📱', category: 'Wallet Fraud',
    title: 'Easypaisa PIN Request', titleUrdu: 'Easypaisa PIN mangna',
    type: 'sms', sender: 'Easypaisa', time: '1:08 PM', isScam: true, difficulty: 'Beginner',
    message: 'EASYPAISA: Aapka account suspicious activity ki wajah se block ho gaya. Reactivate karne ke liye apna 4-digit PIN is number par bhejein: 0301-XXXXXXX. 10 minute mein account delete ho jayega.',
    redFlags: [
      { text: 'block ho gaya', type: 'threat', explanation: 'Creates fear of losing access. Real Easypaisa blocks are communicated through the app.', explanationUrdu: 'Access kho ne ka dar. Asli Easypaisa block app mein batata hai.' },
      { text: 'apna 4-digit PIN is number par bhejein', type: 'request', explanation: 'Easypaisa NEVER asks for your PIN. PIN is only entered in the app itself.', explanationUrdu: 'Easypaisa kabhi PIN nahi maangta. PIN sirf app mein enter hota hai.' },
      { text: '0301-XXXXXXX', type: 'request', explanation: 'A personal mobile number, not official Easypaisa helpline (39222).', explanationUrdu: 'Personal number hai, official helpline 39222 nahi.' },
      { text: '10 minute mein account delete', type: 'urgency', explanation: 'Artificial deadline. Real accounts are never deleted in 10 minutes.', explanationUrdu: 'Panic ke liye deadline. Accounts 10 minute mein delete nahi hote.' },
    ],
    coachingTip: 'No legitimate service ever asks for your PIN via SMS, call, or WhatsApp.',
    coachingTipUrdu: 'Koi legit service PIN nahi maangti. PIN mangta hai toh scam hai.',
  },
  {
    id: 'det-prize-1', icon: '🎁', category: 'Prize Scam',
    title: 'Lottery Win WhatsApp', titleUrdu: 'Lottery jeet WhatsApp',
    type: 'whatsapp', sender: '+92 333 9876543', time: '10:15 AM', isScam: true, difficulty: 'Beginner',
    message: 'Mubarak ho! Aap ne humari lucky draw mein Rs 10,00,000 jeet liya hai! Processing fee Rs 5,000 Easypaisa par bhejein. 24 ghante mein claim nahi kiya to inaam cancel ho jayega.',
    redFlags: [
      { text: 'Rs 10,00,000 jeet liya hai', type: 'tooGood', explanation: 'You did not enter any lucky draw. You cannot win a lottery you never entered.', explanationUrdu: 'Aap ne koi lucky draw mein hissa nahi liya. Jeet kaise ho sakta hai?' },
      { text: 'Processing fee Rs 5,000', type: 'payment', explanation: 'Real prizes never require fees. This is advance-fee scam.', explanationUrdu: 'Asli inaam ke liye fee nahi chahiye.' },
      { text: '24 ghante mein claim nahi kiya', type: 'urgency', explanation: 'Artificial deadline. Real prize organizations give weeks to claim.', explanationUrdu: 'Panic ke liye deadline. Real inaam hafta dete hain.' },
    ],
    coachingTip: 'If you did not buy a lottery ticket, you did not win. Never pay any fee to receive a prize.',
    coachingTipUrdu: 'Ticket kharida nahi, toh jeet bhi nahi. Inaam ke liye fee kabhi nahi.',
  },
  {
    id: 'det-job-1', icon: '💼', category: 'Job Scam',
    title: 'Dubai Job Offer', titleUrdu: 'Dubai naukri offer',
    type: 'whatsapp', sender: 'Gulf Jobs HR', time: '9:45 AM', isScam: true, difficulty: 'Intermediate',
    message: 'Dubai job offer! Position: Driver. Salary: 2500 AED + accommodation. Free visa + ticket. Only Rs 12,000 documentation charges. Send CNIC copy + 2 photos + Easypaisa receipt. Limited seats!',
    redFlags: [
      { text: 'Rs 12,000 documentation charges', type: 'payment', explanation: 'Real employers never ask for money before hiring.', explanationUrdu: 'Asli employer hire karne se pehle paise nahi maangta.' },
      { text: 'Send CNIC copy', type: 'request', explanation: 'Your CNIC goes to criminals for identity theft.', explanationUrdu: 'CNIC criminal ke paas jata hai.' },
      { text: 'Easypaisa receipt', type: 'payment', explanation: 'Payment via mobile wallet, not company account.', explanationUrdu: 'Mobile wallet payment, company account nahi.' },
      { text: 'Limited seats', type: 'urgency', explanation: 'Creates FOMO to make you act quickly.', explanationUrdu: 'FOMO create karta hai.' },
    ],
    coachingTip: 'Real employers never ask for money before hiring. They have company emails, conduct interviews, and are verifiable.',
    coachingTipUrdu: 'Asli employer paise nahi maangta, company email hota hai, interview hota hai.',
  },
  {
    id: 'det-parcel-1', icon: '📦', category: 'Parcel Scam',
    title: 'Customs Fee SMS', titleUrdu: 'Customs fee SMS',
    type: 'sms', sender: 'TCS-Track', time: '3:20 PM', isScam: true, difficulty: 'Beginner',
    message: 'Your parcel #PK4829 is on hold. Customs fee Rs 250 must be paid. Pay now: http://tcs-customs-pk.net/pay or call 0300-XXXXXXX.',
    redFlags: [
      { text: 'http://tcs-customs-pk.net/pay', type: 'link', explanation: 'Not the real TCS website (tcs.com.pk). The .net domain is a look-alike.', explanationUrdu: 'Asli TCS tcs.com.pk hai, yeh .net look-alike hai.' },
      { text: 'Rs 250 must be paid', type: 'payment', explanation: 'Customs fees are paid to customs, not courier companies. Never via SMS links.', explanationUrdu: 'Customs fee customs ko pay hota hai, courier ko nahi.' },
      { text: '0300-XXXXXXX', type: 'request', explanation: 'Personal mobile number, not TCS official helpline.', explanationUrdu: 'Personal number, TCS helpline nahi.' },
    ],
    coachingTip: 'If you did not order anything, there is no parcel. Always track on the official app.',
    coachingTipUrdu: 'Order nahi kiya toh parcel bhi nahi. Official app par track karo.',
  },
  {
    id: 'det-fbr-1', icon: '🏛️', category: 'Govt Impersonation',
    title: 'FBR Tax Threat', titleUrdu: 'FBR tax dhamki',
    type: 'call', sender: '+92 51 2345678', time: 'Incoming call', isScam: true, difficulty: 'Intermediate',
    message: 'Main FBR se bol raha hoon. Aap par Rs 1,20,000 ka tax outstanding hai. 2 ghante mein payment nahi ki to court summons aur arrest warrant issue ho jayega. Fori action karein.',
    redFlags: [
      { text: 'Main FBR se bol raha hoon', type: 'impersonation', explanation: 'Claims government authority without any official notice number. FBR does not call about taxes.', explanationUrdu: 'Sarkari authority ka daawa bina notice ke. FBR call nahi karta.' },
      { text: '2 ghante mein', type: 'urgency', explanation: 'Extreme urgency. Real tax notices give 15-30 days. No agency gives 2 hours.', explanationUrdu: 'Asli notice 15-30 din deti hai, 2 ghante nahi.' },
      { text: 'arrest warrant', type: 'threat', explanation: 'Threat of arrest to create panic. FBR does not issue arrest warrants over the phone.', explanationUrdu: 'Arrest ki dhamki panic ke liye. FBR phone par warrant nahi issue karta.' },
      { text: 'Fori action karein', type: 'urgency', explanation: 'Pushing for immediate payment without verification time.', explanationUrdu: 'Verify ka time nahi deta. Scam ki nishani.' },
    ],
    coachingTip: 'Government agencies send written notices by mail. They give 15+ days. They never threaten arrest over the phone.',
    coachingTipUrdu: 'Sarkari agency mail mein notice bhejti hai. 15+ din deti hai. Phone par arrest nahi kar sakti.',
  },
  {
    id: 'det-legit-2', icon: '📨', category: 'Legitimate Message',
    title: 'Real Transaction Alert', titleUrdu: 'Asli transaction alert',
    type: 'sms', sender: 'JazzCash', time: '2:35 PM', isScam: false, difficulty: 'Intermediate',
    message: 'JazzCash: Rs 2,500 received from 0300-1234567 on 21-Aug-2026 at 14:35. Balance: Rs 4,750. Transaction ID: EP123456789. For help call 4444.',
    redFlags: [],
    safeIndicators: [
      { text: 'Rs 2,500 received from 0300-1234567', explanation: 'Includes sender number and amount — standard format.' },
      { text: 'on 21-Aug-2026 at 14:35', explanation: 'Specific date and timestamp. Scam messages often lack precise timestamps.' },
      { text: 'Balance: Rs 4,750', explanation: 'Shows your current balance — only possible from your real wallet provider.' },
      { text: 'For help call 4444', explanation: 'Official short helpline number, not a personal mobile number.' },
    ],
    coachingTip: 'Real alerts include: sender details, exact timestamp, transaction ID, current balance, and official helpline.',
    coachingTipUrdu: 'Asli alert mein: sender details, exact time, transaction ID, balance, official helpline.',
  },
  {
    id: 'det-tech-1', icon: '💻', category: 'Tech Support',
    title: 'Fake Tech Support Call', titleUrdu: 'Fake tech support call',
    type: 'call', sender: '+92 21 34567890', time: 'Incoming call', isScam: true, difficulty: 'Intermediate',
    message: 'Assalam o Alaikum, main PTCL/Windows support se bol raha hoon. Aapke internet connection mein virus detect hua hai. Remote access de dein taake hum fix kar sakein. AnyDesk app install kar lein warna internet permanently disconnect ho jayega.',
    redFlags: [
      { text: 'virus detect hua hai', type: 'impersonation', explanation: 'No internet provider can detect viruses on your device remotely.', explanationUrdu: 'Koi provider remotely virus detect nahi kar sakta.' },
      { text: 'Remote access de dein', type: 'request', explanation: 'Remote access gives full control of your phone to a stranger. They see banking apps, OTPs, everything.', explanationUrdu: 'Remote access se stranger ko phone ka full control mil jata hai.' },
      { text: 'AnyDesk app install kar lein', type: 'request', explanation: 'AnyDesk is real but scammers abuse it. Never install for unknown callers.', explanationUrdu: 'AnyDesk real hai par scam log galat use karte hain.' },
      { text: 'internet permanently disconnect', type: 'threat', explanation: 'PTCL cannot and will not permanently disconnect you for a virus.', explanationUrdu: 'PTCL virus ki wajah se disconnect nahi karega.' },
    ],
    coachingTip: 'No tech company calls about viruses. They cannot detect viruses remotely. Hang up if asked for remote access.',
    coachingTipUrdu: 'Koi tech company virus ke baare mein call nahi karti. Remote access maange toh phone rakh do.',
  },
  {
    id: 'det-investment-1', icon: '📈', category: 'Investment Scam',
    title: 'Crypto Trading Group', titleUrdu: 'Crypto trading group',
    type: 'whatsapp', sender: 'Crypto Earn PK', time: '11:30 AM', isScam: true, difficulty: 'Advanced',
    message: 'Rozana Rs 5,000 ghar baithe kamao! Hamari crypto trading team join karein. 1000+ members pehle se earn kar rahe hain. Sirf Rs 10,000 se start. WhatsApp group: bit.ly/crypto-earn-pk. Limited time offer!',
    redFlags: [
      { text: 'Rozana Rs 5,000 ghar baithe kamao', type: 'tooGood', explanation: 'Guaranteed daily income from home is a Ponzi scheme hook. Real trading has no guarantees.', explanationUrdu: 'Guaranteed daily income Ponzi scheme hai.' },
      { text: '1000+ members pehle se earn', type: 'emotional', explanation: 'Social proof manipulation. These are fake testimonials.', explanationUrdu: 'Social proof manipulation. Fake testimonials hain.' },
      { text: 'bit.ly/crypto-earn-pk', type: 'link', explanation: 'Shortened URLs hide the real destination. Legit platforms have proper websites.', explanationUrdu: 'Short URL asli destination chhupate hain.' },
      { text: 'limited time offer', type: 'urgency', explanation: 'Creates FOMO. Real investment opportunities do not expire in hours.', explanationUrdu: 'FOMO create karta hai.' },
    ],
    coachingTip: 'Ask: Is this SECP registered? Real investment companies are registered with SECP. Check secp.gov.pk.',
    coachingTipUrdu: 'Poocho: SECP registered hai? secp.gov.pk par check karo.',
  },
  {
    id: 'det-romance-1', icon: '💕', category: 'Romance Scam',
    title: 'Online Relationship Request', titleUrdu: 'Online rishta paise mangna',
    type: 'whatsapp', sender: 'Sarah', time: '8:45 PM', isScam: true, difficulty: 'Advanced',
    message: 'Jaan, I miss you so much. My visa processing fee is due tomorrow - Rs 35,000. My employer will hold my salary until it paid. Please help me, I will return it next week. I love you so much. Please jaan, trust me.',
    redFlags: [
      { text: 'visa processing fee is due tomorrow', type: 'urgency', explanation: 'Sudden urgent financial need with tight deadline.', explanationUrdu: 'Achanak urgent paise ki zaroorat.' },
      { text: 'Rs 35,000', type: 'payment', explanation: 'Specific amount requested. Scammers start small and escalate.', explanationUrdu: 'Specific amount. Scammer chote se start karte hain.' },
      { text: 'I will return it next week', type: 'emotional', explanation: 'Promise of repayment builds trust. Money is never returned.', explanationUrdu: 'Wapsi ka wada. Paise kabhi wapas nahi aate.' },
      { text: 'I love you so much', type: 'emotional', explanation: 'Love bombing to create obligation before asking for money.', explanationUrdu: 'Love bombing se obligation create karte hain.' },
    ],
    coachingTip: 'Never send money to someone you have not met in person. Ask for a video call.',
    coachingTipUrdu: 'Jise miley nahi usko paise nahi bhejne. Video call karo.',
  },
];