// Run the real submission handler with isolated HighLevel responses.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const origin = 'https://landing.edenhealthclubs.com';
const lead = {
  firstName: 'Isolated', lastName: 'Fixture', email: 'fixture@example.invalid',
  phone: '+13035550100', smsOptIn: false,
};
const peptide = {
  ...lead, sourcePage: `${origin}/lp/hormone-peptide-optimization-denver/?utm_source=google`,
  service: 'peptide-optimization-starter-299', workflowKey: 'peptide_299_therapy',
};
const intro = {
  ...lead, sourcePage: `${origin}/lp/glp-1-intro-denver/`,
  service: 'glp-1-intro-offer', workflowKey: 'glp1_intro_3_month',
};
const config = {
  GHL_PRIVATE_INTEGRATION_TOKEN: 'isolated-token', GHL_LOCATION_ID: 'isolated-location',
  GHL_CONCIERGE_COORDINATOR_USER_ID: 'isolated-coordinator', GLP_LEADS_ENABLED: 'true',
};
const server = await createServer({
  root: new URL('../', import.meta.url).pathname,
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  define: Object.fromEntries(Object.entries(config).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)])),
});
const fetchBeforeTest = globalThis.fetch;
let calls = [];
let scenario = {};
let searches = 0;
let createAttempts = 0;
globalThis.fetch = async (url, init = {}) => {
  const endpoint = new URL(url);
  const body = init.body ? JSON.parse(init.body) : undefined;
  calls.push({ path: endpoint.pathname, method: init.method ?? 'GET', body });
  assert.equal(endpoint.origin, 'https://services.leadconnectorhq.com');
  if (endpoint.pathname === '/contacts/upsert') return Response.json({ contact: { id: 'fixture-contact' } });
  if (endpoint.pathname === '/contacts/fixture-contact') {
    return Response.json({ contact: {
      id: 'fixture-contact', locationId: config.GHL_LOCATION_ID, phone: lead.phone, email: lead.email,
      ...scenario.contact,
    } });
  }
  if (endpoint.pathname === '/opportunities/search') {
    assert.equal(endpoint.searchParams.get('contact_id'), 'fixture-contact');
    assert.equal(endpoint.searchParams.get('location_id'), config.GHL_LOCATION_ID);
    searches++;
    const existing = scenario.existing || (scenario.createRace && searches > 1);
    return Response.json({ opportunities: existing ? [{ id: 'fixture-card' }] : [] });
  }
  if (endpoint.pathname === '/locations/isolated-location') {
    return Response.json({ location: { settings: { allowDuplicateOpportunity: scenario.allowDuplicates ?? false } } });
  }
  if (endpoint.pathname === '/opportunities/' && init.method === 'POST') {
    createAttempts++;
    if (scenario.createRace) return Response.json({}, { status: 400 });
    if (scenario.unavailable && createAttempts === 1) return Response.json({}, { status: 503 });
    if (scenario.permanentFailure) return Response.json({}, { status: 403 });
    return Response.json({ opportunity: { id: 'new-card' } }, { status: 201 });
  }
  if (/\/(notes|tags|workflow\/[^/]+)$/.test(endpoint.pathname)) return Response.json({ succeeded: true });
  throw new Error(`Unexpected isolated endpoint ${endpoint.pathname}`);
};

try {
  const { POST } = await server.ssrLoadModule('/src/pages/api/lead.ts');
  let requestNumber = 0;
  async function submit(payload, nextScenario = {}, requestOrigin = origin, headerOrigin = requestOrigin) {
    calls = [];
    searches = 0;
    createAttempts = 0;
    scenario = nextScenario;
    const response = await POST({ request: new Request(`${requestOrigin}/api/lead/`, {
      method: 'POST', headers: { 'content-type': 'application/json', origin: headerOrigin },
      body: JSON.stringify(payload),
    }), clientAddress: `landing-test-${++requestNumber}` });
    assert.equal(response.status, 200);
    if (!payload.website) {
      assert.equal(calls.filter(({ path }) => path.endsWith('/notes')).length, 1);
      assert.equal(calls.filter(({ path }) => path.includes('/workflow/')).length, 1);
    }
    return calls.filter(({ path, method }) => path === '/opportunities/' && method === 'POST');
  }

  for (const payload of [peptide, intro]) {
    const creates = await submit(payload);
    assert.equal(creates.length, 1);
    assert.deepEqual(creates[0].body, {
      locationId: 'isolated-location', contactId: 'fixture-contact',
      pipelineId: 'uClFIgFNDh14cWQyt3Cj', pipelineStageId: '56f0e6a9-1f5a-4fba-a4a0-6bc9cffcbdff',
      name: 'Eden Landing Page Lead', source: 'Eden Landing Page', status: 'open', monetaryValue: 0,
    });
  }
  assert.equal((await submit(peptide, { existing: true })).length, 0);
  assert.equal((await submit(intro, { contact: { dnd: true } })).length, 0);
  assert.equal((await submit(intro, { contact: { dndSettings: { SMS: { status: 'active' } } } })).length, 0);
  assert.equal((await submit(intro, { contact: { email: 'wrong@example.invalid' } })).length, 0);
  assert.equal((await submit(intro, { allowDuplicates: true })).length, 0);
  assert.equal((await submit({ ...intro, sourcePage: `${origin}/lp/glp-1-microdosing-denver/` })).length, 0);
  assert.equal((await submit(peptide, {}, 'https://example.invalid')).length, 0);
  assert.equal((await submit(peptide, {}, origin, 'https://example.invalid')).length, 0);
  assert.equal((await submit({ ...peptide, website: 'spam' })).length, 0);
  assert.equal((await submit(peptide, { createRace: true })).length, 1);
  assert.equal((await submit(intro, { unavailable: true })).length, 2);
  assert.equal((await submit(intro, { permanentFailure: true })).length, 1);
  console.log('Both landing pages create one card without a click ID. Existing cards, DND, wrong identity, duplicate settings, out-of-scope forms, bot submissions, and retries were verified.');
} finally {
  globalThis.fetch = fetchBeforeTest;
  await server.close();
}
