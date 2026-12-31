const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/* ---------- Moving between slides ---------- */

const slides = $$("#deck > section");
const chapters = [...new Set(slides.map(s => s.dataset.chapter))];
let current = -1;

chapters.forEach(name => {
  const button = el("button", { type: "button", textContent: name });
  button.onclick = () => show(slides.findIndex(s => s.dataset.chapter === name));
  $("#chapters").append(button);
});

function show(n) {
  n = Math.max(0, Math.min(slides.length - 1, n));
  if (n === current) return;
  const first = current === -1;
  current = n;
  slides.forEach((s, i) => s.classList.toggle("current", i === n));
  $$("#chapters button").forEach((b, i) => {
    if (chapters[i] === slides[n].dataset.chapter) {
      b.setAttribute("aria-current", "true");
      b.scrollIntoView({ block: "nearest", inline: "nearest" });
    } else b.removeAttribute("aria-current");
  });
  $("#progress span").style.width = `${((n + 1) / slides.length) * 100}%`;
  $("#count").textContent = `${n + 1} of ${slides.length}`;
  $("#prev").disabled = n === 0;
  $("#next").disabled = n === slides.length - 1;
  $("#deck").scrollTop = 0;
  history.replaceState(null, "", `#${n + 1}`);
  if (!first) {
    const title = $("h1", slides[n]);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

$("#prev").onclick = () => show(current - 1);
$("#next").onclick = () => show(current + 1);
addEventListener("hashchange", () => show(parseInt(location.hash.slice(1)) - 1 || 0));
addEventListener("keydown", e => {
  if (e.target.closest("input, select, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") show(current + 1);
  if (e.key === "ArrowLeft" || e.key === "PageUp") show(current - 1);
});

/* ---------- Talking to tutorial.py ---------- */

const OFFLINE = "Live steps work when the tutorial is running on your computer. Open the RAG Tutorial app, or run: python tutorial.py";

async function api(path, data) {
  let response;
  try {
    response = await fetch(`/api/${path}`, data && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error(OFFLINE);
  }
  const type = response.headers.get("Content-Type") || "";
  if (!response.ok) throw new Error(type.includes("json") ? (await response.json()).error : OFFLINE);
  if (type.includes("text/plain")) return response;
  return response.json();
}

function say(panel, text, kind = "") {
  const box = $(".result", panel);
  box.textContent = text;
  box.className = `result ${kind}`;
}

/* Run one live step: lock the buttons, show progress, show errors. */
async function run(panel, waiting, work) {
  const buttons = $$("button", panel);
  buttons.forEach(b => (b.disabled = true));
  say(panel, waiting);
  try {
    say(panel, (await work()) || "", "ok");
  } catch (error) {
    say(panel, error.message, "bad");
  } finally {
    buttons.forEach(b => (b.disabled = false));
  }
}

function onSubmit(name, waiting, work) {
  $$(`form[data-panel="${name}"]`).forEach(form => {
    form.addEventListener("submit", e => {
      e.preventDefault();
      run(form, waiting, () => work(form));
    });
  });
}

function hits(list) {
  return el("div", { className: "hits" }, ...list.map(h => el("div", { className: "hit" },
    el("span", { className: "meter", textContent: h.score.toFixed(3), title: "Score" }),
    el("b", { textContent: h.title }), ` by ${h.speaker}`,
    el("p", { textContent: h.text.slice(0, 260) + (h.text.length > 260 ? "…" : "") }))));
}

function copyButton(getText) {
  const button = el("button", { type: "button", textContent: "Copy" });
  button.onclick = async () => {
    await navigator.clipboard.writeText(getText());
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = "Copy"), 1500);
  };
  return button;
}

/* ---------- Setup status ---------- */

async function refreshStatus() {
  const list = $("#status-list");
  try {
    const s = await api("status");
    const loaded = s.vectors ? `Data loaded: ${s.vectors.toLocaleString()} chunks in “${s.index}”` : "Sample talks not loaded yet (chapter 5)";
    list.replaceChildren(
      el("li", { className: "done", textContent: "Code and Python packages are ready" }),
      el("li", { className: s.pinecone_key ? "done" : "", textContent: s.pinecone_key ? "Pinecone key saved" : "No Pinecone key yet (chapter 2)" }),
      el("li", { className: s.vectors ? "done" : "", textContent: s.problem ? `Could not reach Pinecone: ${s.problem}` : loaded }),
    );
    $$("[data-fill=folder]").forEach(n => (n.textContent = s.folder));
    $$("[data-fill=index]").forEach(n => (n.textContent = s.index));
    const server = `${s.folder}/mcp_server.py`;
    $("#claude-code").textContent = `claude mcp add ted-talks -- "${s.python}" "${server}"`;
    $("#claude-desktop").textContent = JSON.stringify({ mcpServers: { "ted-talks": { command: s.python, args: [server] } } }, null, 2);
    if (s.pinecone_key) say($('[data-key="PINECONE_API_KEY"]'), "A key is already saved. Paste a new one only to replace it.", "ok");
  } catch (error) {
    list.replaceChildren(el("li", { textContent: error.message }));
  }
}

onSubmit("key", "Testing the key…", async form => {
  const input = $("input", form);
  await api("key", { name: form.dataset.key, value: input.value });
  input.value = "";
  await refreshStatus();
  return "It works. The key is saved in your .env file.";
});

/* ---------- Chunks ---------- */

let talks = [];

async function drawChunks() {
  const panel = $('[data-panel="chunk"]');
  const size = +$("#chunk-size").value;
  const overlap = +$("#chunk-overlap").value;
  $("#size-out").textContent = size;
  $("#overlap-out").textContent = overlap;
  if (!talks.length) return say(panel, OFFLINE, "bad");
  try {
    const chunks = await api("chunk", { text: talks[$("#chunk-talk").value].text, size, overlap });
    say(panel, `${chunks.length} chunks`, "ok");
    $("#chunks").replaceChildren(...chunks.map((c, i) => {
      const shared = i ? overlap : 0;
      return el("p", {}, ...(shared ? [el("mark", { textContent: c.slice(0, shared) })] : []), c.slice(shared));
    }));
  } catch (error) {
    say(panel, error.message, "bad");
  }
}
["#chunk-talk", "#chunk-size", "#chunk-overlap"].forEach(s => $(s).addEventListener("input", drawChunks));

async function loadTalks() {
  try { talks = await api("talks"); } catch { /* drawChunks explains it */ }
  $("#chunk-talk").replaceChildren(...talks.map((t, i) => el("option", { value: i, textContent: t.title })));
  $("#search-speaker").append(...talks.map(t => el("option", { value: t.speaker, textContent: t.speaker })));
  drawChunks();
}

/* ---------- Embeddings ---------- */

onSubmit("embed", "Loading the model. The first time takes a few seconds…", async () => {
  const r = await api("embed", { first: $("#embed-first").value, second: $("#embed-second").value });
  const bars = values => el("div", { className: "numbers" }, ...values.map(v =>
    el("span", { className: v < 0 ? "minus" : "", title: v, style: `height:${Math.min(100, Math.abs(v) * 500)}%` })));
  const verdict = r.similarity > 0.5 ? "close in meaning" : r.similarity > 0.25 ? "a little related" : "not related";
  $("#embed-out").replaceChildren(
    el("div", { className: "score-line", textContent: `Similarity ${r.similarity.toFixed(2)}: ${verdict}` }),
    el("div", { className: "hint", textContent: `The first 24 of ${r.dimensions} numbers for each sentence. Green is above zero, yellow is below.` }),
    bars(r.first), bars(r.second),
  );
});
$("[data-second]").onclick = e => {
  $("#embed-second").value = e.target.dataset.second;
  e.target.form.requestSubmit();
};

/* ---------- Load into Pinecone ---------- */

onSubmit("ingest", "Working. The first time takes about a minute…", async () => {
  const log = $("#ingest-log");
  log.textContent = "";
  const response = await api("ingest", {});
  log.hidden = false;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    log.textContent += value;
    log.scrollTop = log.scrollHeight;
  }
  const last = log.textContent.trim().split("\n").pop();
  if (!last.startsWith("READY")) throw new Error(last || "Loading stopped early. Try again.");
  await refreshStatus();
  return "Done. Your talks are in Pinecone.";
});

/* ---------- Search ---------- */

onSubmit("search", "Searching…", async () => {
  const results = await api("search", { question: $("#search-q").value, speaker: $("#search-speaker").value });
  $("#search-out").replaceChildren(hits(results));
  return results.length ? `Top ${results.length} chunks` : "No results. This speaker is not in your index.";
});
$$("[data-q]").forEach(b => (b.onclick = () => {
  $("#search-q").value = b.dataset.q;
  $("#search-speaker").value = "";
  b.form.requestSubmit();
}));

/* ---------- Prompt and answer ---------- */

onSubmit("ask", "Finding the chunks and building the prompt…", async () => {
  const r = await api("ask", { question: $("#ask-q").value });
  const parts = [];
  if (r.answer) parts.push(el("h2", { textContent: "Answer" }), el("p", { className: "answer", textContent: r.answer }));
  parts.push(el("h2", { textContent: "Prompt" }),
    el("div", { className: "copy" }, el("pre", { className: "prompt", textContent: r.prompt }), copyButton(() => r.prompt)));
  $("#ask-out").replaceChildren(...parts);
  return `Built from ${r.sources.length} chunks`;
});

/* ---------- MCP ---------- */

onSubmit("mcp", "Starting mcp_server.py…", async () => {
  const r = await api("mcp", { question: $("#mcp-q").value });
  $("#mcp-out").replaceChildren(
    el("h2", { textContent: "1. Which tools do you have?" }),
    el("table", {}, ...r.tools.map(t => el("tr", {}, el("th", { textContent: t.name }), el("td", { textContent: t.description })))),
    el("h2", { textContent: "2. Call search_talks" }),
    hits(r.result),
  );
  return "The server answered";
});
$$("[data-copy]").forEach(old => old.replaceWith(copyButton(() => $(`#${old.dataset.copy}`).textContent)));

/* ---------- Quiz ---------- */

const quiz = [
  ["Why do chunks overlap?", ["To save space", "So an idea on a cut isn't lost", "So Pinecone can sort them"], 1, "The repeated text keeps a sentence whole in at least one chunk."],
  ["Which model must you use for the question?", ["The same one as for the chunks", "A bigger one", "Any model"], 0, "Numbers from different models can't be compared."],
  ["You search for something that isn't in the data. What comes back?", ["Nothing", "An error", "The nearest chunks, with low scores"], 2, "Search always returns the closest chunks. The prompt rules must handle a poor match."],
  ["What stops the LLM from answering out of memory?", ["The prompt tells it to use only the context", "Pinecone blocks it", "The .env file"], 0, "The rules in the prompt do this. They work well, but not perfectly, so always show sources."],
  ["With MCP, who decides when to search?", ["Your Python code", "Pinecone", "The AI app, such as Claude"], 2, "Claude reads your tool's description and calls it when it helps."],
];

quiz.forEach(([question, options, right, why], q) => {
  const feedback = el("div", { className: "result" });
  feedback.setAttribute("role", "status");
  const set = el("fieldset", {}, el("legend", { textContent: question }));
  options.forEach((text, i) => {
    const input = el("input", { type: "radio", name: `quiz-${q}` });
    input.style.width = "auto";
    input.style.margin = "0";
    input.onchange = () => {
      feedback.textContent = i === right ? `Right. ${why}` : "Not quite. Try again.";
      feedback.className = `result ${i === right ? "ok" : "bad"}`;
    };
    set.append(el("label", {}, input, text));
  });
  set.append(feedback);
  $("#quiz").append(set);
});

show(parseInt(location.hash.slice(1)) - 1 || 0);
refreshStatus();
loadTalks();
