const LANDING_ORIGIN = "https://landing.edenhealthclubs.com";
const ROUTES = new Map([
	["/lp/hormone-peptide-optimization-denver", { service: "peptide-optimization-starter-299", workflowKey: "peptide_299_therapy" }],
	["/lp/glp-1-intro-denver", { service: "glp-1-intro-offer", workflowKey: "glp1_intro_3_month" }],
]);
const HIGHLEVEL_API = "https://services.leadconnectorhq.com";
const INTEGRATIVE_PIPELINE = "uClFIgFNDh14cWQyt3Cj";
const NEW_LEAD_STAGE = "56f0e6a9-1f5a-4fba-a4a0-6bc9cffcbdff";

type RouteFields = { sourcePage: string | null; service: string | null; workflowKey: string | null };
type Contact = {
	id?: string;
	locationId?: string;
	email?: string;
	phone?: string;
	dnd?: boolean;
	dndSettings?: Record<string, { status?: string } | null>;
};

export function isLandingPageOpportunityRoute(request: Request, payload: RouteFields): boolean {
	const origin = request.headers.get("origin");
	if (new URL(request.url).origin !== LANDING_ORIGIN || (origin && origin !== LANDING_ORIGIN) || !payload.sourcePage) {
		return false;
	}
	try {
		const source = new URL(payload.sourcePage);
		const route = ROUTES.get(source.pathname.replace(/\/$/, ""));
		return source.origin === LANDING_ORIGIN && route?.service === payload.service && route?.workflowKey === payload.workflowKey;
	} catch {
		return false;
	}
}

export async function ensureLandingPageOpportunity(options: {
	token: string;
	locationId: string;
	contactId: string;
	email: string;
	phone: string;
}): Promise<boolean> {
	const { token, locationId, contactId, email, phone } = options;
	const headers = {
		accept: "application/json",
		authorization: `Bearer ${token}`,
		"content-type": "application/json",
		version: "2021-07-28",
	};
	function request(path: string, init: RequestInit = {}) {
		return fetch(`${HIGHLEVEL_API}${path}`, { ...init, headers, signal: AbortSignal.timeout(3000) });
	}
	async function read<T>(path: string): Promise<T> {
		const response = await request(path);
		if (!response.ok) throw new Error(`HighLevel read returned ${response.status}`);
		return response.json() as Promise<T>;
	}
	const contactPath = `/contacts/${encodeURIComponent(contactId)}`;
	const { contact } = await read<{ contact?: Contact }>(contactPath);
	if (!contact || contact.id !== contactId || contact.locationId !== locationId) return false;
	if (contact.dnd || Object.values(contact.dndSettings ?? {}).some((setting) => setting?.status?.toLowerCase() === "active")) {
		return true;
	}
	const contactPhone = contact.phone?.replace(/\D/g, "");
	const digits = phone.replace(/\D/g, "");
	if (contact.email?.trim().toLowerCase() !== email.trim().toLowerCase() ||
		(contactPhone !== digits && `1${contactPhone}` !== digits)) return false;

	const search = new URLSearchParams({ location_id: locationId, contact_id: contactId, limit: "1" });
	async function hasOpportunity(): Promise<boolean> {
		const { opportunities } = await read<{ opportunities: unknown[] }>(`/opportunities/search?${search}`);
		if (!Array.isArray(opportunities)) throw new Error("HighLevel opportunity search returned an unexpected response");
		return opportunities.length > 0;
	}
	if (await hasOpportunity()) return true;

	// HighLevel enforces one opportunity per contact and pipeline with this setting off,
	// including when another submission or the daily repair races with this request.
	const { location } = await read<{ location?: { settings?: { allowDuplicateOpportunity?: boolean } } }>(`/locations/${encodeURIComponent(locationId)}`);
	if (location?.settings?.allowDuplicateOpportunity !== false) return false;

	const body = JSON.stringify({
		locationId, contactId, pipelineId: INTEGRATIVE_PIPELINE, pipelineStageId: NEW_LEAD_STAGE,
		name: "Eden Landing Page Lead", source: "Eden Landing Page", status: "open", monetaryValue: 0,
	});
	for (let attempt = 0; attempt < 2; attempt++) {
		const response = await request("/opportunities/", { method: "POST", body }).catch(() => null);
		if (response?.ok) return true;
		// Reconcile a concurrent create or a lost response before considering any retry.
		if (await hasOpportunity()) return true;
		if (response && response.status !== 429 && response.status < 500) return false;
	}
	return false;
}
