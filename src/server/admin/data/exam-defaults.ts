import "server-only";

/**
 * A starter exam calendar for the 2026–27 season, added from the Exam calendar page with
 * "Add default exams". Each entry only ever *creates* a document whose id doesn't exist yet, so
 * running it again never overwrites dates staff have corrected.
 *
 * Researched on 22 Dec 2026 from official announcements (or their reporting). `tentative: true`
 * means the body has NOT announced the date yet: it is the expected date based on earlier years.
 * Staff should confirm each one on the official website and edit it here when it changes.
 *
 *  - CBSE 10/12: date sheet released 6 Nov 2026 — exams from 16 Feb (Class 10 to 9 Mar, Class 12 to 9 Apr).
 *  - ICSE/ISC: CISCE timetable released 10 Nov 2026 — ICSE 15 Feb–31 Mar, ISC 9 Feb–8 Apr.
 *  - JEE Main 2027 Session 1: NTA calendar (16 Sep 2026) — 22–24 and 28–30 Jan, 31 Jan buffer.
 *  - JEE Advanced 2027: IIT Delhi, announced 13 Nov 2026 — Sunday 23 May 2027.
 *  - GATE 2027: IIT Madras — 6, 7, 13, 14, 20, 21 Feb 2027.
 *  - UPSC CSE Prelims 2027 and NDA & NA (I) 2027: UPSC annual calendar (20 May 2026) — 23 May and 11 Apr.
 *  - NEET UG, CUET UG, JEE Main Session 2, CAT, CLAT, SSC CGL: not announced yet (tentative).
 */
export interface DefaultExam {
  id: string;
  name: string;
  nameHi: string;
  shortName: string;
  date: string;
  endDate: string | null;
  tentative: boolean;
  note: string;
  noteHi: string;
  sourceUrl: string;
  subId: string;
  childId: string;
  order: number;
}

export const DEFAULT_EXAMS: readonly DefaultExam[] = [
  {
    id: "jee-main-2027-session-1",
    name: "JEE Main 2027 · Session 1",
    nameHi: "JEE Main 2027 · सत्र 1",
    shortName: "JEE Main",
    date: "2027-01-22",
    endDate: "2027-01-30",
    tentative: false,
    note: "Held on 22–24 and 28–30 January, with 31 January as a buffer day. Your exact date and shift are on your admit card.",
    noteHi: "22–24 और 28–30 जनवरी को, 31 जनवरी बफ़र दिन है। आपकी तारीख़ और शिफ्ट एडमिट कार्ड पर होगी।",
    sourceUrl: "https://jeemain.nta.nic.in",
    subId: "ce_engineering",
    childId: "ce_eng_jee_main",
    order: 1,
  },
  {
    id: "gate-2027",
    name: "GATE 2027",
    nameHi: "GATE 2027",
    shortName: "GATE",
    date: "2027-02-06",
    endDate: "2027-02-21",
    tentative: false,
    note: "Held on 6, 7, 13, 14, 20 and 21 February. Your paper's day is announced separately and is on your admit card.",
    noteHi: "6, 7, 13, 14, 20 और 21 फ़रवरी को। आपके पेपर का दिन अलग से घोषित होगा और एडमिट कार्ड पर होगा।",
    sourceUrl: "https://gate2027.iitm.ac.in",
    subId: "ce_engineering",
    childId: "ce_eng_gate",
    order: 1,
  },
  {
    id: "isc-class-12-2027",
    name: "ISC (Class 12) Board Exams 2027",
    nameHi: "ISC (कक्षा 12) बोर्ड परीक्षा 2027",
    shortName: "ISC Class 12",
    date: "2027-02-09",
    endDate: "2027-04-08",
    tentative: false,
    note: "First paper on 9 February, last on 8 April. Check the subject-wise timetable on cisce.org.",
    noteHi: "पहला पेपर 9 फ़रवरी, आख़िरी 8 अप्रैल। विषयवार टाइमटेबल cisce.org पर देखें।",
    sourceUrl: "https://cisce.org",
    subId: "sb_icse",
    childId: "sb_icse_c12",
    order: 2,
  },
  {
    id: "icse-class-10-2027",
    name: "ICSE (Class 10) Board Exams 2027",
    nameHi: "ICSE (कक्षा 10) बोर्ड परीक्षा 2027",
    shortName: "ICSE Class 10",
    date: "2027-02-15",
    endDate: "2027-03-31",
    tentative: false,
    note: "Starts with English Language on 15 February and ends on 31 March. Writing starts at 10:15 am this year.",
    noteHi: "15 फ़रवरी को अंग्रेज़ी से शुरू, 31 मार्च को ख़त्म। इस साल लिखना सुबह 10:15 बजे शुरू होगा।",
    sourceUrl: "https://cisce.org",
    subId: "sb_icse",
    childId: "sb_icse_c10",
    order: 2,
  },
  {
    id: "cbse-class-10-2027",
    name: "CBSE Class 10 Board Exams 2027",
    nameHi: "CBSE कक्षा 10 बोर्ड परीक्षा 2027",
    shortName: "CBSE Class 10",
    date: "2027-02-16",
    endDate: "2027-03-09",
    tentative: false,
    note: "First board exam: 16 February to 9 March, papers at 10:30 am. Maths is on 17 February, Science on 22 February.",
    noteHi: "पहली बोर्ड परीक्षा: 16 फ़रवरी से 9 मार्च, पेपर सुबह 10:30 बजे। गणित 17 फ़रवरी, विज्ञान 22 फ़रवरी को।",
    sourceUrl: "https://www.cbse.gov.in",
    subId: "sb_cbse",
    childId: "sb_cbse_c10",
    order: 1,
  },
  {
    id: "cbse-class-12-2027",
    name: "CBSE Class 12 Board Exams 2027",
    nameHi: "CBSE कक्षा 12 बोर्ड परीक्षा 2027",
    shortName: "CBSE Class 12",
    date: "2027-02-16",
    endDate: "2027-04-09",
    tentative: false,
    note: "16 February to 9 April, papers at 10:30 am. Check your subjects' dates in the CBSE date sheet.",
    noteHi: "16 फ़रवरी से 9 अप्रैल, पेपर सुबह 10:30 बजे। अपने विषयों की तारीख़ें CBSE डेट शीट में देखें।",
    sourceUrl: "https://www.cbse.gov.in",
    subId: "sb_cbse",
    childId: "sb_cbse_c12",
    order: 1,
  },
  {
    id: "jee-main-2027-session-2",
    name: "JEE Main 2027 · Session 2",
    nameHi: "JEE Main 2027 · सत्र 2",
    shortName: "JEE Main S2",
    date: "2027-04-02",
    endDate: null,
    tentative: true,
    note: "Expected in early April. NTA has not announced the dates yet.",
    noteHi: "अप्रैल की शुरुआत में संभावित। NTA ने अभी तारीख़ें घोषित नहीं की हैं।",
    sourceUrl: "https://jeemain.nta.nic.in",
    subId: "ce_engineering",
    childId: "ce_eng_jee_main",
    order: 2,
  },
  {
    id: "nda-na-1-2027",
    name: "NDA & NA (I) 2027",
    nameHi: "NDA & NA (I) 2027",
    shortName: "NDA (I)",
    date: "2027-04-11",
    endDate: null,
    tentative: false,
    note: "As per the UPSC annual calendar 2027.",
    noteHi: "UPSC के वार्षिक कैलेंडर 2027 के अनुसार।",
    sourceUrl: "https://upsc.gov.in",
    subId: "ce_govt_jobs",
    childId: "ce_gov_defence",
    order: 1,
  },
  {
    id: "neet-ug-2027",
    name: "NEET UG 2027",
    nameHi: "NEET UG 2027",
    shortName: "NEET UG",
    date: "2027-05-02",
    endDate: null,
    tentative: true,
    note: "Not announced yet. Expected on the first Sunday of May, as in earlier years.",
    noteHi: "अभी घोषित नहीं। पिछले सालों की तरह मई के पहले रविवार को संभावित।",
    sourceUrl: "https://neet.nta.nic.in",
    subId: "ce_medical",
    childId: "ce_med_neet_ug",
    order: 1,
  },
  {
    id: "cuet-ug-2027",
    name: "CUET UG 2027",
    nameHi: "CUET UG 2027",
    shortName: "CUET UG",
    date: "2027-05-15",
    endDate: null,
    tentative: true,
    note: "Not announced yet. Expected from mid-May to early June; your subjects' dates come on the city slip.",
    noteHi: "अभी घोषित नहीं। मई के मध्य से जून की शुरुआत तक संभावित; विषयों की तारीख़ें सिटी स्लिप पर आएँगी।",
    sourceUrl: "https://cuet.nta.nic.in",
    subId: "ce_university",
    childId: "ce_uni_cuet_ug",
    order: 1,
  },
  {
    id: "jee-advanced-2027",
    name: "JEE Advanced 2027",
    nameHi: "JEE Advanced 2027",
    shortName: "JEE Advanced",
    date: "2027-05-23",
    endDate: null,
    tentative: false,
    note: "Conducted by IIT Delhi. Open to the top 2,50,000 JEE Main 2027 candidates.",
    noteHi: "IIT दिल्ली द्वारा। JEE Main 2027 के शीर्ष 2,50,000 उम्मीदवारों के लिए।",
    sourceUrl: "https://jeeadv.ac.in",
    subId: "ce_engineering",
    childId: "ce_eng_jee_adv",
    order: 1,
  },
  {
    id: "upsc-cse-prelims-2027",
    name: "UPSC Civil Services Prelims 2027",
    nameHi: "UPSC सिविल सेवा प्रारंभिक परीक्षा 2027",
    shortName: "UPSC Prelims",
    date: "2027-05-23",
    endDate: null,
    tentative: false,
    note: "Also the IFS (Forest Service) prelims. Mains start on 20 August 2027.",
    noteHi: "IFS (वन सेवा) प्रारंभिक परीक्षा भी यही है। मुख्य परीक्षा 20 अगस्त 2027 से।",
    sourceUrl: "https://upsc.gov.in",
    subId: "ce_govt_jobs",
    childId: "ce_gov_upsc",
    order: 2,
  },
  {
    id: "ssc-cgl-2027-tier-1",
    name: "SSC CGL 2027 · Tier 1",
    nameHi: "SSC CGL 2027 · टियर 1",
    shortName: "SSC CGL",
    date: "2027-08-16",
    endDate: null,
    tentative: true,
    note: "Not announced yet. Tier 1 is expected in August–September 2027; SSC publishes the exact dates in its calendar.",
    noteHi: "अभी घोषित नहीं। टियर 1 अगस्त–सितंबर 2027 में संभावित; सटीक तारीख़ें SSC के कैलेंडर में आएँगी।",
    sourceUrl: "https://ssc.gov.in",
    subId: "ce_govt_jobs",
    childId: "ce_gov_ssc_cgl",
    order: 1,
  },
  {
    id: "cat-2027",
    name: "CAT 2027",
    nameHi: "CAT 2027",
    shortName: "CAT",
    date: "2027-11-28",
    endDate: null,
    tentative: true,
    note: "Not announced yet. CAT is usually held on the last Sunday of November.",
    noteHi: "अभी घोषित नहीं। CAT आमतौर पर नवंबर के आख़िरी रविवार को होता है।",
    sourceUrl: "https://iimcat.ac.in",
    subId: "ce_management",
    childId: "ce_mgt_cat",
    order: 1,
  },
  {
    id: "clat-2028",
    name: "CLAT 2028",
    nameHi: "CLAT 2028",
    shortName: "CLAT",
    date: "2027-12-05",
    endDate: null,
    tentative: true,
    note: "Not announced yet. CLAT is usually held on the first Sunday of December.",
    noteHi: "अभी घोषित नहीं। CLAT आमतौर पर दिसंबर के पहले रविवार को होता है।",
    sourceUrl: "https://consortiumofnlus.ac.in",
    subId: "ce_law",
    childId: "ce_law_clat",
    order: 1,
  },
];
