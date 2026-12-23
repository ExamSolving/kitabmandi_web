import "server-only";

import type { SetTemplateItem } from "@/types/sets";

/**
 * Built-in book lists for CBSE (NCERT) Classes 1–12, added to `set_templates` from the portal's
 * Book sets page ("Add default lists"). Never overwrites an existing document.
 *
 * Researched in December 2026 against NCERT's 2026-27 textbook list (NCERT advisory of 17 March
 * 2026): Classes 1–9 use the new NCF-SE 2023 books (Class 9 switched in 2026-27); Classes 10–12
 * still use the older books, and NCERT has said new Class 10 and Class 11 books arrive for
 * 2027-28, so those lists carry a notice until the new titles are out. Check ncert.nic.in every
 * February and edit the lists on the portal when titles change.
 *
 * `core` books make a set "complete". Optional ones (a second language, Sanskrit, arts, a
 * workbook, an elective) can be added by the seller but are never "missing".
 */

export interface DefaultSetTemplate {
  id: string;
  name: string;
  nameHi: string;
  variant: string;
  variantHi: string;
  subId: string;
  childId: string;
  session: string;
  notice: string;
  noticeHi: string;
  items: SetTemplateItem[];
  order: number;
}

const SESSION = "2026-27";

const core = (title: string, subject: string): SetTemplateItem => ({ title, subject, core: true });
const opt = (title: string, subject: string): SetTemplateItem => ({ title, subject, core: false });

const NEW_BOOKS_NOTICE = (cls: number) => ({
  notice: `NCERT is bringing new Class ${cls} books for the 2027-28 session. Buyers: ask your school which books you need before buying an older set.`,
  noticeHi: `NCERT 2027-28 सत्र के लिए कक्षा ${cls} की नई किताबें ला रहा है। खरीदार: पुराना सेट लेने से पहले स्कूल से पूछ लें कि कौन-सी किताबें चाहिए।`,
});

function cls(
  n: number,
  items: SetTemplateItem[],
  extra: Partial<Pick<DefaultSetTemplate, "notice" | "noticeHi">> = {},
): DefaultSetTemplate {
  return {
    id: `cbse-c${n}`,
    name: `CBSE Class ${n}`,
    nameHi: `CBSE कक्षा ${n}`,
    variant: "",
    variantHi: "",
    subId: "sb_cbse",
    childId: `sb_cbse_c${n}`,
    session: SESSION,
    notice: extra.notice ?? "",
    noticeHi: extra.noticeHi ?? "",
    items,
    order: n * 10,
  };
}

function stream(
  n: number,
  key: string,
  variant: string,
  variantHi: string,
  index: number,
  items: SetTemplateItem[],
  extra: Partial<Pick<DefaultSetTemplate, "notice" | "noticeHi">> = {},
): DefaultSetTemplate {
  return { ...cls(n, items, extra), id: `cbse-c${n}-${key}`, variant, variantHi, order: n * 10 + index };
}

const primary12 = [core("Mridang", "English"), core("Sarangi", "Hindi"), core("Joyful Mathematics", "Mathematics")];

const primary345 = [
  core("Santoor", "English"),
  core("Veena", "Hindi"),
  core("Maths Mela", "Mathematics"),
  core("Our Wondrous World", "The World Around Us"),
  opt("Bansuri", "Arts"),
  opt("Khel Yoga", "Physical Education"),
];

const middleExtras = [
  opt("Deepakam", "Sanskrit"),
  opt("Kriti", "Arts"),
  opt("Khel Yatra", "Physical Education"),
  opt("Kaushal Bodh", "Vocational Education"),
];

const middle78 = [
  core("Poorvi", "English"),
  core("Malhar", "Hindi"),
  core("Ganita Prakash Part I", "Mathematics"),
  core("Ganita Prakash Part II", "Mathematics"),
  core("Curiosity", "Science"),
  core("Exploring Society: India and Beyond Part I", "Social Science"),
  core("Exploring Society: India and Beyond Part II", "Social Science"),
  ...middleExtras,
];

const english11 = [core("Hornbill", "English"), core("Snapshots", "English")];
const physics11 = [core("Physics Part I", "Physics"), core("Physics Part II", "Physics")];
const chemistry11 = [core("Chemistry Part I", "Chemistry"), core("Chemistry Part II", "Chemistry")];
const economics11 = (c: boolean) => [
  { title: "Statistics for Economics", subject: "Economics", core: c },
  { title: "Indian Economic Development", subject: "Economics", core: c },
];

const english12 = [core("Flamingo", "English"), core("Vistas", "English")];
const physics12 = [core("Physics Part I", "Physics"), core("Physics Part II", "Physics")];
const chemistry12 = [core("Chemistry Part I", "Chemistry"), core("Chemistry Part II", "Chemistry")];
const maths12 = (c: boolean) => [
  { title: "Mathematics Part I", subject: "Mathematics", core: c },
  { title: "Mathematics Part II", subject: "Mathematics", core: c },
];
const economics12 = (c: boolean) => [
  { title: "Introductory Microeconomics", subject: "Economics", core: c },
  { title: "Introductory Macroeconomics", subject: "Economics", core: c },
];

const c11Notice = NEW_BOOKS_NOTICE(11);

export const DEFAULT_SET_TEMPLATES: readonly DefaultSetTemplate[] = [
  cls(1, primary12),
  cls(2, primary12),
  cls(3, primary345),
  cls(4, primary345),
  cls(5, primary345),
  cls(6, [
    core("Poorvi", "English"),
    core("Malhar", "Hindi"),
    core("Ganita Prakash", "Mathematics"),
    core("Curiosity", "Science"),
    core("Exploring Society: India and Beyond", "Social Science"),
    ...middleExtras,
  ]),
  cls(7, middle78),
  cls(8, middle78),
  cls(
    9,
    [
      core("Kaveri", "English"),
      core("Ganita Manjari Part I", "Mathematics"),
      core("Ganita Manjari Part II", "Mathematics"),
      core("Exploration", "Science"),
      core("Understanding Society: India and Beyond Part I", "Social Science"),
      core("Understanding Society: India and Beyond Part II", "Social Science"),
      opt("Ganga", "Hindi"),
      opt("Sharada", "Sanskrit"),
      opt("Khel Praveen", "Physical Education"),
    ],
    {
      notice:
        "NCERT replaced every Class 9 book in 2026-27 (Kaveri, Ganita Manjari, Exploration…). Sets with the older books (Beehive, Moments) don't match the current syllabus.",
      noticeHi:
        "NCERT ने 2026-27 में कक्षा 9 की सभी किताबें बदल दीं (Kaveri, Ganita Manjari, Exploration…)। पुरानी किताबों (Beehive, Moments) वाले सेट अब के पाठ्यक्रम से मेल नहीं खाते।",
    },
  ),
  cls(
    10,
    [
      core("First Flight", "English"),
      core("Footprints Without Feet", "English"),
      opt("Words and Expressions 2", "English"),
      core("Mathematics", "Mathematics"),
      core("Science", "Science"),
      core("India and the Contemporary World – II", "History"),
      core("Contemporary India – II", "Geography"),
      core("Democratic Politics – II", "Political Science"),
      core("Understanding Economic Development", "Economics"),
      opt("Kshitij-2 (Course A)", "Hindi"),
      opt("Kritika-2 (Course A)", "Hindi"),
      opt("Sparsh-2 (Course B)", "Hindi"),
      opt("Sanchayan-2 (Course B)", "Hindi"),
      opt("Shemushi", "Sanskrit"),
    ],
    NEW_BOOKS_NOTICE(10),
  ),

  stream(11, "pcm", "Science (PCM)", "विज्ञान (PCM)", 1, [
    ...english11, ...physics11, ...chemistry11,
    core("Mathematics", "Mathematics"),
    opt("Computer Science", "Computer Science"),
  ], c11Notice),
  stream(11, "pcb", "Science (PCB)", "विज्ञान (PCB)", 2, [
    ...english11, ...physics11, ...chemistry11,
    core("Biology", "Biology"),
    opt("Mathematics", "Mathematics"),
  ], c11Notice),
  stream(11, "commerce", "Commerce", "वाणिज्य", 3, [
    ...english11,
    core("Financial Accounting – I", "Accountancy"),
    core("Accountancy – II", "Accountancy"),
    core("Business Studies", "Business Studies"),
    ...economics11(true),
    opt("Mathematics", "Mathematics"),
    opt("Informatics Practices", "Informatics Practices"),
  ], c11Notice),
  stream(11, "humanities", "Humanities", "कला (मानविकी)", 4, [
    ...english11,
    core("Themes in World History", "History"),
    core("Political Theory", "Political Science"),
    core("Indian Constitution at Work", "Political Science"),
    core("Fundamentals of Physical Geography", "Geography"),
    core("India: Physical Environment", "Geography"),
    opt("Practical Work in Geography Part I", "Geography"),
    ...economics11(false),
    opt("Introducing Sociology", "Sociology"),
    opt("Understanding Society", "Sociology"),
    opt("Introduction to Psychology", "Psychology"),
  ], c11Notice),

  stream(12, "pcm", "Science (PCM)", "विज्ञान (PCM)", 1, [
    ...english12, ...physics12, ...chemistry12, ...maths12(true),
    opt("Computer Science", "Computer Science"),
  ]),
  stream(12, "pcb", "Science (PCB)", "विज्ञान (PCB)", 2, [
    ...english12, ...physics12, ...chemistry12,
    core("Biology", "Biology"),
    ...maths12(false),
  ]),
  stream(12, "commerce", "Commerce", "वाणिज्य", 3, [
    ...english12,
    core("Accountancy Part I", "Accountancy"),
    core("Accountancy Part II", "Accountancy"),
    core("Business Studies I", "Business Studies"),
    core("Business Studies II", "Business Studies"),
    ...economics12(true),
    ...maths12(false),
    opt("Informatics Practices", "Informatics Practices"),
  ]),
  stream(12, "humanities", "Humanities", "कला (मानविकी)", 4, [
    ...english12,
    core("Themes in Indian History Part I", "History"),
    core("Themes in Indian History Part II", "History"),
    core("Themes in Indian History Part III", "History"),
    core("Contemporary World Politics", "Political Science"),
    core("Politics in India Since Independence", "Political Science"),
    core("Fundamentals of Human Geography", "Geography"),
    core("India: People and Economy", "Geography"),
    opt("Practical Work in Geography Part II", "Geography"),
    ...economics12(false),
    opt("Indian Society", "Sociology"),
    opt("Social Change and Development in India", "Sociology"),
    opt("Psychology", "Psychology"),
  ]),
];
