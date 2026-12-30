export type Panel = {
	id: string;
	name: string;
	price: number;
	hook: string;
	markers: string[];
	fasting: string;
	note?: string;
};

export const bookingUrls = {
	core: "TODO_ZENOTI_URL_CORE_ONBOARDING",
	consult: "TODO_ZENOTI_URL_LONGEVITY_CONSULT",
} as const;

export const consultPrice = 100;
export const panelReviewPrice = 75;
export const elevateMonthlyPrice = 299;
export const aLaCarteDrawFee = 25;

export const programs = [
	{ id: "core", name: "Core Onboarding", price: 749, value: 982, status: "Book now", includes: ["Essentials + Eden Signature Panel in one draw", "InBody scan and skin consult with photos", "60-minute provider readout + Eden Plan"] },
	{ id: "advanced", name: "Advanced", price: 1795, value: 2230, status: "Coming soon", includes: ["Everything in Core", "Viome Precision Health PRO", "TruAge biological-age test"] },
	{ id: "elite", name: "Elite Longevity", price: 3995, value: 5009, status: "Coming soon", includes: ["Everything in Advanced", "Galleri + SleepImage home sleep study", "Six-month retest: both panels, InBody, TruAge and readout"] },
] as const;

export const panels: Panel[] = [
	{ id: "essentials", name: "Essentials", price: 275, hook: "A broad starting view of your baseline.", markers: ["CMP", "CBC", "Ferritin", "Lipid panel", "TSH", "Free T3", "Free T4", "TPO", "Vitamin D", "Vitamin B12", "DHEA", "Estradiol", "IGF-1", "Testosterone total & free with SHBG", "CRP", "FSH (female)", "Progesterone (female)", "PSA (male)", "Prolactin (male)"], fasting: "Fast 8 hours; morning draw.", note: "Provider review: $100 when booked as a panel, separate from the Core program." },
	{ id: "signature", name: "Eden Signature Panel", price: 349, hook: "A closer look at selected metabolic, heart and nutrient markers.", markers: ["Hemoglobin A1c", "ApoB", "Lp(a)", "Fasting insulin", "Homocysteine", "hs-CRP", "Magnesium", "Folate", "Zinc", "AM cortisol", "Reverse T3", "LH (male)", "FSH (male)"], fasting: "Fast 8 hours; morning draw.", note: "Drawn with Essentials, or for existing patients with recent labs. Provider review: $75 when booked as a panel." },
	{ id: "hormone", name: "Hormone", price: 99, hook: "Focused hormone markers for a provider review.", markers: ["FSH (female)", "CBC (male)", "Estradiol", "Testosterone total & free with SHBG"], fasting: "Ask the care team about hormone-therapy timing." },
	{ id: "hormone-thyroid", name: "Hormone + Thyroid", price: 149, hook: "Hormone and thyroid markers in one panel.", markers: ["FSH (female)", "CBC (male)", "Estradiol", "Testosterone total & free with SHBG", "TSH", "Free T3", "Free T4", "TPO"], fasting: "Ask the care team about medication timing." },
	{ id: "thyroid", name: "Thyroid", price: 99, hook: "The core thyroid panel.", markers: ["TSH", "Free T3", "Free T4", "TPO"], fasting: "Ask the care team about thyroid-medication timing." },
	{ id: "weight", name: "Medical Weight Loss", price: 99, hook: "A focused metabolic starting point.", markers: ["CMP", "Hemoglobin A1c", "Lipid panel"], fasting: "Fast 8 hours." },
	{ id: "peptide", name: "Peptide", price: 99, hook: "Baseline markers used for a peptide conversation.", markers: ["CBC", "CMP", "IGF-1"], fasting: "Ask the care team when scheduling." },
	{ id: "nad", name: "NAD+", price: 99, hook: "A concise nutrient and metabolic panel.", markers: ["CMP", "Vitamin B12", "Homocysteine"], fasting: "Ask the care team when scheduling." },
	{ id: "sleep", name: "Sleep", price: 179, hook: "Markers selected for the Sleep track.", markers: ["AM cortisol", "Magnesium", "Ferritin", "Vitamin D", "Hemoglobin A1c", "Fasting insulin"], fasting: "Fast 8 hours; morning draw." },
	{ id: "stress", name: "Stress & Energy", price: 179, hook: "Thyroid, cortisol and nutrient markers together.", markers: ["TSH", "Free T3", "Free T4", "TPO", "AM cortisol", "Ferritin", "Vitamin B12", "Vitamin D"], fasting: "Morning draw." },
];

export const markerGroups = [
	{ name: "Hormones", markers: ["DHEA", "Estradiol", "FSH", "LH", "Progesterone", "Testosterone total & free with SHBG", "IGF-1", "AM cortisol", "Prolactin"] },
	{ name: "Thyroid", markers: ["TSH", "Free T3", "Free T4", "TPO", "Reverse T3"] },
	{ name: "Metabolic & heart", markers: ["CMP", "Lipid panel", "Hemoglobin A1c", "ApoB", "Lp(a)", "Fasting insulin", "Homocysteine"] },
	{ name: "Inflammation", markers: ["CRP", "hs-CRP"] },
	{ name: "Nutrients", markers: ["Vitamin D", "Vitamin B12", "Magnesium", "Folate", "Zinc"] },
	{ name: "Iron & blood", markers: ["CBC", "Ferritin"] },
	{ name: "Immune", markers: ["IgE", "Total IgA", "tTG IgA", "ANA", "Rheumatoid factor"] },
	{ name: "Men's health", markers: ["PSA", "Prolactin"] },
	{ name: "Genetics", markers: ["MTHFR Gene"] },
];

export const advancedTests = [
	{ name: "Galleri", price: 1099, detail: "Multi-cancer early-detection screening alongside regular screenings. Ages 50+ or higher risk." },
	{ name: "Viome Precision Health PRO", price: 649, detail: "At-home kit." },
	{ name: "Viome Gut Health PRO", price: 449, detail: "At-home gut-health kit." },
	{ name: "TruAge", price: 599, detail: "Biological-age finger-prick kit; separate from the venous draw." },
	{ name: "SleepImage", price: null, detail: "Home sleep study. Price to be confirmed." },
];

export const aLaCarte = [
	{ group: "Genetics", items: [["MTHFR Gene", 250]] },
	{ group: "Iron & blood", items: [["CBC with differential", 10], ["Ferritin", 30], ["Transferrin", 10], ["Iron binding capacity", 20], ["Iron panel", 40], ["Blood type / Rh", 30]] },
	{ group: "Hormones", items: [["DHEA", 24], ["Estradiol", 20], ["FSH", 30], ["Growth hormone", 68], ["IGF-1", 78], ["LH", 30], ["Pregnenolone", 96], ["Progesterone", 34], ["Reverse T3", 64], ["SHBG", 38]] },
	{ group: "Inflammation & immune", items: [["ANA", 30], ["Cortisol", 38], ["CRP", 32], ["hs-CRP", 32], ["MPO", 72], ["IgE", 20], ["Rheumatoid factor", 20], ["Total IgA", 30], ["tTG IgA", 30], ["Parathyroid panel", 35]] },
	{ group: "Metabolic & heart", items: [["ApoB", 68], ["CMP with GFR", 11], ["Fasting insulin", 20], ["Folate", 10], ["GGT", 10], ["Hemoglobin A1c", 22], ["Homocysteine", 78], ["Lipid panel", 18], ["Lp(a)", 30], ["Uric acid", 10]] },
	{ group: "Nutrients", items: [["Magnesium", 10], ["Omega-3 Index", 132], ["Vitamin B12", 16], ["Vitamin D, 25-hydroxy", 50], ["Zinc", 40]] },
	{ group: "Men's health", items: [["PSA, total", 20], ["Prolactin", 30]] },
] satisfies { group: string; items: [string, number][] }[];

export const formatPrice = (price: number) => `$${price.toLocaleString("en-US")}`;
