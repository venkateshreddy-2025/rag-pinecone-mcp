const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const { FaSearch, FaDatabase, FaBrain, FaComments, FaCogs, FaChartBar, FaRobot, FaMicrophone } = require("react-icons/fa");

function renderIconSvg(IconComponent, color = "#000000", size = 256) {
  return ReactDOMServer.renderToStaticMarkup(
    React.createElement(IconComponent, { color, size: String(size) })
  );
}

async function iconToBase64Png(IconComponent, color, size = 256) {
  const svg = renderIconSvg(IconComponent, color, size);
  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + pngBuffer.toString("base64");
}

const makeShadow = () => ({ type: "outer", color: "000000", blur: 8, offset: 3, angle: 135, opacity: 0.2 });

async function createPresentation() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "TED Talks RAG Project";
  pres.title = "TED Talks RAG Chatbot";

  // Generate icons
  const iconSearch = await iconToBase64Png(FaSearch, "#FFFFFF", 256);
  const iconDB = await iconToBase64Png(FaDatabase, "#FFFFFF", 256);
  const iconBrain = await iconToBase64Png(FaBrain, "#FFFFFF", 256);
  const iconChat = await iconToBase64Png(FaComments, "#FFFFFF", 256);
  const iconCogs = await iconToBase64Png(FaCogs, "#FFFFFF", 256);
  const iconChart = await iconToBase64Png(FaChartBar, "#FFFFFF", 256);
  const iconRobot = await iconToBase64Png(FaRobot, "#FFFFFF", 256);
  const iconMic = await iconToBase64Png(FaMicrophone, "#FFFFFF", 256);

  // ==================== SLIDE 1: TITLE ====================
  let slide = pres.addSlide();
  slide.background = { color: "0F0F23" };
  // Accent shapes
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "667EEA" } });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 5.565, w: 10, h: 0.06, fill: { color: "764BA2" } });
  slide.addShape(pres.shapes.OVAL, { x: 7.5, y: -1, w: 4, h: 4, fill: { color: "667EEA", transparency: 85 } });
  slide.addShape(pres.shapes.OVAL, { x: -1.5, y: 3, w: 4, h: 4, fill: { color: "764BA2", transparency: 85 } });

  slide.addImage({ data: iconMic, x: 4.5, y: 0.6, w: 1, h: 1 });
  slide.addText("TED Talks RAG Chatbot", { x: 0.5, y: 1.8, w: 9, h: 1.2, fontSize: 42, fontFace: "Arial Black", color: "FFFFFF", align: "center", bold: true });
  slide.addText("Retrieval-Augmented Generation with Pinecone + GPT-4.1-mini", { x: 1, y: 3.0, w: 8, h: 0.6, fontSize: 18, fontFace: "Arial", color: "A0AEC0", align: "center" });
  slide.addText([
    { text: "4,005 Talks", options: { fontSize: 14, color: "667EEA", bold: true } },
    { text: "   |   ", options: { fontSize: 14, color: "4A5568" } },
    { text: "91,309 Vectors", options: { fontSize: 14, color: "48DBFB", bold: true } },
    { text: "   |   ", options: { fontSize: 14, color: "4A5568" } },
    { text: "457 Topics", options: { fontSize: 14, color: "FF6B6B", bold: true } },
  ], { x: 1, y: 3.8, w: 8, h: 0.5, align: "center" });

  // ==================== SLIDE 2: WHAT IS RAG ====================
  slide = pres.addSlide();
  slide.background = { color: "FFFFFF" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "667EEA" } });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.08, h: 5.625, fill: { color: "667EEA" } });

  slide.addText("What is RAG?", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "1A1A2E", bold: true, margin: 0 });
  slide.addText("Retrieval-Augmented Generation", { x: 0.5, y: 0.95, w: 9, h: 0.4, fontSize: 16, fontFace: "Arial", color: "667EEA", italic: true, margin: 0 });

  // Problem box
  slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.6, w: 4.2, h: 2.2, fill: { color: "FFF5F5" }, shadow: makeShadow() });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.6, w: 4.2, h: 0.06, fill: { color: "FF6B6B" } });
  slide.addText("The Problem", { x: 0.8, y: 1.75, w: 3.5, h: 0.4, fontSize: 18, fontFace: "Arial", color: "FF6B6B", bold: true, margin: 0 });
  slide.addText([
    { text: "LLMs hallucinate facts", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "Knowledge is frozen at training cutoff", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "Cannot access private/domain data", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "No source citations", options: { bullet: true, fontSize: 13, color: "333333" } },
  ], { x: 0.8, y: 2.2, w: 3.7, h: 1.5 });

  // Solution box
  slide.addShape(pres.shapes.RECTANGLE, { x: 5.3, y: 1.6, w: 4.2, h: 2.2, fill: { color: "F0FFF4" }, shadow: makeShadow() });
  slide.addShape(pres.shapes.RECTANGLE, { x: 5.3, y: 1.6, w: 4.2, h: 0.06, fill: { color: "48BB78" } });
  slide.addText("RAG Solution", { x: 5.6, y: 1.75, w: 3.5, h: 0.4, fontSize: 18, fontFace: "Arial", color: "48BB78", bold: true, margin: 0 });
  slide.addText([
    { text: "Retrieve relevant docs first", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "Ground answers in real data", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "Cite sources for every answer", options: { bullet: true, breakLine: true, fontSize: 13, color: "333333" } },
    { text: "Always up-to-date knowledge", options: { bullet: true, fontSize: 13, color: "333333" } },
  ], { x: 5.6, y: 2.2, w: 3.7, h: 1.5 });

  // Type badge
  slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 4.2, w: 9, h: 1.1, fill: { color: "EBF4FF" }, shadow: makeShadow() });
  slide.addText([
    { text: "Our Approach: ", options: { fontSize: 14, color: "333333", bold: true } },
    { text: "Naive RAG with Dense Retrieval — ", options: { fontSize: 14, color: "667EEA", bold: true } },
    { text: "semantic embedding search (not keyword matching) using cosine similarity over dense vectors", options: { fontSize: 13, color: "555555" } },
  ], { x: 0.8, y: 4.3, w: 8.4, h: 0.9 });

  // ==================== SLIDE 3: ARCHITECTURE ====================
  slide = pres.addSlide();
  slide.background = { color: "0F0F23" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "667EEA" } });

  slide.addText("Architecture", { x: 0.5, y: 0.2, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "FFFFFF", bold: true, margin: 0 });

  // Pipeline steps
  const steps = [
    { label: "User Query", sub: "Natural language", color: "FF6B6B", x: 0.3, icon: iconSearch },
    { label: "Embedding", sub: "MiniLM-L6-v2\n384-dim", color: "FECA57", x: 2.2, icon: iconBrain },
    { label: "Pinecone", sub: "91K vectors\nCosine sim", color: "48DBFB", x: 4.1, icon: iconDB },
    { label: "Context", sub: "Top-5 chunks\n+ metadata", color: "FF9FF3", x: 6.0, icon: iconCogs },
    { label: "GPT-4.1-mini", sub: "Grounded\ngeneration", color: "54A0FF", x: 7.9, icon: iconRobot },
  ];

  steps.forEach((s, i) => {
    slide.addShape(pres.shapes.RECTANGLE, { x: s.x, y: 1.2, w: 1.7, h: 2.5, fill: { color: s.color, transparency: 15 }, shadow: makeShadow() });
    slide.addShape(pres.shapes.RECTANGLE, { x: s.x, y: 1.2, w: 1.7, h: 0.06, fill: { color: s.color } });
    slide.addShape(pres.shapes.OVAL, { x: s.x + 0.55, y: 1.45, w: 0.6, h: 0.6, fill: { color: s.color } });
    slide.addImage({ data: s.icon, x: s.x + 0.7, y: 1.55, w: 0.3, h: 0.3 });
    slide.addText(s.label, { x: s.x, y: 2.2, w: 1.7, h: 0.4, fontSize: 13, fontFace: "Arial", color: "FFFFFF", bold: true, align: "center", margin: 0 });
    slide.addText(s.sub, { x: s.x, y: 2.6, w: 1.7, h: 0.8, fontSize: 10, fontFace: "Arial", color: "A0AEC0", align: "center" });
    // Arrow
    if (i < steps.length - 1) {
      slide.addText("→", { x: s.x + 1.7, y: 2.1, w: 0.5, h: 0.5, fontSize: 24, color: "667EEA", align: "center", valign: "middle" });
    }
  });

  // Output
  slide.addShape(pres.shapes.RECTANGLE, { x: 2.5, y: 4.1, w: 5, h: 0.8, fill: { color: "5F27CD" }, shadow: makeShadow() });
  slide.addImage({ data: iconChat, x: 2.8, y: 4.25, w: 0.4, h: 0.4 });
  slide.addText("Answer + Source Citations", { x: 3.3, y: 4.1, w: 4, h: 0.8, fontSize: 18, fontFace: "Arial", color: "FFFFFF", bold: true, valign: "middle" });
  slide.addText("↓", { x: 4.7, y: 3.7, w: 0.6, h: 0.4, fontSize: 20, color: "5F27CD", align: "center" });

  // ==================== SLIDE 4: DATASET ====================
  slide = pres.addSlide();
  slide.background = { color: "FFFFFF" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "FF6B6B" } });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.08, h: 5.625, fill: { color: "FF6B6B" } });

  slide.addText("Dataset Overview", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "1A1A2E", bold: true, margin: 0 });
  slide.addText("ted_talks_en.csv — Full English TED Talk Transcripts", { x: 0.5, y: 0.95, w: 9, h: 0.35, fontSize: 14, fontFace: "Arial", color: "888888", margin: 0 });

  // Stat cards
  const stats = [
    { num: "4,005", label: "TED Talks", color: "FF6B6B" },
    { num: "91,309", label: "Vector Chunks", color: "667EEA" },
    { num: "457", label: "Unique Topics", color: "48BB78" },
    { num: "10K", label: "Avg Chars/Talk", color: "FECA57" },
  ];
  stats.forEach((s, i) => {
    const sx = 0.5 + i * 2.3;
    slide.addShape(pres.shapes.RECTANGLE, { x: sx, y: 1.55, w: 2.0, h: 1.5, fill: { color: "F7FAFC" }, shadow: makeShadow() });
    slide.addShape(pres.shapes.RECTANGLE, { x: sx, y: 1.55, w: 2.0, h: 0.06, fill: { color: s.color } });
    slide.addText(s.num, { x: sx, y: 1.7, w: 2.0, h: 0.7, fontSize: 32, fontFace: "Arial Black", color: s.color, align: "center", bold: true });
    slide.addText(s.label, { x: sx, y: 2.4, w: 2.0, h: 0.4, fontSize: 13, fontFace: "Arial", color: "555555", align: "center" });
  });

  // Top topics
  slide.addText("Top Topics", { x: 0.5, y: 3.3, w: 9, h: 0.4, fontSize: 18, fontFace: "Arial", color: "1A1A2E", bold: true, margin: 0 });
  const topics = [
    { name: "Science", count: "993", pct: 100 },
    { name: "Technology", count: "979", pct: 98 },
    { name: "Culture", count: "680", pct: 68 },
    { name: "Society", count: "557", pct: 56 },
    { name: "Design", count: "518", pct: 52 },
    { name: "Health", count: "442", pct: 44 },
  ];
  topics.forEach((t, i) => {
    const ty = 3.8 + i * 0.28;
    slide.addText(t.name, { x: 0.5, y: ty, w: 1.5, h: 0.25, fontSize: 10, fontFace: "Arial", color: "333333", margin: 0 });
    slide.addShape(pres.shapes.RECTANGLE, { x: 2.1, y: ty + 0.03, w: 5.0 * (t.pct / 100), h: 0.18, fill: { color: "667EEA", transparency: 30 } });
    slide.addText(t.count, { x: 7.3, y: ty, w: 0.7, h: 0.25, fontSize: 10, fontFace: "Arial", color: "667EEA", bold: true, margin: 0 });
  });

  // ==================== SLIDE 5: CHUNKING ====================
  slide = pres.addSlide();
  slide.background = { color: "0F0F23" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "FF9FF3" } });

  slide.addText("Chunking Strategy", { x: 0.5, y: 0.2, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "FFFFFF", bold: true, margin: 0 });
  slide.addText("Sliding Window with Overlap", { x: 0.5, y: 0.85, w: 9, h: 0.35, fontSize: 16, fontFace: "Arial", color: "FF9FF3", margin: 0 });

  // Visual: full transcript bar
  slide.addText("Full Transcript", { x: 0.5, y: 1.5, w: 2, h: 0.3, fontSize: 11, fontFace: "Arial", color: "888888", margin: 0 });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.8, w: 9, h: 0.35, fill: { color: "FFFFFF", transparency: 85 } });

  // Chunks visualization
  slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 2.4, w: 3.2, h: 0.5, fill: { color: "FECA57", transparency: 20 } });
  slide.addText("Chunk 1 (500 chars)", { x: 0.5, y: 2.4, w: 3.2, h: 0.5, fontSize: 12, fontFace: "Arial", color: "FECA57", align: "center", valign: "middle" });

  slide.addShape(pres.shapes.RECTANGLE, { x: 2.9, y: 2.4, w: 0.8, h: 0.5, fill: { color: "FF6B6B", transparency: 40 } });

  slide.addShape(pres.shapes.RECTANGLE, { x: 2.9, y: 2.4, w: 3.2, h: 0.5, fill: { color: "48DBFB", transparency: 20 } });
  slide.addText("Chunk 2 (500 chars)", { x: 2.9, y: 2.4, w: 3.2, h: 0.5, fontSize: 12, fontFace: "Arial", color: "48DBFB", align: "center", valign: "middle" });

  slide.addShape(pres.shapes.RECTANGLE, { x: 5.3, y: 2.4, w: 0.8, h: 0.5, fill: { color: "FF6B6B", transparency: 40 } });

  slide.addShape(pres.shapes.RECTANGLE, { x: 5.3, y: 2.4, w: 3.2, h: 0.5, fill: { color: "54A0FF", transparency: 20 } });
  slide.addText("Chunk 3 (500 chars)", { x: 5.3, y: 2.4, w: 3.2, h: 0.5, fontSize: 12, fontFace: "Arial", color: "54A0FF", align: "center", valign: "middle" });

  slide.addText("50 char overlap", { x: 2.9, y: 3.0, w: 0.8, h: 0.3, fontSize: 9, fontFace: "Arial", color: "FF6B6B", align: "center" });
  slide.addText("50 char overlap", { x: 5.3, y: 3.0, w: 0.8, h: 0.3, fontSize: 9, fontFace: "Arial", color: "FF6B6B", align: "center" });

  // Stats row
  const chunkStats = [
    { num: "500", label: "Chars / Chunk", sub: "~75-100 words" },
    { num: "50", label: "Char Overlap", sub: "Context continuity" },
    { num: "91,309", label: "Total Chunks", sub: "From 4,005 talks" },
    { num: "~23", label: "Chunks / Talk", sub: "Avg (min 1, max 121)" },
  ];
  chunkStats.forEach((s, i) => {
    const cx = 0.5 + i * 2.35;
    slide.addShape(pres.shapes.RECTANGLE, { x: cx, y: 3.6, w: 2.05, h: 1.6, fill: { color: "FFFFFF", transparency: 90 } });
    slide.addText(s.num, { x: cx, y: 3.7, w: 2.05, h: 0.6, fontSize: 28, fontFace: "Arial Black", color: "FFFFFF", align: "center", bold: true });
    slide.addText(s.label, { x: cx, y: 4.3, w: 2.05, h: 0.35, fontSize: 12, fontFace: "Arial", color: "FF9FF3", align: "center" });
    slide.addText(s.sub, { x: cx, y: 4.65, w: 2.05, h: 0.3, fontSize: 10, fontFace: "Arial", color: "888888", align: "center" });
  });

  // ==================== SLIDE 6: TECH STACK ====================
  slide = pres.addSlide();
  slide.background = { color: "FFFFFF" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "48BB78" } });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.08, h: 5.625, fill: { color: "48BB78" } });

  slide.addText("Tech Stack", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "1A1A2E", bold: true, margin: 0 });

  const techCards = [
    { title: "Vector Database", name: "Pinecone Serverless", details: "AWS us-east-1 | Cosine | 384-dim", color: "48DBFB", icon: iconDB },
    { title: "Embeddings", name: "all-MiniLM-L6-v2", details: "384 dimensions | 22M params | Fast", color: "667EEA", icon: iconBrain },
    { title: "LLM", name: "GPT-4.1-mini", details: "OpenAI | Temp 0.3 | 1K max tokens", color: "54A0FF", icon: iconRobot },
    { title: "Backend", name: "Flask (Python)", details: "REST API | /ask endpoint | Port 5005", color: "48BB78", icon: iconCogs },
    { title: "Frontend", name: "Vanilla HTML/CSS/JS", details: "Dark theme | Chat UI | Sources panel", color: "FF9FF3", icon: iconChat },
    { title: "Search", name: "Dense Retrieval", details: "Semantic search | Top-5 | Cosine sim", color: "FF6B6B", icon: iconSearch },
  ];

  techCards.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 0.5 + col * 3.1;
    const cy = 1.3 + row * 2.0;

    slide.addShape(pres.shapes.RECTANGLE, { x: cx, y: cy, w: 2.8, h: 1.7, fill: { color: "F7FAFC" }, shadow: makeShadow() });
    slide.addShape(pres.shapes.RECTANGLE, { x: cx, y: cy, w: 0.08, h: 1.7, fill: { color: c.color } });
    slide.addShape(pres.shapes.OVAL, { x: cx + 0.25, y: cy + 0.2, w: 0.5, h: 0.5, fill: { color: c.color } });
    slide.addImage({ data: c.icon, x: cx + 0.35, y: cy + 0.28, w: 0.3, h: 0.3 });
    slide.addText(c.title, { x: cx + 0.9, y: cy + 0.15, w: 1.7, h: 0.3, fontSize: 10, fontFace: "Arial", color: "888888", margin: 0 });
    slide.addText(c.name, { x: cx + 0.9, y: cy + 0.45, w: 1.7, h: 0.35, fontSize: 14, fontFace: "Arial", color: "1A1A2E", bold: true, margin: 0 });
    slide.addText(c.details, { x: cx + 0.25, y: cy + 1.0, w: 2.3, h: 0.5, fontSize: 10, fontFace: "Arial", color: "666666", margin: 0 });
  });

  // ==================== SLIDE 7: HOW IT WORKS ====================
  slide = pres.addSlide();
  slide.background = { color: "0F0F23" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "FECA57" } });

  slide.addText("How It Works", { x: 0.5, y: 0.2, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "FFFFFF", bold: true, margin: 0 });

  const howSteps = [
    { num: "1", title: "User Types Query", desc: "Natural language question entered in chat UI", color: "FF6B6B" },
    { num: "2", title: "Generate Embedding", desc: "Query encoded to 384-dim vector via MiniLM", color: "FECA57" },
    { num: "3", title: "Search Pinecone", desc: "Cosine similarity finds top-5 matching chunks", color: "48DBFB" },
    { num: "4", title: "Build Context", desc: "Merge chunks with talk titles and speaker names", color: "FF9FF3" },
    { num: "5", title: "LLM Generation", desc: "GPT-4.1-mini generates grounded answer with citations", color: "54A0FF" },
    { num: "6", title: "Display Response", desc: "Answer shown with expandable source references", color: "48BB78" },
  ];

  howSteps.forEach((s, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const hx = 0.5 + col * 3.15;
    const hy = 1.2 + row * 2.0;

    slide.addShape(pres.shapes.RECTANGLE, { x: hx, y: hy, w: 2.85, h: 1.7, fill: { color: "FFFFFF", transparency: 92 } });
    slide.addShape(pres.shapes.RECTANGLE, { x: hx, y: hy, w: 2.85, h: 0.05, fill: { color: s.color } });
    slide.addShape(pres.shapes.OVAL, { x: hx + 0.15, y: hy + 0.25, w: 0.5, h: 0.5, fill: { color: s.color } });
    slide.addText(s.num, { x: hx + 0.15, y: hy + 0.25, w: 0.5, h: 0.5, fontSize: 18, fontFace: "Arial Black", color: "FFFFFF", align: "center", valign: "middle" });
    slide.addText(s.title, { x: hx + 0.8, y: hy + 0.25, w: 1.9, h: 0.45, fontSize: 15, fontFace: "Arial", color: "FFFFFF", bold: true, margin: 0, valign: "middle" });
    slide.addText(s.desc, { x: hx + 0.15, y: hy + 0.9, w: 2.55, h: 0.6, fontSize: 11, fontFace: "Arial", color: "A0AEC0", margin: 0 });
  });

  // ==================== SLIDE 8: FEATURES ====================
  slide = pres.addSlide();
  slide.background = { color: "FFFFFF" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "5F27CD" } });
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.08, h: 5.625, fill: { color: "5F27CD" } });

  slide.addText("Features", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "1A1A2E", bold: true, margin: 0 });

  const features = [
    { title: "Dark Theme Chat UI", desc: "Clean, modern interface with real-time messaging", color: "1A1A2E" },
    { title: "Source Citations", desc: "Every answer shows talk title, speaker, and relevance score", color: "667EEA" },
    { title: "Conversation History", desc: "Maintains last 6 turns for contextual follow-ups", color: "48BB78" },
    { title: "Metadata Filtering", desc: "Filter by topic, speaker, or date for precise retrieval", color: "FF6B6B" },
    { title: "Expandable Sources", desc: "Click to view retrieved chunks with similarity scores", color: "FECA57" },
    { title: "REST API", desc: "POST /ask endpoint — integrate with any frontend", color: "54A0FF" },
  ];

  features.forEach((f, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const fx = 0.5 + col * 4.75;
    const fy = 1.2 + row * 1.35;

    slide.addShape(pres.shapes.RECTANGLE, { x: fx, y: fy, w: 4.4, h: 1.1, fill: { color: "F7FAFC" }, shadow: makeShadow() });
    slide.addShape(pres.shapes.RECTANGLE, { x: fx, y: fy, w: 0.08, h: 1.1, fill: { color: f.color } });
    slide.addText(f.title, { x: fx + 0.3, y: fy + 0.1, w: 3.9, h: 0.4, fontSize: 16, fontFace: "Arial", color: "1A1A2E", bold: true, margin: 0 });
    slide.addText(f.desc, { x: fx + 0.3, y: fy + 0.5, w: 3.9, h: 0.4, fontSize: 12, fontFace: "Arial", color: "666666", margin: 0 });
  });

  // ==================== SLIDE 9: RESULTS ====================
  slide = pres.addSlide();
  slide.background = { color: "0F0F23" };
  slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: "48DBFB" } });

  slide.addText("Sample Results", { x: 0.5, y: 0.2, w: 9, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: "FFFFFF", bold: true, margin: 0 });

  const results = [
    {
      query: '"What makes a great leader?"',
      results: [
        { talk: "What it takes to be a great leader", speaker: "R. Torres", score: "0.74" },
        { talk: "Why good leaders make you feel safe", speaker: "S. Sinek", score: "0.72" },
      ],
      color: "667EEA",
    },
    {
      query: '"How does the brain process emotions?"',
      results: [
        { talk: "You aren't at the mercy of your emotions", speaker: "L. Barrett", score: "0.71" },
        { talk: "A headset that reads your brainwaves", speaker: "T. Le", score: "0.62" },
      ],
      color: "FF6B6B",
    },
    {
      query: '"Climate change and ocean levels?"',
      results: [
        { talk: "Discovering ancient climates in oceans", speaker: "R. Dunbar", score: "0.65" },
        { talk: "How we wrecked the ocean", speaker: "J. Jackson", score: "0.63" },
      ],
      color: "48BB78",
    },
  ];

  results.forEach((r, i) => {
    const ry = 1.1 + i * 1.45;
    slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: ry, w: 9, h: 1.25, fill: { color: "FFFFFF", transparency: 92 } });
    slide.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: ry, w: 0.08, h: 1.25, fill: { color: r.color } });
    slide.addText(r.query, { x: 0.8, y: ry + 0.05, w: 8.5, h: 0.35, fontSize: 14, fontFace: "Arial", color: r.color, bold: true, italic: true, margin: 0 });
    r.results.forEach((res, j) => {
      slide.addText([
        { text: `${res.talk}`, options: { fontSize: 11, color: "FFFFFF" } },
        { text: ` — ${res.speaker}`, options: { fontSize: 11, color: "A0AEC0" } },
      ], { x: 0.8, y: ry + 0.4 + j * 0.35, w: 7.5, h: 0.3, margin: 0 });
      // Score badge
      slide.addShape(pres.shapes.RECTANGLE, { x: 8.5, y: ry + 0.42 + j * 0.35, w: 0.7, h: 0.25, fill: { color: r.color, transparency: 40 } });
      slide.addText(res.score, { x: 8.5, y: ry + 0.42 + j * 0.35, w: 0.7, h: 0.25, fontSize: 11, fontFace: "Arial", color: "FFFFFF", align: "center", bold: true });
    });
  });

  await pres.writeFile({ fileName: __dirname + "/../TED_Talks_RAG_Presentation.pptx" });
  console.log("PPTX created successfully!");
}

createPresentation().catch(console.error);
