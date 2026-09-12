/**
 * Full booking-funnel probe, in independent desktop and iPhone 14 contexts.
 *
 * Runbook: install Playwright ad-hoc (npm install --no-save --package-lock=false
 * playwright@1.56.1; npx playwright install chromium), then run:
 *   node scripts/widget-check.mjs
 * SITE_URL defaults to https://www.dentalnation.com/en/. Set DASHBOARD_URL and
 * WIDGET_HEALTH_SECRET to post; omit DASHBOARD_URL to log the exact two payloads.
 * No other service credential is used. Run local regression coverage with:
 *   node --test scripts/widget-check.test.mjs
 *
 * Stages describe verified progress:
 *   load           site navigation (also the initial stage if navigation fails)
 *   widget_visible visible, reachable Select Condition field
 *   condition      Aesthetic & Cosmetic Concerns selection registered
 *   treatment      I don't know / Other selection registered
 *   visit_type     Normal selection registered
 *   date           next weekday in Asia/Dubai selected and read back
 *   time           first offered time selected and read back with its list closed
 *   doctors        doctor cards and their Select buttons visible after Continue
 *   personal_info  heading, empty name/phone inputs and Send OTP button visible
 * On failure, stage_reached stays at the last verified stage; stage_attempted
 * identifies the failing step. One future date and its first time/doctor are
 * sampled per viewport. This does not measure all availability or conversion.
 *
 * HARD STOP: never fill personal information, submit a form, click Send OTP or
 * proceed past personal_info. Network and DOM guards enforce this boundary.
 * Analytics are blocked to keep synthetic visits out of the conversion funnel.
 * By default the only allowed POST is the vendor's read-only slot lookup.
 * Programmatic callers may explicitly set allowWidgetBootstrap: true for one
 * same-origin POST /api/widget-token with exactly {accountId:1} per viewport.
 * This option defaults off, has no environment toggle, and never permits a
 * redirect, another account, extra fields, or a repeated bootstrap request.
 * The CLI retains its existing boundary; no live bootstrap is enabled here.
 * A guard intervention makes the result inconclusive, not a clinic outage.
 * Known live-verification blocker: the site's POST /api/widget-token bootstrap
 * is blocked too. Its server-side effects and credential scope are unverified;
 * the probe reports this explicitly instead of claiming the widget is down.
 *
 * RESULT is the exact ingestion payload; stage stores <viewport>:<stage_reached>
 * in the existing column, and durationMs preserves the existing API contract.
 * Failed viewports save widget-failure-<viewport>.png in the working directory;
 * successful stops save widget-personal-info-<viewport>.png.
 * Widget failures are data points (exit 0); a dashboard reporting failure exits
 * 1 after attempting BOTH rows. No OTP, payment or booking completion is tested.
 */
import { chromium, devices } from 'playwright';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STOP_FILE = fileURLToPath(new URL('../.agent-bus/state/STOP', import.meta.url));
const SLOT = /^\d{1,2}:\d{2}(?:\s*[ap]m)?$/i;
const NO_SLOTS = /no\s*(?:slots?|times?|timings?)\s*available/i;
const TRACKING_HOST = /(^|\.)(google-analytics\.com|googletagmanager\.com|doubleclick\.net|facebook\.com|facebook\.net|clarity\.ms|tiktok\.com|hotjar\.com)$/i;
const SENSITIVE_PATH = /(?:^|\/)(?:auth|otp|appointments?|bookings?|clients?|leads?|lead-label|log-cancellation|payments?|checkout)(?:\/|$)|(?:send|request|verify)[_-]?otp/i;
const normal = (text) => text.replace(/\s+/g, ' ').trim();
const exact = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
const textOf = async (locator) => normal(await locator.innerText());

export function checkHalt() {
  if (existsSync(STOP_FILE)) throw new Error('Halt flag is present; stopping.');
}

class ProbeFailure extends Error {
  constructor(message, conclusive = false) {
    super(message);
    this.conclusive = conclusive;
  }
}

async function until(page, predicate, timeout, message, conclusive = false) {
  const end = Date.now() + timeout;
  do {
    checkHalt();
    if (await predicate()) return;
    await page.waitForTimeout(150);
  } while (Date.now() < end);
  throw new ProbeFailure(message, conclusive);
}

/** Browser-side traffic is deny-by-default for mutations, including beacons. */
export async function installReadOnlyGuard(context, siteUrl, { allowWidgetBootstrap = false } = {}) {
  const safety = { blocked_otp_requests: 0, blocked_sensitive_requests: 0,
    blocked_write_requests: 0, blocked_bootstrap_requests: 0,
    blocked_tracking_requests: 0, blocked_submissions: 0,
    blocked_sensitive_clicks: 0, forwarded_bootstrap_requests: 0 };
  const siteOrigin = new URL(siteUrl).origin;
  await context.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (TRACKING_HOST.test(url.hostname) || /\/(?:g\/)?collect$/.test(url.pathname)) {
      safety.blocked_tracking_requests++;
      return route.abort('blockedbyclient');
    }
    if (SENSITIVE_PATH.test(url.pathname)) {
      if (/otp/i.test(url.pathname)) safety.blocked_otp_requests++;
      safety.blocked_sensitive_requests++;
      return route.abort('blockedbyclient');
    }
    // The public widget uses POST for this availability READ. No general POST
    // exemption, redirects, OTP/session credentials, or arbitrary API allowlist.
    const availabilityRead = req.method() === 'POST'
      && ['https://appointment.zavis.ai', siteOrigin].includes(url.origin)
      && url.pathname === '/api/professionals/available-slots';
    let bootstrapExchange = false;
    if (allowWidgetBootstrap === true && safety.forwarded_bootstrap_requests === 0
      && req.method() === 'POST' && url.origin === siteOrigin
      && url.pathname === '/api/widget-token' && !url.search && !url.username && !url.password
      && /^application\/json(?:\s*;|$)/i.test(req.headers()['content-type'] || '')) {
      try {
        const body = JSON.parse(req.postData() || '');
        bootstrapExchange = body !== null && !Array.isArray(body)
          && typeof body === 'object' && Object.keys(body).length === 1 && body.accountId === 1;
      } catch { /* Malformed bootstrap bodies retain the default write block. */ }
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method()) && !availabilityRead && !bootstrapExchange) {
      safety.blocked_write_requests++;
      if (url.origin === siteOrigin && url.pathname === '/api/widget-token') {
        safety.blocked_bootstrap_requests++;
      }
      return route.abort('blockedbyclient');
    }
    // fetch with zero redirects ensures a read endpoint cannot redirect a POST
    // to an unguarded mutation endpoint (Playwright routes only the first URL).
    if (availabilityRead || bootstrapExchange) {
      // Reserve the single attempt before any await so concurrent requests
      // cannot consume the exception twice, even if the first request fails.
      if (bootstrapExchange) {
        if (existsSync(STOP_FILE)) return route.abort('blockedbyclient');
        safety.forwarded_bootstrap_requests++;
      }
      try {
        const response = await route.fetch({ maxRedirects: 0, timeout: 20000 });
        if (response.status() >= 300 && response.status() < 400) {
          safety.blocked_write_requests++;
          if (bootstrapExchange) safety.blocked_bootstrap_requests++;
          return route.abort('blockedbyclient');
        }
        return route.fulfill({ response });
      } catch {
        return route.abort('failed');
      }
    }
    return route.continue();
  });
  await context.routeWebSocket('**/*', (socket) => socket.close());
  await context.exposeBinding('__widgetProbeBlocked', (_source, kind) => { safety[kind]++; });
  await context.addInitScript(() => {
    const blocked = (kind) => { void window.__widgetProbeBlocked(kind); };
    document.addEventListener('submit', (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      blocked('blocked_submissions');
    }, true);
    for (const name of ['submit', 'requestSubmit']) {
      HTMLFormElement.prototype[name] = function () { blocked('blocked_submissions'); };
    }
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element
        ? event.target.closest('button, [role="button"], input[type="submit"], a') : null;
      if (target && /send\s*otp|verify|confirm\s*booking|pay\s*(?:now|at)|proceed\s*to\s*payment/i.test(target.textContent || target.value || '')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        blocked('blocked_sensitive_clicks');
      }
    }, true);
  });
  return safety;
}

function field(frame, name) {
  const label = frame.locator('label:visible').filter({ hasText: exact(name) }).first();
  const control = label.locator('xpath=..');
  return { label, control, value: label.locator('xpath=following-sibling::div[1]'),
    menu: control.locator('xpath=following-sibling::*') };
}

async function choose(page, frame, name, option, timeout) {
  const f = field(frame, name);
  await f.label.waitFor({ state: 'visible', timeout });
  await f.control.scrollIntoViewIfNeeded();
  const choices = f.menu.getByText(option, { exact: true }).filter({ visible: true });
  // Treatment selection can auto-open Visit Type. Do not toggle that list shut.
  if (!(await choices.first().isVisible())) await f.control.click({ timeout });
  await until(page, () => choices.first().isVisible(), timeout,
    `${name}: expected option was not visible; selector or widget needs inspection.`);
  const chosen = await textOf(choices.first());
  const count = await choices.count();
  await choices.first().click({ timeout });
  await until(page, async () => (await textOf(f.value)) === chosen
    && !(await choices.first().isVisible()), timeout,
  `${name}: option "${chosen}" was clicked but its selection did not register.`, true);
  return { chosen, count };
}

export function nextWeekday(now = new Date()) {
  const date = new Date(`${now.toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' })}T12:00:00Z`);
  do { date.setUTCDate(date.getUTCDate() + 1); }
  while ([0, 6].includes(date.getUTCDay()));
  return date;
}

async function chooseDate(page, frame, date, timeout) {
  const f = field(frame, 'Select a Date');
  await f.control.click({ timeout });
  const month = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const caption = f.menu.getByText(month, { exact: true });
  // Tomorrow/next weekday can cross a month/year boundary; never guess a
  // duplicate day number from a different month's trailing calendar cells.
  if (!(await caption.isVisible())) {
    await f.menu.getByRole('button', { name: '›', exact: true }).click({ timeout });
  }
  await caption.waitFor({ state: 'visible', timeout });
  const day = f.menu.getByRole('button', { name: String(date.getUTCDate()), exact: true })
    .filter({ visible: true }).and(f.menu.locator('button:not([disabled])'));
  if (await day.count() !== 1) throw new ProbeFailure('Calendar day is absent or ambiguous.');
  await day.click({ timeout });
  const expected = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  await until(page, async () => await textOf(f.value) === expected, timeout,
    `Date selection did not register as ${expected}.`, true);
  return expected;
}

function messageOf(error) {
  // Browser errors can include request URLs. Do not emit query strings, auth
  // headers, response bodies, or page console messages into the health table.
  return String(error.message || error).split('\n')[0]
    .replace(/https?:\/\/[^\s)]+/g, (raw) => {
      try { const url = new URL(raw); return `${url.origin}${url.pathname}`; }
      catch { return '[URL omitted]'; }
    }).slice(0, 330);
}

export async function probeViewport(browser, viewport, {
  siteUrl, artifactDir = process.cwd(), timeout = 20000, now = new Date(),
  allowWidgetBootstrap = false,
} = {}) {
  checkHalt();
  const started = Date.now();
  const result = { viewport, stage_reached: 'load', stage_attempted: 'load', ok: false,
    conclusive: false, detail: 'Probe did not complete.', slotsFound: null,
    siteOk: null, siteStatus: null, siteMs: null, stages: [], screenshot: null };
  let context, page, safety;
  const reached = (stage) => {
    result.stage_reached = stage;
    result.stages.push({ stage, elapsed_ms: Date.now() - started });
    console.log('STAGE', JSON.stringify({ viewport, stage_reached: stage, elapsed_ms: Date.now() - started }));
  };
  try {
    context = await browser.newContext({
      ...(viewport === 'mobile' ? devices['iPhone 14'] : { viewport: { width: 1440, height: 1000 } }),
      timezoneId: 'Asia/Dubai', locale: 'en-US', serviceWorkers: 'block',
    });
    safety = await installReadOnlyGuard(context, siteUrl, { allowWidgetBootstrap });
    page = await context.newPage();
    page.setDefaultTimeout(timeout);
    const navStarted = Date.now();
    try {
      const response = await page.goto(siteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
      result.siteStatus = response?.status() ?? null;
      result.siteOk = Boolean(response && response.status() < 400);
    } catch (error) {
      result.siteOk = false;
      throw error;
    } finally { result.siteMs = Date.now() - navStarted; }
    if (!result.siteOk) throw new ProbeFailure(`Site returned HTTP ${result.siteStatus}.`);
    reached('load');

    result.stage_attempted = 'widget_visible';
    let frame;
    await until(page, async () => {
      if (safety.blocked_bootstrap_requests) {
        throw new ProbeFailure('POST /api/widget-token was blocked: the page needs an unverified credential bootstrap before rendering the widget.');
      }
      for (const candidate of page.frames()) {
        if (await field(candidate, 'Select Condition').label.isVisible()) {
          frame = candidate;
          await field(frame, 'Select Condition').control.scrollIntoViewIfNeeded();
          return true;
        }
      }
      await page.mouse.wheel(0, 600);
      return false;
    }, timeout, 'Select Condition was not visible in any frame; widget/selector needs inspection.');
    reached('widget_visible');

    const selections = result.selections = {};
    for (const [stage, name, option] of [
      ['condition', 'Select Condition', /^Aesthetic\s*&\s*Cosmetic Concerns$/i],
      ['treatment', 'Select Treatment', /^I don['’]?t know\s*\/\s*Other$/i],
      ['visit_type', 'Visit Type', /^Normal$/i],
    ]) {
      checkHalt();
      result.stage_attempted = stage;
      selections[stage] = (await choose(page, frame, name, option, timeout)).chosen;
      reached(stage);
    }
    result.stage_attempted = 'date';
    selections.date = await chooseDate(page, frame, nextWeekday(now), timeout);
    reached('date');

    result.stage_attempted = 'time';
    const timeField = field(frame, 'Select Time');
    await until(page, async () => !/loading/i.test(await textOf(timeField.value)), timeout,
      'Time availability did not finish loading.');
    if (NO_SLOTS.test(await textOf(timeField.value))) {
      result.slotsFound = 0;
      throw new ProbeFailure(`Widget reported no slots available for ${selections.date}.`, true);
    }
    const time = await choose(page, frame, 'Select Time', SLOT, timeout);
    result.slotsFound = time.count;
    selections.time = time.chosen;
    reached('time');

    result.stage_attempted = 'doctors';
    const next = frame.getByRole('button', { name: /^Continue(?: Booking)?$/i }).filter({ visible: true });
    if (await next.count() !== 1) throw new ProbeFailure('Continue control is missing or ambiguous.');
    await next.click({ timeout });
    const heading = frame.getByRole('heading', { name: /^(?:Select Doctor|Available Doctors)$/i });
    const doctors = heading.locator('xpath=ancestor::*[.//h4 and .//button[normalize-space()="Select"]][1]');
    const select = doctors.getByRole('button', { name: 'Select', exact: true }).filter({ visible: true });
    await until(page, async () => {
      const empty = frame.getByText(/No doctors available on the selected date/i).first();
      const validation = frame.getByText(/Please select all fields|No doctors with configured treatment fees/i).first();
      if (await empty.isVisible() || await validation.isVisible()) {
        throw new ProbeFailure('Continue displayed a validation/no-doctors error after all selections registered.', true);
      }
      return await heading.isVisible() && await select.first().isVisible();
    }, timeout, 'Continue did not reveal selectable doctor cards.');
    result.doctorsFound = await select.count();
    await select.first().scrollIntoViewIfNeeded();
    reached('doctors');

    result.stage_attempted = 'personal_info';
    await select.first().click({ timeout });
    const personal = frame.getByRole('heading', { name: 'Personal Information', exact: true });
    await personal.waitFor({ state: 'visible', timeout });
    const name = frame.locator('label:visible').filter({ hasText: /^Full Name\s*\*?$/i })
      .locator('xpath=..').locator('input[type="text"]');
    const phone = frame.locator('label:visible').filter({ hasText: /^Phone Number\s*\*?$/i })
      .locator('xpath=..').locator('input[type="tel"]');
    const otp = frame.getByRole('button', { name: 'Send OTP', exact: true });
    for (const control of [name, phone, otp]) {
      await control.waitFor({ state: 'visible', timeout });
      await control.scrollIntoViewIfNeeded();
    }
    if (await name.inputValue() || await phone.inputValue()) {
      throw new ProbeFailure('Personal information was unexpectedly prefilled; stopped without interaction.');
    }
    result.horizontal_overflow_px = await frame.evaluate(() =>
      Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    result.selections = selections;
    reached('personal_info');
    result.ok = true;
    result.conclusive = true;
    result.detail = `Reached personal_info; ${selections.date}, ${selections.time}; ${result.doctorsFound} doctors. Name/phone empty; Send OTP visible. Stopped before OTP.`;
  } catch (error) {
    result.conclusive = error instanceof ProbeFailure && error.conclusive;
    result.detail = `Failed at ${result.stage_attempted}; reached ${result.stage_reached}: ${messageOf(error)}`;
  } finally {
    if (safety) {
      result.safety = safety;
      if (Object.entries(safety).some(([key, count]) => key.startsWith('blocked_')
        && key !== 'blocked_tracking_requests' && count > 0)) {
        result.ok = false;
        result.conclusive = false;
        result.detail = `Safety guard intervened; reached ${result.stage_reached}. ${result.detail}`;
      }
    }
    if (page && !existsSync(STOP_FILE)) {
      try {
        checkHalt();
        const prefix = result.ok ? 'widget-personal-info' : 'widget-failure';
        const path = resolve(artifactDir, `${prefix}-${viewport}.png`);
        await page.screenshot({ path, fullPage: result.stage_reached === 'load', timeout: 10000 });
        result.screenshot = path;
      } catch (error) { result.screenshot_error = messageOf(error); }
    }
    await context?.close().catch(() => {});
    result.duration_ms = Date.now() - started;
    result.durationMs = result.duration_ms;
    result.stage = `${viewport}:${result.stage_reached}`;
    result.detail = result.detail.slice(0, 500);
  }
  return result;
}

export async function report(result, { dashboardUrl, secret } = {}) {
  console.log('RESULT', JSON.stringify(result));
  if (!dashboardUrl || !secret) {
    console.log(`REPORT ${result.viewport}: log only; DASHBOARD_URL / WIDGET_HEALTH_SECRET not set.`);
    return;
  }
  checkHalt();
  const response = await fetch(`${dashboardUrl.replace(/\/$/, '')}/api/widget-health`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
    body: JSON.stringify(result), signal: AbortSignal.timeout(15000), redirect: 'error',
  });
  if (!response.ok) throw new Error(`Dashboard returned HTTP ${response.status} for ${result.viewport}.`);
  console.log(`REPORT ${result.viewport}: recorded.`);
}

export async function runProbe({
  siteUrl = process.env.SITE_URL || 'https://www.dentalnation.com/en/',
  dashboardUrl = process.env.DASHBOARD_URL,
  secret = process.env.WIDGET_HEALTH_SECRET,
  artifactDir = process.cwd(), timeout = 20000, browserType = chromium,
  allowWidgetBootstrap = false,
} = {}) {
  checkHalt();
  const results = [];
  let browser, launchError;
  try {
    browser = await browserType.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  } catch (error) { launchError = messageOf(error); }
  let reportingFailed = false;
  try {
    for (const viewport of ['desktop', 'mobile']) {
      checkHalt();
      const result = browser
        ? await probeViewport(browser, viewport, { siteUrl, artifactDir, timeout, allowWidgetBootstrap })
        : { viewport, stage_reached: 'load', stage_attempted: 'load', stage: `${viewport}:load`,
          ok: false, conclusive: false, detail: `Browser launch failed: ${launchError}`, duration_ms: 0,
          durationMs: 0, siteOk: null, siteStatus: null, siteMs: null, slotsFound: null,
          screenshot: null, screenshot_error: 'No browser page was available.' };
      results.push(result);
      try { await report(result, { dashboardUrl, secret }); }
      catch (error) {
        reportingFailed = true;
        console.error(`REPORT_ERROR ${viewport}: ${messageOf(error)}`);
      }
    }
  } finally { await browser?.close(); }
  return { results, reportingFailed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { reportingFailed } = await runProbe();
  if (reportingFailed) process.exitCode = 1;
}
