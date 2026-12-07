// Smoke checks for The Crew's API, run over HTTP against a local dev server (npx vite --port 5288).
// Usage: node scripts/crew-smoke.mjs <section…>   (CREW_BASE overrides http://localhost:5288)
// Locally, .dev.vars uses Turnstile's always-pass test secret and ADMIN_DEV_BYPASS, so joins and team calls need no secrets.
// Every run makes new members with random names; they are real rows in the LOCAL database only.

const BASE = process.env.CREW_BASE ?? "http://localhost:5288";
const run = Math.random().toString(36).slice(2, 7);

export function expect(cond, label) {
  if (!cond) {
    console.error(`✗ ${label}`);
    process.exit(1);
  }
  console.log(`✓ ${label}`);
}

async function call(path, { method = "GET", body, cookie, raw = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}/api/crew${path}`, { method, headers, body: body && JSON.stringify(body), redirect: "manual" });
  if (raw) return res;
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

/** joins a new member; returns their cookie, /me, and a caller that sends their cookie */
export async function join(name, opts = {}) {
  const res = await call("/join", {
    method: "POST",
    raw: true,
    body: { displayName: `${name} ${run}`, adult: true, token: "XXXX.DUMMY.TOKEN.XXXX", player: true, maker: false, ...opts },
  });
  if (res.status !== 201) throw new Error(`join ${name}: ${res.status} ${await res.text()}`);
  const cookie = res.headers.get("set-cookie").split(";")[0];
  const me = await call("/me", { cookie });
  return { cookie, member: me.data.member, as: (path, o = {}) => call(path, { ...o, cookie }) };
}

export const team = (path, opts) => call(`/team${path}`, opts);
export const pub = (path, opts) => call(path, opts);
export const tag = run;

const sections = {
  async "demo-writes"() {
    const realOpen = (await team("/waves")).data.waves.filter((w) => w.status === "open").map((w) => w.id);
    const title = `Demo wave ${run}`;
    const made = await team("/waves?demo=1", { method: "POST", body: { title, build: "Yard 0.2", ask: "Try it", playUrl: "/yard/" } });
    expect(made.status === 201, "team can start a demo wave");
    expect((await team("/waves?demo=1")).data.waves.some((w) => w.title === title), "demo wave is in the demo list");
    const real = (await team("/waves")).data.waves;
    expect(!real.some((w) => w.title === title), "demo wave is not in the real list");
    expect(realOpen.every((id) => real.find((w) => w.id === id)?.status === "open"), "real open waves stay open");

    const author = await join("Author");
    await author.as("/deck", { method: "POST", body: { body: `hello ${run}` } });
    const post = (await pub("/deck")).data.posts.find((p) => p.body === `hello ${run}`);
    const reporter = await join("Reporter");
    await reporter.as("/report", { method: "POST", body: { targetType: "post", targetId: post.id, reason: "spam" } });
    const report = (await team("/reports")).data.reports.find((r) => r.target_id === post.id);
    expect(!!report, "a real report is in the real queue");
    const wrong = await team(`/reports/${report.id}?demo=1`, { method: "POST", body: { action: "kept" } });
    expect(wrong.status === 404, "deciding a real report in demo mode is refused");
    const right = await team(`/reports/${report.id}`, { method: "POST", body: { action: "kept" } });
    expect(right.status === 200, "deciding it in real mode works");
  },
};

export const register = (name, fn) => (sections[name] = fn);

const wanted = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const name of wanted.length ? wanted : Object.keys(sections)) {
    if (!sections[name]) {
      console.error(`no section "${name}"`);
      process.exit(2);
    }
    console.log(`— ${name}`);
    await sections[name]();
  }
}
