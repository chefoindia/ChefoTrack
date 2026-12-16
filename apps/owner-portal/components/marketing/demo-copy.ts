import type { Lang } from "./copy";

/** Captions for the hero demo: one field employee's working day, told in six
 *  steps while the owner's screen tracks it. Screens inside the demo stay in
 *  English because the product itself is English; the story is translated. */
export interface DemoCopy {
  watch: string;
  field: string;
  owner: string;
  play: string;
  pause: string;
  steps: { title: string; text: string }[];
}

export const DEMO: Record<Lang, DemoCopy> = {
  en: {
    watch: "Watch one working day in 25 seconds",
    field: "Your staff, out in the field",
    owner: "What you see",
    play: "Play",
    pause: "Pause",
    steps: [
      { title: "Morning: he checks in from his phone", text: "One button. Time and place are saved, and late or on time is marked." },
      { title: "On the way to the customer, you see him moving", text: "Live on your map, with kilometres counted." },
      { title: "He reaches the site and starts work", text: "Arrival time at the customer's place is recorded by itself." },
      { title: "He takes a tea break", text: "Break start and length are recorded, so you see it at once." },
      { title: "He rides back to the office", text: "The whole route of the day is drawn on your map." },
      { title: "He checks out, and the day report is ready", text: "Hours, kilometres and places. Tracking stops at check-out." },
    ],
  },
  hi: {
    watch: "25 सेकंड में देखिए पूरा एक दिन",
    field: "फ़ील्ड में आपका स्टाफ़",
    owner: "आपको क्या दिखता है",
    play: "चलाएँ",
    pause: "रोकें",
    steps: [
      { title: "सुबह: वह अपने फ़ोन से चेक-इन करता है", text: "बस एक बटन। समय और जगह सेव, देर या समय पर — अपने आप लिखा जाता है।" },
      { title: "ग्राहक के पास जाते हुए — आप उसे चलते देखते हैं", text: "आपके मैप पर लाइव, किलोमीटर भी गिने जाते हैं।" },
      { title: "वह साइट पर पहुँचकर काम शुरू करता है", text: "ग्राहक की जगह पहुँचने का समय अपने आप दर्ज होता है।" },
      { title: "वह चाय का ब्रेक लेता है", text: "ब्रेक कब शुरू हुआ और कितना लंबा — आपको तुरंत दिखता है।" },
      { title: "वह वापस ऑफ़िस आता है", text: "दिन का पूरा रास्ता आपके मैप पर बन जाता है।" },
      { title: "चेक-आउट — दिन की रिपोर्ट तैयार", text: "घंटे, किलोमीटर और जगहें। चेक-आउट पर ट्रैकिंग बंद।" },
    ],
  },
  or: {
    watch: "25 ସେକେଣ୍ଡରେ ଦେଖନ୍ତୁ ପୂରା ଗୋଟିଏ ଦିନ",
    field: "ଫିଲ୍ଡରେ ଆପଣଙ୍କ କର୍ମଚାରୀ",
    owner: "ଆପଣ କ'ଣ ଦେଖନ୍ତି",
    play: "ଚଲାନ୍ତୁ",
    pause: "ରୋକନ୍ତୁ",
    steps: [
      { title: "ସକାଳ: ସେ ନିଜ ଫୋନରୁ ଚେକ୍-ଇନ୍ କରନ୍ତି", text: "କେବଳ ଗୋଟିଏ ବଟନ୍। ସମୟ ଓ ସ୍ଥାନ ସେଭ୍, ଡେରି ନା ଠିକ୍ ସମୟ — ନିଜେ ଲେଖାହୁଏ।" },
      { title: "ଗ୍ରାହକଙ୍କ ପାଖକୁ ଯିବା ବେଳେ — ଆପଣ ତାଙ୍କୁ ଚାଲିବା ଦେଖନ୍ତି", text: "ଆପଣଙ୍କ ମ୍ୟାପରେ ଲାଇଭ୍, କିଲୋମିଟର ବି ଗଣାହୁଏ।" },
      { title: "ସେ ସାଇଟରେ ପହଞ୍ଚି କାମ ଆରମ୍ଭ କରନ୍ତି", text: "ଗ୍ରାହକ ସ୍ଥାନରେ ପହଞ୍ଚିବା ସମୟ ନିଜେ ଲେଖାହୁଏ।" },
      { title: "ସେ ଚା' ବ୍ରେକ୍ ନିଅନ୍ତି", text: "ବ୍ରେକ୍ କେବେ ଆରମ୍ଭ ଓ କେତେ ସମୟ — ଆପଣ ତୁରନ୍ତ ଦେଖନ୍ତି।" },
      { title: "ସେ ଅଫିସକୁ ଫେରନ୍ତି", text: "ଦିନର ପୂରା ରାସ୍ତା ଆପଣଙ୍କ ମ୍ୟାପରେ ଆଙ୍କାହୁଏ।" },
      { title: "ଚେକ୍-ଆଉଟ୍ — ଦିନର ରିପୋର୍ଟ ପ୍ରସ୍ତୁତ", text: "ଘଣ୍ଟା, କିଲୋମିଟର ଓ ସ୍ଥାନ। ଚେକ୍-ଆଉଟରେ ଟ୍ରାକିଂ ବନ୍ଦ।" },
    ],
  },
};
