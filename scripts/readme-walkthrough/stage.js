const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const steps = ["Create a React app", "Install Lumen", "Try it with Claude", "AI-native dashboard"];
const bar = (t) => `<div class="bar"><i></i><i></i><i></i><span>${t}</span></div>`;
window.show = async (f) => {
  const head = `<div class="steps">${steps.map((x, i) => `<div class="step ${i === f.step ? "on" : i < f.step ? "done" : ""}"><b>${i < f.step ? "✓" : i + 1}</b>${x}</div>`).join("")}</div><div class="cap"><span>${f.cap}</span><small>${f.note || ""}</small></div>`;
  const lines = (l, c) => l.join("\n") + (c ? '<span class="cur"></span>' : "");
  let w;
  if (f.kind === "term")
    w = `<div class="win dark">${bar(f.title)}<div class="term">${lines(f.lines, f.cursor)}</div></div>`;
  if (f.kind === "files")
    w = `<div class="win">${bar("my-app — editor")}<div class="split"><div class="tree">${f.tree}</div><div class="code dark"><h4>${f.file}</h4>${esc(f.code)}</div></div></div>`;
  if (f.kind === "claude")
    w = `<div class="win dark">${bar("Claude Code — my-app")}<div class="split"><div class="half term" style="font-size:16px">${lines(f.lines, f.cursor)}</div><div class="half code" style="font-size:14px;flex:none"><h4>src/App.tsx</h4>${esc(f.code)}</div></div></div>`;
  if (f.kind === "web")
    w = `<div class="win">${bar("http://localhost:5173")}<img class="shot" src="/shots/${f.img}">${f.click ? `<div class="ring" style="left:${f.x}px;top:${f.y + 36}px"></div>` : ""}${f.x != null ? `<svg class="mouse" style="left:${f.x}px;top:${f.y + 36}px" viewBox="0 0 24 24"><path d="M4 3l6 17 3-7 7-3z" fill="var(--color-text-primary)" stroke="var(--color-background-default)" stroke-width="1.5"/></svg>` : ""}</div>`;
  document.getElementById("s").innerHTML = head + w;
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode()));
};
