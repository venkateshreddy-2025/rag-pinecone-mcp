const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType,
        PageNumber, PageBreak, TableOfContents } = require("docx");

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };
const cm = { top: 80, bottom: 80, left: 120, right: 120 };

function hCell(text, w) {
  return new TableCell({
    borders, width: { size: w, type: WidthType.DXA },
    shading: { fill: "1A1A2E", type: ShadingType.CLEAR }, margins: cm,
    children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF", font: "Arial", size: 20 })] })],
  });
}
function c(text, w, opts = {}) {
  const runs = [];
  if (opts.bold) {
    runs.push(new TextRun({ text, font: "Arial", size: 20, bold: true, color: opts.color || "333333" }));
  } else {
    runs.push(new TextRun({ text, font: "Arial", size: 20, color: opts.color || "333333" }));
  }
  return new TableCell({
    borders, width: { size: w, type: WidthType.DXA }, margins: cm,
    shading: opts.shade ? { fill: opts.shade, type: ShadingType.CLEAR } : undefined,
    children: [new Paragraph({ children: runs })],
  });
}

function h1(text) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] }); }
function h2(text) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] }); }
function h3(text) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] }); }
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: opts.after || 200 },
    children: [new TextRun({ text, font: "Arial", size: 24, ...opts })],
  });
}
function bullet(text, boldPrefix) {
  const children = [];
  if (boldPrefix) {
    children.push(new TextRun({ text: boldPrefix, font: "Arial", size: 22, bold: true }));
    children.push(new TextRun({ text, font: "Arial", size: 22 }));
  } else {
    children.push(new TextRun({ text, font: "Arial", size: 22 }));
  }
  return new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { after: 80 }, children });
}
function numberedItem(text, boldPrefix) {
  const children = [];
  if (boldPrefix) {
    children.push(new TextRun({ text: boldPrefix, font: "Arial", size: 22, bold: true }));
    children.push(new TextRun({ text, font: "Arial", size: 22 }));
  } else {
    children.push(new TextRun({ text, font: "Arial", size: 22 }));
  }
  return new Paragraph({ numbering: { reference: "numbers", level: 0 }, spacing: { after: 80 }, children });
}
function calloutBox(text, color) {
  return new Paragraph({
    spacing: { after: 200 },
    shading: { fill: color, type: ShadingType.CLEAR },
    indent: { left: 360, right: 360 },
    children: [new TextRun({ text, font: "Arial", size: 22, italics: true, color: "333333" })],
  });
}
const pb = new Paragraph({ children: [new PageBreak()] });

// ========== BUILD DOCUMENT ==========
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Georgia", color: "1A1A2E" },
        paragraph: { spacing: { before: 360, after: 240 }, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "667EEA", space: 6 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 30, bold: true, font: "Georgia", color: "667EEA" },
        paragraph: { spacing: { before: 280, after: 180 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial", color: "444444" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets",
        levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers2",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers3",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers4",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers5",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [
    // ===== COVER PAGE =====
    {
      properties: {
        page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
      },
      children: [
        new Paragraph({ spacing: { before: 2400 }, children: [] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
          children: [new TextRun({ text: "RAG Concepts", font: "Georgia", size: 60, bold: true, color: "1A1A2E" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 },
          children: [new TextRun({ text: "Deep Dive", font: "Georgia", size: 60, bold: true, color: "667EEA" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: "667EEA", space: 12 } },
          children: [new TextRun({ text: "A Complete Technical Reference", font: "Arial", size: 28, color: "666666", italics: true })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 },
          children: [new TextRun({ text: "Chunking Strategies \u2022 Embedding Models \u2022 Vector Databases", font: "Arial", size: 22, color: "888888" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 },
          children: [new TextRun({ text: "System Architectures \u2022 Retrieval Strategies \u2022 Evaluation", font: "Arial", size: 22, color: "888888" })] }),
        new Paragraph({ spacing: { before: 2400 }, children: [] }),
        new Paragraph({ alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "March 2026", font: "Arial", size: 22, color: "999999" })] }),
        pb,
      ],
    },
    // ===== MAIN CONTENT =====
    {
      properties: {
        page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: "RAG Concepts Deep Dive \u2014 Technical Reference", font: "Arial", size: 18, color: "999999", italics: true })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC", space: 4 } },
          children: [new TextRun({ text: "Page ", font: "Arial", size: 18, color: "999999" }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18, color: "999999" })] })] }),
      },
      children: [
        // TOC
        h1("Table of Contents"),
        new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
        pb,

        // ================================================================
        // 1. CHUNKING STRATEGIES
        // ================================================================
        h1("1. Chunking Strategies"),
        p("Chunking is the process of breaking large documents into smaller pieces (chunks) for embedding and retrieval. The chunking strategy directly impacts retrieval quality \u2014 too large and chunks contain noise; too small and they lose context. There is no single best strategy; the right choice depends on document type, embedding model, and use case."),

        h2("1.1 Fixed-Size Chunking"),
        p("Splits text into chunks of a fixed character or token count with optional overlap between consecutive chunks."),
        calloutBox("Example: 500 characters per chunk with 50-character overlap \u2192 sliding window approach.", "EBF4FF"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Split text at every N characters/tokens; optionally overlap by M characters", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Simple to implement, predictable chunk sizes, fast processing, no NLP dependencies", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("May split mid-sentence, ignores document structure, boundary information loss", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("Homogeneous text (transcripts, articles), prototyping, large-scale ingestion", 7020)] }),
            new TableRow({ children: [c("Parameters", 2340), c("chunk_size (200\u20131000 chars), overlap (10\u201320% of chunk size)", 7020)] }),
          ],
        }),
        p(""),

        h2("1.2 Sentence-Based Chunking"),
        p("Uses NLP sentence detection (spaCy, NLTK) to split text at sentence boundaries, then groups sentences until a target chunk size is reached."),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Detect sentence boundaries \u2192 accumulate sentences until chunk exceeds target size \u2192 start new chunk", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Preserves complete sentences, better semantic coherence, no mid-word splits", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("Variable chunk sizes, requires NLP library, slower than fixed-size", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("Well-structured prose, FAQ documents, customer support content", 7020)] }),
          ],
        }),
        p(""),

        h2("1.3 Paragraph-Based Chunking"),
        p("Splits at paragraph boundaries (double newlines). Each paragraph becomes a chunk, or paragraphs are grouped to reach a target size."),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Split on \\n\\n boundaries; merge short paragraphs, split long ones", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Respects author\u2019s logical structure, natural topic boundaries", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("Highly variable sizes (1 line vs 500 lines), may need secondary splitting", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("Blog posts, articles, documentation with clear paragraph structure", 7020)] }),
          ],
        }),
        p(""),

        h2("1.4 Semantic Chunking"),
        p("Uses embedding similarity between consecutive sentences to detect topic shifts. When similarity drops below a threshold, a new chunk begins."),
        calloutBox("Key insight: Instead of arbitrary boundaries, semantic chunking groups sentences that are \u201Cabout the same thing\u201D together.", "F3E5F5"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Embed each sentence \u2192 compute cosine similarity between adjacent sentences \u2192 split where similarity < threshold", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Chunks are topically coherent, adapts to content structure, best retrieval quality", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("Computationally expensive (embed every sentence), requires tuning threshold, slow at scale", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("High-value documents where retrieval quality is critical (legal, medical, research)", 7020)] }),
            new TableRow({ children: [c("Libraries", 2340), c("LangChain SemanticChunker, LlamaIndex SemanticSplitterNodeParser", 7020)] }),
          ],
        }),
        p(""),

        h2("1.5 Recursive Character Splitting"),
        p("LangChain\u2019s default strategy. Tries to split by paragraphs first, then sentences, then words, then characters \u2014 recursively falling back to finer granularity until chunks are under the target size."),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Try separators in order: [\"\\n\\n\", \"\\n\", \". \", \" \", \"\"] \u2192 split by first that produces chunks under target size", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Good balance of structure preservation and size control, handles mixed formats", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("May still break mid-topic, separator list needs tuning per document type", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("General-purpose chunking, mixed document formats, default starting point", 7020)] }),
          ],
        }),
        p(""),

        h2("1.6 Document-Specific Chunking"),
        p("Specialized splitters that understand document structure: Markdown headers, HTML tags, code blocks, LaTeX sections, etc."),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("Markdown", 2340), c("Split by headers (##, ###) \u2192 each section becomes a chunk with header as metadata", 7020)] }),
            new TableRow({ children: [c("HTML", 2340), c("Split by tags (<h1>, <section>, <div>) \u2192 preserves DOM hierarchy", 7020)] }),
            new TableRow({ children: [c("Code", 2340), c("Split by functions/classes \u2192 preserves logical code units", 7020)] }),
            new TableRow({ children: [c("PDF/Table", 2340), c("Extract tables separately, chunk body text around them", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("Structured documents where format carries meaning", 7020)] }),
          ],
        }),
        p(""),

        h2("1.7 Agentic Chunking"),
        p("Uses an LLM to decide chunk boundaries. The LLM reads text and determines where to split based on semantic understanding, topic shifts, and coherence."),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Aspect", 2340), hCell("Details", 7020)] }),
            new TableRow({ children: [c("How it works", 2340), c("Feed text to LLM with prompt: \u201CIdentify logical boundaries\u201D \u2192 LLM returns split points", 7020)] }),
            new TableRow({ children: [c("Pros", 2340, { color: "2E7D32" }), c("Highest quality splits, understands context deeply, can generate chunk summaries", 7020)] }),
            new TableRow({ children: [c("Cons", 2340, { color: "C62828" }), c("Very expensive (LLM call per document), slow, non-deterministic, not scalable", 7020)] }),
            new TableRow({ children: [c("Best for", 2340), c("Small high-value document sets (contracts, research papers)", 7020)] }),
          ],
        }),
        p(""),

        h2("1.8 Strategy Comparison Matrix"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1870, 1120, 1500, 1500, 1870, 1500],
          rows: [
            new TableRow({ children: [hCell("Strategy", 1870), hCell("Speed", 1120), hCell("Quality", 1500), hCell("Cost", 1500), hCell("Complexity", 1870), hCell("Scalability", 1500)] }),
            new TableRow({ children: [c("Fixed-size", 1870), c("Very Fast", 1120), c("Low\u2013Medium", 1500), c("Free", 1500), c("Trivial", 1870), c("Excellent", 1500)] }),
            new TableRow({ children: [c("Sentence", 1870), c("Fast", 1120), c("Medium", 1500), c("Free", 1500), c("Low", 1870), c("Good", 1500)] }),
            new TableRow({ children: [c("Paragraph", 1870), c("Very Fast", 1120), c("Medium", 1500), c("Free", 1500), c("Trivial", 1870), c("Excellent", 1500)] }),
            new TableRow({ children: [c("Semantic", 1870), c("Slow", 1120), c("High", 1500), c("Compute", 1500), c("Medium", 1870), c("Moderate", 1500)] }),
            new TableRow({ children: [c("Recursive", 1870), c("Fast", 1120), c("Medium\u2013High", 1500), c("Free", 1500), c("Low", 1870), c("Good", 1500)] }),
            new TableRow({ children: [c("Doc-specific", 1870), c("Fast", 1120), c("High", 1500), c("Free", 1500), c("Medium", 1870), c("Good", 1500)] }),
            new TableRow({ children: [c("Agentic", 1870), c("Very Slow", 1120), c("Highest", 1500), c("$$$", 1500), c("High", 1870), c("Poor", 1500)] }),
          ],
        }),
        pb,

        // ================================================================
        // 2. EMBEDDING MODELS
        // ================================================================
        h1("2. Embedding Models"),
        p("Embedding models convert text into dense vector representations. The choice of model affects retrieval quality, latency, storage costs, and overall system performance. Key factors: dimensionality, accuracy on semantic similarity benchmarks, inference speed, and pricing."),

        h2("2.1 Model Comparison"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2200, 900, 1000, 1200, 1560, 2500],
          rows: [
            new TableRow({ children: [hCell("Model", 2200), hCell("Dims", 900), hCell("Max Tokens", 1000), hCell("MTEB Avg", 1200), hCell("Speed", 1560), hCell("Provider / Cost", 2500)] }),
            new TableRow({ children: [c("all-MiniLM-L6-v2", 2200), c("384", 900), c("256", 1000), c("56.3", 1200), c("14K sent/s", 1560), c("Open source / Free", 2500)] }),
            new TableRow({ children: [c("text-embedding-3-small", 2200), c("1536", 900), c("8191", 1000), c("62.3", 1200), c("API call", 1560), c("OpenAI / $0.02/1M tok", 2500)] }),
            new TableRow({ children: [c("text-embedding-3-large", 2200), c("3072", 900), c("8191", 1000), c("64.6", 1200), c("API call", 1560), c("OpenAI / $0.13/1M tok", 2500)] }),
            new TableRow({ children: [c("BGE-large-en-v1.5", 2200), c("1024", 900), c("512", 1000), c("63.5", 1200), c("2K sent/s", 1560), c("BAAI / Open source", 2500)] }),
            new TableRow({ children: [c("embed-v3 (English)", 2200), c("1024", 900), c("512", 1000), c("64.5", 1200), c("API call", 1560), c("Cohere / $0.10/1M tok", 2500)] }),
            new TableRow({ children: [c("voyage-3", 2200), c("1024", 900), c("32000", 1000), c("67.3", 1200), c("API call", 1560), c("Voyage AI / $0.06/1M tok", 2500)] }),
            new TableRow({ children: [c("GTE-large", 2200), c("1024", 900), c("512", 1000), c("63.1", 1200), c("3K sent/s", 1560), c("Alibaba / Open source", 2500)] }),
            new TableRow({ children: [c("Instructor-XL", 2200), c("768", 900), c("512", 1000), c("61.8", 1200), c("800 sent/s", 1560), c("Open source / Free", 2500)] }),
          ],
        }),
        p(""),

        h2("2.2 Choosing the Right Model"),
        h3("For Prototyping / Low Budget"),
        bullet("all-MiniLM-L6-v2 \u2014 fast, free, 384 dims keeps storage cheap. Good enough for 80% of use cases.", "Best pick: "),
        bullet("Trade-off: lower accuracy on nuanced queries, short context (256 tokens)."),
        p(""),
        h3("For Production / High Accuracy"),
        bullet("text-embedding-3-large (OpenAI) or voyage-3 (Voyage AI) \u2014 highest benchmark scores, long context windows.", "Best pick: "),
        bullet("Trade-off: API costs add up at scale, vendor lock-in, higher storage (1024\u20133072 dims)."),
        p(""),
        h3("For Self-Hosted / Privacy"),
        bullet("BGE-large-en-v1.5 or GTE-large \u2014 open source, run on your own GPU, no data leaves your infra.", "Best pick: "),
        bullet("Trade-off: need GPU for reasonable speed, model management overhead."),
        p(""),
        h3("For Task-Specific Domains"),
        bullet("Instructor models \u2014 you provide task instructions (e.g., \u201CRepresent this medical document for retrieval\u201D) that tailor embeddings.", "Best pick: "),
        bullet("Trade-off: slower, requires prompt engineering for the embedding step."),
        p(""),

        h2("2.3 Key Concepts"),
        h3("Dimensionality"),
        p("Higher dimensions capture more nuance but increase storage and latency. 384-dim stores ~3x less than 1024-dim per vector. Pinecone/Weaviate handle both efficiently, but at 100M+ vectors the difference is significant."),
        h3("Matryoshka Representation Learning (MRL)"),
        p("OpenAI\u2019s text-embedding-3 models support MRL \u2014 you can truncate the output vector (e.g., use only the first 256 of 1536 dims) with minimal accuracy loss. This gives you a tunable quality-vs-cost dial."),
        h3("MTEB Benchmark"),
        p("The Massive Text Embedding Benchmark (MTEB) evaluates models across retrieval, classification, clustering, and semantic similarity. Scores above 60 are competitive; above 65 is state-of-the-art."),
        pb,

        // ================================================================
        // 3. VECTOR DATABASES
        // ================================================================
        h1("3. Vector Database Options"),
        p("Vector databases are purpose-built for storing, indexing, and querying high-dimensional vectors at scale. They provide approximate nearest neighbor (ANN) search, metadata filtering, and real-time updates."),

        h2("3.1 Comprehensive Comparison"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1340, 1200, 1200, 1200, 1340, 1540, 1540],
          rows: [
            new TableRow({ children: [hCell("Database", 1340), hCell("Type", 1200), hCell("Hosting", 1200), hCell("Free Tier", 1200), hCell("ANN Index", 1340), hCell("Metadata Filter", 1540), hCell("Hybrid Search", 1540)] }),
            new TableRow({ children: [c("Pinecone", 1340, {bold:true}), c("Managed", 1200), c("Cloud only", 1200), c("Yes (free)", 1200), c("Proprietary", 1340), c("Yes", 1540), c("Yes (sparse)", 1540)] }),
            new TableRow({ children: [c("Weaviate", 1340, {bold:true}), c("Both", 1200), c("Cloud/Self", 1200), c("Yes", 1200), c("HNSW", 1340), c("Yes", 1540), c("Yes (BM25)", 1540)] }),
            new TableRow({ children: [c("Qdrant", 1340, {bold:true}), c("Both", 1200), c("Cloud/Self", 1200), c("Yes", 1200), c("HNSW", 1340), c("Yes (rich)", 1540), c("Yes (sparse)", 1540)] }),
            new TableRow({ children: [c("Milvus", 1340, {bold:true}), c("Both", 1200), c("Cloud/Self", 1200), c("Yes (Zilliz)", 1200), c("IVF/HNSW", 1340), c("Yes", 1540), c("Yes", 1540)] }),
            new TableRow({ children: [c("ChromaDB", 1340, {bold:true}), c("Embedded", 1200), c("Local", 1200), c("Free (OSS)", 1200), c("HNSW", 1340), c("Basic", 1540), c("No", 1540)] }),
            new TableRow({ children: [c("FAISS", 1340, {bold:true}), c("Library", 1200), c("Local", 1200), c("Free (OSS)", 1200), c("IVF/HNSW", 1340), c("No", 1540), c("No", 1540)] }),
            new TableRow({ children: [c("pgvector", 1340, {bold:true}), c("Extension", 1200), c("Any PG", 1200), c("Free (OSS)", 1200), c("IVFFlat/HNSW", 1340), c("SQL WHERE", 1540), c("Via SQL", 1540)] }),
          ],
        }),
        p(""),

        h2("3.2 When to Use Each"),
        bullet("Zero-ops startup: Pinecone \u2014 fully managed, no infrastructure, just API calls.", "Pinecone: "),
        bullet("Need hybrid search + GraphQL: Weaviate \u2014 built-in BM25, vectorizer modules, multi-modal.", "Weaviate: "),
        bullet("Advanced filtering + self-hosted: Qdrant \u2014 richest filter language, payload indexing, Rust performance.", "Qdrant: "),
        bullet("Massive scale (billions): Milvus \u2014 built for 10B+ vectors, GPU acceleration, distributed architecture.", "Milvus: "),
        bullet("Quick prototyping: ChromaDB \u2014 pip install, in-process, no server needed, great developer experience.", "ChromaDB: "),
        bullet("Pure computation (no DB needed): FAISS \u2014 Facebook\u2019s library for batch ANN search, no persistence.", "FAISS: "),
        bullet("Already using Postgres: pgvector \u2014 add vector search to existing schema, familiar SQL, ACID guarantees.", "pgvector: "),
        pb,

        // ================================================================
        // 4. METADATA SCHEMA DESIGNS
        // ================================================================
        h1("4. Metadata Schema Design"),
        p("Metadata stored alongside vectors enables filtered search, hybrid retrieval, and rich source citations. Schema design affects query flexibility, storage costs, and retrieval precision."),

        h2("4.1 Flat vs Nested Schemas"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1560, 3900, 3900],
          rows: [
            new TableRow({ children: [hCell("Aspect", 1560), hCell("Flat Schema", 3900), hCell("Nested Schema", 3900)] }),
            new TableRow({ children: [c("Structure", 1560), c("All fields at top level: {title, speaker, topic, date}", 3900), c("Grouped: {source: {title, speaker}, content: {text, chunk_idx}}", 3900)] }),
            new TableRow({ children: [c("Filter support", 1560), c("Universal \u2014 all vector DBs support flat key filtering", 3900), c("Limited \u2014 not all DBs support nested field queries", 3900)] }),
            new TableRow({ children: [c("Query example", 1560), c("{\"speaker\": {\"$eq\": \"Hans Rosling\"}}", 3900), c("{\"source.speaker\": {\"$eq\": \"Hans Rosling\"}}", 3900)] }),
            new TableRow({ children: [c("Recommendation", 1560), c("Use flat for maximum compatibility", 3900), c("Use nested only if DB supports it and schema is complex", 3900)] }),
          ],
        }),
        p(""),

        h2("4.2 What to Store as Metadata"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 2340, 4680],
          rows: [
            new TableRow({ children: [hCell("Field", 2340), hCell("Type", 2340), hCell("Purpose", 4680)] }),
            new TableRow({ children: [c("text", 2340), c("String", 2340), c("Chunk content for display (truncate to avoid metadata size limits)", 4680)] }),
            new TableRow({ children: [c("doc_id", 2340), c("String/Int", 2340), c("Link back to source document for full retrieval", 4680)] }),
            new TableRow({ children: [c("chunk_index", 2340), c("Integer", 2340), c("Position within document for ordering/context expansion", 4680)] }),
            new TableRow({ children: [c("title", 2340), c("String", 2340), c("Source document title for citations", 4680)] }),
            new TableRow({ children: [c("author", 2340), c("String", 2340), c("Author/speaker for filtering and attribution", 4680)] }),
            new TableRow({ children: [c("date", 2340), c("String/Date", 2340), c("Temporal filtering (e.g., only recent documents)", 4680)] }),
            new TableRow({ children: [c("category/topic", 2340), c("String/List", 2340), c("Topic-based filtering to narrow search scope", 4680)] }),
            new TableRow({ children: [c("total_chunks", 2340), c("Integer", 2340), c("Know how many chunks exist for parent-document retrieval", 4680)] }),
          ],
        }),
        p(""),

        h2("4.3 Filtering Strategies"),
        bullet("Pre-filtering: Apply metadata filters BEFORE vector search. Reduces search space but may miss semantically relevant results outside the filter.", "Pre-filter: "),
        bullet("Post-filtering: Run vector search first, then filter results. Ensures best semantic matches but wastes computation on filtered-out results.", "Post-filter: "),
        bullet("Combine semantic search with keyword-based (BM25) scoring. Best of both worlds but more complex to tune.", "Hybrid: "),
        p(""),

        h2("4.4 Metadata Size Limits"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [3120, 3120, 3120],
          rows: [
            new TableRow({ children: [hCell("Database", 3120), hCell("Max Metadata/Vector", 3120), hCell("Notes", 3120)] }),
            new TableRow({ children: [c("Pinecone", 3120), c("40 KB", 3120), c("Truncate long text fields", 3120)] }),
            new TableRow({ children: [c("Weaviate", 3120), c("No hard limit", 3120), c("Stored in object properties", 3120)] }),
            new TableRow({ children: [c("Qdrant", 3120), c("No hard limit", 3120), c("Payload stored separately, indexed", 3120)] }),
            new TableRow({ children: [c("ChromaDB", 3120), c("No hard limit", 3120), c("In-process, memory-bound", 3120)] }),
          ],
        }),
        pb,

        // ================================================================
        // 5. RAG SYSTEM ARCHITECTURES
        // ================================================================
        h1("5. RAG System Architectures"),
        p("RAG architectures range from simple retrieve-and-generate pipelines to sophisticated multi-step systems with routing, re-ranking, and iterative refinement."),

        h2("5.1 Naive RAG"),
        p("The simplest RAG pattern. A single-pass pipeline: embed query, retrieve top-k chunks, inject into LLM prompt, generate answer."),
        calloutBox("Flow: User Query \u2192 Embed \u2192 Vector Search \u2192 Top-K Chunks \u2192 LLM (context + query) \u2192 Answer", "E8F5E9"),
        bullet("Simple to build and debug"),
        bullet("Fast response times (single retrieval pass)"),
        bullet("Works well for straightforward Q&A"),
        bullet("Limitations: no query refinement, no re-ranking, retrieves noise", "Weakness: "),
        p(""),

        h2("5.2 Advanced RAG"),
        p("Adds pre-retrieval and post-retrieval optimization steps around the core retrieve-generate pipeline."),

        h3("Pre-Retrieval Techniques"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Technique", 2340), hCell("How It Works", 7020)] }),
            new TableRow({ children: [c("Query Rewriting", 2340), c("LLM rephrases ambiguous queries into clearer versions before search. E.g., \u201Cthat thing Elon said\u201D \u2192 \u201CElon Musk statements about Mars colonization\u201D", 7020)] }),
            new TableRow({ children: [c("HyDE", 2340), c("Hypothetical Document Embeddings \u2014 LLM generates a hypothetical answer, embeds THAT instead of the query. The fake answer is closer in embedding space to real answers than the question is.", 7020)] }),
            new TableRow({ children: [c("Query Expansion", 2340), c("Generate multiple query variants (synonyms, related terms) and search with all of them. Union or re-rank results.", 7020)] }),
            new TableRow({ children: [c("Step-Back Prompting", 2340), c("Ask a broader question first to retrieve background context, then ask the specific question with that context.", 7020)] }),
          ],
        }),
        p(""),

        h3("Post-Retrieval Techniques"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Technique", 2340), hCell("How It Works", 7020)] }),
            new TableRow({ children: [c("Re-Ranking", 2340), c("Cross-encoder model (e.g., Cohere Rerank, BGE-reranker) scores each retrieved chunk against the query. More accurate than bi-encoder similarity but slower.", 7020)] }),
            new TableRow({ children: [c("Context Compression", 2340), c("LLM or extractive model removes irrelevant sentences from retrieved chunks before injecting into the final prompt. Reduces token usage.", 7020)] }),
            new TableRow({ children: [c("Chunk Merging", 2340), c("If multiple chunks from the same document are retrieved, merge them (and fill gaps) to provide a coherent passage.", 7020)] }),
            new TableRow({ children: [c("Diversity Filtering", 2340), c("Remove redundant chunks (MMR \u2014 Maximum Marginal Relevance) to ensure diverse perspectives in context.", 7020)] }),
          ],
        }),
        p(""),
        calloutBox("Advanced RAG Flow: Query \u2192 Rewrite/HyDE \u2192 Embed \u2192 Vector Search \u2192 Re-Rank \u2192 Compress \u2192 LLM \u2192 Answer", "FFF3E0"),
        p(""),

        h2("5.3 Modular RAG"),
        p("A fully composable architecture where each component (retriever, re-ranker, generator, router) is an independent module. Components can be swapped, chained, or run in parallel."),
        bullet("Route queries to different retrievers based on intent"),
        bullet("Chain multiple retrieval steps (iterative refinement)"),
        bullet("Use different LLMs for different query types"),
        bullet("A/B test components independently"),
        p(""),

        h2("5.4 Agentic RAG"),
        p("An LLM agent decides HOW to retrieve, not just WHAT to retrieve. The agent can: reformulate queries, choose which tools/databases to query, decide if more retrieval is needed, and self-correct."),
        calloutBox("Flow: Query \u2192 Agent (decides strategy) \u2192 Tool calls (search, SQL, API) \u2192 Evaluate results \u2192 Maybe retrieve more \u2192 Generate answer", "E3F2FD"),
        bullet("Can handle multi-hop questions (Question A \u2192 retrieve \u2192 Question B \u2192 retrieve \u2192 synthesize)"),
        bullet("Self-corrects when retrieval is insufficient"),
        bullet("Can use multiple data sources (vector DB + SQL + web search)"),
        bullet("Higher latency and cost due to multiple LLM calls", "Trade-off: "),
        p(""),

        h2("5.5 Graph RAG"),
        p("Combines vector search with knowledge graphs. Documents are chunked and embedded as usual, but entities and relationships are also extracted into a graph structure. Retrieval uses both vector similarity and graph traversal."),
        bullet("Excellent for relational questions: \u201CWho collaborated with X on Y?\u201D"),
        bullet("Entity resolution across documents"),
        bullet("Community detection for topic summarization (Microsoft GraphRAG)"),
        bullet("Complex to build and maintain", "Trade-off: "),
        p(""),

        h2("5.6 Multi-Modal RAG"),
        p("Extends RAG beyond text to include images, tables, audio, and video. Each modality has its own embedding model, and retrieval can cross modalities."),
        bullet("Image embeddings: CLIP, SigLIP"),
        bullet("Table extraction: table transformers, Docling"),
        bullet("Audio: Whisper transcription \u2192 text RAG"),
        bullet("Use case: search across slide decks, research papers with figures, product catalogs"),

        h2("5.7 Architecture Decision Matrix"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1560, 1560, 1560, 1560, 1560, 1560],
          rows: [
            new TableRow({ children: [hCell("Architecture", 1560), hCell("Complexity", 1560), hCell("Quality", 1560), hCell("Latency", 1560), hCell("Cost", 1560), hCell("Use Case", 1560)] }),
            new TableRow({ children: [c("Naive", 1560), c("Low", 1560), c("Good", 1560), c("Low", 1560), c("$", 1560), c("Simple Q&A", 1560)] }),
            new TableRow({ children: [c("Advanced", 1560), c("Medium", 1560), c("Very Good", 1560), c("Medium", 1560), c("$$", 1560), c("Production", 1560)] }),
            new TableRow({ children: [c("Modular", 1560), c("High", 1560), c("Excellent", 1560), c("Variable", 1560), c("$$\u2013$$$", 1560), c("Enterprise", 1560)] }),
            new TableRow({ children: [c("Agentic", 1560), c("Very High", 1560), c("Excellent", 1560), c("High", 1560), c("$$$", 1560), c("Complex tasks", 1560)] }),
            new TableRow({ children: [c("Graph", 1560), c("Very High", 1560), c("Excellent*", 1560), c("Medium", 1560), c("$$$", 1560), c("Relational data", 1560)] }),
            new TableRow({ children: [c("Multi-Modal", 1560), c("High", 1560), c("Varies", 1560), c("High", 1560), c("$$$", 1560), c("Mixed media", 1560)] }),
          ],
        }),
        pb,

        // ================================================================
        // 6. RETRIEVAL STRATEGIES
        // ================================================================
        h1("6. Retrieval Strategies"),

        h2("6.1 Dense Retrieval"),
        p("Both queries and documents are encoded into dense vectors using neural embedding models. Similarity is computed via cosine distance or dot product in the embedding space."),
        bullet("Handles synonyms and paraphrases naturally"),
        bullet("Requires embedding model and vector database"),
        bullet("Works best with well-trained embeddings on domain-specific data"),
        p(""),

        h2("6.2 Sparse Retrieval (BM25)"),
        p("Traditional keyword-based retrieval using term frequency and inverse document frequency. BM25 is the standard algorithm, used by Elasticsearch and Lucene."),
        bullet("Excellent for exact-match queries (product names, codes, IDs)"),
        bullet("No embedding model needed \u2014 inverted index only"),
        bullet("Fails on synonyms: searching \u201Ccar\u201D won\u2019t find \u201Cautomobile\u201D"),
        p(""),

        h2("6.3 Hybrid Retrieval"),
        p("Combines dense (semantic) and sparse (keyword) retrieval, then fuses results using Reciprocal Rank Fusion (RRF) or weighted scoring."),
        calloutBox("Hybrid = Dense + Sparse \u2192 RRF Fusion \u2192 Combined ranked list. Captures both semantic meaning and exact keywords.", "E8F5E9"),
        bullet("Best overall retrieval quality in most benchmarks"),
        bullet("Supported natively by Weaviate, Qdrant, Pinecone (sparse vectors)"),
        p(""),

        h2("6.4 Multi-Vector Retrieval"),
        p("Each document is represented by MULTIPLE vectors (e.g., one for the summary, one for each paragraph, one for the title). Query matches against all representations."),
        bullet("ColBERT: generates one vector per TOKEN, enables fine-grained matching"),
        bullet("Multi-representation: embed summary + full text separately"),
        bullet("Higher storage cost but more precise retrieval"),
        p(""),

        h2("6.5 Parent-Child Retrieval"),
        p("Documents are chunked into small child chunks for precise retrieval, but when a child is matched, the PARENT (larger) chunk is returned to the LLM for context."),
        calloutBox("Search on: small chunks (200 chars) for precision. Return to LLM: parent chunks (2000 chars) for context. Best of both worlds.", "FFF3E0"),
        bullet("Retrieves precisely, returns context-rich passages"),
        bullet("Requires maintaining parent-child relationships in metadata"),
        p(""),

        h2("6.6 Self-Querying Retrieval"),
        p("An LLM parses the user\u2019s natural language query into a structured filter + semantic query. E.g., \u201CWhat did Hans Rosling say about poverty after 2010?\u201D becomes: semantic_query=\u201Cpoverty\u201D, filters={speaker: \u201CHans Rosling\u201D, date > 2010}."),
        bullet("Enables natural language metadata filtering"),
        bullet("Supported by LangChain SelfQueryRetriever"),
        bullet("Requires well-defined metadata schema"),

        h2("6.7 Strategy Comparison"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1870, 1870, 1870, 1870, 1880],
          rows: [
            new TableRow({ children: [hCell("Strategy", 1870), hCell("Synonym Handling", 1870), hCell("Exact Match", 1870), hCell("Complexity", 1870), hCell("Best For", 1880)] }),
            new TableRow({ children: [c("Dense", 1870), c("Excellent", 1870), c("Poor", 1870), c("Medium", 1870), c("Semantic Q&A", 1880)] }),
            new TableRow({ children: [c("Sparse (BM25)", 1870), c("None", 1870), c("Excellent", 1870), c("Low", 1870), c("Keyword search", 1880)] }),
            new TableRow({ children: [c("Hybrid", 1870), c("Good", 1870), c("Good", 1870), c("Medium", 1870), c("General purpose", 1880)] }),
            new TableRow({ children: [c("Multi-Vector", 1870), c("Excellent", 1870), c("Good", 1870), c("High", 1870), c("Precision tasks", 1880)] }),
            new TableRow({ children: [c("Parent-Child", 1870), c("Good", 1870), c("Good", 1870), c("Medium", 1870), c("Long documents", 1880)] }),
            new TableRow({ children: [c("Self-Querying", 1870), c("Good", 1870), c("Good", 1870), c("High", 1870), c("Structured data", 1880)] }),
          ],
        }),
        pb,

        // ================================================================
        // 7. PROMPT ENGINEERING FOR RAG
        // ================================================================
        h1("7. Prompt Engineering for RAG"),
        p("The prompt design determines whether the LLM stays grounded in retrieved context or hallucinates. Effective RAG prompts enforce three behaviors: use only the provided context, cite sources, and admit when information is insufficient."),

        h2("7.1 System Prompt Design"),
        p("The system prompt sets the behavioral rules for the LLM. For RAG, it must explicitly constrain the model to use only retrieved context."),

        h3("Minimal Effective Prompt"),
        new Paragraph({
          spacing: { after: 200 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          indent: { left: 360, right: 360 },
          children: [new TextRun({ text: "You are a helpful assistant. Answer questions using ONLY the provided context. If the context does not contain enough information to answer, say \"I don't have enough information to answer that.\" Always cite the source document title when referencing information.", font: "Consolas", size: 20 })],
        }),

        h3("Advanced Prompt with Behaviors"),
        new Paragraph({
          spacing: { after: 200 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          indent: { left: 360, right: 360 },
          children: [new TextRun({ text: "You are a research assistant with access to a knowledge base. Follow these rules strictly:\n1. ONLY use information from the provided context sections.\n2. NEVER use your training knowledge to answer.\n3. If the context is insufficient, say so explicitly.\n4. Cite sources using [Source: title] format.\n5. If multiple sources agree, synthesize them.\n6. If sources conflict, present both views.\n7. Keep answers concise but complete.", font: "Consolas", size: 20 })],
        }),

        h2("7.2 Context Injection Patterns"),
        h3("Pattern 1: Stuffing (Simple)"),
        p("Concatenate all retrieved chunks into one context block. Works well for <5 chunks."),
        new Paragraph({
          spacing: { after: 200 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          indent: { left: 360, right: 360 },
          children: [new TextRun({ text: "Context:\n{chunk_1}\n{chunk_2}\n{chunk_3}\n\n---\nQuestion: {user_query}", font: "Consolas", size: 20 })],
        }),

        h3("Pattern 2: Labeled Sources"),
        p("Label each chunk with its source for better citation."),
        new Paragraph({
          spacing: { after: 200 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          indent: { left: 360, right: 360 },
          children: [new TextRun({ text: "[Source 1: \"Talk Title\" by Speaker]\n{chunk_text}\n\n[Source 2: \"Talk Title\" by Speaker]\n{chunk_text}\n\n---\nQuestion: {user_query}", font: "Consolas", size: 20 })],
        }),

        h3("Pattern 3: Map-Reduce"),
        p("For large context: ask LLM to answer from each chunk separately (map), then combine answers (reduce). Handles >20 chunks without context window overflow."),
        p(""),

        h2("7.3 Hallucination Prevention"),
        bullet("Explicit grounding instruction: \u201CUse ONLY the provided context\u201D"),
        bullet("Low temperature (0.1\u20130.3) for factual answers"),
        bullet("Include a \u201CI don\u2019t know\u201D escape hatch in the prompt"),
        bullet("Post-generation: check if the answer contains claims not in any retrieved chunk"),
        bullet("Structured output: force JSON with answer + sources fields"),
        pb,

        // ================================================================
        // 8. EVALUATION METRICS
        // ================================================================
        h1("8. Evaluation Metrics"),
        p("RAG evaluation requires measuring both retrieval quality (did we find the right chunks?) and generation quality (did the LLM produce a faithful answer?). The RAGAS framework provides standardized metrics for this."),

        h2("8.1 Retrieval Metrics"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Metric", 2340), hCell("What It Measures", 7020)] }),
            new TableRow({ children: [c("Context Precision", 2340), c("Are the retrieved chunks relevant? Proportion of retrieved chunks that are actually useful for answering the question. Higher = less noise in retrieved context.", 7020)] }),
            new TableRow({ children: [c("Context Recall", 2340), c("Did we retrieve ALL relevant chunks? Measures if any critical information was missed. Higher = more complete retrieval.", 7020)] }),
            new TableRow({ children: [c("Hit Rate (MRR)", 2340), c("Is the correct chunk in the top-k results? Mean Reciprocal Rank measures how high the first relevant result appears.", 7020)] }),
            new TableRow({ children: [c("NDCG", 2340), c("Normalized Discounted Cumulative Gain \u2014 are the most relevant chunks ranked highest? Considers both relevance and position.", 7020)] }),
          ],
        }),
        p(""),

        h2("8.2 Generation Metrics"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [2340, 7020],
          rows: [
            new TableRow({ children: [hCell("Metric", 2340), hCell("What It Measures", 7020)] }),
            new TableRow({ children: [c("Faithfulness", 2340), c("Is the answer supported by the retrieved context? Checks that every claim in the answer can be traced back to a retrieved chunk. Prevents hallucination.", 7020)] }),
            new TableRow({ children: [c("Answer Relevancy", 2340), c("Does the answer actually address the question? Measures if the generated response is on-topic and useful.", 7020)] }),
            new TableRow({ children: [c("Answer Correctness", 2340), c("Is the answer factually correct? Requires ground-truth answers for comparison. Combines semantic similarity with factual overlap.", 7020)] }),
            new TableRow({ children: [c("Answer Similarity", 2340), c("How close is the generated answer to the expected answer? Uses embedding similarity between generated and reference answers.", 7020)] }),
          ],
        }),
        p(""),

        h2("8.3 RAGAS Framework"),
        p("RAGAS (Retrieval-Augmented Generation Assessment) is the standard open-source framework for evaluating RAG pipelines. It uses LLM-as-judge to score each metric without requiring human annotation."),

        h3("How RAGAS Works"),
        numberedItem("Prepare evaluation dataset: questions + ground truth answers + retrieved contexts + generated answers", "Data: "),
        numberedItem("RAGAS uses an LLM to decompose the generated answer into individual claims", "Decompose: "),
        numberedItem("Each claim is checked against the retrieved context (faithfulness) and the question (relevancy)", "Verify: "),
        numberedItem("Scores are aggregated into per-sample and overall metrics (0.0 to 1.0)", "Score: "),
        p(""),

        h3("Score Interpretation"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [1560, 2600, 2600, 2600],
          rows: [
            new TableRow({ children: [hCell("Score Range", 1560), hCell("Faithfulness", 2600), hCell("Answer Relevancy", 2600), hCell("Context Precision", 2600)] }),
            new TableRow({ children: [c("0.9\u20131.0", 1560, { color: "2E7D32" }), c("All claims grounded", 2600), c("Directly answers question", 2600), c("All chunks relevant", 2600)] }),
            new TableRow({ children: [c("0.7\u20130.9", 1560, { color: "F57F17" }), c("Mostly grounded, minor gaps", 2600), c("Mostly on-topic", 2600), c("Some noise in results", 2600)] }),
            new TableRow({ children: [c("< 0.7", 1560, { color: "C62828" }), c("Significant hallucination", 2600), c("Off-topic or partial", 2600), c("Poor retrieval quality", 2600)] }),
          ],
        }),
        p(""),

        h2("8.4 Other Evaluation Tools"),
        bullet("LLM-as-judge with custom rubrics (GPT-4 evaluates answer quality)"),
        bullet("Human evaluation (gold standard, expensive, slow)"),
        bullet("DeepEval \u2014 open-source alternative to RAGAS with more metrics"),
        bullet("Arize Phoenix \u2014 observability + evaluation for LLM apps"),
        bullet("LangSmith \u2014 LangChain\u2019s tracing and evaluation platform"),
        pb,

        // ================================================================
        // 9. COMMON PITFALLS AND BEST PRACTICES
        // ================================================================
        h1("9. Common Pitfalls and Best Practices"),

        h2("9.1 Pitfalls to Avoid"),
        new Table({
          width: { size: 9360, type: WidthType.DXA }, columnWidths: [780, 3120, 5460],
          rows: [
            new TableRow({ children: [hCell("#", 780), hCell("Pitfall", 3120), hCell("Why It Hurts", 5460)] }),
            new TableRow({ children: [c("1", 780), c("Chunks too large", 3120), c("Dilutes relevance \u2014 embedding represents a mix of topics, retrieval pulls in noise. LLM gets distracted by irrelevant content in the chunk.", 5460)] }),
            new TableRow({ children: [c("2", 780), c("Chunks too small", 3120), c("Loses context \u2014 a 50-word chunk may lack enough information for a meaningful answer. Need to retrieve many chunks.", 5460)] }),
            new TableRow({ children: [c("3", 780), c("No overlap between chunks", 3120), c("Information at chunk boundaries is split across two chunks. Neither chunk contains the full context.", 5460)] }),
            new TableRow({ children: [c("4", 780), c("Wrong embedding model for domain", 3120), c("General-purpose embeddings may not capture domain-specific semantics (medical, legal, code). Fine-tuning or domain models help.", 5460)] }),
            new TableRow({ children: [c("5", 780), c("Ignoring metadata", 3120), c("Without metadata filtering, retrieval searches the entire index. A question about \u201C2024 revenue\u201D retrieves chunks from 2018.", 5460)] }),
            new TableRow({ children: [c("6", 780), c("No evaluation framework", 3120), c("Flying blind \u2014 you can\u2019t improve what you can\u2019t measure. Changes to chunking/embedding may help or hurt without metrics.", 5460)] }),
            new TableRow({ children: [c("7", 780), c("Overstuffing context", 3120), c("Putting too many chunks in the LLM prompt increases cost and can cause the model to get confused or ignore relevant passages.", 5460)] }),
            new TableRow({ children: [c("8", 780), c("Not handling empty retrieval", 3120), c("If no relevant chunks are found, the LLM hallucinates an answer from training data. Always handle the \u201Cno results\u201D case.", 5460)] }),
            new TableRow({ children: [c("9", 780), c("Embedding query \u2260 embedding docs", 3120), c("Query text is short and question-like; documents are long and declarative. This asymmetry reduces cosine similarity. HyDE helps.", 5460)] }),
            new TableRow({ children: [c("10", 780), c("Not deduplicating results", 3120), c("Multiple chunks from the same document add redundancy, not diversity. Use MMR or document-level deduplication.", 5460)] }),
          ],
        }),
        p(""),

        h2("9.2 Best Practices"),
        numberedItem("Start simple (Naive RAG), measure with RAGAS, then add complexity where metrics show weakness.", "Start simple: "),
        numberedItem("Try 3\u20135 chunk sizes (200, 500, 800, 1000 chars) and compare retrieval metrics for your dataset.", "Experiment with chunk sizes: "),
        numberedItem("10\u201320% of chunk size. This single change often gives the biggest quality improvement.", "Always use overlap: "),
        numberedItem("Store title, author, date, category. Use metadata filters to narrow search scope before vector search.", "Invest in metadata: "),
        numberedItem("Start with hybrid (dense + BM25). It outperforms pure dense retrieval in most benchmarks.", "Use hybrid retrieval: "),
        numberedItem("Build a test set of 50\u2013100 questions with known answers. Run RAGAS after every pipeline change.", "Evaluate continuously: "),
        numberedItem("5 well-chosen chunks beat 20 mediocre ones. Add a re-ranker if top-5 quality is inconsistent.", "Quality over quantity: "),
        numberedItem("Add a post-generation check: does the answer contain claims not found in any retrieved chunk? If yes, flag or regenerate.", "Monitor for hallucination: "),
        numberedItem("Track retrieval scores, latency, and user feedback in production. Watch for score drift over time.", "Log everything: "),
        numberedItem("If the LLM already knows the answer from training data, RAG isn\u2019t adding value. Use private/recent data for meaningful testing.", "Test with data the LLM doesn\u2019t know: "),
      ],
    },
  ],
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(__dirname + "/../RAG_Concepts_Deep_Dive.docx", buffer);
  console.log("RAG Concepts Deep Dive DOCX created successfully!");
});
