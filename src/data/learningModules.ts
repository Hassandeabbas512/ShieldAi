/**
 * ShieldAI Interactive Learning Modules
 *
 * Each module simulates a real scam scenario. The user makes choices
 * and sees immediate consequences — learning by doing, not reading.
 *
 * Designed for users with limited literacy: heavy visuals, short text,
 * Roman Urdu alongside English.
 */

export interface ScamChoice {
  id: string;
  text: string;
  textUrdu: string;
  isSafe: boolean;
  icon: string;
  consequence: string;
  consequenceUrdu: string;
  severity: 'safe' | 'risky' | 'dangerous';
}

export interface LearningModule {
  id: string;
  icon: string;
  title: string;
  titleUrdu: string;
  color: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  whatYouLearn: string;
  whatYouLearnUrdu: string;
  scenario: {
    type: 'sms' | 'call' | 'whatsapp' | 'email';
    sender: string;
    message: string;
    time: string;
  };
  choices: ScamChoice[];
  takeaways: { text: string; textUrdu: string; icon: string }[];
  realLifeImpact: string;
  realLifeImpactUrdu: string;
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'bank-impersonation',
    icon: '🏦',
    title: 'Bank Impersonation',
    titleUrdu: 'Bank ka naam pe fraud',
    color: '#EF4444',
    difficulty: 'Beginner',
    duration: '3 min',
    whatYouLearn: 'How scammers pretend to be your bank and steal your money',
    whatYouLearnUrdu: 'Scam log bank ka naam use kar ke aapke paise kaise churate hain',
    scenario: {
      type: 'sms',
      sender: 'HBL Alert',
      message: 'Your HBL account has been suspended due to suspicious activity. Verify immediately: http://hbl-verify-pk.net/secure',
      time: '2:34 PM',
    },
    choices: [
      {
        id: 'a', text: 'Tap the link and enter account details', textUrdu: 'Link dabao aur details daal do', isSafe: false, icon: '🔗',
        consequence: 'The link goes to a fake HBL website. Your account number, CNIC, and password get stolen. Scammers drain your entire account within minutes.',
        consequenceUrdu: 'Yeh link fake HBL website hai. Aapka account number, CNIC aur password chura liya jata hai. Scam log account khali kar dete hain.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Call HBL official helpline 111-111-111', textUrdu: 'HBL helpline 111-111-111 par call karo', isSafe: true, icon: '📞',
        consequence: 'You called the real HBL helpline. They confirm your account is fine and report the fake SMS. Your money is safe!',
        consequenceUrdu: 'Aap ne asli HBL helpline ko call ki. Unhon ne bataya account theek hai. Aapke paise mehfooz hain!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Reply with my CNIC and account number', textUrdu: 'CNIC aur account number reply mein bhej do', isSafe: false, icon: '🪪',
        consequence: 'You just sent your CNIC and account number to a scammer. They use it to impersonate you and open fraudulent loans in your name.',
        consequenceUrdu: 'Aap ne apna CNIC aur account number scammer ko bhej diya. Woh aapke naam pe fake loans khol dete hain.',
        severity: 'dangerous',
      },
      {
        id: 'd', text: 'Delete the message and ignore', textUrdu: 'Message delete karo aur ignore karo', isSafe: true, icon: '🗑️',
        consequence: 'Good move. Banks never send links to verify accounts. You avoided a scam. But also report it to your bank so they can warn others.',
        consequenceUrdu: 'Achha kiya. Bank kabhi link nahi bhejte account verify karne ke liye. Aap scam se bach gaye!',
        severity: 'safe',
      },
    ],
    takeaways: [
      { text: 'Banks NEVER send links to verify your account', textUrdu: 'Bank kabhi account verify karne ka link nahi bhejta', icon: '🚫' },
      { text: 'Always call the official helpline to check', textUrdu: 'Hamesha official helpline par call kar ke confirm karo', icon: '📞' },
      { text: 'Never share CNIC or account number via SMS', textUrdu: 'SMS mein CNIC ya account number kabhi share nahi karo', icon: '🔒' },
    ],
    realLifeImpact: 'In Pakistan, bank impersonation scams cost victims an average of Rs 85,000 per incident. Many lose their entire savings.',
    realLifeImpactUrdu: 'Pakistan mein bank fraud se logon ko average Rs 85,000 ka nuqsan hota hai. Bahut se log apni saari savings kho dete hain.',
  },
  {
    id: 'otp-theft',
    icon: '🔐',
    title: 'OTP Theft',
    titleUrdu: 'OTP chori karna',
    color: '#F59E0B',
    difficulty: 'Beginner',
    duration: '3 min',
    whatYouLearn: 'Why sharing your OTP means losing your money instantly',
    whatYouLearnUrdu: 'OTP share karna matlab paise turant khona',
    scenario: {
      type: 'call',
      sender: '+92 300 1234567',
      message: 'Assalam o Alaikum, main Easypaisa support se bol raha hoon. Aapke account mein Rs 15,000 deposit huey hain. Verify karne ke liye aapko jo OTP aaya hai woh bata dein.',
      time: 'Incoming call',
    },
    choices: [
      {
        id: 'a', text: 'Share the OTP to receive Rs 15,000', textUrdu: 'OTP bata do taake Rs 15,000 mil jaye', isSafe: false, icon: '💬',
        consequence: 'The OTP was for YOUR account, not a deposit. The scammer uses it to transfer Rs 45,000 OUT of your Easypaisa. Gone in 10 seconds.',
        consequenceUrdu: 'OTP aapke account ke liye tha, deposit ke liye nahi. Scammer ne aapke Easypaisa se Rs 45,000 nikal liye. 10 second mein sab khatam.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Hang up and call 39222 (Easypaisa helpline)', textUrdu: 'Phone rakh do aur 39222 par call karo', isSafe: true, icon: '📞',
        consequence: 'You called the real Easypaisa helpline. They confirm no deposit was made and block the scammer number. Smart!',
        consequenceUrdu: 'Aap ne asli Easypaisa helpline ko call ki. Unhon ne bataya koi deposit nahi hua. Aapne sahi kiya!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Ask the caller for their employee ID first', textUrdu: 'Caller se pehle employee ID poocho', isSafe: false, icon: '🪪',
        consequence: 'Scammers carry fake IDs. Even if they give you a number, it is fake. They will still ask for your OTP. Never trust caller ID.',
        consequenceUrdu: 'Scam log fake ID rakhte hain. Chahe koi number dein, woh fake hai. Woh phir OTP hi mangenge. Caller ID pe bharosa nahi karna.',
        severity: 'risky',
      },
      {
        id: 'd', text: 'Share only last 4 digits of OTP', textUrdu: 'Sirf aakhri 4 digits batao', isSafe: false, icon: '🔢',
        consequence: 'Even 4 digits can be enough for scammers to brute-force the full OTP. And now they know you are willing to share — they will call again with more pressure.',
        consequenceUrdu: '4 digits se bhi scam log pura OTP guess kar sakte hain. Aur ab unhe pata hai aap share kar sakte ho — phir se call karenge.',
        severity: 'dangerous',
      },
    ],
    takeaways: [
      { text: 'NEVER share OTP with ANYONE — not even bank staff', textUrdu: 'OTP kabhi kisi ke saath share nahi karna — bank staff ke saath bhi nahi', icon: '🚫' },
      { text: 'Easypaisa helpline is 39222, JazzCash is 4444', textUrdu: 'Easypaisa helpline 39222, JazzCash 4444', icon: '📞' },
      { text: 'Real deposits do NOT need OTP verification from you', textUrdu: 'Asli deposits ke liye aapse OTP verify nahi hota', icon: '✅' },
    ],
    realLifeImpact: 'OTP theft is the #1 mobile wallet fraud in Pakistan. Victims lose an average of Rs 25,000 in a single call. Once the OTP is shared, money is transferred before you can react.',
    realLifeImpactUrdu: 'OTP theft Pakistan mein mobile wallet fraud number 1 hai. Ek call mein average Rs 25,000 chura liye jate hain. OTP share karte hi paise turant transfer ho jate hain.',
  },
  {
    id: 'prize-scam',
    icon: '🎁',
    title: 'Prize Scam',
    titleUrdu: 'Inaam ka fraud',
    color: '#8B5CF6',
    difficulty: 'Beginner',
    duration: '2 min',
    whatYouLearn: 'Why you never win prizes you never entered for',
    whatYouLearnUrdu: 'Jis competition mein aap ne hissa hi nahi liya, woh kaise jeet sakte hain',
    scenario: {
      type: 'whatsapp',
      sender: '+92 333 9876543',
      message: 'Mubarak ho! Aap ne humari lucky draw mein Rs 10,00,000 jeet liya hai! Inaam release karne ke liye Rs 5,000 processing fee Easypaisa par bhejein is number par: 0300-XXXXXXX',
      time: '10:15 AM',
    },
    choices: [
      {
        id: 'a', text: 'Pay Rs 5,000 fee to get Rs 10 lakh', textUrdu: 'Rs 5,000 fee bhej do taake Rs 10 lakh mil jaye', isSafe: false, icon: '💸',
        consequence: 'You paid Rs 5,000. Now they ask for another Rs 10,000 for tax clearance. Then another fee. The prize does not exist. You lose every rupee you send.',
        consequenceUrdu: 'Aap ne Rs 5,000 bhej diye. Ab woh Rs 10,000 tax clearance ke liye mangeinge. Phir aur fees. Inaam hai hi nahi. Jo bheja woh sab gaya.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Block and report the number', textUrdu: 'Number block kar do aur report karo', isSafe: true, icon: '🛡️',
        consequence: 'Perfect. You recognized the scam. Real prize draws never ask for fees. You saved Rs 5,000 and maybe much more!',
        consequenceUrdu: 'Bilkul sahi! Aap ne scam pehchan liya. Asli lucky draw mein fees nahi mangte. Aapne Rs 5,000 bacha liye!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Share the good news with family', textUrdu: 'Khushi family ke saath share karo', isSafe: false, icon: '👨‍👩‍👦',
        consequence: 'Your family gets excited and someone else might send the fee too. The scammer now has multiple victims from your family. Always verify before sharing.',
        consequenceUrdu: 'Aapki family khush ho jati hai aur koi aur fee bhej deta hai. Scammer ko aapki family ke aur log bhi mil gaye. Pehle verify karo, phir share karo.',
        severity: 'risky',
      },
    ],
    takeaways: [
      { text: 'You cannot win a lottery you never entered', textUrdu: 'Jis lucky draw mein daala hi nahi, woh kaise jeet sakte hain', icon: '🎯' },
      { text: 'Real prizes never require processing fees', textUrdu: 'Asli inaam ke liye processing fee nahi chahiye', icon: '🚫' },
      { text: 'Once you pay one fee, they will keep asking for more', textUrdu: 'Ek fee diya toh phir aur maangeinge', icon: '🔁' },
    ],
    realLifeImpact: 'Prize scams trap victims in a cycle of payments. Average loss is Rs 15,000-50,000. Some victims pay multiple fees hoping the prize is real.',
    realLifeImpactUrdu: 'Inaam scam mein log baar baar paise dete hain. Average loss Rs 15,000-50,000 hota hai. Kuch log sochte hain inaam asli hai aur aur paise bhejte rehte hain.',
  },
  {
    id: 'job-scam',
    icon: '💼',
    title: 'Job Scam',
    titleUrdu: 'Naukri ka fraud',
    color: '#3B82F6',
    difficulty: 'Intermediate',
    duration: '3 min',
    whatYouLearn: 'How fake job offers trick you into paying upfront fees',
    whatYouLearnUrdu: 'Fake naukri ke naam pe aapse processing fee kaise lete hain',
    scenario: {
      type: 'whatsapp',
      sender: 'Gulf Jobs HR',
      message: 'Dubai job offer for you! Position: Driver. Salary: 2500 AED + accommodation. Free visa + ticket. Only Rs 12,000 documentation charges. Send CNIC copy + 2 photos + Easypaisa receipt to confirm.',
      time: '9:45 AM',
    },
    choices: [
      {
        id: 'a', text: 'Send Rs 12,000 + CNIC to get the job', textUrdu: 'Rs 12,000 + CNIC bhej do naukri ke liye', isSafe: false, icon: '💸',
        consequence: 'After paying, the recruiter disappears. Your CNIC is now with criminals who can use it for identity theft. No job exists.',
        consequenceUrdu: 'Paise bhejne ke baad recruiter gayab ho jata hai. Aapka CNIC criminal ke paas hai jo identity theft ke liye use karega. Koi naukri hai hi nahi.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Ask for official company website and office address', textUrdu: 'Official company website aur office address poocho', isSafe: true, icon: '🏢',
        consequence: 'You asked for verification. Real recruiters provide company name, website, and physical address. This one cannot — because it is fake. You dodged the scam!',
        consequenceUrdu: 'Aap ne verify karne ke liye poocha. Asli recruiter company ka naam, website aur address deta hai. Yeh fake tha isliye nahi de sakta. Aap scam se bach gaye!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Send CNIC but do not pay the fee yet', textUrdu: 'CNIC bhej do par fee abhi nahi', isSafe: false, icon: '🪪',
        consequence: 'Your CNIC copy is now with a scammer. They open mobile SIMs, bank accounts, or take loans in your name. Never share CNIC copies with unverified contacts.',
        consequenceUrdu: 'Aapka CNIC ab scammer ke paas hai. Woh aapke naam pe SIM, bank account ya loan le sakte hain. Unverified logon ko CNIC copy kabhi nahi dena.',
        severity: 'dangerous',
      },
      {
        id: 'd', text: 'Check if the company is registered on UAE government portal', textUrdu: 'UAE government portal par company check karo', isSafe: true, icon: '🔍',
        consequence: 'Smart! The UAE Ministry of Human Resources has a free verification portal. Real companies are listed there. This company is not — confirming it is a scam.',
        consequenceUrdu: 'Hoshiar! UAE Ministry of Human Resources ka free verification portal hai. Asli companies wahan list hoti hain. Yeh company nahi hai — scam confirmed.',
        severity: 'safe',
      },
    ],
    takeaways: [
      { text: 'Real employers never ask for money before hiring you', textUrdu: 'Asli employer hire karne se pehle paise nahi maangta', icon: '🚫' },
      { text: 'Never share CNIC copies with unverified recruiters', textUrdu: 'Unverified recruiter ko CNIC copy nahi bhejni', icon: '🪪' },
      { text: 'Verify companies on official government portals', textUrdu: 'Companies ko official government portal par check karo', icon: '🔍' },
    ],
    realLifeImpact: 'Gulf job scams cost Pakistani victims Rs 10,000-50,000 each. Many also lose their CNIC to identity thieves, leading to fraudulent loans and SIM cards.',
    realLifeImpactUrdu: 'Gulf job scam se Pakistani logon ko Rs 10,000-50,000 ka nuqsan hota hai. CNIC bhi chura liya jata hai jis se fake loans aur SIM bante hain.',
  },
  {
    id: 'parcel-scam',
    icon: '📦',
    title: 'Parcel Scam',
    titleUrdu: 'Parcel delivery fraud',
    color: '#10B981',
    difficulty: 'Beginner',
    duration: '2 min',
    whatYouLearn: 'How fake delivery notifications steal your info',
    whatYouLearnUrdu: 'Fake delivery SMS se aapki info kaise churate hain',
    scenario: {
      type: 'sms',
      sender: 'TCS-Track',
      message: 'Your parcel #PK4829 is on hold at our facility. Customs fee Rs 250 must be paid to release delivery. Pay now: http://tcs-customs-pk.net/pay',
      time: '3:20 PM',
    },
    choices: [
      {
        id: 'a', text: 'Open the link and pay Rs 250', textUrdu: 'Link kholo aur Rs 250 pay karo', isSafe: false, icon: '🔗',
        consequence: 'The link installs malware that reads your SMS (including OTPs). The Rs 250 is just bait. Now they intercept every OTP and drain your bank account.',
        consequenceUrdu: 'Link malware install karta hai jo aapke SMS (including OTP) padhta hai. Rs 250 sirf trap hai. Ab woh har OTP intercept kar ke account khali kar dete hain.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Check the real TCS app or website', textUrdu: 'Asli TCS app ya website check karo', isSafe: true, icon: '📱',
        consequence: 'You checked the real TCS tracking. There is no parcel for you. The SMS was fake. You avoided malware and account theft!',
        consequenceUrdu: 'Aap ne asli TCS tracking check ki. Aapka koi parcel nahi hai. SMS fake tha. Aap malware aur account theft se bach gaye!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Call the number in the SMS to ask details', textUrdu: 'SMS wale number par call kar ke poocho', isSafe: false, icon: '📞',
        consequence: 'The number connects to a scammer who asks for your address, CNIC, and a small fee. They now have your personal info and can attempt more scams targeting you specifically.',
        consequenceUrdu: 'Number scammer ka hai jo aapse address, CNIC aur fee maangta hai. Ab unhe aapki personal info hai aur woh aapko target karenge.',
        severity: 'risky',
      },
    ],
    takeaways: [
      { text: 'Always track parcels on the official app/website', textUrdu: 'Parcel hamesha official app/website par track karo', icon: '📱' },
      { text: 'Never pay fees via links in SMS', textUrdu: 'SMS wale link se kabhi fee nahi chukani', icon: '🚫' },
      { text: 'If you did not order anything, there is no parcel', textUrdu: 'Agar kuch order hi nahi kiya toh parcel bhi nahi hai', icon: '📦' },
    ],
    realLifeImpact: 'Parcel scam links install Android malware that intercepts OTPs. Once installed, scammers see every message on your phone and can bypass any 2FA.',
    realLifeImpactUrdu: 'Parcel scam links Android malware install karte hain jo OTP intercept karta hai. Install hote hi scammer aapke phone ki har message dekh sakte hain.',
  },
  {
    id: 'govt-impersonation',
    icon: '🏛️',
    title: 'Govt Impersonation',
    titleUrdu: ' Sarkari office ka fraud',
    color: '#DC2626',
    difficulty: 'Intermediate',
    duration: '3 min',
    whatYouLearn: 'How scammers use fear of government to extort money',
    whatYouLearnUrdu: 'Scam log sarkar ka darh kar ke paise kaise nikalte hain',
    scenario: {
      type: 'call',
      sender: '+92 51 2345678',
      message: 'Main FBR se bol raha hoon. Aap par Rs 1,20,000 ka tax outstanding hai. 2 ghante mein payment nahi ki to court summons aur arrest warrant issue ho jayega. Fori action karein.',
      time: 'Incoming call',
    },
    choices: [
      {
        id: 'a', text: 'Pay immediately to avoid arrest', textUrdu: 'Arrest se bachne ke liye turant pay karo', isSafe: false, icon: '💸',
        consequence: 'FBR never demands instant payment over the phone. You just paid a scammer Rs 1.2 lakh. Real tax notices come by registered mail and give 15+ days to respond.',
        consequenceUrdu: 'FBR phone par instant payment nahi maangta. Aapne scammer ko Rs 1.2 lakh de diye. Asli tax notice registered mail aata hai aur 15+ din dete hain.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Hang up and visit the nearest FBR office', textUrdu: 'Phone rakh do aur FBR office jao', isSafe: true, icon: '🏛️',
        consequence: 'You visited the real FBR office. They confirm you have no outstanding tax. The call was fake. You saved Rs 1.2 lakh!',
        consequenceUrdu: 'Aap asli FBR office gaye. Unhon ne bataya koi tax outstanding nahi hai. Call fake thi. Aapne Rs 1.2 lakh bacha liye!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Ask for a written notice to be mailed', textUrdu: 'Likha hua notice mail karne ko kaho', isSafe: true, icon: '✉️',
        consequence: 'Real government agencies always provide written notices. The caller cannot send one because this is a scam. Asking for written proof exposes fake callers.',
        consequenceUrdu: 'Asli sarkari agency hamesha likha hua notice bhejti hai. Caller nahi bhej sakta kyunki yeh scam hai. Written notice maangne se fake caller pakda jata hai.',
        severity: 'safe',
      },
      {
        id: 'd', text: 'Give my CNIC to verify tax records', textUrdu: 'Tax record verify karne ke liye CNIC de do', isSafe: false, icon: '🪪',
        consequence: 'You gave your CNIC to a scammer. They use it to file fake tax returns, open bank accounts, and take loans in your name. Government offices verify in person, not by phone.',
        consequenceUrdu: 'Aapne CNIC scammer ko de diya. Woh aapke naam pe fake tax return, bank account, aur loan le sakte hain. Sarkari office in person verify karta hai, phone par nahi.',
        severity: 'dangerous',
      },
    ],
    takeaways: [
      { text: 'Government agencies send written notices, not phone calls', textUrdu: 'Sarkari agency likha hua notice bhejti hai, phone call nahi', icon: '✉️' },
      { text: 'Real tax notices give 15+ days, never 2 hours', textUrdu: 'Asli tax notice 15+ din deti hai, 2 ghante nahi', icon: '⏰' },
      { text: 'Never share CNIC over the phone', textUrdu: 'Phone par CNIC kabhi share nahi karna', icon: '🚫' },
    ],
    realLifeImpact: 'FBR impersonation scams have stolen Rs 50,000-5,00,000 from Pakistani victims. Scammers target older adults who are less likely to question government authority.',
    realLifeImpactUrdu: 'FBR fraud se Pakistani logon ke Rs 50,000-5,00,000 chura liye gaye. Scam log budhy logon ko target karte hain jo sarkar ko sawal nahi karte.',
  },
  {
    id: 'tech-support-scam',
    icon: '💻',
    title: 'Tech Support Scam',
    titleUrdu: 'Tech support ka fraud',
    color: '#6366F1',
    difficulty: 'Intermediate',
    duration: '3 min',
    whatYouLearn: 'How fake tech support gains remote access to your phone',
    whatYouLearnUrdu: 'Fake tech support aapke phone mein kaise access kar leta hai',
    scenario: {
      type: 'call',
      sender: '+92 21 34567890',
      message: 'Assalam o Alaikum, main PTCL/Windows support se bol raha hoon. Aapke internet connection mein virus detect hua hai. Remote access de dein taake hum fix kar sakein. AnyDesk app install kar lein.',
      time: 'Incoming call',
    },
    choices: [
      {
        id: 'a', text: 'Install AnyDesk and give remote access', textUrdu: 'AnyDesk install karo aur remote access de do', isSafe: false, icon: '🖥️',
        consequence: 'With remote access, the scammer sees everything on your phone: banking apps, OTPs, photos, contacts. They install hidden malware and can access your phone anytime, even after the call ends.',
        consequenceUrdu: 'Remote access ke saath scammer aapke phone ki har cheez dekh sakta hai: banking apps, OTP, photos, contacts. Hidden malware install kar deta hai aur baad mein bhi access kar sakta hai.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Hang up — no one calls about viruses', textUrdu: 'Phone rakh do — koi virus ke liye call nahi karta', isSafe: true, icon: '📵',
        consequence: 'Correct! Internet providers and Microsoft never call about viruses. They have no way to know if your device has one. You avoided total phone compromise.',
        consequenceUrdu: 'Sahi! Internet provider aur Microsoft kabhi virus ke liye call nahi karte. Unhe pata hi nahi hota ke device mein virus hai. Aapne phone compromise hone se bacha liya.',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Ask them to send instructions by email', textUrdu: 'Email mein instructions bhejne ko kaho', isSafe: false, icon: '📧',
        consequence: 'They send a link to a fake support page that asks you to download a fix tool. That tool is malware. Even without remote access, you have now installed the virus yourself.',
        consequenceUrdu: 'Woh fake support page ka link bhejte hain jahan fix tool download karne ko kehte hain. Woh tool malware hai. Remote access ke bina bhi aap ne khud virus install kar liya.',
        severity: 'dangerous',
      },
    ],
    takeaways: [
      { text: 'Tech companies NEVER call you about viruses', textUrdu: 'Tech companies kabhi virus ke baare mein call nahi karte', icon: '🚫' },
      { text: 'Never install AnyDesk/TeamViewer for unknown callers', textUrdu: 'Unknown caller ke liye AnyDesk/TeamViewer install nahi karna', icon: '🖥️' },
      { text: 'If your phone is slow, restart it or visit a real shop', textUrdu: 'Phone slow hai toh restart karo ya asli shop par jao', icon: '🔧' },
    ],
    realLifeImpact: 'Tech support scams give criminals full access to your phone. They read OTPs in real-time, transfer money, and sell your data. Victims lose Rs 10,000-2,00,000.',
    realLifeImpactUrdu: 'Tech support scam se criminal ko aapke phone ka full access mil jata hai. Woh real-time mein OTP padh lete hain, paise transfer karte hain. Victims Rs 10,000-2,00,000 khote hain.',
  },
  {
    id: 'wallet-fraud',
    icon: '📱',
    title: 'Wallet Fraud',
    titleUrdu: 'Easypaisa/JazzCash fraud',
    color: '#EC4899',
    difficulty: 'Beginner',
    duration: '2 min',
    whatYouLearn: 'How fake Easypaisa/JazzCash agents steal your wallet',
    whatYouLearnUrdu: 'Fake Easypaisa/JazzCash agent aapka wallet kaise khali karte hain',
    scenario: {
      type: 'sms',
      sender: 'Easypaisa',
      message: 'EASYPAISA: Aapka account suspicious activity ki wajah se temporarily block ho gaya hai. Reactivate karne ke liye apna 4-digit PIN is number par bhejein: 0301-XXXXXXX',
      time: '1:08 PM',
    },
    choices: [
      {
        id: 'a', text: 'Send my PIN to reactivate account', textUrdu: 'PIN bhej do account reactivate karne ke liye', isSafe: false, icon: '🔑',
        consequence: 'You just gave your PIN to a scammer. Within 60 seconds, they log into your Easypaisa and transfer your full balance to their account. The block was fake — your account was fine.',
        consequenceUrdu: 'Aapne PIN scammer ko de diya. 60 second mein woh aapka Easypaisa khali kar dete hain. Block fake tha — aapka account theek tha.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Call 39222 (Easypaisa helpline) to check', textUrdu: '39222 (Easypaisa helpline) par call kar ke check karo', isSafe: true, icon: '📞',
        consequence: 'You called the real helpline. They confirm your account is active and fine. They block the scammer number. Your wallet is safe!',
        consequenceUrdu: 'Aap ne asli helpline ko call ki. Unhon ne bataya account theek hai. Scammer number block kar diya. Aapka wallet mehfooz!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Reply asking who sent this message', textUrdu: 'Reply kar ke poocho yeh message kis ne bheja', isSafe: false, icon: '💬',
        consequence: 'Replying confirms your number is active. The scammer now targets you with more messages and calls. Easypaisa never asks for PIN via SMS — ever.',
        consequenceUrdu: 'Reply karne se aapka number active confirm ho jata hai. Scammer ab aur messages aur calls karega. Easypaisa kabhi SMS mein PIN nahi maangta.',
        severity: 'risky',
      },
    ],
    takeaways: [
      { text: 'Easypaisa/JazzCash NEVER ask for your PIN via SMS', textUrdu: 'Easypaisa/JazzCash SMS mein PIN kabhi nahi maangte', icon: '🚫' },
      { text: 'Your PIN is YOUR secret — no one else needs it ever', textUrdu: 'Aapka PIN sirf aapki raaz hai — kisi aur ko zaroorat hi nahi', icon: '🔒' },
      { text: 'When in doubt, call 39222 (Easypaisa) or 4444 (JazzCash)', textUrdu: 'Shak ho toh 39222 ya 4444 par call karo', icon: '📞' },
    ],
    realLifeImpact: 'Wallet fraud is the fastest-growing scam in Pakistan. Victims lose their entire balance in under 2 minutes. Average loss: Rs 8,000-40,000.',
    realLifeImpactUrdu: 'Wallet fraud Pakistan mein sabse tezi se barh raha hai. Victims ka pura balance 2 minute mein khali ho jata hai. Average loss: Rs 8,000-40,000.',
  },
  {
    id: 'investment-scam',
    icon: '📈',
    title: 'Investment Scam',
    titleUrdu: 'Investment ka fraud',
    color: '#F97316',
    difficulty: 'Advanced',
    duration: '3 min',
    whatYouLearn: 'Why guaranteed returns are always a scam',
    whatYouLearnUrdu: 'Guaranteed return hamesha scam hai',
    scenario: {
      type: 'whatsapp',
      sender: 'Crypto Earn PK',
      message: 'Rozana Rs 5,000 ghar baithe kamao! Hamari crypto trading team join karein. 1000+ members pehle se earn kar rahe hain. Sirf Rs 10,000 se start karein. WhatsApp group link: bit.ly/crypto-earn-pk',
      time: '11:30 AM',
    },
    choices: [
      {
        id: 'a', text: 'Join the group and invest Rs 10,000', textUrdu: 'Group join karo aur Rs 10,000 invest karo', isSafe: false, icon: '💸',
        consequence: 'The group shows fake screenshots of profits. You invest Rs 10,000, see fake profits, invest more. When you try to withdraw, they ask for a withdrawal fee. Then another. You never get your money back.',
        consequenceUrdu: 'Group mein fake profit screenshots hote hain. Aap Rs 10,000 lagate ho, fake profit dekhte ho, aur aur lagate ho. Withdraw karne ki koshish mein aur fee maangte hain. Paise kabhi wapas nahi miltay.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Ask: Is this SECP registered?', textUrdu: 'Poocho: Yeh SECP registered hai?', isSafe: true, icon: '🏛️',
        consequence: 'You asked the right question. Real investment companies are registered with SECP (Securities and Exchange Commission of Pakistan). This group is not. You exposed the scam!',
        consequenceUrdu: 'Aap ne sahi sawal poocha. Asli investment company SECP ke saath registered hoti hai. Yeh group nahi hai. Aap ne scam pakda!',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Forward to a friend who knows about investing', textUrdu: 'Investing janta hai us dost ko forward karo', isSafe: true, icon: '👥',
        consequence: 'Your friend recognizes it as a Ponzi scheme. These scams pay early investors with new investors money until the scheme collapses. You avoided a trap that could have cost Rs 50,000+.',
        consequenceUrdu: 'Aapke dost ne Ponzi scheme pehchan liya. Yeh scam naye investors ke paise se purane investors ko dete hain jab tak scheme crash na ho jaye. Aapne Rs 50,000+ ka nuqsan bacha liya.',
        severity: 'safe',
      },
    ],
    takeaways: [
      { text: 'Guaranteed returns do NOT exist in real investing', textUrdu: 'Asli investing mein guaranteed return nahi hota', icon: '🚫' },
      { text: 'Check SECP registration before any investment', textUrdu: 'Investment se pehle SECP registration check karo', icon: '🏛️' },
      { text: 'If 1000+ people are already earning, why tell you?', textUrdu: 'Agar 1000+ log earn kar rahe hain toh aapko kyun bata rahe hain?', icon: '🤔' },
    ],
    realLifeImpact: 'Crypto/Forex scams in Pakistan have stolen Rs 10,000-10,00,000 per victim. Many are trapped in Ponzi schemes that collapse, losing everything.',
    realLifeImpactUrdu: 'Crypto/Forex scam se Pakistan mein victims ko Rs 10,000-10,00,000 ka nuqsan hota hai. Ponzi scheme crash hone par sab kuch kho jata hai.',
  },
  {
    id: 'romance-scam',
    icon: '💕',
    title: 'Romance Scam',
    titleUrdu: 'Mohabbat ka fraud',
    color: '#E11D48',
    difficulty: 'Advanced',
    duration: '3 min',
    whatYouLearn: 'How fake online relationships drain your money',
    whatYouLearnUrdu: 'Fake online rishte kaise aapke paise kharch karte hain',
    scenario: {
      type: 'whatsapp',
      sender: 'Sarah ❤️',
      message: 'Jaan, I miss you so much. My visa processing fee is due tomorrow - Rs 35,000. My employer will hold my salary until its paid. Please help me, I will return it when I get my salary next week. I love you.',
      time: '8:45 PM',
    },
    choices: [
      {
        id: 'a', text: 'Send Rs 35,000 for the visa fee', textUrdu: 'Visa fee ke liye Rs 35,000 bhej do', isSafe: false, icon: '💸',
        consequence: 'You send the money. Next week comes and there is always another emergency: medical bill, flight ticket, customs. You never meet this person. They are using fake photos and targeting 10+ victims at once.',
        consequenceUrdu: 'Paise bhej diye. Agle hafte nayi emergency aati hai: medical bill, flight ticket, customs. Aap is shakhs se kabhi nahi milte. Yeh fake photos use karte hain aur 10+ logon ko ek saath trap karte hain.',
        severity: 'dangerous',
      },
      {
        id: 'b', text: 'Offer to book the visa directly at the embassy', textUrdu: 'Visa embassy directly book karne ki peshkash karo', isSafe: true, icon: '🏛️',
        consequence: 'You offered to pay directly instead of sending money. The person makes excuses: the agent needs cash, the embassy does not accept third-party payment. This proves they want YOUR money, not visa payment.',
        consequenceUrdu: 'Aap ne direct pay karne ki peshkash ki. Shakhs bahane banata hai: agent ko cash chahiye, embassy third-party payment nahi accept. Is se saabit hua unhe aapke paise chahiye, visa payment nahi.',
        severity: 'safe',
      },
      {
        id: 'c', text: 'Ask for a video call to verify identity', textUrdu: 'Identity verify karne ke liye video call karo', isSafe: true, icon: '📹',
        consequence: 'You asked for a video call. They refuse — camera is broken, internet is bad, phone is old. Real people can video call. Scammers cannot because they are not the person in the photos.',
        consequenceUrdu: 'Aap ne video call ki demand ki. Woh mana karte hain — camera kharab hai, internet theek nahi. Asli log video call kar sakte hain. Scammer nahi kar sakte kyunki woh photos wali shakhs nahi hain.',
        severity: 'safe',
      },
      {
        id: 'd', text: 'Send half now, half after meeting', textUrdu: 'Aadha abhi, aadha milne ke baad', isSafe: false, icon: '🤝',
        consequence: 'You still sent Rs 17,500. The scammer accepts any amount — even partial payment is profit for them. They will continue with new emergencies to get the rest.',
        consequenceUrdu: 'Aap ne Rs 17,500 bhej diye. Scammer koi bhi amount accept karta hai — partial payment bhi profit hai. Naye emergency banake baqi bhi lenge.',
        severity: 'dangerous',
      },
    ],
    takeaways: [
      { text: 'Never send money to someone you have not met in person', textUrdu: 'Jise miley nahi, usko paise nahi bhejne', icon: '🚫' },
      { text: 'Video call before any emotional or financial commitment', textUrdu: 'Paise ya feelings invest karne se pehle video call karo', icon: '📹' },
      { text: 'One emergency after another is a red flag', textUrdu: 'Ek emergency ke baad dusri — yeh danger sign hai', icon: '🚩' },
    ],
    realLifeImpact: 'Romance scams cause both financial and emotional devastation. Pakistani victims lose Rs 20,000-5,00,000. The emotional damage can last years — many victims are too ashamed to report it.',
    realLifeImpactUrdu: 'Romance scam se paise aur emotionally dono nuqsan hota hai. Pakistani victims Rs 20,000-5,00,000 khote hain. Emotional damage saalon tak rehta hai — log sharm se report nahi karte.',
  },
];
