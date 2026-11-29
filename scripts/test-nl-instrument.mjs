/**
 * Isolated fixture tests for newsletter click vs visit (T-260908-019).
 * Does not write to the live collector.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildAllowlist,
  extractQuotedUrls,
  hopPath,
  lookupHop,
  matchHref,
  slugForUrl,
} from '../src/lib/nl-allowlist.mjs';
import {
  createEventStore,
  decideRecord,
  EVENTS,
  isBotUa,
  isTestRequest,
  parseEvent,
  serverDestKind,
  SOURCES,
  toCsv,
  visitMatchesClick,
} from '../src/lib/nl-events.mjs';
import { handleRequest } from '../nl-events-worker/src/index.js';
import { nlCollectorOrigin, validateNlCollectorOrigin } from '../src/lib/nl-collector.mjs';
import { postNlEvent, postConfirmedVisit, shouldMarkVisitSent, visitStorageKey } from '../src/lib/nl-client-send.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function allowlist() {
  const src = fs.readFileSync(path.join(root, 'src/data/products.ts'), 'utf8');
  return buildAllowlist(extractQuotedUrls(src));
}

function event(overrides = {}) {
  return {
    event: EVENTS.click,
    source: SOURCES.web,
    campaign: 'ep7',
    product: 'hanjul',
    click_id: '11111111-1111-4111-8111-111111111111',
    occurred_at: '2026-09-08T07:20:00+09:00',
    dest_kind: 'first_party',
    ...overrides,
  };
}

test('products.ts URLs are all allowlisted with a slug', () => {
  const src = fs.readFileSync(path.join(root, 'src/data/products.ts'), 'utf8');
  const urls = extractQuotedUrls(src);
  assert.ok(urls.length > 10);
  const missing = urls.filter((u) => !slugForUrl(u));
  assert.deepEqual(missing, []);
});

test('retired app store links no longer have purchase hops', () => {
  for (const url of [
    'https://play.google.com/store/apps/details?id=com.ssamssae.hankeup',
    'https://apps.apple.com/kr/app/id6765536777',
    'https://apps.apple.com/kr/app/id6766556759',
    'https://apps.apple.com/kr/app/id6766077265',
  ]) assert.equal(matchHref(allowlist(), url), null);
  assert.equal(matchHref(allowlist(), 'https://apps.apple.com/kr/app/id6811111727').product, 'calc-alarm');
});

test('chrome web store: only our extension id gets a slug (T-261129-019)', () => {
  assert.equal(slugForUrl('https://chromewebstore.google.com/detail/annognjibpjomgopeakkbcnbabgpbpol'), 'easy-writing');
  assert.equal(slugForUrl('https://chromewebstore.google.com/detail/some-name/annognjibpjomgopeakkbcnbabgpbpol'), 'easy-writing');
  assert.equal(slugForUrl('https://chromewebstore.google.com/detail/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'), null);
  assert.equal(slugForUrl('https://chromewebstore.google.com/'), null);
});

test('open redirect: unknown hop is rejected', () => {
  const list = allowlist();
  assert.equal(lookupHop(list, 'not-a-product'), null);
  assert.equal(matchHref(list, 'https://evil.example/phish'), null);
});

test('ep7 App Store link still resolves to the same hanjul dest after hop', () => {
  const list = allowlist();
  const original = 'https://apps.apple.com/kr/app/id6764308678';
  const hit = matchHref(list, original);
  assert.equal(hit.product, 'hanjul');
  assert.equal(hit.dest, 'https://apps.apple.com/kr/app/id6764308678?pt=128771490&ct=workshop&mt=8');
  assert.equal(hit.dest_kind, 'external');
  assert.equal(hopPath(hit.hop, { campaign: 'ep7', source: 'web_newsletter' }), '/nl-go/hanjul-ios/?c=ep7&s=web_newsletter');
});

test('owned /products hop remains; retired ebook purchase hops are absent', () => {
  const list = allowlist();
  const owned = matchHref(list, '/products/');
  assert.equal(owned.dest_kind, 'first_party');
  for (const id of ['786557', '786749', '798202']) {
    assert.equal(matchHref(list, `https://kmong.com/gig/${id}`), null);
    assert.equal(lookupHop(list, `ebook-${id}`), null);
  }
});

test('bot and nl_test traffic is excluded', () => {
  assert.equal(isBotUa('Mozilla/5.0 Googlebot/2.1'), true);
  assert.equal(isBotUa('Mozilla/5.0 (compatible; Bingbot/2.0)'), true);
  assert.equal(isBotUa('NL-FIXTURE'), true);
  assert.equal(isBotUa('Mozilla/5.0 Chrome/120'), false);
  assert.equal(isTestRequest({ search: 'nl_test=1' }), true);
  assert.equal(isTestRequest({ headers: { 'X-NL-Fixture': '1' } }), true);
});

test('click success + owned visit are separate; tab close is click only', () => {
  const store = createEventStore();
  const click = event();
  const visit = event({ event: EVENTS.visit, click_id: click.click_id });
  assert.equal(store.insert(click).stored, true);
  assert.equal(store.insert(visit).stored, true);
  assert.equal(store.all().length, 2);
  const onlyClick = createEventStore();
  onlyClick.insert(click);
  assert.equal(onlyClick.all().filter((r) => r.event === EVENTS.visit).length, 0);
  assert.equal(onlyClick.all().filter((r) => r.event === EVENTS.click).length, 1);
});

test('same event+click_id is counted once', () => {
  const store = createEventStore();
  const row = event();
  assert.equal(store.insert(row).stored, true);
  assert.equal(store.insert(row).reason, 'duplicate');
  assert.equal(store.all().length, 1);
});

test('visit on external dest is NA (not stored)', () => {
  const visit = event({ event: EVENTS.visit });
  const decision = decideRecord({
    row: visit,
    destKind: 'external',
    ua: 'Mozilla/5.0',
  });
  assert.equal(decision.reason, 'visit_na');
});

test('CSV contract and T017 name projection', () => {
  const row = event();
  const csv = toCsv([row]);
  assert.match(csv, /^occurred_at,event,source,campaign,product,click_id,dest_kind\n/);
  assert.match(csv, /newsletter_product_click/);
  const t017 = toCsv([row], { projection: 't017' });
  assert.match(t017, /^ts,event,object_id,actor_id,source,campaign,dest_kind\n/);
  assert.match(t017, /nl_click/);
  assert.match(t017, /web_newsletter/);
  assert.match(t017, /first_party/);
  assert.equal(t017.includes('newsletter_product_click'), false);
});

test('parseEvent rejects PII-shaped extras by ignoring them and bad ids', () => {
  const ok = parseEvent(event({ email: 'a@b.c', ip: '1.1.1.1' }));
  assert.equal(ok.ok, true);
  assert.equal(ok.row.email, undefined);
  assert.equal(parseEvent(event({ click_id: 'no' })).ok, false);
  assert.equal(parseEvent(event({ source: 'email_performance' })).ok, false);
});

test('worker fixture: click then visit, reject bad dest via allowlist, bot excluded, duplicate', async () => {
  const store = createEventStore();
  const env = { store, NL_EVENTS_READ_KEY: 'fixture-read' };
  const clickId = '22222222-2222-4222-8222-222222222222';
  const post = (body, headers = {}, url = 'https://daejong-nl-events.test/v1/events') =>
    handleRequest(new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com', ...headers },
      body: JSON.stringify(body),
    }), env);

  const clickRes = await post({
    ...event({ click_id: clickId, product: 'products' }),
    dest_kind: 'external',
  });
  assert.equal(clickRes.status, 201);

  const visitRes = await post({
    ...event({ event: EVENTS.visit, click_id: clickId, product: 'products' }),
    dest_kind: 'first_party',
  });
  assert.equal(visitRes.status, 201);

  const dup = await post({
    ...event({ click_id: clickId, product: 'products' }),
    dest_kind: 'first_party',
  });
  const dupJson = await dup.json();
  assert.equal(dupJson.reason, 'duplicate');

  const bot = await post(
    { ...event({ click_id: '33333333-3333-4333-8333-333333333333' }), dest_kind: 'first_party' },
    { 'user-agent': 'Googlebot' },
  );
  assert.equal((await bot.json()).reason, 'excluded');

  const testHit = await post(
    {
      ...event({ click_id: '44444444-4444-4444-8444-444444444444' }),
      dest_kind: 'first_party',
    },
    {},
    'https://daejong-nl-events.test/v1/events?nl_test=1',
  );
  assert.equal((await testHit.json()).reason, 'excluded');

  const csvRes = await handleRequest(new Request('https://daejong-nl-events.test/v1/events.csv', {
    headers: { 'X-NL-Read-Key': 'fixture-read' },
  }), env);
  const csv = await csvRes.text();
  assert.match(csv, /newsletter_product_click/);
  assert.match(csv, /newsletter_product_visit/);
  assert.equal(csv.includes('Googlebot'), false);
  assert.equal((csv.match(/22222222-2222-4222-8222-222222222222/g) || []).length, 2);
});

test('worker GET health and unknown route', async () => {
  const down = await handleRequest(new Request('https://daejong-nl-events.test/v1/health'));
  assert.equal(down.status, 503);
  const downJson = await down.json();
  assert.equal(downJson.ok, false);
  assert.equal(downJson.storage, 'unavailable');
  assert.equal(downJson.coverage, 'NA');
  const health = await handleRequest(
    new Request('https://daejong-nl-events.test/v1/health'),
    { store: createEventStore() },
  );
  assert.equal(health.status, 200);
  assert.equal((await health.json()).storage, 'memory');
  const miss = await handleRequest(new Request('https://daejong-nl-events.test/v1/nope'));
  assert.equal(miss.status, 404);
});

test('production D1 missing does not store via hidden memory', async () => {
  const posted = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ product: 'products' })),
  }));
  assert.equal(posted.status, 503);
  assert.equal((await posted.json()).ok, false);
});

test('D1 bind error is unavailable not ok true', async () => {
  const env = {
    NL_EVENTS: {
      prepare() {
        throw new Error('D1 missing binding');
      },
    },
  };
  const posted = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ product: 'products' })),
  }), env);
  assert.equal(posted.status, 503);
  const postedJson = await posted.json();
  assert.equal(postedJson.ok, false);
  assert.equal(postedJson.diagnostic, 'd1_write_unavailable');
  const health = await handleRequest(new Request('https://daejong-nl-events.test/v1/health'), env);
  assert.equal(health.status, 503);
  const healthJson = await health.json();
  assert.equal(healthJson.ok, false);
  assert.equal(healthJson.coverage, 'NA');
  assert.equal(healthJson.diagnostic, 'd1_schema_unavailable');
});

test('health verifies the nl_events table instead of SELECT 1 only', async () => {
  let observedSql = '';
  const env = {
    NL_EVENTS: {
      prepare(sql) {
        observedSql = sql;
        return { first: async () => ({ row_count: 0 }) };
      },
    },
  };
  const health = await handleRequest(new Request('https://daejong-nl-events.test/v1/health'), env);
  assert.equal(health.status, 200);
  assert.match(observedSql, /FROM nl_events/);
  assert.equal((await health.json()).diagnostic, 'schema_ready');
});

test('D1 visit lookup error is a secret-free 503', async () => {
  const env = {
    NL_EVENTS: {
      prepare() {
        return {
          bind() {
            return { first: async () => { throw new Error('private provider detail'); } };
          },
        };
      },
    },
  };
  const res = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ event: EVENTS.visit, product: 'products' })),
  }), env);
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.deepEqual(body, {
    ok: false,
    error: 'storage_unavailable',
    coverage: 'NA',
    diagnostic: 'd1_read_unavailable',
  });
});

test('server dest_kind ignores client first_party on external product', () => {
  assert.equal(serverDestKind('hanjul'), 'external');
  assert.equal(serverDestKind('products'), 'first_party');
});

test('visit joins only same click_id product source campaign', () => {
  const click = { ...event({ product: 'products', dest_kind: 'first_party' }), event: EVENTS.click };
  const visit = { ...click, event: EVENTS.visit };
  assert.equal(visitMatchesClick(visit, click), true);
  assert.equal(visitMatchesClick({ ...visit, product: 'hanjul' }, click), false);
  assert.equal(visitMatchesClick({ ...visit, campaign: 'ep8' }, click), false);
});

test('substack_email is NA on the collector', async () => {
  const env = { store: createEventStore(), NL_EVENTS_READ_KEY: 'fixture-read' };
  const res = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ source: SOURCES.substack, product: 'products' })),
  }), env);
  assert.equal(res.status, 202);
  assert.equal((await res.json()).reason, 'source_na');
});

test('client first_party visit for kmong product is visit_na', async () => {
  const env = { store: createEventStore() };
  const res = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({
      event: EVENTS.visit,
      product: 'ebook-786557',
      dest_kind: 'first_party',
    })),
  }), env);
  assert.equal((await res.json()).reason, 'visit_na');
});

test('mismatched visit product is not stored', async () => {
  const store = createEventStore();
  const env = { store };
  const clickId = '55555555-5555-4555-8555-555555555555';
  await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ click_id: clickId, product: 'products' })),
  }), env);
  const visit = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({
      event: EVENTS.visit,
      click_id: clickId,
      product: 'products',
      campaign: 'ep99',
    })),
  }), env);
  assert.equal((await visit.json()).reason, 'visit_mismatch');
});

test('CSV is not public without read key', async () => {
  const env = { store: createEventStore(), NL_EVENTS_READ_KEY: 'fixture-read' };
  const open = await handleRequest(new Request('https://daejong-nl-events.test/v1/events.csv'), env);
  assert.equal(open.status, 401);
});

test('collector origin is not guessed', () => {
  assert.equal(nlCollectorOrigin({}), '');
  assert.equal(nlCollectorOrigin({ PUBLIC_NL_EVENTS_ORIGIN: 'https://daejong-nl-events.example.workers.dev' }), 'https://daejong-nl-events.example.workers.dev');
  assert.equal(validateNlCollectorOrigin('', { requireWorkersDev: true }).reason, 'missing');
  assert.equal(validateNlCollectorOrigin('http://collector.example.workers.dev', { requireWorkersDev: true }).reason, 'https_required');
  assert.equal(validateNlCollectorOrigin('https://collector.example.workers.dev/path', { requireWorkersDev: true }).reason, 'origin_only');
  assert.equal(validateNlCollectorOrigin('https://collector.example.com', { requireWorkersDev: true }).reason, 'workers_dev_required');
  const hop = fs.readFileSync(path.join(root, 'src/pages/nl-go/[product].astro'), 'utf8');
  const beacon = fs.readFileSync(path.join(root, 'src/components/NlVisitBeacon.astro'), 'utf8');
  assert.equal(hop.includes('ssamssae.workers.dev'), false);
  assert.equal(beacon.includes('ssamssae.workers.dev'), false);
});

test('unknown product is rejected by server allowlist', async () => {
  const env = { store: createEventStore() };
  const res = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://work.kangdaejong.com' },
    body: JSON.stringify(event({ product: 'not-a-product' })),
  }), env);
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'unknown_product');
});

test('company and legacy workshop origins can preflight and record a fixture event', async () => {
  for (const origin of ['https://kangdaejong.com', 'https://work.kangdaejong.com']) {
    const url = 'https://daejong-nl-events.test/v1/events';
    const options = await handleRequest(new Request(url, {method:'OPTIONS', headers:{origin}}), {});
    assert.equal(options.status, 204);
    assert.equal(options.headers.get('access-control-allow-origin'), origin);
    const store = createEventStore();
    const response = await handleRequest(new Request(url, {
      method:'POST', headers:{origin, 'content-type':'application/json'},
      body:JSON.stringify(event({product:'products'})),
    }), {store});
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.equal(store.all().length, 1);
  }
});

test('POST rejects a missing or untrusted browser Origin', async () => {
  const store = createEventStore();
  const body = JSON.stringify(event({ product: 'products' }));
  for (const origin of ['', 'https://evil.example']) {
    const headers = { 'content-type': 'application/json' };
    if (origin) headers.origin = origin;
    const res = await handleRequest(new Request('https://daejong-nl-events.test/v1/events', {
      method: 'POST',
      headers,
      body,
    }), { store });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error, 'origin_forbidden');
  }
  assert.equal(store.all().length, 0);
});

test('sendBeacon false retries and does not mark storage first', async () => {
  assert.equal(shouldMarkVisitSent({ beaconOk: false, fetchOk: false }), false);
  assert.equal(shouldMarkVisitSent({ beaconOk: true, fetchOk: false }), false);
  assert.equal(shouldMarkVisitSent({ acknowledged: true }), true);
  assert.equal(visitStorageKey('abc'), 'nl-visit:abc');
  let stored = false;
  const result = await postNlEvent('https://collector.test', { event: 'x' }, {
    sendBeacon: () => false,
    fetchImpl: async () => ({ ok: true, status: 201, json: async () => ({stored:true}) }),
  });
  if (shouldMarkVisitSent(result)) stored = true;
  assert.equal(result.via, 'fetch');
  assert.equal(stored, true);
});

test('Ipta releases retain exact Mac and Windows destinations and guide links', () => {
  const urls = ['https://github.com/ssamssae/ipta/releases/tag/v0.1.24', 'https://github.com/ssamssae/ipta/releases/tag/v0.1.25', 'https://kangdaejong.com/ipta/'];
  const list = buildAllowlist(urls);
  const hits = urls.map(url => matchHref(list,url));
  assert.equal(new Set(hits.map(hit=>hit.hop)).size,3);
  for (let i=0;i<urls.length;i++) { assert.equal(hits[i].product,'ipta'); assert.equal(hits[i].dest, urls[i].replace(/\/$/,'')); }
  assert.equal(slugForUrl('https://kangdaejong.com/not-ipta/'),null);
  assert.equal(matchHref(list,'https://github.com/ssamssae/ipta/releases/tag/v9.9.9'),null);
});
test('cheotireum report and hanja links keep distinct newsletter destinations',()=>{
  const urls=['https://cheotireum.kangdaejong.com/','https://cheotireum.kangdaejong.com/sample-report','https://cheotireum.kangdaejong.com/hanja-check'];
  const list=buildAllowlist(urls);
  const hops=['cheotireum','cheotireum-sample','cheotireum-hanja-check'];
  for(let i=0;i<urls.length;i++){
    assert.equal(matchHref(list,urls[i]).hop,hops[i]);
    assert.equal(lookupHop(list,hops[i]).dest,urls[i]);
  }
  assert.equal(matchHref(buildAllowlist(['https://cheotireum.kangdaejong.com/sample']),'https://cheotireum.kangdaejong.com/sample').hop,'cheotireum-sample');
});
test('ambiguous product destinations fail the build instead of dropping a link',()=>{
  assert.throws(()=>buildAllowlist(['https://cheotireum.kangdaejong.com/','https://cheotireum.kangdaejong.com/other']),/collision/);
});
test('visit before its click is not counted and can be retried after click arrives',async()=>{
  const store=createEventStore();
  const post=body=>handleRequest(new Request('https://collector.test/v1/events',{method:'POST',headers:{origin:'https://work.kangdaejong.com'},body:JSON.stringify(body)}),{store});
  const visit=event({product:'products',event:EVENTS.visit});
  assert.equal((await (await post(visit)).json()).reason,'click_pending');
  assert.equal(store.all().length,0);
  assert.equal((await post({...visit,event:EVENTS.click})).status,201);
  assert.equal((await post(visit)).status,201);
  assert.equal((await (await post(visit)).json()).reason,'duplicate');
  assert.equal(store.all().length,2);
});
test('confirmed visits wait for storage acknowledgement and handle an arrival race',async()=>{
  let calls=0,beacons=0;
  const result=await postConfirmedVisit('https://collector.test',event(),{sendBeacon:()=>{beacons++;return true;},wait:async()=>{},fetchImpl:async()=>({ok:true,status:++calls===1?202:201,json:async()=>calls===1?{stored:false,reason:'click_pending'}:{stored:true}})});
  assert.equal(beacons,0);assert.equal(calls,2);assert.equal(shouldMarkVisitSent(result),true);
  const excluded=await postConfirmedVisit('https://collector.test',event(),{fetchImpl:async()=>({ok:true,status:202,json:async()=>({stored:false,reason:'excluded'})})});
  assert.equal(shouldMarkVisitSent(excluded),false);
});
test('collector accepts Ipta clicks but does not invent visits on the company domain',async()=>{
  const store=createEventStore();
  const post=body=>handleRequest(new Request('https://collector.test/v1/events',{method:'POST',headers:{origin:'https://work.kangdaejong.com'},body:JSON.stringify(body)}),{store});
  assert.equal((await post(event({product:'ipta'}))).status,201);
  assert.equal((await (await post(event({product:'ipta',event:EVENTS.visit}))).json()).reason,'visit_na');
});
