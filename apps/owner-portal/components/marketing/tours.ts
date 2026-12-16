import type { Lang } from "./copy";

/**
 * Guided tours over the real owner-portal screenshots. Each stop frames one
 * whole area of the screen (a box, so nothing inside it is ever cut off),
 * zooms only as far as that box still fits, and dims everything else.
 *
 * Boxes are in pixels of a 2420×1512 view of the 2880×1800 captures in
 * public/marketing/screens/. Retake a screenshot and its boxes need checking.
 */
export const SHOT_W = 2420;
export const SHOT_H = 1512;

export interface TourStop {
  box: [x0: number, y0: number, x1: number, y1: number];
  t: Record<Lang, string>;
}
export interface Tour {
  shot: string;
  stops: TourStop[];
}

export type LaptopFeature = "live" | "zones" | "route" | "register" | "reports" | "control";

export const TOURS: Record<LaptopFeature, Tour> = {
  live: {
    shot: "portal-live-map.png",
    stops: [
      { box: [1480, 240, 1900, 1230], t: { en: "Every person on the map, with photo, name and status", hi: "हर व्यक्ति मैप पर — फ़ोटो, नाम और स्थिति के साथ", or: "ପ୍ରତ୍ୟେକ ବ୍ୟକ୍ତି ମ୍ୟାପରେ — ଫଟୋ, ନାମ ଓ ସ୍ଥିତି ସହ" } },
      { box: [430, 495, 1066, 1000], t: { en: "Everyone on duty, with their status and place", hi: "ड्यूटी पर सभी, उनकी स्थिति और जगह के साथ", or: "ଡ୍ୟୁଟିରେ ଥିବା ସମସ୍ତେ, ସ୍ଥିତି ଓ ସ୍ଥାନ ସହ" } },
      { box: [450, 210, 1050, 310], t: { en: "Live, delayed or last known: always honest", hi: "लाइव, देरी या आख़िरी जगह — हमेशा सच", or: "ଲାଇଭ୍, ବିଳମ୍ବ ବା ଶେଷ ସ୍ଥାନ — ସବୁବେଳେ ସତ" } },
    ],
  },
  zones: {
    shot: "portal-zones.png",
    stops: [
      { box: [1530, 450, 2170, 1080], t: { en: "A circle around each place: 200 m here", hi: "हर जगह के चारों ओर एक घेरा — यहाँ 200 मीटर", or: "ପ୍ରତ୍ୟେକ ସ୍ଥାନ ଚାରିପଟେ ଗୋଟିଏ ଘେରା — ଏଠି 200 ମିଟର" } },
      { box: [470, 300, 1280, 830], t: { en: "Office, branches and customer places, with who is inside now", hi: "ऑफ़िस, ब्रांच और ग्राहक की जगहें — अभी कौन अंदर है", or: "ଅଫିସ୍, ବ୍ରାଞ୍ଚ ଓ ଗ୍ରାହକ ସ୍ଥାନ — ଏବେ କିଏ ଭିତରେ" } },
      { box: [470, 1280, 2380, 1512], t: { en: "Every entry and exit, with time spent inside", hi: "हर आना-जाना, अंदर बिताए समय के साथ", or: "ପ୍ରତ୍ୟେକ ଆସିବା-ଯିବା, ଭିତରେ ରହିବା ସମୟ ସହ" } },
    ],
  },
  route: {
    shot: "portal-history.png",
    stops: [
      { box: [886, 463, 1815, 1278], t: { en: "The day's route, every stop numbered in order", hi: "दिन का रास्ता, हर पड़ाव क्रम से नंबर के साथ", or: "ଦିନର ରାସ୍ତା, ପ୍ରତ୍ୟେକ ରହିବା ସ୍ଥାନ କ୍ରମରେ ନମ୍ବର ସହ" } },
      { box: [886, 268, 2384, 439], t: { en: "8.55 km travelled, 6 stops, 8h 25m worked", hi: "8.55 किमी चला, 6 जगह रुका, 8 घंटे 25 मिनट काम", or: "8.55 କିମି ଗଲେ, 6 ସ୍ଥାନରେ ରହିଲେ, 8 ଘଣ୍ଟା 25 ମିନିଟ୍ କାମ" } },
      { box: [1839, 463, 2384, 1429], t: { en: "Step by step: where they stopped, how long, and the km between", hi: "क़दम-दर-क़दम: कहाँ रुके, कितनी देर, और बीच में कितने किमी", or: "ପାଦେ ପାଦେ: କେଉଁଠି ରହିଲେ, କେତେ ସମୟ, ଓ ମଝିରେ କେତେ କିମି" } },
    ],
  },
  register: {
    shot: "portal-attendance.png",
    stops: [
      { box: [480, 410, 1450, 610], t: { en: "Today at a glance: present, late, half day, leave", hi: "आज एक नज़र में: हाज़िर, देर, आधा दिन, छुट्टी", or: "ଆଜି ଏକ ନଜରରେ: ଉପସ୍ଥିତ, ଡେରି, ଅଧା ଦିନ, ଛୁଟି" } },
      { box: [480, 870, 1760, 975], t: { en: "Late shown in minutes: 42 min late", hi: "देरी मिनटों में: 42 मिनट देर", or: "ଡେରି ମିନିଟରେ: 42 ମିନିଟ୍ ଡେରି" } },
      { box: [480, 1180, 1760, 1280], t: { en: "Half day and early leaving, by your rules", hi: "आधा दिन और जल्दी जाना — आपके नियम से", or: "ଅଧା ଦିନ ଓ ଶୀଘ୍ର ଯିବା — ଆପଣଙ୍କ ନିୟମରେ" } },
    ],
  },
  reports: {
    shot: "portal-reports.png",
    stops: [
      { box: [950, 520, 2380, 1512], t: { en: "A summary for every person, for any dates", hi: "हर व्यक्ति का सारांश, किसी भी तारीख़ का", or: "ପ୍ରତ୍ୟେକ ବ୍ୟକ୍ତିଙ୍କ ସାରାଂଶ, ଯେକୌଣସି ତାରିଖର" } },
      { box: [470, 295, 910, 935], t: { en: "Late, overtime, breaks, distance, leaves", hi: "देरी, ओवरटाइम, ब्रेक, दूरी, छुट्टी", or: "ଡେରି, ଓଭରଟାଇମ୍, ବ୍ରେକ୍, ଦୂରତା, ଛୁଟି" } },
      { box: [1900, 190, 2380, 260], t: { en: "Download as Excel, PDF or CSV", hi: "Excel, PDF या CSV में डाउनलोड", or: "Excel, PDF ବା CSV ରେ ଡାଉନଲୋଡ୍" } },
    ],
  },
  control: {
    shot: "portal-features.png",
    stops: [
      { box: [880, 295, 2380, 970], t: { en: "One switch for each feature of the staff app", hi: "स्टाफ़ ऐप की हर सुविधा के लिए एक स्विच", or: "କର୍ମଚାରୀ ଆପର ପ୍ରତ୍ୟେକ ସୁବିଧା ପାଇଁ ଗୋଟିଏ ସ୍ୱିଚ୍" } },
      { box: [900, 545, 2360, 625], t: { en: "Breaks off? The button disappears from phones", hi: "ब्रेक बंद? फ़ोन से बटन हट जाता है", or: "ବ୍ରେକ୍ ବନ୍ଦ? ଫୋନରୁ ବଟନ୍ ହଟିଯାଏ" } },
      { box: [470, 590, 840, 1020], t: { en: "Shifts, holidays, leave quotas: all your rules", hi: "शिफ़्ट, छुट्टियाँ, छुट्टी कोटा — सब आपके नियम", or: "ସିଫ୍ଟ, ଛୁଟି ଦିନ, ଛୁଟି କୋଟା — ସବୁ ଆପଣଙ୍କ ନିୟମ" } },
    ],
  },
};
