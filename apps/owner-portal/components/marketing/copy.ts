/* All words on the public website, in English, Hindi and Odia.
   Write for an owner who may not read English well: short sentences, everyday words,
   no technical terms. Keep the three languages saying the same thing. */

export type Lang = "en" | "hi" | "or";
export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिंदी", short: "हिं" },
  { code: "or", label: "ଓଡ଼ିଆ", short: "ଓଡ଼ି" },
];

export const PHONE_DISPLAY = "+91 99381 79834";
export const PHONE_TEL = "+919938179834";
export const WHATSAPP = "919938179834";
/** Second number for calls. */
export const PHONE2_DISPLAY = "+91 97777 05759";
export const PHONE2_TEL = "+919777705759";
/** Support e-mail. */
export const SUPPORT_EMAIL = "chefoindia25@gmail.com";
export const ADDRESS = "Kanan Vihar Phase 2, KIIT Square, Bhubaneswar, Odisha";

export type FeatureKey =
  | "live"
  | "checkin"
  | "zones"
  | "route"
  | "register"
  | "alarm"
  | "leaves"
  | "recheck"
  | "sops"
  | "reports"
  | "control"
  | "honest";

interface Feature {
  tag: string;
  title: string;
  text: string;
  points: string[];
}

export interface Copy {
  nav: { features: string; tasks: string; how: string; app: string; price: string; faq: string; contact: string; signIn: string };
  call: string;
  whatsapp: string;
  /** Labels for the support e-mail and the second phone number. */
  email: string;
  callAlt: string;
  quote: string;
  hero: { badge: string; title: string; highlight: string; sub: string; trust: string[] };
  problems: { title: string; sub: string; items: { q: string; a: string }[] };
  featuresTitle: string;
  featuresSub: string;
  features: Record<FeatureKey, Feature>;
  /** The Task assign spotlight (new module). */
  tasks: {
    badge: string;
    tag: string;
    title: string;
    sub: string;
    steps: { title: string; text: string }[];
    points: string[];
    cta: string;
    mock: Record<"appTitle" | "newBadge" | "view" | "due" | "taskTitle" | "task2" | "due2" | "submit" | "photos" | "camera" | "review" | "approve" | "sendBack" | "place" | "notifTitle" | "notifBody" | "viewTask" | "portal" | "newTask" | "assignTo" | "person" | "deadline" | "proofRule" | "assignBtn" | "givenBy" | "toFinish" | "point1" | "point2" | "submitted" | "note" | "step1" | "step2" | "step3", string>;
  };
  how: { title: string; sub: string; steps: { title: string; text: string }[] };
  app: { title: string; sub: string; shots: { title: string; text: string }[] };
  /** The employee app download panel and header button. */
  download: { nav: string; title: string; sub: string; button: string; help: string; meta: string };
  who: { title: string; sub: string; items: string[] };
  numbers: { value: string; label: string }[];
  price: { title: string; sub: string; points: string[]; cta: string };
  faq: { title: string; items: { q: string; a: string }[] };
  form: {
    title: string;
    sub: string;
    name: string;
    phone: string;
    phoneHint: string;
    company: string;
    city: string;
    teamSize: string;
    interest: string;
    interests: Record<string, string>;
    message: string;
    messagePh: string;
    send: string;
    sending: string;
    okTitle: string;
    okText: string;
    error: string;
    privacy: string;
  };
  footer: { tagline: string; office: string; rights: string; product: string; company: string; legal: string };
  stickyQuote: string;
}

const en: Copy = {
  nav: { features: "Features", tasks: "Tasks", how: "How it works", app: "Staff app", price: "Price", faq: "Questions", contact: "Contact", signIn: "Sign in" },
  call: "Call now",
  whatsapp: "WhatsApp",
  email: "E-mail support",
  callAlt: "Other number",
  quote: "Get free quotation",
  hero: {
    badge: "Made in Bhubaneswar · For Indian businesses",
    title: "Know where your field staff are,",
    highlight: "and when they really work.",
    sub: "Your staff check in from their phone. You see on your mobile or computer who came on time, where they are right now, which places they visited and how many kilometres they travelled. No more calling everyone to ask.",
    trust: ["Works on any Android phone", "Location only during duty hours", "Help in Odia, Hindi and English", "Free trial, setup help by phone"],
  },
  problems: {
    title: "Sounds familiar?",
    sub: "Every owner with staff outside the office faces these problems. ChefoTrack solves them.",
    items: [
      { q: "“Sir, I went to the customer.” Did they really?", a: "See the exact route and every place they stopped, with the time." },
      { q: "The attendance register shows 9:30. They came at 11.", a: "The time is taken from our server when they press Check in — the phone clock cannot be changed to cheat." },
      { q: "You spend the whole day calling staff to ask where they are.", a: "Open the live map. Everyone is on one screen." },
      { q: "Month-end salary fights about late days and leaves.", a: "Late, early, half day, leave — all counted automatically. Download in Excel." },
    ],
  },
  featuresTitle: "Everything you need to manage staff in the field",
  featuresSub: "Watch each one play: your owner screens on the computer, and what your staff see on their phone.",
  features: {
    live: {
      tag: "Live map",
      title: "See all your staff on one map, live",
      text: "Every person who is on duty shows on the map. Green means the location is fresh. If a phone loses network, it shows the last known place and the time — we never show old data as live.",
      points: ["Updates every 30 seconds while moving", "Tap a person to see their day", "Works on your mobile and computer"],
    },
    checkin: {
      tag: "Check in · Check out",
      title: "Attendance from the phone, with location proof",
      text: "Staff press one big button to check in. The app records the place and the exact time. Their own phone shows a satellite map so they can see the location being shared.",
      points: ["Time from our server, not the phone", "Fake GPS apps are detected", "Check-in outside the office is flagged"],
    },
    zones: {
      tag: "Office & site zones",
      title: "Mark your office, warehouse and client sites",
      text: "Draw a circle around each place on the map. ChefoTrack notes when a person enters and leaves each place, and how long they stayed.",
      points: ["Unlimited places", "Entry and exit time for each visit", "Check-in allowed only inside, if you want"],
    },
    route: {
      tag: "Route & kilometres",
      title: "The full route of the day, with kilometres",
      text: "Pick any staff member and any date. See the road they took, where they stopped and for how long, and the total distance travelled — useful for travel allowance.",
      points: ["Stops with time spent", "Total km for the day", "Past days kept for 90 days or more"],
    },
    register: {
      tag: "Attendance register",
      title: "A clean attendance register, made automatically",
      text: "Present, late, half day, left early, absent, on leave — the register fills itself. Tap any day to see the check-in place, breaks and the reason for every change.",
      points: ["Late and early in hours and minutes", "Your own rules for half day", "Manual correction with a note"],
    },
    alarm: {
      tag: "Reminder & voice",
      title: "The phone reminds staff to check in",
      text: "If someone has not checked in after office time, their phone rings an alarm and speaks a reminder. When they check in, it says: “Your location is now shared with your company.” Everyone knows clearly when tracking starts and stops.",
      points: ["You choose the minutes after office time", "Quiet on holidays and leave days", "Spoken in a clear voice"],
    },
    leaves: {
      tag: "Leaves & breaks",
      title: "Leave requests and breaks, without paperwork",
      text: "Staff apply for leave in the app with dates and a reason. You approve or reject with one tap. Lunch and tea breaks are recorded with start and end time.",
      points: ["Leave balance shown to staff", "Holidays and weekly offs built in", "Break time limits"],
    },
    recheck: {
      tag: "Check in again",
      title: "Called back after checking out? They give a reason.",
      text: "If a person checks out and must work again the same day, the app asks why — more work, called back, travel for work. You get a notification with the reason, and the time in between is not counted as work.",
      points: ["Reason and note saved", "You are notified at once", "Can be switched off"],
    },
    sops: {
      tag: "SOPs & instructions",
      title: "Send rules and instructions, see who read them",
      text: "Publish your company rules — customer visit checklist, cash handling, safety. Staff get an alert on their phone and tap “I have read this”. You see who has and who has not.",
      points: ["Text, steps and photos", "Read confirmation from each person", "New rules reach phones as an alert"],
    },
    reports: {
      tag: "Reports",
      title: "Reports for salary and checking, in Excel and PDF",
      text: "Monthly attendance, late arrivals, overtime, breaks, place visits and distance. See on screen or download for your accountant.",
      points: ["Excel, PDF and CSV", "Any date range", "Filter by department or person"],
    },
    control: {
      tag: "Your rules",
      title: "You decide what your staff can do",
      text: "Every business is different. Switch features on or off for your whole company — leaves, breaks, SOPs, attendance corrections, check in again, voice and the reminder alarm.",
      points: ["One switch for each feature", "Changes reach phones within a minute", "Old records always stay"],
    },
    honest: {
      tag: "Honest tracking",
      title: "Location only during duty. Nothing hidden.",
      text: "Tracking starts at check-in and stops at check-out. While it is on, a notification stays on the staff member's phone so they always know. After duty hours, nothing is recorded. This builds trust with your team.",
      points: ["Staff accept a clear notice first", "No tracking after check-out", "Staff can see their own attendance"],
    },
  },
  tasks: {
    badge: "New",
    tag: "Task assign",
    title: "Give work. Get photo proof. Approve in one tap.",
    sub: "Assign a task to any employee with a deadline. Their phone alerts them at once. They finish the work, take 1 to 5 photos with the camera on the spot, and send it. You check the photos, see when and where they were taken, then approve or send it back.",
    steps: [
      { title: "Assign", text: "Task name, details, key points, files or photos, and a deadline. Give it to one person or to many at once." },
      { title: "Phone alerts", text: "The employee gets a highlighted notification and sees the task on the home screen with a View button." },
      { title: "Camera proof", text: "Photos only from the camera, taken right then. Gallery photos are not allowed. Time and place are saved on each one." },
      { title: "Approve or send back", text: "You see the photos and the note. Approve it, or send it back saying what to fix. The employee is told at once." },
    ],
    points: ["Deadline reminders and overdue alerts, for staff and for you", "Waiting review, overdue and due today, counted on one screen", "Add your own questions to the task and the proof: text, number, date, choice, yes/no", "Your rules: how many photos, note needed or not, late submission allowed or not"],
    cta: "See it on a call",
    mock: {"appTitle": "Tasks", "newBadge": "NEW", "view": "View", "due": "Due today, 6:00 PM", "taskTitle": "Check the electrical panel at Sunrise Hotel", "task2": "Collect the signed job sheet", "due2": "Tomorrow, 11:00 AM", "submit": "Submit proof", "photos": "Photos (3 of 2–5)", "camera": "Photos from the gallery cannot be used.", "review": "Waiting for review", "approve": "Approve", "sendBack": "Send back", "place": "Sunrise Hotel, Patia · 12 m from the site", "notifTitle": "New task: Check the electrical panel at Sunrise Hotel", "notifBody": "Due today, 6:00 PM", "viewTask": "View", "portal": "Owner portal", "newTask": "New task", "assignTo": "Give to", "person": "Ravi Sahoo · Electrical", "deadline": "Deadline", "proofRule": "Proof: 2–5 camera photos and a note", "assignBtn": "Assign task", "givenBy": "Given by Anita Mohanty, today 10:15 AM", "toFinish": "To finish", "point1": "Check every breaker and the earthing", "point2": "Photo of the panel, open and closed", "submitted": "Ravi Sahoo · sent 4:33 PM · on time", "note": "“Loose MCB tightened, panel tested. All OK.”", "step1": "1. You assign", "step2": "2. Staff finish it", "step3": "3. You check"},
  },
  how: {
    title: "Start in one day",
    sub: "We help you set it up on a phone call. No computer knowledge needed.",
    steps: [
      { title: "Call us or register", text: "Tell us your company name and office time. Your free trial starts the same day." },
      { title: "Add your staff", text: "Add names and phone numbers. Each person gets an invitation on WhatsApp." },
      { title: "Staff install the app", text: "They open the link, install ChefoTrack Field and sign in." },
      { title: "Watch your team", text: "Open the owner app on your phone or computer. See attendance, live map and reports." },
    ],
  },
  app: {
    title: "Simple app for your staff",
    sub: "Big buttons, clear words. Even staff who rarely use phones learn it in five minutes.",
    shots: [
      { title: "Check in with one tap", text: "Today’s time, worked hours and breaks on one screen." },
      { title: "Clear status when off duty", text: "The map is blurred and says “You are off duty”." },
      { title: "Apply for leave", text: "Pick dates, write a reason, send." },
      { title: "Always-visible notice", text: "Shows check-in time and kilometres while on duty." },
    ],
  },
  download: {
    nav: "Download app",
    title: "Download the staff app",
    sub: "Your employees install ChefoTrack Field on their Android phone, then sign in with your company code and their employee ID.",
    button: "Download the app",
    help: "How to install",
    meta: "Android 8.0 or newer · Free for your staff",
  },
  who: {
    title: "Made for businesses with staff on the move",
    sub: "If your people work outside the office, ChefoTrack is for you.",
    items: ["Sales & marketing teams", "Service technicians", "Delivery & logistics", "Loan & payment collection", "Security guards", "Construction sites", "Medical representatives", "Installation teams"],
  },
  numbers: [
    { value: "30 sec", label: "Location update while moving" },
    { value: "5 min", label: "To learn the staff app" },
    { value: "3", label: "Help in English, हिंदी, ଓଡ଼ିଆ" },
    { value: "24×7", label: "Owner access from phone or computer" },
  ],
  price: {
    title: "₹99 per employee, per month",
    sub: "One simple price for team tracking. You pay only for staff who are active — someone who joins in the middle of the month pays only for those days. Need quotations and GST invoices too? Add Quotation & Billing for ₹299 a month per company, only if you switch it on.",
    points: ["14 days free to try", "Every tracking feature included", "Only active staff, counted by the day", "Quotation & Billing: optional, ₹299/month", "Setup, training and phone support free"],
    cta: "Call me back",
  },
  faq: {
    title: "Questions owners ask",
    items: [
      { q: "How much does it cost?", a: "₹99 for each active employee per month, with every tracking feature included. You pay only for the days each person was active, and the first 14 days are free. The optional Quotation & Billing module (quotations, GST invoices, payments) is ₹299 a month for the whole company, charged only while it is switched on. Nothing is switched off if a bill is late." },
      { q: "Can I give tasks to my staff and check the work?", a: "Yes. Assign a task with a deadline from your phone or computer. The employee must send photos taken with the camera on the spot, with the time and place. You approve it or send it back." },
      { q: "Will my staff be tracked all the time, even at home?", a: "No. Only between check-in and check-out. After check-out, nothing is recorded. Staff see a notification whenever tracking is on." },
      { q: "What if there is no network?", a: "The app keeps the locations on the phone and sends them when the network comes back. You see them marked as late, not live." },
      { q: "Can staff cheat with a fake GPS app or by changing the phone time?", a: "The time comes from our server, not the phone. Fake GPS apps, poor accuracy and check-in outside the office are flagged for you to see." },
      { q: "Which phones does it work on?", a: "Staff need an Android phone (most phones in India). You, the owner, can use any phone or computer with a browser." },
      { q: "Do I need a computer?", a: "No. Everything works from your mobile. A computer is useful for big reports, but not needed." },
      { q: "Is my data safe?", a: "Each company’s data is kept separate and secure. Only you and the people you allow can see it. We never sell data." },
      { q: "Can you help me set it up?", a: "Yes. Call us — we set up your company, your office places and your staff with you on the phone." },
    ],
  },
  form: {
    title: "Get your free quotation",
    sub: "Fill this in one minute. We will call you back today with the price for your team.",
    name: "Your name",
    phone: "Mobile number",
    phoneHint: "We call you on this number",
    company: "Business name",
    city: "City",
    teamSize: "How many staff work in the field?",
    interest: "What do you need most? (optional)",
    interests: {
      tasks: "Tasks with photo proof",
      live_tracking: "Live location",
      attendance: "Attendance",
      zones: "Site visits",
      leaves: "Leaves",
      breaks: "Breaks",
      reports: "Reports",
      sops: "Instructions",
      alerts: "Late alerts",
    },
    message: "Anything else? (optional)",
    messagePh: "For example: I have 20 delivery boys in Cuttack",
    send: "Send — call me back",
    sending: "Sending…",
    okTitle: "Thank you! We got your request.",
    okText: "We will call you soon. Want to talk now?",
    error: "Could not send. Please call or WhatsApp us.",
    privacy: "We use your number only to call you about ChefoTrack.",
  },
  footer: {
    tagline: "Attendance and field tracking for Indian businesses.",
    office: "Office",
    rights: "All rights reserved.",
    product: "Product",
    company: "Company",
    legal: "Legal",
  },
  stickyQuote: "Quotation",
};

const hi: Copy = {
  nav: { features: "सुविधाएँ", tasks: "टास्क", how: "कैसे काम करता है", app: "स्टाफ ऐप", price: "कीमत", faq: "सवाल", contact: "संपर्क", signIn: "साइन इन" },
  call: "अभी कॉल करें",
  whatsapp: "व्हाट्सऐप",
  email: "ई-मेल सहायता",
  callAlt: "दूसरा नंबर",
  quote: "मुफ़्त कोटेशन लें",
  hero: {
    badge: "भुवनेश्वर में बना · भारतीय व्यापार के लिए",
    title: "जानिए आपका फ़ील्ड स्टाफ़ कहाँ है,",
    highlight: "और सच में कब काम करता है।",
    sub: "आपका स्टाफ़ अपने फ़ोन से चेक-इन करता है। आप अपने मोबाइल या कंप्यूटर पर देखते हैं कि कौन समय पर आया, अभी कहाँ है, किन जगहों पर गया और कितने किलोमीटर चला। अब सबको फ़ोन करके पूछने की ज़रूरत नहीं।",
    trust: ["किसी भी Android फ़ोन पर चलता है", "लोकेशन सिर्फ़ ड्यूटी के समय", "ओड़िआ, हिंदी और English में मदद", "मुफ़्त ट्रायल, फ़ोन पर सेटअप मदद"],
  },
  problems: {
    title: "क्या ये परेशानी आपकी भी है?",
    sub: "ऑफ़िस के बाहर काम करने वाले स्टाफ़ वाले हर मालिक की यही परेशानी है। ChefoTrack इसका हल है।",
    items: [
      { q: "“सर, मैं ग्राहक के पास गया था।” क्या सच में गया?", a: "पूरा रास्ता और हर रुकने की जगह, समय के साथ देखिए।" },
      { q: "हाज़िरी रजिस्टर में 9:30 लिखा है, आया 11 बजे।", a: "चेक-इन दबाते ही समय हमारे सर्वर से लिया जाता है — फ़ोन की घड़ी बदलकर धोखा नहीं हो सकता।" },
      { q: "पूरा दिन स्टाफ़ को फ़ोन करके पूछते रहते हैं कि कहाँ हो।", a: "लाइव मैप खोलिए। सब एक ही स्क्रीन पर।" },
      { q: "महीने के आख़िर में लेट और छुट्टी को लेकर सैलरी का झगड़ा।", a: "लेट, जल्दी जाना, आधा दिन, छुट्टी — सब अपने आप गिना जाता है। Excel में डाउनलोड करें।" },
    ],
  },
  featuresTitle: "फ़ील्ड स्टाफ़ संभालने के लिए सब कुछ",
  featuresSub: "हर सुविधा चलकर देखिए: कंप्यूटर पर आपकी स्क्रीन, और फ़ोन पर स्टाफ़ क्या देखता है।",
  features: {
    live: {
      tag: "लाइव मैप",
      title: "अपना सारा स्टाफ़ एक मैप पर, लाइव",
      text: "ड्यूटी पर मौजूद हर व्यक्ति मैप पर दिखता है। हरा मतलब ताज़ा लोकेशन। अगर फ़ोन का नेटवर्क चला जाए, तो आख़िरी जगह और समय दिखता है — पुरानी जानकारी को कभी लाइव नहीं दिखाते।",
      points: ["चलते समय हर 30 सेकंड में अपडेट", "किसी पर टैप करें, उसका पूरा दिन देखें", "मोबाइल और कंप्यूटर दोनों पर"],
    },
    checkin: {
      tag: "चेक-इन · चेक-आउट",
      title: "फ़ोन से हाज़िरी, लोकेशन के सबूत के साथ",
      text: "स्टाफ़ एक बड़ा बटन दबाकर चेक-इन करता है। ऐप जगह और सही समय दर्ज करता है। उनके फ़ोन पर सैटेलाइट मैप दिखता है, ताकि उन्हें पता रहे कौन-सी लोकेशन भेजी जा रही है।",
      points: ["समय हमारे सर्वर से, फ़ोन से नहीं", "नकली GPS ऐप पकड़े जाते हैं", "ऑफ़िस के बाहर चेक-इन पर निशान"],
    },
    zones: {
      tag: "ऑफ़िस और साइट",
      title: "अपना ऑफ़िस, गोदाम और ग्राहक की जगह तय करें",
      text: "मैप पर हर जगह के चारों ओर गोला बनाइए। ChefoTrack बताता है कि कौन कब अंदर आया, कब बाहर गया और कितनी देर रुका।",
      points: ["जितनी चाहें उतनी जगहें", "हर विज़िट का आने-जाने का समय", "चाहें तो सिर्फ़ अंदर से चेक-इन"],
    },
    route: {
      tag: "रास्ता और किलोमीटर",
      title: "पूरे दिन का रास्ता, किलोमीटर के साथ",
      text: "कोई भी स्टाफ़ और कोई भी तारीख चुनिए। कौन-सा रास्ता लिया, कहाँ रुका, कितनी देर रुका और कुल कितनी दूरी तय की — यात्रा भत्ते के लिए काम का।",
      points: ["रुकने की जगह और समय", "दिन के कुल किलोमीटर", "पिछले दिन 90 दिन या उससे ज़्यादा तक सुरक्षित"],
    },
    register: {
      tag: "हाज़िरी रजिस्टर",
      title: "साफ़ हाज़िरी रजिस्टर, अपने आप तैयार",
      text: "हाज़िर, लेट, आधा दिन, जल्दी गया, ग़ैरहाज़िर, छुट्टी — रजिस्टर अपने आप भरता है। किसी भी दिन पर टैप करें और चेक-इन की जगह, ब्रेक और हर बदलाव की वजह देखें।",
      points: ["लेट और जल्दी घंटे-मिनट में", "आधे दिन के आपके अपने नियम", "नोट के साथ सुधार"],
    },
    alarm: {
      tag: "रिमाइंडर और आवाज़",
      title: "फ़ोन ख़ुद स्टाफ़ को चेक-इन याद दिलाता है",
      text: "ऑफ़िस टाइम के बाद भी किसी ने चेक-इन नहीं किया, तो उसके फ़ोन पर अलार्म बजता है और आवाज़ में याद दिलाता है। चेक-इन करने पर बोलता है: “आपकी लोकेशन अब आपकी कंपनी के साथ शेयर हो रही है।” सबको साफ़ पता रहता है कि ट्रैकिंग कब शुरू और कब बंद हुई।",
      points: ["ऑफ़िस टाइम के कितने मिनट बाद, आप तय करें", "छुट्टी के दिन चुप रहता है", "साफ़ आवाज़ में"],
    },
    leaves: {
      tag: "छुट्टी और ब्रेक",
      title: "छुट्टी की अर्ज़ी और ब्रेक, बिना काग़ज़",
      text: "स्टाफ़ ऐप में तारीख और वजह लिखकर छुट्टी माँगता है। आप एक टैप में मंज़ूर या नामंज़ूर करते हैं। लंच और चाय का ब्रेक शुरू और ख़त्म होने के समय के साथ दर्ज होता है।",
      points: ["स्टाफ़ को बची छुट्टियाँ दिखती हैं", "त्योहार और साप्ताहिक छुट्टी पहले से", "ब्रेक की समय सीमा"],
    },
    recheck: {
      tag: "दोबारा चेक-इन",
      title: "चेक-आउट के बाद दोबारा बुलाया? वजह बतानी होगी।",
      text: "अगर कोई चेक-आउट करके उसी दिन फिर काम करे, तो ऐप वजह पूछता है — और काम, वापस बुलाया, काम से यात्रा। आपको वजह के साथ सूचना मिलती है, और बीच का समय काम में नहीं गिना जाता।",
      points: ["वजह और नोट सुरक्षित", "आपको तुरंत सूचना", "चाहें तो बंद करें"],
    },
    sops: {
      tag: "नियम और निर्देश",
      title: "नियम भेजिए, देखिए किसने पढ़ा",
      text: "अपनी कंपनी के नियम डालिए — ग्राहक विज़िट चेकलिस्ट, कैश संभालना, सुरक्षा। स्टाफ़ के फ़ोन पर सूचना जाती है और वे “मैंने पढ़ लिया” दबाते हैं। आप देखते हैं किसने पढ़ा, किसने नहीं।",
      points: ["लिखाई, स्टेप और फ़ोटो", "हर व्यक्ति से पढ़ने की पुष्टि", "नए नियम फ़ोन पर सूचना बनकर पहुँचते हैं"],
    },
    reports: {
      tag: "रिपोर्ट",
      title: "सैलरी और जाँच के लिए रिपोर्ट, Excel और PDF में",
      text: "महीने की हाज़िरी, लेट आना, ओवरटाइम, ब्रेक, जगहों की विज़िट और दूरी। स्क्रीन पर देखें या अकाउंटेंट के लिए डाउनलोड करें।",
      points: ["Excel, PDF और CSV", "कोई भी तारीख", "विभाग या व्यक्ति के हिसाब से"],
    },
    control: {
      tag: "आपके नियम",
      title: "आप तय करते हैं स्टाफ़ क्या कर सकता है",
      text: "हर व्यापार अलग है। पूरी कंपनी के लिए सुविधाएँ चालू या बंद करें — छुट्टी, ब्रेक, नियम, हाज़िरी सुधार, दोबारा चेक-इन, आवाज़ और रिमाइंडर अलार्म।",
      points: ["हर सुविधा का अलग बटन", "एक मिनट के अंदर फ़ोन तक बदलाव", "पुराना रिकॉर्ड हमेशा सुरक्षित"],
    },
    honest: {
      tag: "ईमानदार ट्रैकिंग",
      title: "लोकेशन सिर्फ़ ड्यूटी में। कुछ भी छुपा नहीं।",
      text: "ट्रैकिंग चेक-इन से शुरू और चेक-आउट पर बंद। जब तक चालू है, स्टाफ़ के फ़ोन पर एक सूचना रहती है ताकि उन्हें हमेशा पता रहे। ड्यूटी के बाद कुछ दर्ज नहीं होता। इससे टीम का भरोसा बनता है।",
      points: ["स्टाफ़ पहले साफ़ सूचना स्वीकार करता है", "चेक-आउट के बाद ट्रैकिंग नहीं", "स्टाफ़ अपनी हाज़िरी ख़ुद देख सकता है"],
    },
  },
  tasks: {
    badge: "नया",
    tag: "टास्क असाइन",
    title: "काम दें। फ़ोटो सबूत पाएँ। एक टैप में मंज़ूर करें।",
    sub: "किसी भी कर्मचारी को डेडलाइन के साथ टास्क दें। उनके फ़ोन पर तुरंत सूचना आती है। काम पूरा करके वे मौके पर कैमरे से 1 से 5 फ़ोटो खींचकर भेजते हैं। आप फ़ोटो देखें, कब और कहाँ खींची गई यह भी देखें, फिर मंज़ूर करें या वापस भेजें।",
    steps: [
      { title: "टास्क दें", text: "टास्क का नाम, विवरण, मुख्य बातें, फ़ाइल या फ़ोटो और डेडलाइन। एक व्यक्ति को या कई लोगों को एक साथ दें।" },
      { title: "फ़ोन पर सूचना", text: "कर्मचारी को हाइलाइट की हुई सूचना मिलती है और होम स्क्रीन पर टास्क दिखता है, देखें बटन के साथ।" },
      { title: "कैमरा सबूत", text: "फ़ोटो सिर्फ़ कैमरे से, उसी समय खींची हुई। गैलरी की फ़ोटो नहीं चलेगी। हर फ़ोटो पर समय और जगह सेव होती है।" },
      { title: "मंज़ूर या वापस", text: "आप फ़ोटो और नोट देखें। मंज़ूर करें, या क्या ठीक करना है लिखकर वापस भेजें। कर्मचारी को तुरंत पता चलता है।" },
    ],
    points: ["डेडलाइन से पहले याद दिलाना और देर होने पर अलर्ट, स्टाफ और आपको", "जाँच बाकी, देर वाले और आज की डेडलाइन, सब एक स्क्रीन पर", "टास्क और सबूत में अपने सवाल जोड़ें: टेक्स्ट, नंबर, तारीख, विकल्प, हाँ/ना", "आपके नियम: कितनी फ़ोटो, नोट ज़रूरी या नहीं, देर से जमा करना चलेगा या नहीं"],
    cta: "कॉल पर देखें",
    mock: {"appTitle": "टास्क", "newBadge": "नया", "view": "देखें", "due": "आज, शाम 6:00 तक", "taskTitle": "सनराइज़ होटल का बिजली पैनल जाँचें", "task2": "साइन की हुई जॉब शीट लें", "due2": "कल, सुबह 11:00 तक", "submit": "सबूत भेजें", "photos": "फ़ोटो (3, 2–5 में से)", "camera": "गैलरी की फ़ोटो नहीं चलेगी।", "review": "जाँच बाकी", "approve": "मंज़ूर", "sendBack": "वापस भेजें", "place": "सनराइज़ होटल, पटिया · जगह से 12 मी", "notifTitle": "नया टास्क: सनराइज़ होटल का बिजली पैनल जाँचें", "notifBody": "आज, शाम 6:00 तक", "viewTask": "देखें", "portal": "मालिक पोर्टल", "newTask": "नया टास्क", "assignTo": "किसे दें", "person": "रवि साहू · इलेक्ट्रिकल", "deadline": "डेडलाइन", "proofRule": "सबूत: कैमरे की 2–5 फ़ोटो और नोट", "assignBtn": "टास्क दें", "givenBy": "अनीता मोहंती ने दिया, आज सुबह 10:15", "toFinish": "पूरा करने के लिए", "point1": "हर ब्रेकर और अर्थिंग जाँचें", "point2": "पैनल की फ़ोटो, खुला और बंद", "submitted": "रवि साहू · शाम 4:33 भेजा · समय पर", "note": "“ढीला MCB कसा, पैनल जाँचा। सब ठीक।”", "step1": "1. आप टास्क दें", "step2": "2. स्टाफ़ पूरा करे", "step3": "3. आप जाँचें"},
  },
  how: {
    title: "एक ही दिन में शुरू करें",
    sub: "हम फ़ोन पर ही सेटअप करा देते हैं। कंप्यूटर की जानकारी ज़रूरी नहीं।",
    steps: [
      { title: "कॉल करें या रजिस्टर करें", text: "कंपनी का नाम और ऑफ़िस टाइम बताइए। मुफ़्त ट्रायल उसी दिन शुरू।" },
      { title: "स्टाफ़ जोड़िए", text: "नाम और फ़ोन नंबर डालिए। हर व्यक्ति को व्हाट्सऐप पर न्योता जाता है।" },
      { title: "स्टाफ़ ऐप डाले", text: "लिंक खोलकर ChefoTrack Field डालें और साइन-इन करें।" },
      { title: "अपनी टीम देखिए", text: "अपने फ़ोन या कंप्यूटर पर हाज़िरी, लाइव मैप और रिपोर्ट देखिए।" },
    ],
  },
  app: {
    title: "स्टाफ़ के लिए आसान ऐप",
    sub: "बड़े बटन, साफ़ शब्द। कम फ़ोन चलाने वाला स्टाफ़ भी पाँच मिनट में सीख जाता है।",
    shots: [
      { title: "एक टैप में चेक-इन", text: "आज का समय, काम के घंटे और ब्रेक एक स्क्रीन पर।" },
      { title: "ड्यूटी से बाहर साफ़ दिखता है", text: "मैप धुंधला हो जाता है और लिखा आता है “आप ड्यूटी पर नहीं हैं”।" },
      { title: "छुट्टी की अर्ज़ी", text: "तारीख चुनिए, वजह लिखिए, भेजिए।" },
      { title: "हमेशा दिखने वाली सूचना", text: "ड्यूटी में चेक-इन का समय और किलोमीटर दिखाती है।" },
    ],
  },
  download: {
    nav: "ऐप डाउनलोड",
    title: "स्टाफ ऐप डाउनलोड करें",
    sub: "आपके कर्मचारी अपने Android फ़ोन पर ChefoTrack Field इंस्टॉल करें, फिर कंपनी कोड और अपनी कर्मचारी ID से साइन इन करें।",
    button: "ऐप डाउनलोड करें",
    help: "इंस्टॉल कैसे करें",
    meta: "Android 8.0 या नया · स्टाफ के लिए मुफ़्त",
  },
  who: {
    title: "चलते-फिरते स्टाफ़ वाले व्यापार के लिए",
    sub: "अगर आपके लोग ऑफ़िस के बाहर काम करते हैं, तो ChefoTrack आपके लिए है।",
    items: ["सेल्स और मार्केटिंग टीम", "सर्विस टेक्नीशियन", "डिलीवरी और लॉजिस्टिक्स", "लोन और पेमेंट वसूली", "सिक्योरिटी गार्ड", "कंस्ट्रक्शन साइट", "मेडिकल रिप्रेज़ेंटेटिव", "इंस्टॉलेशन टीम"],
  },
  numbers: [
    { value: "30 सेकंड", label: "चलते समय लोकेशन अपडेट" },
    { value: "5 मिनट", label: "स्टाफ़ ऐप सीखने में" },
    { value: "3", label: "मदद: English, हिंदी, ଓଡ଼ିଆ" },
    { value: "24×7", label: "फ़ोन या कंप्यूटर से देखें" },
  ],
  price: {
    title: "हर कर्मचारी ₹99 प्रति माह",
    sub: "टीम ट्रैकिंग के लिए एक सीधी कीमत। सिर्फ़ चालू कर्मचारियों का पैसा — महीने के बीच में जुड़ने वाले का सिर्फ़ उतने दिनों का। कोटेशन और GST इनवॉइस भी चाहिए? Quotation & Billing जोड़ें, पूरी कंपनी के लिए ₹299 प्रति माह, सिर्फ़ चालू करने पर।",
    points: ["14 दिन मुफ़्त आज़माएँ", "ट्रैकिंग की सारी सुविधाएँ शामिल", "सिर्फ़ चालू कर्मचारी, दिन के हिसाब से", "Quotation & Billing: अपनी मर्ज़ी से, ₹299/माह", "सेटअप, ट्रेनिंग और फ़ोन पर मदद मुफ़्त"],
    cta: "मुझे कॉल करें",
  },
  faq: {
    title: "मालिकों के सवाल",
    items: [
      { q: "इसकी कीमत कितनी है?", a: "हर चालू कर्मचारी के लिए ₹99 प्रति माह, ट्रैकिंग की सारी सुविधाएँ शामिल। हर व्यक्ति के जितने दिन चालू रहे, सिर्फ़ उतने का पैसा, और पहले 14 दिन मुफ़्त। Quotation & Billing मॉड्यूल (कोटेशन, GST इनवॉइस, पेमेंट) अपनी मर्ज़ी से है: पूरी कंपनी के लिए ₹299 प्रति माह, सिर्फ़ जब तक चालू रहे। बिल देर से भरने पर भी कुछ बंद नहीं होता।" },
      { q: "क्या मैं स्टाफ को टास्क देकर काम जाँच सकता हूँ?", a: "हाँ। फ़ोन या कंप्यूटर से डेडलाइन के साथ टास्क दें। कर्मचारी को मौके पर कैमरे से खींची फ़ोटो भेजनी होती है, समय और जगह के साथ। आप मंज़ूर करें या वापस भेजें।" },
      { q: "क्या स्टाफ़ हर समय ट्रैक होगा, घर पर भी?", a: "नहीं। सिर्फ़ चेक-इन से चेक-आउट तक। चेक-आउट के बाद कुछ दर्ज नहीं होता। ट्रैकिंग चालू होने पर स्टाफ़ को सूचना दिखती है।" },
      { q: "नेटवर्क न हो तो?", a: "ऐप लोकेशन फ़ोन में रखता है और नेटवर्क आने पर भेज देता है। आपको वह लाइव नहीं, देर से आई दिखती है।" },
      { q: "क्या स्टाफ़ नकली GPS ऐप या फ़ोन का समय बदलकर धोखा दे सकता है?", a: "समय हमारे सर्वर से आता है, फ़ोन से नहीं। नकली GPS, कमज़ोर लोकेशन और ऑफ़िस के बाहर चेक-इन पर आपको निशान दिखता है।" },
      { q: "कौन-से फ़ोन पर चलता है?", a: "स्टाफ़ को Android फ़ोन चाहिए (भारत में ज़्यादातर फ़ोन)। मालिक किसी भी फ़ोन या कंप्यूटर के ब्राउज़र से देख सकते हैं।" },
      { q: "क्या कंप्यूटर ज़रूरी है?", a: "नहीं। सब कुछ मोबाइल से चलता है। बड़ी रिपोर्ट के लिए कंप्यूटर अच्छा है, पर ज़रूरी नहीं।" },
      { q: "मेरा डेटा सुरक्षित है?", a: "हर कंपनी का डेटा अलग और सुरक्षित रहता है। सिर्फ़ आप और जिन्हें आप अनुमति दें, वही देख सकते हैं। हम डेटा कभी नहीं बेचते।" },
      { q: "क्या आप सेटअप में मदद करेंगे?", a: "हाँ। कॉल कीजिए — हम फ़ोन पर ही आपकी कंपनी, ऑफ़िस की जगहें और स्टाफ़ सेट कर देते हैं।" },
    ],
  },
  form: {
    title: "मुफ़्त कोटेशन पाइए",
    sub: "एक मिनट में भरिए। हम आज ही आपकी टीम की कीमत के साथ कॉल करेंगे।",
    name: "आपका नाम",
    phone: "मोबाइल नंबर",
    phoneHint: "हम इसी नंबर पर कॉल करेंगे",
    company: "व्यापार का नाम",
    city: "शहर",
    teamSize: "फ़ील्ड में कितने लोग काम करते हैं?",
    interest: "सबसे ज़्यादा किसकी ज़रूरत है? (वैकल्पिक)",
    interests: {
      tasks: "फ़ोटो सबूत वाले टास्क",
      live_tracking: "लाइव लोकेशन",
      attendance: "हाज़िरी",
      zones: "साइट विज़िट",
      leaves: "छुट्टी",
      breaks: "ब्रेक",
      reports: "रिपोर्ट",
      sops: "निर्देश",
      alerts: "लेट की सूचना",
    },
    message: "और कुछ? (वैकल्पिक)",
    messagePh: "जैसे: कटक में मेरे 20 डिलीवरी बॉय हैं",
    send: "भेजिए — मुझे कॉल करें",
    sending: "भेज रहे हैं…",
    okTitle: "धन्यवाद! आपकी जानकारी मिल गई।",
    okText: "हम जल्द कॉल करेंगे। अभी बात करनी है?",
    error: "भेज नहीं पाए। कृपया कॉल या व्हाट्सऐप करें।",
    privacy: "आपका नंबर सिर्फ़ ChefoTrack के बारे में कॉल करने के लिए।",
  },
  footer: {
    tagline: "भारतीय व्यापार के लिए हाज़िरी और फ़ील्ड ट्रैकिंग।",
    office: "ऑफ़िस",
    rights: "सर्वाधिकार सुरक्षित।",
    product: "प्रोडक्ट",
    company: "कंपनी",
    legal: "क़ानूनी",
  },
  stickyQuote: "कोटेशन",
};

const or: Copy = {
  nav: { features: "ସୁବିଧା", tasks: "ଟାସ୍କ", how: "କିପରି କାମ କରେ", app: "କର୍ମଚାରୀ ଆପ୍", price: "ଦାମ", faq: "ପ୍ରଶ୍ନ", contact: "ଯୋଗାଯୋଗ", signIn: "ସାଇନ୍ ଇନ୍" },
  call: "ଏବେ କଲ୍ କରନ୍ତୁ",
  whatsapp: "ହ୍ୱାଟସଆପ୍",
  email: "ଇ-ମେଲ୍ ସହାୟତା",
  callAlt: "ଅନ୍ୟ ନମ୍ବର",
  quote: "ମାଗଣା କୋଟେସନ୍ ନିଅନ୍ତୁ",
  hero: {
    badge: "ଭୁବନେଶ୍ୱରରେ ତିଆରି · ଭାରତୀୟ ବ୍ୟବସାୟ ପାଇଁ",
    title: "ଜାଣନ୍ତୁ ଆପଣଙ୍କ ଫିଲ୍ଡ କର୍ମଚାରୀ କେଉଁଠି ଅଛନ୍ତି,",
    highlight: "ଆଉ ପ୍ରକୃତରେ କେବେ କାମ କରୁଛନ୍ତି।",
    sub: "ଆପଣଙ୍କ କର୍ମଚାରୀ ନିଜ ଫୋନରୁ ଚେକ୍-ଇନ୍ କରନ୍ତି। ଆପଣ ମୋବାଇଲ୍ ବା କମ୍ପ୍ୟୁଟରରେ ଦେଖନ୍ତି — କିଏ ସମୟରେ ଆସିଲେ, ଏବେ କେଉଁଠି ଅଛନ୍ତି, କେଉଁ ଜାଗାକୁ ଗଲେ ଆଉ କେତେ କିଲୋମିଟର ଯାତ୍ରା କଲେ। ଆଉ ସମସ୍ତଙ୍କୁ ଫୋନ୍ କରି ପଚାରିବାକୁ ପଡ଼ିବ ନାହିଁ।",
    trust: ["ଯେକୌଣସି Android ଫୋନରେ ଚାଲେ", "ଲୋକେସନ୍ କେବଳ ଡ୍ୟୁଟି ସମୟରେ", "ଓଡ଼ିଆ, ହିନ୍ଦୀ ଓ English ରେ ସାହାଯ୍ୟ", "ମାଗଣା ଟ୍ରାଏଲ୍, ଫୋନରେ ସେଟଅପ୍ ସାହାଯ୍ୟ"],
  },
  problems: {
    title: "ଏହି ସମସ୍ୟା ଆପଣଙ୍କର ବି ଅଛି କି?",
    sub: "ଅଫିସ୍ ବାହାରେ କାମ କରୁଥିବା କର୍ମଚାରୀ ଥିବା ପ୍ରତ୍ୟେକ ମାଲିକଙ୍କର ଏହି ସମସ୍ୟା। ChefoTrack ଏହାର ସମାଧାନ।",
    items: [
      { q: "“ସାର୍, ମୁଁ ଗ୍ରାହକଙ୍କ ପାଖକୁ ଯାଇଥିଲି।” ପ୍ରକୃତରେ ଯାଇଥିଲେ କି?", a: "ପୂରା ରାସ୍ତା ଆଉ ପ୍ରତ୍ୟେକ ଅଟକିବା ଜାଗା, ସମୟ ସହିତ ଦେଖନ୍ତୁ।" },
      { q: "ହାଜିରା ଖାତାରେ 9:30 ଲେଖା, ଆସିଲେ 11ଟାରେ।", a: "ଚେକ୍-ଇନ୍ ଦବାଇବା ମାତ୍ରେ ସମୟ ଆମ ସର୍ଭରରୁ ନିଆଯାଏ — ଫୋନ୍ ଘଣ୍ଟା ବଦଳାଇ ଠକିହେବ ନାହିଁ।" },
      { q: "ଦିନସାରା କର୍ମଚାରୀଙ୍କୁ ଫୋନ୍ କରି ପଚାରୁଛନ୍ତି କେଉଁଠି ଅଛ।", a: "ଲାଇଭ୍ ମ୍ୟାପ୍ ଖୋଲନ୍ତୁ। ସମସ୍ତେ ଗୋଟିଏ ସ୍କ୍ରିନରେ।" },
      { q: "ମାସ ଶେଷରେ ବିଳମ୍ବ ଓ ଛୁଟି ପାଇଁ ଦରମା ଝଗଡ଼ା।", a: "ବିଳମ୍ବ, ଶୀଘ୍ର ଯିବା, ଅଧା ଦିନ, ଛୁଟି — ସବୁ ନିଜେ ଗଣାଯାଏ। Excelରେ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।" },
    ],
  },
  featuresTitle: "ଫିଲ୍ଡ କର୍ମଚାରୀ ପରିଚାଳନା ପାଇଁ ସବୁକିଛି",
  featuresSub: "ପ୍ରତ୍ୟେକ ସୁବିଧା ଚାଲି ଦେଖନ୍ତୁ: କମ୍ପ୍ୟୁଟରରେ ଆପଣଙ୍କ ସ୍କ୍ରିନ୍, ଓ ଫୋନରେ କର୍ମଚାରୀ କ'ଣ ଦେଖନ୍ତି।",
  features: {
    live: {
      tag: "ଲାଇଭ୍ ମ୍ୟାପ୍",
      title: "ଆପଣଙ୍କ ସମସ୍ତ କର୍ମଚାରୀ ଗୋଟିଏ ମ୍ୟାପରେ, ଲାଇଭ୍",
      text: "ଡ୍ୟୁଟିରେ ଥିବା ପ୍ରତ୍ୟେକ ବ୍ୟକ୍ତି ମ୍ୟାପରେ ଦେଖାଯାନ୍ତି। ସବୁଜ ମାନେ ନୂଆ ଲୋକେସନ୍। ଫୋନର ନେଟୱର୍କ ଚାଲିଗଲେ, ଶେଷ ଜାଗା ଓ ସମୟ ଦେଖାଏ — ପୁରୁଣା ତଥ୍ୟକୁ କେବେ ଲାଇଭ୍ ବୋଲି ଦେଖାଉ ନାହିଁ।",
      points: ["ଚାଲିବା ବେଳେ ପ୍ରତି 30 ସେକେଣ୍ଡରେ ଅପଡେଟ୍", "କାହା ଉପରେ ଟ୍ୟାପ୍ କରି ତାଙ୍କ ଦିନ ଦେଖନ୍ତୁ", "ମୋବାଇଲ୍ ଓ କମ୍ପ୍ୟୁଟର ଦୁଇଟିରେ"],
    },
    checkin: {
      tag: "ଚେକ୍-ଇନ୍ · ଚେକ୍-ଆଉଟ୍",
      title: "ଫୋନରୁ ହାଜିରା, ଲୋକେସନ୍ ପ୍ରମାଣ ସହିତ",
      text: "କର୍ମଚାରୀ ଗୋଟିଏ ବଡ଼ ବଟନ୍ ଦବାଇ ଚେକ୍-ଇନ୍ କରନ୍ତି। ଆପ୍ ଜାଗା ଓ ଠିକ୍ ସମୟ ରେକର୍ଡ କରେ। ସେମାନଙ୍କ ଫୋନରେ ସାଟେଲାଇଟ୍ ମ୍ୟାପ୍ ଦେଖାଯାଏ, ଯେପରି ସେମାନେ ଜାଣନ୍ତି କେଉଁ ଲୋକେସନ୍ ପଠାଯାଉଛି।",
      points: ["ସମୟ ଆମ ସର୍ଭରରୁ, ଫୋନରୁ ନୁହେଁ", "ନକଲି GPS ଆପ୍ ଧରାପଡ଼େ", "ଅଫିସ୍ ବାହାରେ ଚେକ୍-ଇନ୍ ଚିହ୍ନିତ ହୁଏ"],
    },
    zones: {
      tag: "ଅଫିସ୍ ଓ ସାଇଟ୍",
      title: "ଆପଣଙ୍କ ଅଫିସ୍, ଗୋଦାମ ଓ ଗ୍ରାହକ ଜାଗା ଚିହ୍ନଟ କରନ୍ତୁ",
      text: "ମ୍ୟାପରେ ପ୍ରତ୍ୟେକ ଜାଗା ଚାରିପଟେ ଗୋଲେଇ ଆଙ୍କନ୍ତୁ। ChefoTrack ଜଣାଏ କିଏ କେବେ ଭିତରକୁ ଆସିଲେ, କେବେ ବାହାରିଲେ ଆଉ କେତେ ସମୟ ରହିଲେ।",
      points: ["ଯେତେ ଚାହିଁବେ ସେତେ ଜାଗା", "ପ୍ରତ୍ୟେକ ଭିଜିଟର ଆସିବା-ଯିବା ସମୟ", "ଚାହିଁଲେ କେବଳ ଭିତରୁ ଚେକ୍-ଇନ୍"],
    },
    route: {
      tag: "ରାସ୍ତା ଓ କିଲୋମିଟର",
      title: "ଦିନସାରାର ରାସ୍ତା, କିଲୋମିଟର ସହିତ",
      text: "ଯେକୌଣସି କର୍ମଚାରୀ ଓ ତାରିଖ ବାଛନ୍ତୁ। କେଉଁ ରାସ୍ତାରେ ଗଲେ, କେଉଁଠି କେତେ ସମୟ ଅଟକିଲେ ଆଉ ମୋଟ କେତେ ଦୂର ଗଲେ — ଯାତ୍ରା ଭତ୍ତା ପାଇଁ ଉପଯୋଗୀ।",
      points: ["ଅଟକିବା ଜାଗା ଓ ସମୟ", "ଦିନର ମୋଟ କିଲୋମିଟର", "ପୂର୍ବ ଦିନ 90 ଦିନ ବା ଅଧିକ ସୁରକ୍ଷିତ"],
    },
    register: {
      tag: "ହାଜିରା ଖାତା",
      title: "ସଫା ହାଜିରା ଖାତା, ନିଜେ ନିଜେ ପ୍ରସ୍ତୁତ",
      text: "ଉପସ୍ଥିତ, ବିଳମ୍ବ, ଅଧା ଦିନ, ଶୀଘ୍ର ଗଲେ, ଅନୁପସ୍ଥିତ, ଛୁଟି — ଖାତା ନିଜେ ଭରିଯାଏ। ଯେକୌଣସି ଦିନ ଉପରେ ଟ୍ୟାପ୍ କରି ଚେକ୍-ଇନ୍ ଜାଗା, ବିରତି ଓ ପ୍ରତ୍ୟେକ ପରିବର୍ତ୍ତନର କାରଣ ଦେଖନ୍ତୁ।",
      points: ["ବିଳମ୍ବ ଓ ଶୀଘ୍ର ଘଣ୍ଟା-ମିନିଟରେ", "ଅଧା ଦିନ ପାଇଁ ଆପଣଙ୍କ ନିଜ ନିୟମ", "ନୋଟ୍ ସହିତ ସଂଶୋଧନ"],
    },
    alarm: {
      tag: "ସ୍ମାରକ ଓ ସ୍ୱର",
      title: "ଫୋନ୍ ନିଜେ କର୍ମଚାରୀଙ୍କୁ ଚେକ୍-ଇନ୍ ମନେ ପକାଏ",
      text: "ଅଫିସ୍ ସମୟ ପରେ ବି କେହି ଚେକ୍-ଇନ୍ କରିନଥିଲେ, ତାଙ୍କ ଫୋନରେ ଆଲାର୍ମ ବାଜେ ଓ ସ୍ୱରରେ ମନେ ପକାଏ। ଚେକ୍-ଇନ୍ କଲେ କହେ: “ଆପଣଙ୍କ ଲୋକେସନ୍ ଏବେ ଆପଣଙ୍କ କମ୍ପାନୀ ସହିତ ଶେୟାର ହେଉଛି।” ଟ୍ରାକିଂ କେବେ ଆରମ୍ଭ ଓ କେବେ ବନ୍ଦ ହେଲା ସମସ୍ତେ ସ୍ପଷ୍ଟ ଜାଣନ୍ତି।",
      points: ["ଅଫିସ୍ ସମୟର କେତେ ମିନିଟ୍ ପରେ, ଆପଣ ସ୍ଥିର କରନ୍ତୁ", "ଛୁଟି ଦିନ ଚୁପ୍ ରହେ", "ସ୍ପଷ୍ଟ ସ୍ୱରରେ"],
    },
    leaves: {
      tag: "ଛୁଟି ଓ ବିରତି",
      title: "ଛୁଟି ଆବେଦନ ଓ ବିରତି, କାଗଜ ବିନା",
      text: "କର୍ମଚାରୀ ଆପରେ ତାରିଖ ଓ କାରଣ ଲେଖି ଛୁଟି ମାଗନ୍ତି। ଆପଣ ଗୋଟିଏ ଟ୍ୟାପରେ ମଞ୍ଜୁର ବା ନାମଞ୍ଜୁର କରନ୍ତି। ଲଞ୍ଚ ଓ ଚା ବିରତି ଆରମ୍ଭ ଓ ଶେଷ ସମୟ ସହିତ ରେକର୍ଡ ହୁଏ।",
      points: ["କର୍ମଚାରୀଙ୍କୁ ବାକି ଛୁଟି ଦେଖାଯାଏ", "ପର୍ବ ଓ ସାପ୍ତାହିକ ଛୁଟି ପୂର୍ବରୁ ସେଟ୍", "ବିରତି ସମୟ ସୀମା"],
    },
    recheck: {
      tag: "ପୁଣି ଚେକ୍-ଇନ୍",
      title: "ଚେକ୍-ଆଉଟ୍ ପରେ ପୁଣି ଡକାଗଲା? କାରଣ ଦେବାକୁ ହେବ।",
      text: "କେହି ଚେକ୍-ଆଉଟ୍ କରି ସେହି ଦିନ ପୁଣି କାମ କଲେ, ଆପ୍ କାରଣ ପଚାରେ — ଅଧିକ କାମ, ପୁଣି ଡକାଗଲା, କାମ ପାଇଁ ଯାତ୍ରା। ଆପଣ କାରଣ ସହିତ ସୂଚନା ପାଆନ୍ତି, ଆଉ ମଝିର ସମୟ କାମରେ ଗଣାଯାଏ ନାହିଁ।",
      points: ["କାରଣ ଓ ନୋଟ୍ ସୁରକ୍ଷିତ", "ଆପଣଙ୍କୁ ତୁରନ୍ତ ସୂଚନା", "ଚାହିଁଲେ ବନ୍ଦ କରନ୍ତୁ"],
    },
    sops: {
      tag: "ନିୟମ ଓ ନିର୍ଦ୍ଦେଶ",
      title: "ନିୟମ ପଠାନ୍ତୁ, ଦେଖନ୍ତୁ କିଏ ପଢ଼ିଲେ",
      text: "ଆପଣଙ୍କ କମ୍ପାନୀର ନିୟମ ଦିଅନ୍ତୁ — ଗ୍ରାହକ ଭିଜିଟ୍ ଚେକଲିଷ୍ଟ, ନଗଦ ସମ୍ଭାଳିବା, ସୁରକ୍ଷା। କର୍ମଚାରୀଙ୍କ ଫୋନକୁ ସୂଚନା ଯାଏ ଓ ସେମାନେ “ମୁଁ ପଢ଼ିଲି” ଦବାନ୍ତି। ଆପଣ ଦେଖନ୍ତି କିଏ ପଢ଼ିଲେ, କିଏ ନାହିଁ।",
      points: ["ଲେଖା, ପଦକ୍ଷେପ ଓ ଫଟୋ", "ପ୍ରତ୍ୟେକଙ୍କଠାରୁ ପଢ଼ିବା ନିଶ୍ଚିତକରଣ", "ନୂଆ ନିୟମ ଫୋନକୁ ସୂଚନା ଭାବେ ପହଞ୍ଚେ"],
    },
    reports: {
      tag: "ରିପୋର୍ଟ",
      title: "ଦରମା ଓ ଯାଞ୍ଚ ପାଇଁ ରିପୋର୍ଟ, Excel ଓ PDFରେ",
      text: "ମାସିକ ହାଜିରା, ବିଳମ୍ବରେ ଆସିବା, ଓଭରଟାଇମ୍, ବିରତି, ଜାଗା ଭିଜିଟ୍ ଓ ଦୂରତା। ସ୍କ୍ରିନରେ ଦେଖନ୍ତୁ ବା ହିସାବରକ୍ଷକଙ୍କ ପାଇଁ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।",
      points: ["Excel, PDF ଓ CSV", "ଯେକୌଣସି ତାରିଖ", "ବିଭାଗ ବା ବ୍ୟକ୍ତି ଅନୁସାରେ"],
    },
    control: {
      tag: "ଆପଣଙ୍କ ନିୟମ",
      title: "ଆପଣ ସ୍ଥିର କରନ୍ତି କର୍ମଚାରୀ କ’ଣ କରିପାରିବେ",
      text: "ପ୍ରତ୍ୟେକ ବ୍ୟବସାୟ ଅଲଗା। ପୂରା କମ୍ପାନୀ ପାଇଁ ସୁବିଧା ଚାଲୁ ବା ବନ୍ଦ କରନ୍ତୁ — ଛୁଟି, ବିରତି, ନିୟମ, ହାଜିରା ସଂଶୋଧନ, ପୁଣି ଚେକ୍-ଇନ୍, ସ୍ୱର ଓ ସ୍ମାରକ ଆଲାର୍ମ।",
      points: ["ପ୍ରତ୍ୟେକ ସୁବିଧା ପାଇଁ ଅଲଗା ବଟନ୍", "ଏକ ମିନିଟ୍ ଭିତରେ ଫୋନକୁ ପରିବର୍ତ୍ତନ", "ପୁରୁଣା ରେକର୍ଡ ସବୁବେଳେ ସୁରକ୍ଷିତ"],
    },
    honest: {
      tag: "ସଚ୍ଚୋଟ ଟ୍ରାକିଂ",
      title: "ଲୋକେସନ୍ କେବଳ ଡ୍ୟୁଟିରେ। କିଛି ଲୁଚା ନାହିଁ।",
      text: "ଟ୍ରାକିଂ ଚେକ୍-ଇନରୁ ଆରମ୍ଭ ଓ ଚେକ୍-ଆଉଟରେ ବନ୍ଦ। ଚାଲୁ ଥିବା ବେଳେ କର୍ମଚାରୀଙ୍କ ଫୋନରେ ଗୋଟିଏ ସୂଚନା ରହେ, ଯେପରି ସେମାନେ ସବୁବେଳେ ଜାଣନ୍ତି। ଡ୍ୟୁଟି ପରେ କିଛି ରେକର୍ଡ ହୁଏ ନାହିଁ। ଏହା ଟିମର ବିଶ୍ୱାସ ବଢ଼ାଏ।",
      points: ["କର୍ମଚାରୀ ପ୍ରଥମେ ସ୍ପଷ୍ଟ ସୂଚନା ଗ୍ରହଣ କରନ୍ତି", "ଚେକ୍-ଆଉଟ୍ ପରେ ଟ୍ରାକିଂ ନାହିଁ", "କର୍ମଚାରୀ ନିଜ ହାଜିରା ନିଜେ ଦେଖିପାରନ୍ତି"],
    },
  },
  tasks: {
    badge: "ନୂଆ",
    tag: "ଟାସ୍କ ଦିଅନ୍ତୁ",
    title: "କାମ ଦିଅନ୍ତୁ। ଫଟୋ ପ୍ରମାଣ ପାଆନ୍ତୁ। ଗୋଟିଏ ଟାପ୍‌ରେ ମଞ୍ଜୁର କରନ୍ତୁ।",
    sub: "ଯେକୌଣସି କର୍ମଚାରୀଙ୍କୁ ଡେଡଲାଇନ୍ ସହ ଟାସ୍କ ଦିଅନ୍ତୁ। ତାଙ୍କ ଫୋନରେ ତୁରନ୍ତ ସୂଚନା ଆସେ। କାମ ସାରି ସେ ସେହି ଜାଗାରେ କ୍ୟାମେରାରେ 1 ରୁ 5 ଟି ଫଟୋ ଉଠାଇ ପଠାନ୍ତି। ଆପଣ ଫଟୋ ଦେଖନ୍ତୁ, କେବେ ଓ କେଉଁଠି ଉଠାଯାଇଛି ଦେଖନ୍ତୁ, ତାପରେ ମଞ୍ଜୁର କରନ୍ତୁ ବା ଫେରାଇ ପଠାନ୍ତୁ।",
    steps: [
      { title: "ଟାସ୍କ ଦିଅନ୍ତୁ", text: "ଟାସ୍କର ନାମ, ବିବରଣୀ, ମୁଖ୍ୟ କଥା, ଫାଇଲ୍ ବା ଫଟୋ ଓ ଡେଡଲାଇନ୍। ଜଣଙ୍କୁ ବା ଅନେକଙ୍କୁ ଏକାଥରେ ଦିଅନ୍ତୁ।" },
      { title: "ଫୋନରେ ସୂଚନା", text: "କର୍ମଚାରୀ ହାଇଲାଇଟ୍ ହୋଇଥିବା ସୂଚନା ପାଆନ୍ତି ଓ ହୋମ୍ ସ୍କ୍ରିନରେ ଦେଖନ୍ତୁ ବଟନ୍ ସହ ଟାସ୍କ ଦେଖନ୍ତି।" },
      { title: "କ୍ୟାମେରା ପ୍ରମାଣ", text: "ଫଟୋ କେବଳ କ୍ୟାମେରାରୁ, ସେହି ସମୟରେ ଉଠାଯାଇଥିବା। ଗ୍ୟାଲେରୀ ଫଟୋ ଚଳିବ ନାହିଁ। ପ୍ରତି ଫଟୋରେ ସମୟ ଓ ଜାଗା ସେଭ୍ ହୁଏ।" },
      { title: "ମଞ୍ଜୁର ବା ଫେରସ୍ତ", text: "ଆପଣ ଫଟୋ ଓ ନୋଟ୍ ଦେଖନ୍ତୁ। ମଞ୍ଜୁର କରନ୍ତୁ, ବା କ'ଣ ଠିକ୍ କରିବାକୁ ହେବ ଲେଖି ଫେରାଇ ପଠାନ୍ତୁ। କର୍ମଚାରୀ ତୁରନ୍ତ ଜାଣନ୍ତି।" },
    ],
    points: ["ଡେଡଲାଇନ୍ ପୂର୍ବରୁ ମନେ ପକାଇବା ଓ ବିଳମ୍ବ ହେଲେ ଆଲର୍ଟ, କର୍ମଚାରୀ ଓ ଆପଣଙ୍କୁ", "ଯାଞ୍ଚ ବାକି, ବିଳମ୍ବିତ ଓ ଆଜିର ଡେଡଲାଇନ୍, ସବୁ ଗୋଟିଏ ସ୍କ୍ରିନରେ", "ଟାସ୍କ ଓ ପ୍ରମାଣରେ ନିଜ ପ୍ରଶ୍ନ ଯୋଡ଼ନ୍ତୁ: ଲେଖା, ସଂଖ୍ୟା, ତାରିଖ, ବିକଳ୍ପ, ହଁ/ନା", "ଆପଣଙ୍କ ନିୟମ: କେତେ ଫଟୋ, ନୋଟ୍ ଦରକାର କି ନାହିଁ, ବିଳମ୍ବରେ ଜମା ଚଳିବ କି ନାହିଁ"],
    cta: "କଲ୍‌ରେ ଦେଖନ୍ତୁ",
    mock: {"appTitle": "ଟାସ୍କ", "newBadge": "ନୂଆ", "view": "ଦେଖନ୍ତୁ", "due": "ଆଜି, ସନ୍ଧ୍ୟା 6:00 ସୁଦ୍ଧା", "taskTitle": "ସନରାଇଜ୍ ହୋଟେଲର ବିଦ୍ୟୁତ୍ ପ୍ୟାନେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ", "task2": "ସାଇନ୍ ହୋଇଥିବା ଜବ୍ ସିଟ୍ ଆଣନ୍ତୁ", "due2": "କାଲି, ସକାଳ 11:00 ସୁଦ୍ଧା", "submit": "ପ୍ରମାଣ ପଠାନ୍ତୁ", "photos": "ଫଟୋ (2–5 ମଧ୍ୟରୁ 3)", "camera": "ଗ୍ୟାଲେରୀ ଫଟୋ ଚଳିବ ନାହିଁ।", "review": "ଯାଞ୍ଚ ବାକି", "approve": "ମଞ୍ଜୁର", "sendBack": "ଫେରାନ୍ତୁ", "place": "ସନରାଇଜ୍ ହୋଟେଲ, ପଟିଆ · ସ୍ଥାନରୁ 12 ମି", "notifTitle": "ନୂଆ ଟାସ୍କ: ସନରାଇଜ୍ ହୋଟେଲର ବିଦ୍ୟୁତ୍ ପ୍ୟାନେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ", "notifBody": "ଆଜି, ସନ୍ଧ୍ୟା 6:00 ସୁଦ୍ଧା", "viewTask": "ଦେଖନ୍ତୁ", "portal": "ମାଲିକ ପୋର୍ଟାଲ୍", "newTask": "ନୂଆ ଟାସ୍କ", "assignTo": "କାହାକୁ ଦେବେ", "person": "ରବି ସାହୁ · ଇଲେକ୍ଟ୍ରିକାଲ୍", "deadline": "ଡେଡଲାଇନ୍", "proofRule": "ପ୍ରମାଣ: କ୍ୟାମେରାର 2–5 ଫଟୋ ଓ ନୋଟ୍", "assignBtn": "ଟାସ୍କ ଦିଅନ୍ତୁ", "givenBy": "ଅନୀତା ମହାନ୍ତି ଦେଲେ, ଆଜି ସକାଳ 10:15", "toFinish": "ଶେଷ କରିବାକୁ", "point1": "ପ୍ରତି ବ୍ରେକର ଓ ଆର୍ଥିଂ ଯାଞ୍ଚ କରନ୍ତୁ", "point2": "ପ୍ୟାନେଲର ଫଟୋ, ଖୋଲା ଓ ବନ୍ଦ", "submitted": "ରବି ସାହୁ · ସନ୍ଧ୍ୟା 4:33 ପଠାଇଲେ · ସମୟରେ", "note": "“ଢିଲା MCB କଷାଗଲା, ପ୍ୟାନେଲ୍ ଯାଞ୍ଚ ହେଲା। ସବୁ ଠିକ୍।”", "step1": "1. ଆପଣ ଦିଅନ୍ତୁ", "step2": "2. କର୍ମଚାରୀ ଶେଷ କରନ୍ତି", "step3": "3. ଆପଣ ଯାଞ୍ଚ କରନ୍ତୁ"},
  },
  how: {
    title: "ଗୋଟିଏ ଦିନରେ ଆରମ୍ଭ କରନ୍ତୁ",
    sub: "ଆମେ ଫୋନରେ ହିଁ ସେଟଅପ୍ କରିଦେଉ। କମ୍ପ୍ୟୁଟର ଜ୍ଞାନ ଦରକାର ନାହିଁ।",
    steps: [
      { title: "କଲ୍ କରନ୍ତୁ ବା ରେଜିଷ୍ଟର କରନ୍ତୁ", text: "କମ୍ପାନୀ ନାମ ଓ ଅଫିସ୍ ସମୟ କୁହନ୍ତୁ। ମାଗଣା ଟ୍ରାଏଲ୍ ସେହି ଦିନ ଆରମ୍ଭ।" },
      { title: "କର୍ମଚାରୀ ଯୋଡ଼ନ୍ତୁ", text: "ନାମ ଓ ଫୋନ୍ ନମ୍ବର ଦିଅନ୍ତୁ। ପ୍ରତ୍ୟେକଙ୍କୁ ହ୍ୱାଟସଆପରେ ନିମନ୍ତ୍ରଣ ଯାଏ।" },
      { title: "କର୍ମଚାରୀ ଆପ୍ ଲଗାନ୍ତୁ", text: "ଲିଙ୍କ୍ ଖୋଲି ChefoTrack Field ଲଗାଇ ସାଇନ୍-ଇନ୍ କରନ୍ତୁ।" },
      { title: "ଆପଣଙ୍କ ଟିମ୍ ଦେଖନ୍ତୁ", text: "ଫୋନ୍ ବା କମ୍ପ୍ୟୁଟରରେ ହାଜିରା, ଲାଇଭ୍ ମ୍ୟାପ୍ ଓ ରିପୋର୍ଟ ଦେଖନ୍ତୁ।" },
    ],
  },
  app: {
    title: "କର୍ମଚାରୀଙ୍କ ପାଇଁ ସହଜ ଆପ୍",
    sub: "ବଡ଼ ବଟନ୍, ସ୍ପଷ୍ଟ ଶବ୍ଦ। କମ୍ ଫୋନ୍ ଚଳାଉଥିବା କର୍ମଚାରୀ ବି ପାଞ୍ଚ ମିନିଟରେ ଶିଖିଯାନ୍ତି।",
    shots: [
      { title: "ଗୋଟିଏ ଟ୍ୟାପରେ ଚେକ୍-ଇନ୍", text: "ଆଜିର ସମୟ, କାମ ଘଣ୍ଟା ଓ ବିରତି ଗୋଟିଏ ସ୍କ୍ରିନରେ।" },
      { title: "ଡ୍ୟୁଟି ବାହାରେ ସ୍ପଷ୍ଟ ଦେଖାଯାଏ", text: "ମ୍ୟାପ୍ ଝାପ୍ସା ହୋଇଯାଏ ଓ ଲେଖାଥାଏ “ଆପଣ ଡ୍ୟୁଟିରେ ନାହାନ୍ତି”।" },
      { title: "ଛୁଟି ଆବେଦନ", text: "ତାରିଖ ବାଛନ୍ତୁ, କାରଣ ଲେଖନ୍ତୁ, ପଠାନ୍ତୁ।" },
      { title: "ସବୁବେଳେ ଦେଖାଯାଉଥିବା ସୂଚନା", text: "ଡ୍ୟୁଟିରେ ଚେକ୍-ଇନ୍ ସମୟ ଓ କିଲୋମିଟର ଦେଖାଏ।" },
    ],
  },
  download: {
    nav: "ଆପ୍ ଡାଉନଲୋଡ୍",
    title: "ଷ୍ଟାଫ୍ ଆପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ",
    sub: "ଆପଣଙ୍କ କର୍ମଚାରୀମାନେ ନିଜ Android ଫୋନରେ ChefoTrack Field ଇନଷ୍ଟଲ୍ କରନ୍ତୁ, ତାପରେ କମ୍ପାନୀ କୋଡ୍ ଓ ନିଜ କର୍ମଚାରୀ ID ରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ।",
    button: "ଆପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ",
    help: "କିପରି ଇନଷ୍ଟଲ୍ କରିବେ",
    meta: "Android 8.0 କିମ୍ବା ନୂଆ · ଷ୍ଟାଫଙ୍କ ପାଇଁ ମାଗଣା",
  },
  who: {
    title: "ବୁଲାବୁଲି କରୁଥିବା କର୍ମଚାରୀ ଥିବା ବ୍ୟବସାୟ ପାଇଁ",
    sub: "ଆପଣଙ୍କ ଲୋକେ ଅଫିସ୍ ବାହାରେ କାମ କରନ୍ତି କି? ତେବେ ChefoTrack ଆପଣଙ୍କ ପାଇଁ।",
    items: ["ସେଲ୍ସ ଓ ମାର୍କେଟିଂ ଟିମ୍", "ସର୍ଭିସ୍ ଟେକ୍ନିସିଆନ୍", "ଡେଲିଭରି ଓ ଲଜିଷ୍ଟିକ୍ସ", "ଋଣ ଓ ପେମେଣ୍ଟ ଆଦାୟ", "ସିକ୍ୟୁରିଟି ଗାର୍ଡ", "କନଷ୍ଟ୍ରକ୍ସନ୍ ସାଇଟ୍", "ମେଡିକାଲ୍ ରିପ୍ରେଜେଣ୍ଟେଟିଭ୍", "ଇନଷ୍ଟଲେସନ୍ ଟିମ୍"],
  },
  numbers: [
    { value: "30 ସେକେଣ୍ଡ", label: "ଚାଲିବା ବେଳେ ଲୋକେସନ୍ ଅପଡେଟ୍" },
    { value: "5 ମିନିଟ୍", label: "କର୍ମଚାରୀ ଆପ୍ ଶିଖିବାକୁ" },
    { value: "3", label: "ସାହାଯ୍ୟ: English, हिंदी, ଓଡ଼ିଆ" },
    { value: "24×7", label: "ଫୋନ୍ ବା କମ୍ପ୍ୟୁଟରରୁ ଦେଖନ୍ତୁ" },
  ],
  price: {
    title: "ପ୍ରତି କର୍ମଚାରୀ ମାସକୁ ₹99",
    sub: "ଟିମ୍ ଟ୍ରାକିଂ ପାଇଁ ଗୋଟିଏ ସରଳ ଦାମ। କେବଳ ସକ୍ରିୟ କର୍ମଚାରୀଙ୍କ ପାଇଁ ଦେୟ — ମାସ ମଝିରେ ଯୋଗ ଦେଲେ କେବଳ ସେତିକି ଦିନର। କୋଟେସନ୍ ଓ GST ଇନଭଏସ୍ ବି ଦରକାର? Quotation & Billing ଯୋଡ଼ନ୍ତୁ, ପୂରା କମ୍ପାନୀ ପାଇଁ ମାସକୁ ₹299, କେବଳ ଚାଲୁ କଲେ।",
    points: ["14 ଦିନ ମାଗଣାରେ ଚେଷ୍ଟା କରନ୍ତୁ", "ଟ୍ରାକିଂର ସବୁ ସୁବିଧା ସାମିଲ୍", "କେବଳ ସକ୍ରିୟ କର୍ମଚାରୀ, ଦିନ ହିସାବରେ", "Quotation & Billing: ଇଚ୍ଛାଧୀନ, ମାସକୁ ₹299", "ସେଟଅପ୍, ତାଲିମ ଓ ଫୋନ୍ ସାହାଯ୍ୟ ମାଗଣା"],
    cta: "ମୋତେ କଲ୍ କରନ୍ତୁ",
  },
  faq: {
    title: "ମାଲିକଙ୍କ ପ୍ରଶ୍ନ",
    items: [
      { q: "ଏହାର ଦାମ କେତେ?", a: "ପ୍ରତି ସକ୍ରିୟ କର୍ମଚାରୀ ପାଇଁ ମାସକୁ ₹99, ଟ୍ରାକିଂର ସବୁ ସୁବିଧା ସାମିଲ୍। ପ୍ରତି ଜଣ ଯେତେ ଦିନ ସକ୍ରିୟ ଥିଲେ କେବଳ ସେତିକି ଦେୟ, ଆଉ ପ୍ରଥମ 14 ଦିନ ମାଗଣା। Quotation & Billing ମଡ୍ୟୁଲ୍ (କୋଟେସନ୍, GST ଇନଭଏସ୍, ପେମେଣ୍ଟ) ଇଚ୍ଛାଧୀନ: ପୂରା କମ୍ପାନୀ ପାଇଁ ମାସକୁ ₹299, କେବଳ ଯେତେ ଦିନ ଚାଲୁ ଥାଏ। ବିଲ୍ ଡେରି ହେଲେ ବି କିଛି ବନ୍ଦ ହୁଏ ନାହିଁ।" },
      { q: "ମୁଁ କର୍ମଚାରୀଙ୍କୁ ଟାସ୍କ ଦେଇ କାମ ଯାଞ୍ଚ କରିପାରିବି କି?", a: "ହଁ। ଫୋନ ବା କମ୍ପ୍ୟୁଟରରୁ ଡେଡଲାଇନ୍ ସହ ଟାସ୍କ ଦିଅନ୍ତୁ। କର୍ମଚାରୀଙ୍କୁ ସେହି ଜାଗାରେ କ୍ୟାମେରାରେ ଉଠାଇଥିବା ଫଟୋ, ସମୟ ଓ ଜାଗା ସହ ପଠାଇବାକୁ ପଡ଼େ। ଆପଣ ମଞ୍ଜୁର କରନ୍ତୁ ବା ଫେରାଇ ପଠାନ୍ତୁ।" },
      { q: "କର୍ମଚାରୀ ସବୁବେଳେ ଟ୍ରାକ୍ ହେବେ କି, ଘରେ ବି?", a: "ନା। କେବଳ ଚେକ୍-ଇନରୁ ଚେକ୍-ଆଉଟ୍ ପର୍ଯ୍ୟନ୍ତ। ଚେକ୍-ଆଉଟ୍ ପରେ କିଛି ରେକର୍ଡ ହୁଏ ନାହିଁ। ଟ୍ରାକିଂ ଚାଲୁ ଥିଲେ କର୍ମଚାରୀଙ୍କୁ ସୂଚନା ଦେଖାଯାଏ।" },
      { q: "ନେଟୱର୍କ ନଥିଲେ?", a: "ଆପ୍ ଲୋକେସନ୍ ଫୋନରେ ରଖେ ଓ ନେଟୱର୍କ ଆସିଲେ ପଠାଏ। ଆପଣଙ୍କୁ ତାହା ଲାଇଭ୍ ନୁହେଁ, ବିଳମ୍ବରେ ଆସିଥିବା ଭାବେ ଦେଖାଯାଏ।" },
      { q: "କର୍ମଚାରୀ ନକଲି GPS ଆପ୍ ବା ଫୋନ୍ ସମୟ ବଦଳାଇ ଠକିପାରିବେ କି?", a: "ସମୟ ଆମ ସର୍ଭରରୁ ଆସେ, ଫୋନରୁ ନୁହେଁ। ନକଲି GPS, ଦୁର୍ବଳ ଲୋକେସନ୍ ଓ ଅଫିସ୍ ବାହାରେ ଚେକ୍-ଇନ୍ ଆପଣଙ୍କୁ ଚିହ୍ନିତ ହୋଇ ଦେଖାଯାଏ।" },
      { q: "କେଉଁ ଫୋନରେ ଚାଲେ?", a: "କର୍ମଚାରୀଙ୍କୁ Android ଫୋନ୍ ଦରକାର (ଭାରତରେ ଅଧିକାଂଶ ଫୋନ୍)। ମାଲିକ ଯେକୌଣସି ଫୋନ୍ ବା କମ୍ପ୍ୟୁଟର ବ୍ରାଉଜରରୁ ଦେଖିପାରିବେ।" },
      { q: "କମ୍ପ୍ୟୁଟର ଦରକାର କି?", a: "ନା। ସବୁକିଛି ମୋବାଇଲରୁ ଚାଲେ। ବଡ଼ ରିପୋର୍ଟ ପାଇଁ କମ୍ପ୍ୟୁଟର ଭଲ, କିନ୍ତୁ ଜରୁରୀ ନୁହେଁ।" },
      { q: "ମୋ ତଥ୍ୟ ସୁରକ୍ଷିତ କି?", a: "ପ୍ରତ୍ୟେକ କମ୍ପାନୀର ତଥ୍ୟ ଅଲଗା ଓ ସୁରକ୍ଷିତ। କେବଳ ଆପଣ ଓ ଆପଣ ଅନୁମତି ଦେଇଥିବା ଲୋକେ ଦେଖିପାରିବେ। ଆମେ ତଥ୍ୟ କେବେ ବିକ୍ରି କରୁ ନାହିଁ।" },
      { q: "ସେଟଅପରେ ସାହାଯ୍ୟ କରିବେ କି?", a: "ହଁ। କଲ୍ କରନ୍ତୁ — ଆମେ ଫୋନରେ ହିଁ ଆପଣଙ୍କ କମ୍ପାନୀ, ଅଫିସ୍ ଜାଗା ଓ କର୍ମଚାରୀ ସେଟ୍ କରିଦେଉ।" },
    ],
  },
  form: {
    title: "ମାଗଣା କୋଟେସନ୍ ପାଆନ୍ତୁ",
    sub: "ଏକ ମିନିଟରେ ଭରନ୍ତୁ। ଆମେ ଆଜି ହିଁ ଆପଣଙ୍କ ଟିମର ଦାମ ସହିତ କଲ୍ କରିବୁ।",
    name: "ଆପଣଙ୍କ ନାମ",
    phone: "ମୋବାଇଲ୍ ନମ୍ବର",
    phoneHint: "ଆମେ ଏହି ନମ୍ବରରେ କଲ୍ କରିବୁ",
    company: "ବ୍ୟବସାୟର ନାମ",
    city: "ସହର",
    teamSize: "ଫିଲ୍ଡରେ କେତେ ଜଣ କାମ କରନ୍ତି?",
    interest: "ସବୁଠାରୁ କ’ଣ ଦରକାର? (ଇଚ୍ଛାଧୀନ)",
    interests: {
      tasks: "ଫଟୋ ପ୍ରମାଣ ସହ ଟାସ୍କ",
      live_tracking: "ଲାଇଭ୍ ଲୋକେସନ୍",
      attendance: "ହାଜିରା",
      zones: "ସାଇଟ୍ ଭିଜିଟ୍",
      leaves: "ଛୁଟି",
      breaks: "ବିରତି",
      reports: "ରିପୋର୍ଟ",
      sops: "ନିର୍ଦ୍ଦେଶ",
      alerts: "ବିଳମ୍ବ ସୂଚନା",
    },
    message: "ଆଉ କିଛି? (ଇଚ୍ଛାଧୀନ)",
    messagePh: "ଯେପରି: କଟକରେ ମୋର 20 ଜଣ ଡେଲିଭରି ବଏ ଅଛନ୍ତି",
    send: "ପଠାନ୍ତୁ — ମୋତେ କଲ୍ କରନ୍ତୁ",
    sending: "ପଠାଉଛୁ…",
    okTitle: "ଧନ୍ୟବାଦ! ଆପଣଙ୍କ ଅନୁରୋଧ ମିଳିଗଲା।",
    okText: "ଆମେ ଶୀଘ୍ର କଲ୍ କରିବୁ। ଏବେ କଥା ହେବେ କି?",
    error: "ପଠାଇ ପାରିଲୁ ନାହିଁ। ଦୟାକରି କଲ୍ ବା ହ୍ୱାଟସଆପ୍ କରନ୍ତୁ।",
    privacy: "ଆପଣଙ୍କ ନମ୍ବର କେବଳ ChefoTrack ବିଷୟରେ କଲ୍ କରିବା ପାଇଁ।",
  },
  footer: {
    tagline: "ଭାରତୀୟ ବ୍ୟବସାୟ ପାଇଁ ହାଜିରା ଓ ଫିଲ୍ଡ ଟ୍ରାକିଂ।",
    office: "ଅଫିସ୍",
    rights: "ସର୍ବସ୍ୱତ୍ୱ ସଂରକ୍ଷିତ।",
    product: "ପ୍ରଡକ୍ଟ",
    company: "କମ୍ପାନୀ",
    legal: "ଆଇନଗତ",
  },
  stickyQuote: "କୋଟେସନ୍",
};

export const COPY: Record<Lang, Copy> = { en, hi, or };
