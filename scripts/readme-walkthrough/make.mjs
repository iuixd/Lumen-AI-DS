// Makes the animated walkthrough at the top of the README.
//
//   node scripts/readme-walkthrough/make.mjs <app folder>
//
// <app folder> is a test app made with the six README steps. The script needs
// ffmpeg, and Playwright's Chromium from packages/storybook. While it runs, it
// adds files to the app and replaces src/App.tsx; it restores the app at the end.
//
// The prompt and the Lumen versions come from the README, and the setup files
// come from the app, so they match what readers see. dashboard.tsx is what
// Claude made with that prompt. If the prompt changes, run it again and replace dashboard.tsx. If the
// install commands change, update them below.
import { createRequire } from "node:module";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const here = import.meta.dirname,
  repo = path.resolve(here, "../.."),
  images = repo + "/docs/images";
if (!process.argv[2]) {
  console.error("Usage: node scripts/readme-walkthrough/make.mjs <app folder>");
  process.exit(1);
}
const app = path.resolve(process.argv[2]);
const readme = fs.readFileSync(repo + "/README.md", "utf8").replace(/\r\n/g, "\n");
const prompt = readme.split("### Try it with Claude")[1].match(/```text\n([\s\S]*?)\n```/)[1];
const version = (name) => {
  const found = readme.match(new RegExp(`lumen-${name}-([\\d.]+)\\.tgz`));
  if (!found) throw new Error(`No lumen-${name} install link in README.md`);
  return found[1];
};
const tokens = version("tokens"),
  ui = version("ui");
const original = fs.readFileSync(app + "/src/App.tsx", "utf8");
const { chromium } = createRequire(repo + "/packages/storybook/package.json")("playwright");
const shots = app + "/public/shots",
  added = [app + "/stage.html", app + "/stage.css", app + "/public/stage.js", shots];
for (const f of added)
  if (fs.existsSync(f)) {
    console.error(f + " already exists. Remove it first.");
    process.exit(1);
  }
const fr = fs.mkdtempSync(path.join(os.tmpdir(), "lumen-walkthrough-"));
fs.mkdirSync(shots, { recursive: true });
for (const f of ["stage.html", "stage.css", "stage.js"])
  fs.copyFileSync(here + "/" + f, app + "/" + (f === "stage.js" ? "public/" : "") + f);
const serve = (d, p) =>
  spawn(process.execPath, [d + "/node_modules/vite/bin/vite.js", "--port", p, "--strictPort"], {
    cwd: d,
    stdio: "ignore"
  });
let server = serve(app, "5362");
const b = await chromium.launch();
const open = async (p, u) => {
  for (let i = 0; ; i++) {
    try {
      return await p.goto(u);
    } catch (e) {
      if (i > 60) throw e;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
};
try {
  const K = 1136 / 1280;
  const p = await b.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 2 });
  const snap = async (n) => {
    await p.screenshot({ path: `${shots}/${n}.png` });
    return n + ".png";
  };
  const at = async (l) => {
    const r = await l.boundingBox();
    return { x: (r.x + r.width - 8) * K, y: (r.y + r.height - 6) * K };
  };
  await open(p, "http://localhost:5362");
  await p.evaluate(() => delete document.documentElement.dataset.theme);
  await p.getByRole("button").first().waitFor();
  await p.waitForTimeout(500);
  const first = await snap("first");
  // Restart the app after the swap, so Tailwind generates the dashboard classes
  // before the first screenshot.
  server.kill();
  await new Promise((r) => server.once("exit", r));
  fs.copyFileSync(here + "/dashboard.tsx", app + "/src/App.tsx");
  server = serve(app, "5362");
  await open(p, "http://localhost:5362");
  await p.evaluate(() => delete document.documentElement.dataset.theme);
  await p.getByRole("button", { name: /draft/i }).first().waitFor();
  await p.waitForTimeout(1000);
  const assistant = await p.getByPlaceholder(/ask/i).last().boundingBox();
  if (assistant.x < 640) throw new Error("The assistant panel is not beside the dashboard.");
  const W = [];
  const web = (img, cap, ms, pt, click, note) =>
    W.push({
      kind: "web",
      step: 3,
      cap,
      img,
      ms,
      ...(pt || {}),
      click,
      note: note ?? "AI replies are simulated sample data"
    });
  const scroll = async (sel, off) => {
    await sel.evaluate((n, o) => scrollTo(0, n.getBoundingClientRect().top + scrollY - o), off);
    await p.waitForTimeout(300);
  };
  web(await snap("top"), "An AI summary shows what needs attention", 2600);
  const d = p.getByRole("button", { name: /draft reply for/i }).first();
  await scroll(p.getByText("Recent tickets"), 40);
  let pt = await at(d),
    im = await snap("table");
  web(im, "Every ticket has a Draft reply button", 900, { x: pt.x - 160, y: pt.y + 170 });
  web(im, "Every ticket has a Draft reply button", 700, pt);
  web(im, "Every ticket has a Draft reply button", 350, pt, true);
  await d.click();
  const ap = p.getByRole("button", { name: /approve/i }).first();
  await ap.waitFor({ timeout: 8000 });
  await p.waitForTimeout(1500);
  await scroll(p.getByText(/^Reply draft/).first(), 40);
  pt = await at(ap);
  im = await snap("draft");
  web(im, "AI writes a draft, and a person edits and approves it", 2000, {
    x: pt.x + 150,
    y: pt.y - 150
  });
  web(im, "AI writes a draft, and a person edits and approves it", 350, pt, true);
  await ap.click();
  await p.waitForTimeout(700);
  await p.mouse.move(5, 5);
  await scroll(p.getByText(/draft approved, not sent/i).first(), 330);
  web(await snap("approved"), "Approving does not send it", 2000);
  await p.evaluate(() => scrollTo(0, 0));
  const q = p.getByPlaceholder(/ask/i).last(),
    Q = "Which tickets are urgent?";
  for (const n of [8, 17, Q.length]) {
    await q.fill(Q.slice(0, n));
    await p.waitForTimeout(200);
    web(await snap("ask" + n), "Ask the assistant about the tickets", n === Q.length ? 600 : 250);
  }
  await q.press("Enter");
  await p.waitForTimeout(3500);
  await q.evaluate((n) => n.blur());
  web(await snap("answer"), "Built by Claude with Lumen components, from one prompt", 5000);
  // Scenes 1 to 3
  const F = [];
  const P = '<span class="p">$</span> ',
    D = (t) => `<span class="d">${t}</span>`,
    OK = (t) => `<span class="p">${t}</span>`;
  const type = (base, pre, text, n, o) => {
    for (let i = 1; i <= n; i++)
      F.push({
        ...o,
        lines: [...pre, P + text.slice(0, Math.ceil((text.length * i) / n))],
        cursor: true,
        ms: i === n ? 350 : 110,
        ...base
      });
  };
  const t1 = {
    kind: "term",
    step: 0,
    cap: "Create a React app",
    title: "Terminal",
    note: "Sped up"
  };
  const c1 = "corepack pnpm create vite@6 my-app --template react-ts";
  type(t1, [], c1, 7);
  const l1 = [P + c1, "", D("Scaffolding project in my-app..."), OK("Done."), ""];
  F.push({ ...t1, lines: l1, cursor: true, ms: 700 });
  F.push({ ...t1, lines: [...l1, P + "cd my-app"], cursor: true, ms: 900 });
  const t2 = {
    kind: "term",
    step: 1,
    cap: "Install Tailwind CSS and Lumen",
    title: "Terminal — my-app",
    note: "Sped up. Copy the full links from step 2 below"
  };
  const c2 = "corepack pnpm add -D --allow-build=esbuild tailwindcss@3.4 postcss autoprefixer",
    c3 = `corepack pnpm add https://github.com/…/lumen-tokens-${tokens}.tgz https://github.com/…/lumen-ui-${ui}.tgz`;
  type(t2, [], c2, 5);
  const l2 = [P + c2, OK("+ tailwindcss 3.4.19  + postcss  + autoprefixer"), ""];
  type(t2, l2, c3, 5);
  F.push({
    ...t2,
    lines: [...l2, P + c3, OK(`+ @lumen/tokens ${tokens}`), OK(`+ @lumen/ui ${ui}`), "", D("Done")],
    cursor: true,
    ms: 1500
  });
  const rd = (f) => fs.readFileSync(app + "/" + f, "utf8").trim();
  const tree = (...n) =>
    [
      "index.html",
      "package.json",
      "postcss.config.cjs",
      "tailwind.config.cjs",
      "src/",
      "  App.tsx",
      "  index.css"
    ]
      .filter((x) => !x.includes("config") || n.includes(x))
      .map((x) => (x === n.at(-1) ? `<span class="n">${x}</span>` : x))
      .join("\n");
  const f2 = { kind: "files", step: 1 };
  F.push({
    ...f2,
    cap: "Add two config files",
    file: "postcss.config.cjs",
    code: rd("postcss.config.cjs"),
    tree: tree("postcss.config.cjs"),
    ms: 1100
  });
  F.push({
    ...f2,
    cap: "Add two config files",
    file: "tailwind.config.cjs",
    code: rd("tailwind.config.cjs"),
    tree: tree("postcss.config.cjs", "tailwind.config.cjs"),
    ms: 1500
  });
  F.push({
    ...f2,
    cap: "Add Lumen's styles",
    file: "src/index.css",
    code: rd("src/index.css"),
    tree: tree("postcss.config.cjs", "tailwind.config.cjs", "  index.css"),
    ms: 1500
  });
  F.push({ kind: "web", step: 1, cap: "Your first Lumen screen", img: first, ms: 1700 });
  const old = original.trim(),
    neu = fs
      .readFileSync(here + "/dashboard.tsx", "utf8")
      .replace(/\r\n/g, "\n")
      .split("\n"),
    j = neu.findIndex((x) => x.includes("<main className"));
  const c = { kind: "claude", step: 2, note: "Sped up. This run took about 3 minutes" },
    pr = prompt.replace(/</g, "&lt;");
  F.push({
    ...c,
    cap: "Open Claude Code in your app",
    lines: ['<span class="a">&gt;</span> '],
    cursor: true,
    code: old,
    ms: 700
  });
  F.push({
    ...c,
    cap: "Paste the prompt",
    lines: ['<span class="a">&gt;</span> ' + pr],
    cursor: true,
    code: old,
    ms: 3400
  });
  const log = [
    "● Reads Lumen's rules in llms.txt",
    "● Looks up component props",
    "● Replaces src/App.tsx",
    "● Runs corepack pnpm build"
  ];
  const head =
    '<span class="a">&gt;</span> ' + D(pr.split("\n").slice(0, 2).join("\n") + "\n…") + "\n";
  F.push({
    ...c,
    cap: "Claude reads Lumen's rules first",
    lines: [head, ...log.slice(0, 2)],
    code: old,
    ms: 1300
  });
  for (let i = 0; i < 6; i++)
    F.push({
      ...c,
      cap: "Claude replaces src/App.tsx",
      lines: [head, ...log.slice(0, 3)],
      code: neu.slice(j - 1 + i * 13, j + 27 + i * 13).join("\n"),
      ms: 260
    });
  F.push({
    ...c,
    cap: "Claude checks that the app builds",
    lines: [head, ...log, "", OK("✓ Build passed")],
    code: neu.slice(j + 77, j + 105).join("\n"),
    ms: 1500
  });
  F.push(...W);
  const s = await b.newPage({ viewport: { width: 1200, height: 750 } });
  await open(s, "http://localhost:5362/stage.html");
  await s.waitForFunction(() => window.show);
  let list = "";
  for (let i = 0; i < F.length; i++) {
    const { ms, ...f } = F[i];
    await s.evaluate((f) => window.show(f), f);
    const n = String(i).padStart(3, "0") + ".png";
    await s.screenshot({ path: `${fr}/${n}` });
    list += `file '${n}'\nduration ${ms / 1000}\n`;
  }
  list += `file '${String(F.length - 1).padStart(3, "0")}.png'\n`;
  fs.writeFileSync(fr + "/list.txt", list);
  console.log("frames", F.length, "seconds", F.reduce((a, f) => a + f.ms, 0) / 1000);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      "list.txt",
      "-fps_mode",
      "vfr",
      "-vf",
      "split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
      "-loop",
      "0",
      images + "/lumen-walkthrough.gif"
    ],
    { cwd: fr }
  );
  fs.copyFileSync(
    `${fr}/${String(F.length - 1).padStart(3, "0")}.png`,
    images + "/lumen-walkthrough-still.png"
  );
  console.log("MB", (fs.statSync(images + "/lumen-walkthrough.gif").size / 1e6).toFixed(2));
} finally {
  await b.close();
  server.kill();
  fs.writeFileSync(app + "/src/App.tsx", original);
  for (const f of [...added, fr]) fs.rmSync(f, { recursive: true, force: true });
}
