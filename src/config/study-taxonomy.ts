/**
 * The study part of the app's category tree: School Books, College Books and Competitive Exams.
 * These are what a student can pick as "My Class / My Exam" in the app, and what an exam-calendar
 * entry belongs to. Ids are the app's ids, so the portal, the website and the app all match.
 *
 * GENERATED from KitabMandi/assets/data/categories.json — do not edit by hand. When the app's
 * categories change, regenerate it with `node scripts/generate-study-taxonomy.mjs <path to categories.json>`.
 */

import type { StudyTrack } from "@/types/study";

export interface TaxonomyChild {
  id: string;
  name: string;
}

export interface TaxonomySub {
  id: string;
  name: string;
  children: readonly TaxonomyChild[];
}

export interface TaxonomyMain {
  id: string;
  name: string;
  track: StudyTrack;
  subs: readonly TaxonomySub[];
}

export const STUDY_TAXONOMY: readonly TaxonomyMain[] = [
  {
    id: "school_books",
    name: "School Books",
    track: "school",
    subs: [
      {
        id: "sb_cbse",
        name: "CBSE",
        children: [{ id: "sb_cbse_lkg", name: "LKG / UKG" }, { id: "sb_cbse_c1", name: "Class 1" }, { id: "sb_cbse_c2", name: "Class 2" }, { id: "sb_cbse_c3", name: "Class 3" }, { id: "sb_cbse_c4", name: "Class 4" }, { id: "sb_cbse_c5", name: "Class 5" }, { id: "sb_cbse_c6", name: "Class 6" }, { id: "sb_cbse_c7", name: "Class 7" }, { id: "sb_cbse_c8", name: "Class 8" }, { id: "sb_cbse_c9", name: "Class 9" }, { id: "sb_cbse_c10", name: "Class 10" }, { id: "sb_cbse_c11", name: "Class 11" }, { id: "sb_cbse_c12", name: "Class 12" }],
      },
      {
        id: "sb_icse",
        name: "ICSE / ISC",
        children: [{ id: "sb_icse_lkg", name: "LKG / UKG" }, { id: "sb_icse_c1", name: "Class 1" }, { id: "sb_icse_c2", name: "Class 2" }, { id: "sb_icse_c3", name: "Class 3" }, { id: "sb_icse_c4", name: "Class 4" }, { id: "sb_icse_c5", name: "Class 5" }, { id: "sb_icse_c6", name: "Class 6" }, { id: "sb_icse_c7", name: "Class 7" }, { id: "sb_icse_c8", name: "Class 8" }, { id: "sb_icse_c9", name: "Class 9" }, { id: "sb_icse_c10", name: "Class 10" }, { id: "sb_icse_c11", name: "Class 11" }, { id: "sb_icse_c12", name: "Class 12" }],
      },
      {
        id: "sb_state",
        name: "State Board",
        children: [{ id: "sb_state_lkg", name: "LKG / UKG" }, { id: "sb_state_c1", name: "Class 1" }, { id: "sb_state_c2", name: "Class 2" }, { id: "sb_state_c3", name: "Class 3" }, { id: "sb_state_c4", name: "Class 4" }, { id: "sb_state_c5", name: "Class 5" }, { id: "sb_state_c6", name: "Class 6" }, { id: "sb_state_c7", name: "Class 7" }, { id: "sb_state_c8", name: "Class 8" }, { id: "sb_state_c9", name: "Class 9" }, { id: "sb_state_c10", name: "Class 10" }, { id: "sb_state_c11", name: "Class 11" }, { id: "sb_state_c12", name: "Class 12" }],
      },
      {
        id: "sb_ib",
        name: "IB / Cambridge",
        children: [{ id: "sb_ib_pyp", name: "Primary Years (PYP)" }, { id: "sb_ib_myp", name: "Middle Years (MYP)" }, { id: "sb_ib_igcse", name: "Cambridge IGCSE (Class 9–10)" }, { id: "sb_ib_dp", name: "Diploma (DP / A-Level)" }],
      },
      {
        id: "sb_nios",
        name: "NIOS (Open School)",
        children: [{ id: "sb_nios_10", name: "Secondary (Class 10)" }, { id: "sb_nios_12", name: "Senior Secondary (Class 12)" }],
      },
    ],
  },
  {
    id: "college_books",
    name: "College Books",
    track: "college",
    subs: [
      {
        id: "cb_engineering",
        name: "Engineering",
        children: [{ id: "cb_eng_first", name: "First Year (Common Subjects)" }, { id: "cb_eng_cse", name: "Computer Science" }, { id: "cb_eng_ece", name: "Electronics (ECE)" }, { id: "cb_eng_mech", name: "Mechanical" }, { id: "cb_eng_civil", name: "Civil" }, { id: "cb_eng_chem", name: "Chemical" }, { id: "cb_eng_eee", name: "Electrical (EEE)" }, { id: "cb_eng_it", name: "Information Technology" }, { id: "cb_eng_auto", name: "Automobile" }, { id: "cb_eng_aiml", name: "AI / ML & Data Science" }, { id: "cb_eng_biotech", name: "Biotechnology" }, { id: "cb_eng_aero", name: "Aeronautical / Aerospace" }, { id: "cb_eng_eie", name: "Electronics & Instrumentation" }, { id: "cb_eng_other", name: "Other Branch" }],
      },
      {
        id: "cb_diploma",
        name: "Diploma / Polytechnic",
        children: [{ id: "cb_dip_cse", name: "Computer Engineering" }, { id: "cb_dip_mech", name: "Mechanical" }, { id: "cb_dip_civil", name: "Civil" }, { id: "cb_dip_eee", name: "Electrical" }, { id: "cb_dip_ece", name: "Electronics" }, { id: "cb_dip_other", name: "Other Branch" }],
      },
      {
        id: "cb_iti",
        name: "ITI (Trades)",
        children: [{ id: "cb_iti_elec", name: "Electrician" }, { id: "cb_iti_fitter", name: "Fitter" }, { id: "cb_iti_copa", name: "COPA (Computer)" }, { id: "cb_iti_mmv", name: "Mechanic (Motor Vehicle)" }, { id: "cb_iti_welder", name: "Welder" }, { id: "cb_iti_other", name: "Other Trade" }],
      },
      {
        id: "cb_computer",
        name: "Computer Applications",
        children: [{ id: "cb_ca_bca", name: "BCA" }, { id: "cb_ca_mca", name: "MCA" }, { id: "cb_ca_bscit", name: "B.Sc IT / CS" }, { id: "cb_ca_dca", name: "DCA / PGDCA" }, { id: "cb_ca_other", name: "Other" }],
      },
      {
        id: "cb_medical",
        name: "Medical & Health",
        children: [{ id: "cb_med_mbbs", name: "MBBS" }, { id: "cb_med_bds", name: "BDS (Dental)" }, { id: "cb_med_bams", name: "BAMS (Ayurveda)" }, { id: "cb_med_nursing", name: "Nursing (B.Sc)" }, { id: "cb_med_pharma", name: "Pharmacy (B.Pharm)" }, { id: "cb_med_bpt", name: "Physiotherapy (BPT)" }, { id: "cb_med_bsc", name: "Allied Health Sciences" }, { id: "cb_med_bhms", name: "BHMS (Homeopathy)" }, { id: "cb_med_bums", name: "BUMS (Unani)" }, { id: "cb_med_pg", name: "MD / MS (Postgraduate)" }, { id: "cb_med_dpharm", name: "D.Pharm" }, { id: "cb_med_gnm", name: "GNM / ANM (Nursing Diploma)" }, { id: "cb_med_mlt", name: "Lab Technology (DMLT / BMLT)" }, { id: "cb_med_vet", name: "Veterinary (B.V.Sc)" }, { id: "cb_med_other", name: "Other" }],
      },
      {
        id: "cb_commerce",
        name: "Commerce & Management",
        children: [{ id: "cb_com_bcom", name: "B.Com" }, { id: "cb_com_mcom", name: "M.Com" }, { id: "cb_com_bba", name: "BBA" }, { id: "cb_com_mba", name: "MBA" }, { id: "cb_com_ca", name: "CA (Foundation / Inter / Final)" }, { id: "cb_com_cma", name: "CMA / ICWA" }, { id: "cb_com_cs", name: "Company Secretary (CS)" }, { id: "cb_com_pgdm", name: "PGDM" }, { id: "cb_com_bms", name: "BMS / BBM" }, { id: "cb_com_other", name: "Other" }],
      },
      {
        id: "cb_science",
        name: "Science",
        children: [{ id: "cb_sci_bsc", name: "B.Sc (General)" }, { id: "cb_sci_msc", name: "M.Sc" }, { id: "cb_sci_phys", name: "Physics (Hons)" }, { id: "cb_sci_chem", name: "Chemistry (Hons)" }, { id: "cb_sci_bio", name: "Biology / Zoology / Botany" }, { id: "cb_sci_math", name: "Mathematics (Hons)" }, { id: "cb_sci_comp", name: "Computer Science (Hons)" }, { id: "cb_sci_agri", name: "Agriculture (B.Sc Agri)" }, { id: "cb_sci_biotech", name: "Biotechnology / Microbiology" }, { id: "cb_sci_stats", name: "Statistics" }, { id: "cb_sci_other", name: "Other" }],
      },
      {
        id: "cb_arts",
        name: "Arts & Humanities",
        children: [{ id: "cb_art_ba", name: "BA (General)" }, { id: "cb_art_ma", name: "MA" }, { id: "cb_art_hist", name: "History" }, { id: "cb_art_pol", name: "Political Science" }, { id: "cb_art_psych", name: "Psychology" }, { id: "cb_art_socio", name: "Sociology" }, { id: "cb_art_eco", name: "Economics" }, { id: "cb_art_geo", name: "Geography" }, { id: "cb_art_eng", name: "English Literature" }, { id: "cb_art_journ", name: "Journalism / Mass Comm" }, { id: "cb_art_hindi", name: "Hindi Literature" }, { id: "cb_art_lang", name: "Sanskrit / Other Languages" }, { id: "cb_art_philo", name: "Philosophy" }, { id: "cb_art_pubad", name: "Public Administration" }, { id: "cb_art_sw", name: "Social Work (BSW / MSW)" }, { id: "cb_art_other", name: "Other" }],
      },
      {
        id: "cb_law",
        name: "Law",
        children: [{ id: "cb_law_llb", name: "LLB (3-Year)" }, { id: "cb_law_ballb", name: "BA LLB (5-Year)" }, { id: "cb_law_llm", name: "LLM" }, { id: "cb_law_clat", name: "CLAT Preparation" }, { id: "cb_law_other", name: "Other" }],
      },
      {
        id: "cb_education",
        name: "Education & Teaching",
        children: [{ id: "cb_edu_bed", name: "B.Ed" }, { id: "cb_edu_med", name: "M.Ed" }, { id: "cb_edu_deled", name: "D.El.Ed" }, { id: "cb_edu_tet", name: "TET / CTET" }, { id: "cb_edu_bped", name: "B.P.Ed (Physical Education)" }, { id: "cb_edu_ntt", name: "NTT / Montessori" }, { id: "cb_edu_other", name: "Other" }],
      },
      {
        id: "cb_design",
        name: "Architecture & Design",
        children: [{ id: "cb_des_barch", name: "B.Arch" }, { id: "cb_des_fashion", name: "B.Des / Fashion Design" }, { id: "cb_des_interior", name: "Interior Design" }, { id: "cb_des_bfa", name: "Fine Arts (BFA)" }, { id: "cb_des_anim", name: "Animation & Multimedia" }, { id: "cb_des_other", name: "Other" }],
      },
      {
        id: "cb_hotel",
        name: "Hotel Management & Tourism",
        children: [{ id: "cb_hm_bhm", name: "Hotel Management (BHM)" }, { id: "cb_hm_culinary", name: "Culinary Arts" }, { id: "cb_hm_tourism", name: "Travel & Tourism" }, { id: "cb_hm_other", name: "Other" }],
      },
      {
        id: "cb_open",
        name: "Distance / Open University",
        children: [{ id: "cb_open_ignou", name: "IGNOU" }, { id: "cb_open_state", name: "State Open University" }, { id: "cb_open_other", name: "Other" }],
      },
    ],
  },
  {
    id: "competitive_exams",
    name: "Competitive Exams",
    track: "exam",
    subs: [
      {
        id: "ce_engineering",
        name: "Engineering Entrance",
        children: [{ id: "ce_eng_jee_main", name: "JEE Main" }, { id: "ce_eng_jee_adv", name: "JEE Advanced" }, { id: "ce_eng_gate", name: "GATE" }, { id: "ce_eng_bitsat", name: "BITSAT" }, { id: "ce_eng_viteee", name: "VITEEE / SRMJEE" }, { id: "ce_eng_mht_cet", name: "MHT CET" }, { id: "ce_eng_wbjee", name: "WBJEE" }, { id: "ce_eng_kcet", name: "KCET / COMEDK" }, { id: "ce_eng_eapcet", name: "AP / TS EAPCET" }, { id: "ce_eng_other", name: "Other State CET" }],
      },
      {
        id: "ce_medical",
        name: "Medical Entrance",
        children: [{ id: "ce_med_neet_ug", name: "NEET UG" }, { id: "ce_med_neet_pg", name: "NEET PG / INI-CET" }, { id: "ce_med_aiims", name: "AIIMS / JIPMER" }, { id: "ce_med_mds", name: "NEET MDS" }, { id: "ce_med_fmge", name: "FMGE / NExT" }, { id: "ce_med_nursing", name: "Nursing Entrance" }, { id: "ce_med_other", name: "Other" }],
      },
      {
        id: "ce_university",
        name: "University Entrance",
        children: [{ id: "ce_uni_cuet_ug", name: "CUET UG" }, { id: "ce_uni_cuet_pg", name: "CUET PG" }, { id: "ce_uni_ipmat", name: "IPMAT" }, { id: "ce_uni_design", name: "NIFT / NID / UCEED (Design)" }, { id: "ce_uni_nata", name: "NATA (Architecture)" }, { id: "ce_uni_nchm", name: "NCHMCT JEE (Hotel Mgmt)" }, { id: "ce_uni_icar", name: "ICAR AIEEA (Agriculture)" }, { id: "ce_uni_other", name: "Other" }],
      },
      {
        id: "ce_govt_jobs",
        name: "Government Jobs",
        children: [{ id: "ce_gov_upsc", name: "UPSC IAS / IPS / IFS" }, { id: "ce_gov_ssc_cgl", name: "SSC CGL / CHSL / MTS" }, { id: "ce_gov_railway", name: "Railway (RRB / NTPC)" }, { id: "ce_gov_banking", name: "Banking (IBPS / SBI)" }, { id: "ce_gov_defence", name: "Defence (NDA / CDS / AFCAT)" }, { id: "ce_gov_police", name: "Police / SI" }, { id: "ce_gov_psc", name: "State PSC" }, { id: "ce_gov_ssc_other", name: "SSC GD / CPO / JE" }, { id: "ce_gov_insurance", name: "Insurance (LIC / NIACL)" }, { id: "ce_gov_rbi", name: "RBI / SEBI / NABARD" }, { id: "ce_gov_ese", name: "Engineering Services (ESE / PSU)" }, { id: "ce_gov_agniveer", name: "Agniveer (Army / Navy / Air Force)" }, { id: "ce_gov_judiciary", name: "Judiciary (PCS-J / APO)" }, { id: "ce_gov_state", name: "State Govt Jobs (Clerk / Patwari)" }, { id: "ce_gov_other", name: "Other" }],
      },
      {
        id: "ce_management",
        name: "Management Entrance",
        children: [{ id: "ce_mgt_cat", name: "CAT" }, { id: "ce_mgt_xat", name: "XAT / SNAP / NMAT" }, { id: "ce_mgt_mat", name: "MAT / CMAT" }, { id: "ce_mgt_gmat", name: "GMAT" }, { id: "ce_mgt_gre", name: "GRE" }, { id: "ce_mgt_state", name: "MAH-CET / State MBA CET" }, { id: "ce_mgt_other", name: "Other" }],
      },
      {
        id: "ce_law",
        name: "Law Entrance",
        children: [{ id: "ce_law_clat", name: "CLAT" }, { id: "ce_law_ailet", name: "AILET / SLAT" }, { id: "ce_law_lsat", name: "LSAT India" }, { id: "ce_law_other", name: "Other" }],
      },
      {
        id: "ce_teaching",
        name: "Teaching Exams",
        children: [{ id: "ce_tea_ctet", name: "CTET" }, { id: "ce_tea_stet", name: "State TET" }, { id: "ce_tea_kvs", name: "KVS / NVS" }, { id: "ce_tea_dsssb", name: "DSSSB" }, { id: "ce_tea_ugcnet", name: "UGC NET / JRF" }, { id: "ce_tea_csir", name: "CSIR NET" }, { id: "ce_tea_set", name: "State SET" }, { id: "ce_tea_other", name: "Other" }],
      },
      {
        id: "ce_school",
        name: "School Olympiads & Scholarships",
        children: [{ id: "ce_sch_olympiad", name: "Olympiads (IMO / NSO / IOQM)" }, { id: "ce_sch_nmms", name: "NMMS" }, { id: "ce_sch_jnv", name: "JNVST (Navodaya)" }, { id: "ce_sch_sainik", name: "Sainik School (AISSEE)" }, { id: "ce_sch_other", name: "NTSE / Other Scholarships" }],
      },
      {
        id: "ce_abroad",
        name: "Study Abroad & Language Tests",
        children: [{ id: "ce_abr_ielts", name: "IELTS" }, { id: "ce_abr_toefl", name: "TOEFL" }, { id: "ce_abr_pte", name: "PTE" }, { id: "ce_abr_sat", name: "SAT" }, { id: "ce_abr_det", name: "Duolingo English Test" }, { id: "ce_abr_other", name: "Other" }],
      },
    ],
  },
];
