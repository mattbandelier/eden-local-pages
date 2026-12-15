import type { APIRoute } from "astro";
import { createHash, randomUUID } from "node:crypto";
import { websiteFollowupRoute, isWebsiteFollowupKey } from "../../lib/website-followup";
import { routeWebsiteFollowup } from "../../lib/server/website-followup";
import { ensureLandingPageOpportunity, isLandingPageOpportunityRoute } from "../../lib/server/landing-page-opportunity";

export const prerender = false;

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 5;
const rateLimit = new Map<string, { count: number; resetAt: number }>();
const BASELINE_WORKFLOW_KEY = "longevity_baseline_299";
const BASELINE_META_TAG = "baseline_lead_meta";
const BASELINE_WORKFLOW_ID = import.meta.env.GHL_WORKFLOW_ID_LONGEVITY_BASELINE || "2fa02d3f-f4e2-4f63-89ea-3a3eae9610e1";
const PERFORM_WORKFLOW_KEY = "perform_149_stronger40";
const PERFORM_WORKFLOW_ID = "a5bfae43-4e92-4aca-9775-9b4028a7c850";
const PEPTIDE_WORKFLOW_KEY = "peptide_299_therapy";
const PEPTIDE_LEAD_TAG = "peptide_299_lead";
const PEPTIDE_FIRST_MONTH_WORKFLOW_KEY = "peptide_starter_first_month";
const PEPTIDE_FIRST_MONTH_SERVICE_SLUG = "peptide-starter-first-month-299";
const PEPTIDE_FIRST_MONTH_LEAD_TAG = "peptide_starter_first_month_lead";
const PEPTIDE_FIRST_MONTH_SMS_CONSENT_TAG = "peptide_starter_first_month_sms_opt_in";
// Keep the two $299 offers isolated even when a direct GHL enrollment is used.
const PEPTIDE_WORKFLOW_ID = "a9f9adfe-efd1-4cb0-bbcc-6eebc1b0181b";
const HAIR_RESTORATION_WORKFLOW_ID = "69ce52fb-8bd9-429e-994c-a2d033e43437";
const MED_SPA_WORKFLOW_ID = "b496b143-dacc-4b7f-8112-239dd040b360";
const IW_WORKFLOW_ID = "672c856a-bafe-47a2-9c7f-d23b071127a8";
// New website inquiries route by the exact page/service pair. Existing enrollments stay in their current workflow.
const GLP_PAGE_WORKFLOW_IDS = {
 intro: "a6319875-f4f3-4bc9-b67d-fef23981b1d4",
 lowerDose: "1526f6a7-c4cd-48e9-9de9-f9b59e3a9e63",
 semaglutide: "570cbcdf-9adf-45a9-9b72-42705fc33ebc",
 tirzepatide: "515e8efe-a4d4-4c99-9fcd-f4c7d3deb971",
};
const GLP_SMS_CONSENT_TAG = "glp1_sms_opt_in";
const GLP_LEAD_OFFER_FIELD_ID = "praFKSA8J4PW5Zl6S5Ul";
const GLP_MEDICATION_SOURCE_TAGS: Record<string, string> = {
	"glp-1-semaglutide-offer": "glp1_sema_3_month_inquiry",
	"glp-1-tirzepatide-offer": "glp1_tirz_3_month_inquiry",
};
const GLP_SERVICE_SLUGS = new Set(["glp-1-intro-offer", "glp-1-microdosing-inquiry", "glp-1-semaglutide-offer", "glp-1-tirzepatide-offer"]);
const STARTER_BASELINE_SERVICE_SLUGS = new Set([
	"longevity-baseline-visit",
	"longevity-baseline-starter",
	"longevity-baseline-starter-299",
	"longevity-fb",
	"peptide-biomarker-consult-denver",
	"peptide-optimization-starter-299",
	"peptide-starter-program",
]);
const HAIR_RESTORATION_SERVICE_SLUGS = new Set(["prf-hair-restoration", "hair-loss-consult"]);
const MED_SPA_SERVICE_SLUGS = new Set([
	"medical-spa",
	"botox",
	"dermal-fillers",
	"lip-filler",
	"diamondglow-facial",
	"microneedling",
	"bbl-photofacial",
]);
const IW_SERVICE_SLUGS = new Set([
	"female-bhrt",
	"male-trt",
	"peptide-therapy",
	"medical-weight-loss",
	"iv-therapy",
	"nad-iv-therapy",
	"longevity",
	"hormone-optimization",
	"hormone-therapy-cost",
	"womens-hormone-optimization",
	"womens-hormone-optimization-paid",
	"mens-hormone-optimization",
	"menopause-hormone-therapy",
	"medical-weight-loss-fitness-greenwood-village",
	"glp-1-strength-training-greenwood-village",
	"glp-1-fitness-membership-greenwood-village",
	"perimenopause-fitness-greenwood-village",
	"red-light-therapy-denver",
]);
const GHL_CUSTOM_FIELD_IDS = {
	gaClientId: "W2uCfvAUkIwckXY7kQXD",
	sourcePage: "6z1DrlIUeDmxQN2O9U9z",
	submittedAt: "Kt4ab0lpAI0V6UAvslmG",
	firstTouch: "Fs0uASQxNz2FZQVWaBQt",
	lastTouch: "4IlL6u5aftgbWsczNE6L",
	utmSource: "DAHeUI19xwn271AXFrXz",
	utmMedium: "W2D8gwz3vZriHdTtUnNo",
	utmCampaign: "B5SFqADmrKNS5kFzEMI8",
	utmTerm: "PWtgiHfhEStgRnGE1guX",
	utmContent: "ympG9zecCaqi8jGET05D",
	gclid: "SCdvQuymKXAniOcWxxmW",
	gbraid: "n4cxQWLMuSWgKDiVt4lY",
	wbraid: "PkdeczvbdVMUyFKuJxBq",
} as const;
const ATTRIBUTION_NOTE_SCHEMA = "eden_google_attribution_event_v1";
const ATTRIBUTION_NOTE_TITLE = "Eden Google attribution event";

interface LeadRequestBody {
	firstName?: unknown;
	lastName?: unknown;
	phone?: unknown;
	email?: unknown;
	smsOptIn?: unknown;
	followupConsent?: unknown;
	consentVersion?: unknown;
	message?: unknown;
	service?: unknown;
	suburb?: unknown;
	sourcePage?: unknown;
	utmSource?: unknown;
	utmMedium?: unknown;
	utmCampaign?: unknown;
	utmTerm?: unknown;
	utmContent?: unknown;
	gclid?: unknown;
	gbraid?: unknown;
	wbraid?: unknown;
	fbclid?: unknown;
	gclsrc?: unknown;
	gadSource?: unknown;
	gadCampaignId?: unknown;
	workflowKey?: unknown;
	offerName?: unknown;
	offerValue?: unknown;
	gaClientId?: unknown;
	referrer?: unknown;
	firstTouch?: unknown;
	lastTouch?: unknown;
	attributionEventId?: unknown;
	website?: unknown;
}

interface LeadPayload {
	firstName: string | null;
	lastName: string | null;
	phone: string;
	email: string;
	smsOptIn: boolean;
	followupConsent: boolean;
	consentVersion: string | null;
	message: string | null;
	service: string | null;
	suburb: string | null;
	sourcePage: string | null;
	utmSource: string | null;
	utmMedium: string | null;
	utmCampaign: string | null;
	utmTerm: string | null;
	utmContent: string | null;
	gclid: string | null;
	gbraid: string | null;
	wbraid: string | null;
	fbclid: string | null;
	gclsrc: string | null;
	gadSource: string | null;
	gadCampaignId: string | null;
	workflowKey: string | null;
	offerName: string | null;
	offerValue: string | null;
	gaClientId: string | null;
	referrer: string | null;
	firstTouch: Record<string, string | null> | null;
	lastTouch: Record<string, string | null> | null;
	attributionEventId: string;
	submittedAt: string;
}

function stringOrNull(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed.length ? trimmed : null;
}

function normalizePhone(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const digits = value.replace(/\D/g, "");
	if (digits.length === 10) return `+1${digits}`;
	if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
	return null;
}

function isValidEmail(value: unknown): value is string {
	return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function attributionOrNull(value: unknown): Record<string, string | null> | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;

	return Object.entries(value as Record<string, unknown>).reduce(
		(acc, [key, entry]) => {
			if (typeof entry === "string") acc[key] = entry.trim() || null;
			if (entry === null) acc[key] = null;
			return acc;
		},
		{} as Record<string, string | null>,
	);
}

function getClientIp(request: Request, clientAddress?: string): string {
	const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	return forwardedFor || clientAddress || "unknown";
}

function isRateLimited(ip: string): boolean {
	const now = Date.now();
	const current = rateLimit.get(ip);

	if (!current || current.resetAt <= now) {
		rateLimit.set(ip, { count: 1, resetAt: now + WINDOW_MS });
		return false;
	}

	current.count += 1;
	return current.count > MAX_REQUESTS_PER_WINDOW;
}

function jsonResponse(body: unknown, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});
}

function compactJson(value: Record<string, string | null> | null): string | null {
	if (!value || !Object.keys(value).length) return null;
	return JSON.stringify(value);
}

function customField(
	id: string,
	value: string | null,
	includeEmpty = false,
): { id: string; field_value: string } | null {
	if (!value && !includeEmpty) return null;
	return { id, field_value: value || "" };
}

function optionalCustomField(id: string | undefined, value: string | null): { id: string; field_value: string } | null {
	if (!id) return null;
	return customField(id, value);
}

function attributionEventBody(payload: LeadPayload): string {
	const eventPayload = {
		event_id: payload.attributionEventId,
		submitted_at: payload.submittedAt,
		source_page: payload.sourcePage,
		referrer: payload.referrer,
		utm_source: payload.utmSource,
		utm_medium: payload.utmMedium,
		utm_campaign: payload.utmCampaign,
		utm_term: payload.utmTerm,
		utm_content: payload.utmContent,
		gclid: payload.gclid,
		gbraid: payload.gbraid,
		wbraid: payload.wbraid,
		gclsrc: payload.gclsrc,
		gad_source: payload.gadSource,
		gad_campaignid: payload.gadCampaignId,
		first_touch: payload.firstTouch,
		last_touch: payload.lastTouch,
	};
	const canonical = JSON.stringify(eventPayload);
	return JSON.stringify({
		schema: ATTRIBUTION_NOTE_SCHEMA,
		payload: eventPayload,
		sha256: createHash("sha256").update(canonical).digest("hex"),
	});
}

async function appendGhlAttributionEvent(
	token: string,
	contactId: string,
	userId: string | undefined,
	payload: LeadPayload,
): Promise<boolean> {
	if (!userId) return false;
	const response = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/notes`, {
		method: "POST",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
			version: "v3",
		},
		body: JSON.stringify({
			userId,
			title: ATTRIBUTION_NOTE_TITLE,
			body: attributionEventBody(payload),
			pinned: false,
		}),
	});
	return response.ok;
}

async function postLeadWebhook(webhookUrl: string | undefined, payload: LeadPayload): Promise<boolean> {
	if (!webhookUrl) return false;
	const response = await fetch(webhookUrl, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(payload),
	});

	return response.ok;
}

function shouldApplyBaselineLeadTag(payload: LeadPayload): boolean {
	return payload.workflowKey === BASELINE_WORKFLOW_KEY || payload.message?.includes(`WORKFLOW_KEY: ${BASELINE_WORKFLOW_KEY}`) === true;
}

function shouldApplyPerformWorkflow(payload: LeadPayload): boolean {
	return payload.workflowKey === PERFORM_WORKFLOW_KEY || payload.message?.includes(`WORKFLOW_KEY: ${PERFORM_WORKFLOW_KEY}`) === true;
}

function tagsForLeadPayload(payload: LeadPayload): string[] {
	const tags = new Set<string>();

	if (shouldApplyBaselineLeadTag(payload)) tags.add(BASELINE_META_TAG);
	if (shouldApplyPeptideWorkflow(payload)) {
		tags.add(PEPTIDE_LEAD_TAG);
	}
	if (isPeptideFirstMonthLead(payload)) {
		tags.add(PEPTIDE_FIRST_MONTH_LEAD_TAG);
		if (payload.smsOptIn) tags.add(PEPTIDE_FIRST_MONTH_SMS_CONSENT_TAG);
	}
	if (GLP_SERVICE_SLUGS.has(normalizedServiceSlug(payload)) && payload.smsOptIn) {
		tags.add(GLP_SMS_CONSENT_TAG);
	}
	const medicationSourceTag = GLP_MEDICATION_SOURCE_TAGS[normalizedServiceSlug(payload)];
	if (medicationSourceTag) tags.add(medicationSourceTag);

	return [...tags];
}

function shouldApplyPeptideWorkflow(payload: LeadPayload): boolean {
	return payload.workflowKey === PEPTIDE_WORKFLOW_KEY || payload.message?.includes(`WORKFLOW_KEY: ${PEPTIDE_WORKFLOW_KEY}`) === true;
}

function normalizedServiceSlug(payload: LeadPayload): string {
	return payload.service?.trim().toLowerCase() ?? "";
}

function isPeptideFirstMonthLead(payload: Pick<LeadPayload, "workflowKey" | "service">): boolean {
	return payload.workflowKey === PEPTIDE_FIRST_MONTH_WORKFLOW_KEY && normalizedServiceSlug(payload) === PEPTIDE_FIRST_MONTH_SERVICE_SLUG;
}

export function workflowIdForLeadPayload(
	payload: Pick<LeadPayload, "workflowKey" | "message" | "service">,
): string | null {
	const serviceSlug = normalizedServiceSlug(payload);
	if (isPeptideFirstMonthLead(payload)) return import.meta.env.GHL_WORKFLOW_ID_PEPTIDE_FIRST_MONTH || null;
	if (serviceSlug === "glp-1-intro-offer" && payload.workflowKey === "glp1_intro_3_month") return GLP_PAGE_WORKFLOW_IDS.intro;
	if (serviceSlug === "glp-1-microdosing-inquiry" && payload.workflowKey === "glp1_lower_dose_inquiry") return GLP_PAGE_WORKFLOW_IDS.lowerDose;
	if (serviceSlug === "glp-1-semaglutide-offer" && payload.workflowKey === "glp1_semaglutide_3_month") return GLP_PAGE_WORKFLOW_IDS.semaglutide;
	if (serviceSlug === "glp-1-tirzepatide-offer" && payload.workflowKey === "glp1_tirzepatide_3_month") return GLP_PAGE_WORKFLOW_IDS.tirzepatide;
	if (GLP_SERVICE_SLUGS.has(serviceSlug)) return null;
	if (shouldApplyPeptideWorkflow(payload)) return PEPTIDE_WORKFLOW_ID;
	if (shouldApplyBaselineLeadTag(payload)) return BASELINE_WORKFLOW_ID || null;
	if (shouldApplyPerformWorkflow(payload)) return PERFORM_WORKFLOW_ID;

	if (STARTER_BASELINE_SERVICE_SLUGS.has(serviceSlug)) return PEPTIDE_WORKFLOW_ID;
	if (HAIR_RESTORATION_SERVICE_SLUGS.has(serviceSlug)) return HAIR_RESTORATION_WORKFLOW_ID;
	if (MED_SPA_SERVICE_SLUGS.has(serviceSlug)) return MED_SPA_WORKFLOW_ID;
	if (IW_SERVICE_SLUGS.has(serviceSlug)) return IW_WORKFLOW_ID;

	return null;
}

function ghlContactIdFromResponse(data: unknown): string | null {
	if (!data || typeof data !== "object") return null;
	const record = data as Record<string, unknown>;
	if (typeof record.contactId === "string") return record.contactId;
	if (typeof record.id === "string") return record.id;
	const contact = record.contact;
	if (contact && typeof contact === "object" && typeof (contact as Record<string, unknown>).id === "string") {
		return (contact as Record<string, string>).id;
	}
	return null;
}

async function addGhlContactTags(token: string, contactId: string, tags: string[]): Promise<boolean> {
	const response = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/tags`, {
		method: "POST",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
			version: "2021-07-28",
		},
		body: JSON.stringify({ tags }),
	});

	return response.ok;
}

async function removeGhlContactTags(token: string, contactId: string, tags: string[]): Promise<boolean> {
	const response = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/tags`, {
		method: "DELETE",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
			version: "2021-07-28",
		},
		body: JSON.stringify({ tags }),
	});

	return response.ok;
}

async function addGhlContactToWorkflow(token: string, contactId: string, workflowId: string): Promise<boolean> {
	const response = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/workflow/${workflowId}`, {
		method: "POST",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
			version: "2021-07-28",
		},
	});

	const responseBody = await response.json().catch(() => null);
	const reportedSuccess =
		!responseBody ||
		typeof responseBody !== "object" ||
		!("succeeded" in responseBody) ||
		(responseBody as { succeeded?: unknown }).succeeded !== false;

	console.info("GHL workflow enrollment", {
		workflowId,
		status: response.status,
		reportedSuccess,
	});

	return response.ok && reportedSuccess;
}

async function removeGhlContactFromWorkflow(token: string, contactId: string, workflowId: string): Promise<boolean> {
	const response = await fetch(`https://services.leadconnectorhq.com/contacts/${contactId}/workflow/${workflowId}`, {
		method: "DELETE",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			version: "2021-07-28",
		},
	});

	return response.ok;
}

async function upsertGhlContact(payload: LeadPayload, createLandingOpportunity: boolean): Promise<boolean> {
	const token = import.meta.env.GHL_PRIVATE_INTEGRATION_TOKEN;
	const locationId = import.meta.env.GHL_LOCATION_ID;
	if (!token || !locationId) return false;
	const websiteRoute = websiteFollowupRoute(payload);

	const customFields = [
		customField(GHL_CUSTOM_FIELD_IDS.gaClientId, payload.gaClientId),
		customField(GHL_CUSTOM_FIELD_IDS.sourcePage, payload.sourcePage),
		customField(GHL_CUSTOM_FIELD_IDS.submittedAt, payload.submittedAt),
		customField(GHL_CUSTOM_FIELD_IDS.firstTouch, compactJson(payload.firstTouch)),
		customField(GHL_CUSTOM_FIELD_IDS.lastTouch, compactJson(payload.lastTouch)),
		customField(GHL_CUSTOM_FIELD_IDS.utmSource, payload.utmSource),
		customField(GHL_CUSTOM_FIELD_IDS.utmMedium, payload.utmMedium),
		customField(GHL_CUSTOM_FIELD_IDS.utmCampaign, payload.utmCampaign),
		customField(GHL_CUSTOM_FIELD_IDS.utmTerm, payload.utmTerm),
		customField(GHL_CUSTOM_FIELD_IDS.utmContent, payload.utmContent),
		customField(GHL_CUSTOM_FIELD_IDS.gclid, payload.gclid, true),
		customField(GHL_CUSTOM_FIELD_IDS.gbraid, payload.gbraid, true),
		customField(GHL_CUSTOM_FIELD_IDS.wbraid, payload.wbraid, true),
		optionalCustomField(import.meta.env.GHL_FIELD_FBCLID, payload.fbclid),
		optionalCustomField(import.meta.env.GHL_FIELD_GCLSRC, payload.gclsrc),
		optionalCustomField(import.meta.env.GHL_FIELD_GAD_SOURCE, payload.gadSource),
		optionalCustomField(import.meta.env.GHL_FIELD_GAD_CAMPAIGN_ID, payload.gadCampaignId),
		optionalCustomField(import.meta.env.GHL_FIELD_SERVICE_SLUG, payload.service),
		optionalCustomField(import.meta.env.GHL_FIELD_SUBURB_SLUG, payload.suburb),
		optionalCustomField(import.meta.env.GHL_FIELD_LEAD_MESSAGE, payload.message),
		optionalCustomField(import.meta.env.GHL_FIELD_WORKFLOW_KEY, payload.workflowKey),
		GLP_SERVICE_SLUGS.has(normalizedServiceSlug(payload))
			? customField(GLP_LEAD_OFFER_FIELD_ID, payload.offerName)
			: optionalCustomField(import.meta.env.GHL_FIELD_OFFER_NAME, payload.offerName),
		optionalCustomField(import.meta.env.GHL_FIELD_OFFER_VALUE, payload.offerValue),
	].filter((field): field is { id: string; field_value: string } => Boolean(field));

	const response = await fetch("https://services.leadconnectorhq.com/contacts/upsert", {
		method: "POST",
		headers: {
			accept: "application/json",
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
			version: "2021-07-28",
		},
		body: JSON.stringify({
			locationId,
			firstName: payload.firstName ?? undefined,
			lastName: payload.lastName ?? undefined,
			email: payload.email,
			phone: payload.phone,
			// Website repeat inquiries are archived as events below. Do not erase a
			// prior Google/Meta source, click ID, or first-touch fields on the contact.
			...(websiteRoute ? {} : { source: payload.utmSource || "Eden local landing page", customFields }),
		}),
	});

	if (!response.ok) return false;
	const responseData = await response.json().catch(() => null);
	const contactId = ghlContactIdFromResponse(responseData);
	if (!contactId) return false;
	if (websiteRoute) {
		const attributionArchived = await appendGhlAttributionEvent(
			token, contactId, import.meta.env.GHL_CONCIERGE_COORDINATOR_USER_ID, payload,
		);
		if (!attributionArchived) return false;
		return routeWebsiteFollowup({
			token, contactId, payload,
			// Approved release: only the two explicit website routes reach this branch.
			// An explicit false environment value remains an immediate release switch.
			enabled: (import.meta.env.GHL_ENABLE_WEBSITE_HAIR_IV_FOLLOWUP ?? "true") === "true",
			assignedTo: import.meta.env.GHL_CONCIERGE_COORDINATOR_USER_ID,
		});
	}
	const [attributionArchived, opportunityHandled] = await Promise.all([
		appendGhlAttributionEvent(token, contactId, import.meta.env.GHL_CONCIERGE_COORDINATOR_USER_ID, payload),
		createLandingOpportunity
			? ensureLandingPageOpportunity({ token, locationId, contactId, phone: payload.phone, email: payload.email }).catch(() => false)
			: true,
	]);
	if (!opportunityHandled) console.warn("Landing-page opportunity could not be confirmed");
	if (!attributionArchived) {
		console.error("GHL attribution event archive failed", { contactId, eventId: payload.attributionEventId });
	}
	const tags = tagsForLeadPayload(payload);
	const workflowId = workflowIdForLeadPayload(payload);
	if (!tags.length && !workflowId) return true;
	const isBaselineLead = shouldApplyBaselineLeadTag(payload);

	// A baseline request is a new acquisition lane, never a peptide follow-up.
	// Cleanup is intentionally best-effort so a stale enrollment cannot prevent a valid lead from reaching Eden.
	if (isBaselineLead) {
		await Promise.allSettled([
			removeGhlContactFromWorkflow(token, contactId, PEPTIDE_WORKFLOW_ID),
			removeGhlContactTags(token, contactId, [PEPTIDE_LEAD_TAG]),
		]);
	}
	if (GLP_SERVICE_SLUGS.has(normalizedServiceSlug(payload)) && !payload.smsOptIn) {
		const consentTagRemoved = await removeGhlContactTags(token, contactId, [GLP_SMS_CONSENT_TAG]);
		if (!consentTagRemoved) return false;
	}
	if (isPeptideFirstMonthLead(payload) && !payload.smsOptIn) {
		const consentTagRemoved = await removeGhlContactTags(token, contactId, [PEPTIDE_FIRST_MONTH_SMS_CONSENT_TAG]);
		if (!consentTagRemoved) return false;
	}

	if (tags.length) {
		const tagsAdded = await addGhlContactTags(token, contactId, tags);
		if (!tagsAdded) return false;
	}

	if (workflowId) {
		const workflowAdded = await addGhlContactToWorkflow(token, contactId, workflowId);
		if (!workflowAdded) return false;
	}

	return true;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
	const webhookUrl = import.meta.env.GHL_WEBHOOK_URL;

	const ip = getClientIp(request, clientAddress);
	if (isRateLimited(ip)) {
		return jsonResponse({ success: false, error: "Too many lead submissions." }, 429);
	}

	let body: LeadRequestBody;
	try {
		body = (await request.json()) as LeadRequestBody;
	} catch {
		return jsonResponse({ success: false, error: "Invalid JSON payload." }, 400);
	}

	if (stringOrNull(body.website)) {
		return jsonResponse({ success: true }, 200);
	}

	const phone = normalizePhone(body.phone);
	if (!phone) {
		return jsonResponse({ success: false, error: "A valid phone number is required." }, 400);
	}

	if (!isValidEmail(body.email)) {
		return jsonResponse({ success: false, error: "A valid email address is required." }, 400);
	}

	const payload: LeadPayload = {
		firstName: stringOrNull(body.firstName),
		lastName: stringOrNull(body.lastName),
		phone,
		email: body.email.trim(),
		smsOptIn: body.smsOptIn === true,
		followupConsent: body.followupConsent === true,
		consentVersion: stringOrNull(body.consentVersion),
		message: stringOrNull(body.message),
		service: stringOrNull(body.service),
		suburb: stringOrNull(body.suburb),
		sourcePage: stringOrNull(body.sourcePage),
		utmSource: stringOrNull(body.utmSource),
		utmMedium: stringOrNull(body.utmMedium),
		utmCampaign: stringOrNull(body.utmCampaign),
		utmTerm: stringOrNull(body.utmTerm),
		utmContent: stringOrNull(body.utmContent),
		gclid: stringOrNull(body.gclid),
		gbraid: stringOrNull(body.gbraid),
		wbraid: stringOrNull(body.wbraid),
		fbclid: stringOrNull(body.fbclid),
		gclsrc: stringOrNull(body.gclsrc),
		gadSource: stringOrNull(body.gadSource),
		gadCampaignId: stringOrNull(body.gadCampaignId),
		workflowKey: stringOrNull(body.workflowKey),
		offerName: stringOrNull(body.offerName),
		offerValue: stringOrNull(body.offerValue),
		gaClientId: stringOrNull(body.gaClientId),
		referrer: stringOrNull(body.referrer),
		firstTouch: attributionOrNull(body.firstTouch),
		lastTouch: attributionOrNull(body.lastTouch),
		attributionEventId: stringOrNull(body.attributionEventId) || randomUUID(),
		submittedAt: new Date().toISOString(),
	};

	const websiteRoute = websiteFollowupRoute(payload);
	if (isWebsiteFollowupKey(payload.workflowKey) && !websiteRoute) {
		return jsonResponse({ success: false, error: "Invalid inquiry route." }, 400);
	}
	const workflowId = workflowIdForLeadPayload(payload);
	if (payload.workflowKey === PEPTIDE_FIRST_MONTH_WORKFLOW_KEY || normalizedServiceSlug(payload) === PEPTIDE_FIRST_MONTH_SERVICE_SLUG) {
		if (!isPeptideFirstMonthLead(payload)) {
			return jsonResponse({ success: false, error: "Invalid inquiry route." }, 400);
		}
		if (!workflowId) {
			return jsonResponse({ success: false, error: "This consultation form is not available yet." }, 503);
		}
	}
	if (GLP_SERVICE_SLUGS.has(normalizedServiceSlug(payload))) {
		const glpLeadsEnabled =
			import.meta.env.GLP_LEADS_ENABLED === "true" || process.env.GLP_LEADS_ENABLED === "true";
		if (!glpLeadsEnabled || !workflowId) {
			console.warn("GLP lead gate rejected", { enabled: glpLeadsEnabled, workflowConfigured: Boolean(workflowId) });
			return jsonResponse({ success: false, error: "This consultation form is not available yet." }, 503);
		}
	}
	const directGhlRequired = Boolean(websiteRoute) || shouldApplyBaselineLeadTag(payload) || Boolean(workflowId);
	const [webhookOk, directGhlOk] = await Promise.all([
		directGhlRequired ? Promise.resolve(false) : postLeadWebhook(webhookUrl, payload),
		upsertGhlContact(payload, isLandingPageOpportunityRoute(request, payload)),
	]);

	if (directGhlRequired && !directGhlOk) {
		return jsonResponse({ success: false, error: "Lead delivery failed." }, 502);
	}

	if (!webhookOk && !directGhlOk) {
		return jsonResponse({ success: false, error: "Lead delivery failed." }, 502);
	}

	return jsonResponse({ success: true }, 200);
};
