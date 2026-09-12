import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { checkHalt, installReadOnlyGuard, nextWeekday, probeViewport, runProbe } from './widget-check.mjs';

// A local widget with deliberately reordered options, auto-opening Visit Type,
// delayed slots, real month navigation, and a separate personal-info form.
const fixture = String.raw`<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font:16px Arial;margin:12px}#widget{max-width:900px}.field{position:relative;margin:14px 0}
.control{border:1px solid;padding:12px;cursor:pointer}.menu{background:#eee}.option{padding:12px;cursor:pointer}
button,input{padding:12px;margin:4px}input{max-width:80%}.days{display:grid;grid-template-columns:repeat(7,1fr)}
</style></head><body><main id="widget"></main><script>
void (async () => {
const root = document.querySelector('#widget');
const mode = new URL(location.href).searchParams.get('mode');
const mobile = matchMedia('(max-width: 600px)').matches;
if(mode==='bootstrap'){
  const response = await fetch('/api/widget-token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({accountId:1})});
  if (!response.ok) throw new Error('Fixture bootstrap failed.');
}
const selections = {};
function el(tag, text, parent) { const node = document.createElement(tag); node.textContent = text; parent?.append(node); return node; }
function dropdown(label, placeholder, options, selected) {
  const wrap=el('div','',root); wrap.className='field';
  const control=el('div','',wrap); control.className='control'; el('label',label,control);
  const value=el('div',placeholder,control); let menu;
  const open=()=>{ if(menu){menu.remove();menu=null;return;}
    menu=el('div','',wrap);menu.className='menu';
    for(const text of options){const option=el('div',text,menu);option.className='option';option.onclick=()=>{
      if(!(mobile && mode==='stuck' && label==='Select Time')) value.textContent=text;
      menu.remove();menu=null;selected(text);
    };}
  };
  control.onclick=open;return {open,value};
}
dropdown('Select Condition','What is your main concern?', ['Other','Aesthetic & Cosmetic Concerns'], value=>selections.condition=value);
dropdown('Select Treatment','Select specific service', ['Cleaning',"I don't know / Other"], value=>{
  selections.treatment=value;
  const visit=dropdown('Visit Type','Select Type',['VIP','Normal'], value=>{selections.visit=value;showDate();});
  visit.open();
});
function showDate(){
  const wrap=el('div','',root);wrap.className='field';const control=el('div','',wrap);control.className='control';
  el('label','Select a Date',control);const value=el('div','Select Visit Date',control);let menu;
  let calendar=new Date();calendar.setDate(1);
  control.onclick=()=>{if(menu){menu.remove();menu=null;return;}menu=el('div','',wrap);draw();};
  function draw(){menu.replaceChildren();
    const prev=el('button','‹',menu);prev.onclick=()=>{calendar.setMonth(calendar.getMonth()-1);draw();};
    el('span',calendar.toLocaleDateString('en-US',{month:'long',year:'numeric'}),menu);
    const next=el('button','›',menu);next.onclick=()=>{calendar.setMonth(calendar.getMonth()+1);draw();};
    const days=el('div','',menu);days.className='days';
    const count=new Date(calendar.getFullYear(),calendar.getMonth()+1,0).getDate();
    for(let day=1;day<=count;day++){const date=new Date(calendar.getFullYear(),calendar.getMonth(),day);
      const button=el('button',String(day),days);const today=new Date();today.setHours(0,0,0,0);button.disabled=date<today;
      button.onclick=()=>{value.textContent=date.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'});
        menu.remove();menu=null;selections.date=value.textContent;showTime();};
    }
  }
}
function showTime(){
  const time=dropdown('Select Time','Loading...',[], value=>selections.time=value);
  // Replace after a genuine async availability read instead of a fixed sleep.
  fetch('/api/professionals/available-slots',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({platformCenterId:'fixture',professionalId:'fixture',appointmentDate:'fixture'})})
    .then(()=>setTimeout(()=>{time.value.parentElement.parentElement.remove();
      dropdown('Select Time','Select Time',['9:00 AM','9:30 AM'], value=>selections.time=value);
      const next=el('button','Continue Booking',root);next.onclick=showDoctors;
    },180));
}
function showDoctors(){
  if(selections.condition!=='Aesthetic & Cosmetic Concerns'||selections.treatment!=="I don't know / Other"||selections.visit!=='Normal'||!selections.date||!selections.time){el('p','Please select all fields.',root);return;}
  root.replaceChildren();el('h3','Select Doctor',root);
  if(mobile && mode==='no-doctors'){el('p','No doctors available on the selected date. Please try a different date.',root);return;}
  for(let i=0;i<3;i++){const card=el('div','',root);el('h4','Fixture doctor '+i,card);el('span','AED 550',card);el('button','Select',card).onclick=showPersonal;}
}
function showPersonal(){
  root.replaceChildren();const form=el('form','',root);form.action='/api/bookings';form.method='POST';
  el('h3','Personal Information',form);const name=el('div','',form);el('label','Full Name*',name);el('input','',name).type='text';
  const phone=el('div','',form);el('label','Phone Number*',phone);
  if(mode!=='missing-phone')el('input','',phone).type='tel';
  const otp=el('button','Send OTP',phone);otp.type='button';otp.disabled=true;
  otp.onclick=()=>fetch('/api/auth/otp/request',{method:'POST'});
}
})();
</script></body></html>`;

let server, browser, origin, artifacts;
let rejectNextReport = false;
let redirectNextBootstrap = false;
const rows = [], writes = [], bootstraps = [];

before(async () => {
  checkHalt();
  artifacts = mkdtempSync(resolve('scripts', '.widget-check-test-'));
  server = createServer(async (req, res) => {
    if (req.url === '/api/widget-token' && req.method === 'POST') {
      let body = ''; for await (const chunk of req) body += chunk;
      bootstraps.push(JSON.parse(body));
      if (redirectNextBootstrap) {
        redirectNextBootstrap = false;
        res.writeHead(307, { location: '/api/bookings' }); res.end(); return;
      }
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return;
    }
    if (req.url === '/api/widget-health') {
      let body = ''; for await (const chunk of req) body += chunk;
      rows.push(JSON.parse(body));
      res.writeHead(rejectNextReport ? 503 : 200, { 'content-type': 'application/json' });
      rejectNextReport = false; res.end('{}'); return;
    }
    if (req.url === '/api/professionals/available-slots' && req.method === 'POST') {
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"slots":[]}'); return;
    }
    if (req.method !== 'GET' || req.url.startsWith('/api/')) writes.push(`${req.method} ${req.url}`);
    res.writeHead(200, { 'content-type': 'text/html' }); res.end(fixture);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  if (artifacts) {
    checkHalt();
    const parent = resolve('scripts') + sep;
    if (!artifacts.startsWith(parent + '.widget-check-test-')) throw new Error('Unexpected artifact path.');
    rmSync(artifacts, { recursive: true });
  }
});

test('desktop and mobile reach the empty form and post two compatible health rows', async () => {
  const start = rows.length;
  const { results, reportingFailed } = await runProbe({ siteUrl: origin, dashboardUrl: origin,
    secret: 'local-fixture-placeholder', artifactDir: artifacts, timeout: 2000 });
  assert.equal(reportingFailed, false);
  assert.equal(rows.length - start, 2);
  for (const [i, result] of results.entries()) {
    assert.equal(result.viewport, ['desktop', 'mobile'][i]);
    assert.equal(result.stage_reached, 'personal_info');
    assert.equal(result.ok, true);
    assert.equal(result.doctorsFound, 3);
    assert.equal(result.slotsFound, 2);
    assert.deepEqual(result.stages.map(s => s.stage),
      ['load','widget_visible','condition','treatment','visit_type','date','time','doctors','personal_info']);
    assert.equal(rows[start+i].stage, `${result.viewport}:personal_info`);
    assert.equal(rows[start+i].durationMs, result.duration_ms);
    assert.equal(result.safety.blocked_otp_requests, 0);
    assert.equal(result.safety.forwarded_bootstrap_requests, 0);
    assert.match(result.screenshot, new RegExp(`widget-personal-info-${result.viewport}\\.png$`));
    assert.equal(readFileSync(result.screenshot).subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  }
  assert.deepEqual(writes, []);
});

test('a failed desktop report does not suppress the mobile run or its report', async () => {
  const start = rows.length; rejectNextReport = true;
  const result = await runProbe({ siteUrl: origin, dashboardUrl: origin,
    secret: 'local-fixture-placeholder', artifactDir: artifacts, timeout: 2000 });
  assert.equal(result.reportingFailed, true);
  assert.deepEqual(rows.slice(start).map(row => row.viewport), ['desktop', 'mobile']);
  assert.ok(result.results.every(row => row.ok));
});

test('a mobile time that does not stick stops at date and saves a PNG', async () => {
  const result = await probeViewport(browser, 'mobile', {
    siteUrl: `${origin}/?mode=stuck`, artifactDir: artifacts, timeout: 900 });
  assert.equal(result.ok, false);
  assert.equal(result.stage_reached, 'date');
  assert.equal(result.stage_attempted, 'time');
  assert.equal(result.conclusive, true);
  assert.match(result.detail, /selection did not register/);
  assert.match(result.screenshot, /widget-failure-mobile\.png$/);
  assert.equal(readFileSync(result.screenshot).subarray(0,8).toString('hex'), '89504e470d0a1a0a');
});

test('no-doctors message after Continue is a failed doctors step, not a time success', async () => {
  const result = await probeViewport(browser, 'mobile', {
    siteUrl: `${origin}/?mode=no-doctors`, artifactDir: artifacts, timeout: 900 });
  assert.equal(result.ok, false);
  assert.equal(result.stage_reached, 'time');
  assert.equal(result.stage_attempted, 'doctors');
  assert.equal(result.conclusive, true);
});

test('personal_info requires the phone input as well as the heading and button', async () => {
  const result = await probeViewport(browser, 'desktop', {
    siteUrl: `${origin}/?mode=missing-phone`, artifactDir: artifacts, timeout: 900 });
  assert.equal(result.ok, false);
  assert.equal(result.stage_reached, 'doctors');
  assert.equal(result.stage_attempted, 'personal_info');
  assert.match(result.screenshot, /widget-failure-desktop\.png$/);
});

test('a blocked widget credential bootstrap is reported as inconclusive', async () => {
  const start = bootstraps.length;
  const result = await probeViewport(browser, 'desktop', {
    siteUrl: `${origin}/?mode=bootstrap`, artifactDir: artifacts, timeout: 900 });
  assert.equal(result.ok, false);
  assert.equal(result.conclusive, false);
  assert.equal(result.stage_reached, 'load');
  assert.equal(result.stage_attempted, 'widget_visible');
  assert.equal(result.safety.blocked_bootstrap_requests, 1);
  assert.equal(result.safety.forwarded_bootstrap_requests, 0);
  assert.equal(bootstraps.length, start);
  assert.match(result.detail, /POST \/api\/widget-token was blocked/);
  assert.deepEqual(writes, []);
});

test('explicit bootstrap opt-in reaches personal_info once per viewport on the local fixture', async () => {
  const start = bootstraps.length;
  const { results } = await runProbe({ siteUrl: `${origin}/?mode=bootstrap`,
    dashboardUrl: '', secret: '', artifactDir: artifacts, timeout: 2000,
    allowWidgetBootstrap: true });
  assert.deepEqual(bootstraps.slice(start), [{ accountId: 1 }, { accountId: 1 }]);
  for (const result of results) {
    assert.equal(result.ok, true);
    assert.equal(result.stage_reached, 'personal_info');
    assert.equal(result.safety.forwarded_bootstrap_requests, 1);
    assert.ok(Object.entries(result.safety).every(([key, value]) => !key.startsWith('blocked_') || value === 0));
    assert.match(result.screenshot, new RegExp(`widget-personal-info-${result.viewport}\\.png$`));
    assert.equal(readFileSync(result.screenshot).subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  }
  assert.deepEqual(writes, []);
});

test('bootstrap opt-in requires the exact request and reserves one concurrent attempt', async () => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const start = bootstraps.length;
  try {
    const safety = await installReadOnlyGuard(context, origin, { allowWidgetBootstrap: true });
    const page = await context.newPage(); await page.goto(origin);
    await page.evaluate(async () => {
      const send = async (path, body, method = 'POST', type = 'application/json') => {
        try { await fetch(path, { method, headers: { 'content-type': type }, body }); } catch {}
      };
      await send('/api/widget-token', '{"accountId":2}');
      await send('/api/widget-token', '{"accountId":"1"}');
      await send('/api/widget-token', '{"accountId":1,"extra":true}');
      await send('/api/widget-token', 'null');
      await send('/api/widget-token', '[{"accountId":1}]');
      await send('/api/widget-token', '{');
      await send('/api/widget-token?extra=1', '{"accountId":1}');
      await send('/api/widget-token/extra', '{"accountId":1}');
      await send('/api/widget-token', '{"accountId":1}', 'PUT');
      await send('/api/widget-token', '{"accountId":1}', 'POST', 'text/plain');
    });
    assert.equal(safety.blocked_write_requests, 10);
    assert.equal(safety.forwarded_bootstrap_requests, 0);
    assert.equal(bootstraps.length, start);
    await page.evaluate(async () => {
      await Promise.all([0, 1].map(async () => {
        try { await fetch('/api/widget-token', { method: 'POST',
          headers: { 'content-type': 'application/json' }, body: '{"accountId":1}' }); } catch {}
      }));
    });
    assert.equal(safety.forwarded_bootstrap_requests, 1);
    assert.equal(safety.blocked_write_requests, 11);
    assert.deepEqual(bootstraps.slice(start), [{ accountId: 1 }]);
    assert.deepEqual(writes, []);
  } finally { await context.close(); }
});

test('bootstrap opt-in does not allow a different origin', async () => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const start = bootstraps.length;
  try {
    const safety = await installReadOnlyGuard(context, 'https://example.invalid', { allowWidgetBootstrap: true });
    const page = await context.newPage(); await page.goto(origin);
    await page.evaluate(async () => {
      try { await fetch('/api/widget-token', { method: 'POST',
        headers: { 'content-type': 'application/json' }, body: '{"accountId":1}' }); } catch {}
    });
    assert.equal(safety.forwarded_bootstrap_requests, 0);
    assert.equal(safety.blocked_write_requests, 1);
    assert.equal(bootstraps.length, start);
    assert.deepEqual(writes, []);
  } finally { await context.close(); }
});

test('bootstrap redirects and subsequent retries never reach the mutation endpoint', async () => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const start = bootstraps.length;
  try {
    const safety = await installReadOnlyGuard(context, origin, { allowWidgetBootstrap: true });
    const page = await context.newPage(); await page.goto(origin);
    redirectNextBootstrap = true;
    await page.evaluate(async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try { await fetch('/api/widget-token', { method: 'POST',
          headers: { 'content-type': 'application/json' }, body: '{"accountId":1}' }); } catch {}
      }
    });
    assert.equal(safety.forwarded_bootstrap_requests, 1);
    assert.equal(safety.blocked_bootstrap_requests, 2);
    assert.equal(safety.blocked_write_requests, 2);
    assert.deepEqual(bootstraps.slice(start), [{ accountId: 1 }]);
    assert.deepEqual(writes, []);
  } finally { redirectNextBootstrap = false; await context.close(); }
});

test('network and DOM guards stop OTP, lead, booking and direct form submission', async () => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    const safety = await installReadOnlyGuard(context, origin, { allowWidgetBootstrap: true });
    const page = await context.newPage(); await page.goto(origin);
    await page.evaluate(async () => {
      const form = document.createElement('form'); form.action='/api/bookings'; form.method='POST';
      document.body.append(form); form.submit(); form.requestSubmit();
      const button = document.createElement('button'); button.textContent='Send OTP';
      button.onclick=()=>fetch('/api/auth/otp/request',{method:'POST'});
      document.body.append(button); button.click();
      await Promise.all([
        fetch('/api/auth/otp/request',{method:'POST'}), fetch('/api/auth/otp/request'),
        fetch('/api/bookings',{method:'POST'}), fetch('/api/lead-label',{method:'POST'}),
        fetch('/unknown-mutation',{method:'POST'}),
      ].map(request=>request.catch(()=>{})));
    });
    assert.equal(safety.blocked_otp_requests, 2);
    assert.equal(safety.blocked_sensitive_requests, 4);
    assert.equal(safety.blocked_write_requests, 1);
    assert.equal(safety.blocked_submissions, 2);
    assert.equal(safety.blocked_sensitive_clicks, 1);
    assert.deepEqual(writes, []);
  } finally { await context.close(); }
});

test('browser launch failure still logs both inconclusive viewport payloads', async () => {
  const { results } = await runProbe({ siteUrl: origin, dashboardUrl: '',
    browserType: { launch: async () => { throw new Error('fixture: browser missing'); } } });
  assert.deepEqual(results.map(r=>r.viewport), ['desktop','mobile']);
  assert.ok(results.every(r=>!r.ok && !r.conclusive && r.siteOk === null && r.screenshot === null));
});

test('date policy crosses weekends, month/year boundaries, and Dubai midnight', () => {
  assert.equal(nextWeekday(new Date('2026-09-12T10:00:00Z')).toISOString().slice(0,10), '2026-09-14');
  assert.equal(nextWeekday(new Date('2026-12-31T10:00:00Z')).toISOString().slice(0,10), '2027-01-01');
  assert.equal(nextWeekday(new Date('2026-09-13T21:00:00Z')).toISOString().slice(0,10), '2026-09-15');
});
