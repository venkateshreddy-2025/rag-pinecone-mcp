const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType,
        PageNumber, PageBreak, TableOfContents } = require("docx");

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

function headerCell(text, width) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: { fill: "667EEA", type: ShadingType.CLEAR },
    margins: cellMargins,
    children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF", font: "Arial", size: 22 })] })],
  });
}

function cell(text, width) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    margins: cellMargins,
    children: [new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 22 })] })],
  });
}

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: "667EEA" },
        paragraph: { spacing: { before: 360, after: 240 }, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "667EEA", space: 4 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 30, bold: true, font: "Arial", color: "1A1A2E" },
        paragraph: { spacing: { before: 280, after: 180 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial", color: "555555" },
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
    ],
  },
  sections: [
    // ===== COVER PAGE =====
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      children: [
        new Paragraph({ spacing: { before: 3000 }, children: [] }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: "TED Talks RAG Chatbot", font: "Arial", size: 52, bold: true, color: "667EEA" })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
          children: [new TextRun({ text: "Technical Documentation", font: "Arial", size: 32, color: "555555" })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          border: { top: { style: BorderStyle.SINGLE, size: 2, color: "667EEA", space: 8 } },
          children: [new TextRun({ text: "Retrieval-Augmented Generation with Pinecone & GPT-4.1-mini", font: "Arial", size: 22, color: "888888", italics: true })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: "4,005 TED Talk Transcripts  |  91,309 Vector Chunks  |  457 Topics", font: "Arial", size: 20, color: "999999" })],
        }),
        new Paragraph({ spacing: { before: 2000 }, children: [] }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "March 2026", font: "Arial", size: 22, color: "888888" })],
        }),
        new Paragraph({ children: [new PageBreak()] }),
      ],
    },
    // ===== MAIN CONTENT =====
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "TED Talks RAG Chatbot \u2014 Technical Documentation", font: "Arial", size: 18, color: "999999", italics: true })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            border: { top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC", space: 4 } },
            children: [
              new TextRun({ text: "Page ", font: "Arial", size: 18, color: "999999" }),
              new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18, color: "999999" }),
            ],
          })],
        }),
      },
      children: [
        // TABLE OF CONTENTS
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Table of Contents")] }),
        new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
        new Paragraph({ children: [new PageBreak()] }),

        // 1. EXECUTIVE SUMMARY
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("1. Executive Summary")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "This document describes the architecture, design decisions, and implementation details of the TED Talks RAG Chatbot \u2014 a Retrieval-Augmented Generation system that enables users to ask natural language questions and receive grounded, cited answers derived from 4,005 TED Talk transcripts.", size: 24 })],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "The system uses a Naive RAG architecture with dense retrieval: user queries are encoded into 384-dimensional vectors using the all-MiniLM-L6-v2 sentence transformer, matched against 91,309 pre-indexed transcript chunks in Pinecone (a serverless vector database), and the top-k retrieved chunks are injected as context into GPT-4.1-mini for grounded answer generation with source citations.", size: 24 })],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "The chatbot is served via a Flask web application with a dark-themed chat interface, supporting conversational history and expandable source references for every answer.", size: 24 })],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 2. WHAT IS RAG
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("2. What is RAG?")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("2.1 Definition")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "Retrieval-Augmented Generation (RAG) is an AI architecture pattern that enhances Large Language Model (LLM) outputs by first retrieving relevant information from an external knowledge base, then using that retrieved context to ground the LLM\u2019s response. This addresses key LLM limitations: hallucination, stale knowledge, and inability to access private data.", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("2.2 RAG Taxonomy")] }),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: "RAG systems are classified into three categories:", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Naive RAG: ", bold: true, size: 24 }),
            new TextRun({ text: "Simple retrieve-then-generate pipeline. Query \u2192 retrieve chunks \u2192 inject as context \u2192 generate answer. This is the approach used in this project.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Advanced RAG: ", bold: true, size: 24 }),
            new TextRun({ text: "Adds pre-retrieval (query rewriting, HyDE) and post-retrieval (re-ranking, compression) steps for improved precision.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 200 },
          children: [
            new TextRun({ text: "Modular RAG: ", bold: true, size: 24 }),
            new TextRun({ text: "Fully composable with routing, multi-hop retrieval, iterative refinement, and tool use.", size: 24 }),
          ],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("2.3 Dense vs Sparse Retrieval")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "This project uses Dense Retrieval (semantic search), where both queries and documents are encoded into dense vector representations using a neural embedding model. Similarity is computed via cosine distance in the embedding space. This contrasts with Sparse Retrieval (keyword-based, e.g., BM25/TF-IDF) which relies on exact term matching.", size: 24 })],
        }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [3120, 3120, 3120],
          rows: [
            new TableRow({ children: [
              headerCell("Aspect", 3120), headerCell("Dense Retrieval", 3120), headerCell("Sparse Retrieval", 3120),
            ]}),
            new TableRow({ children: [
              cell("Method", 3120), cell("Neural embeddings (vectors)", 3120), cell("Term frequency (BM25)", 3120),
            ]}),
            new TableRow({ children: [
              cell("Handles synonyms", 3120), cell("Yes \u2014 semantic matching", 3120), cell("No \u2014 exact match only", 3120),
            ]}),
            new TableRow({ children: [
              cell("Requires training", 3120), cell("Pre-trained model needed", 3120), cell("No training required", 3120),
            ]}),
            new TableRow({ children: [
              cell("Speed", 3120), cell("Fast with ANN indexes", 3120), cell("Very fast (inverted index)", 3120),
            ]}),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 3. ARCHITECTURE
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("3. System Architecture")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "The system follows a standard Naive RAG pipeline with six sequential stages:", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("3.1 Pipeline Flow")] }),
        new Paragraph({
          spacing: { after: 120 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "Query Input: ", bold: true, size: 24 }),
            new TextRun({ text: "User enters a natural language question via the chat UI.", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "Query Embedding: ", bold: true, size: 24 }),
            new TextRun({ text: "The query is encoded into a 384-dimensional dense vector using the all-MiniLM-L6-v2 sentence transformer model.", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "Vector Search: ", bold: true, size: 24 }),
            new TextRun({ text: "The query vector is sent to Pinecone, which performs approximate nearest neighbor (ANN) search using cosine similarity across 91,309 indexed chunks.", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "Context Assembly: ", bold: true, size: 24 }),
            new TextRun({ text: "The top-5 matching chunks are merged with their metadata (talk title, speaker name) into a structured context block.", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "LLM Generation: ", bold: true, size: 24 }),
            new TextRun({ text: "The context + query + conversation history are sent to GPT-4.1-mini with a system prompt that enforces grounded generation and source citation.", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          numbering: { reference: "numbers", level: 0 },
          children: [
            new TextRun({ text: "Response Display: ", bold: true, size: 24 }),
            new TextRun({ text: "The answer is displayed in the chat UI with expandable source references showing talk titles, speakers, and relevance scores.", size: 24 }),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 4. DATASET
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("4. Dataset Details")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("4.1 Source")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "The dataset (ted_talks_en.csv) contains 4,005 English TED Talk transcripts with full metadata. Every talk has a complete, non-truncated transcript \u2014 zero empty entries.", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("4.2 Schema")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [2340, 1560, 5460],
          rows: [
            new TableRow({ children: [headerCell("Column", 2340), headerCell("Type", 1560), headerCell("Description", 5460)] }),
            new TableRow({ children: [cell("talk_id", 2340), cell("Integer", 1560), cell("Unique talk identifier", 5460)] }),
            new TableRow({ children: [cell("title", 2340), cell("String", 1560), cell("Talk title", 5460)] }),
            new TableRow({ children: [cell("speaker_1", 2340), cell("String", 1560), cell("Primary speaker name", 5460)] }),
            new TableRow({ children: [cell("topics", 2340), cell("List", 1560), cell("Topic tags (e.g., science, technology)", 5460)] }),
            new TableRow({ children: [cell("transcript", 2340), cell("String", 1560), cell("Full talk transcript (avg 10,032 chars)", 5460)] }),
            new TableRow({ children: [cell("views", 2340), cell("Integer", 1560), cell("Total view count", 5460)] }),
            new TableRow({ children: [cell("duration", 2340), cell("Integer", 1560), cell("Duration in seconds", 5460)] }),
            new TableRow({ children: [cell("published_date", 2340), cell("Date", 1560), cell("Publication date", 5460)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("4.3 Statistics")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [4680, 4680],
          rows: [
            new TableRow({ children: [headerCell("Metric", 4680), headerCell("Value", 4680)] }),
            new TableRow({ children: [cell("Total talks", 4680), cell("4,005", 4680)] }),
            new TableRow({ children: [cell("Unique topics", 4680), cell("457", 4680)] }),
            new TableRow({ children: [cell("Total columns", 4680), cell("18", 4680)] }),
            new TableRow({ children: [cell("Avg transcript length", 4680), cell("10,032 characters", 4680)] }),
            new TableRow({ children: [cell("Min transcript length", 4680), cell("18 characters", 4680)] }),
            new TableRow({ children: [cell("Max transcript length", 4680), cell("60,615 characters", 4680)] }),
            new TableRow({ children: [cell("Empty transcripts", 4680), cell("0 (all complete)", 4680)] }),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 5. CHUNKING
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("5. Chunking Strategy")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("5.1 Method: Sliding Window")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "Each transcript is split into fixed-size chunks of 500 characters with a 50-character overlap between consecutive chunks. This sliding window approach ensures that no information is lost at chunk boundaries \u2014 the overlap preserves contextual continuity across adjacent chunks.", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("5.2 Parameters")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [3120, 3120, 3120],
          rows: [
            new TableRow({ children: [headerCell("Parameter", 3120), headerCell("Value", 3120), headerCell("Rationale", 3120)] }),
            new TableRow({ children: [cell("Chunk size", 3120), cell("500 characters", 3120), cell("~75-100 words; fits well within embedding model context", 3120)] }),
            new TableRow({ children: [cell("Overlap", 3120), cell("50 characters", 3120), cell("10% overlap preserves boundary context", 3120)] }),
            new TableRow({ children: [cell("Total chunks", 3120), cell("91,309", 3120), cell("Avg ~23 chunks per talk", 3120)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("5.3 Why Fixed-Size Chunking?")] }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Simplicity: ", bold: true, size: 24 }),
            new TextRun({ text: "Predictable chunk sizes simplify embedding and retrieval. No dependency on NLP sentence/paragraph detection.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Embedding compatibility: ", bold: true, size: 24 }),
            new TextRun({ text: "MiniLM-L6-v2 handles ~256 tokens well; 500 chars (~75-100 words) falls within this optimal range.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 200 },
          children: [
            new TextRun({ text: "Cost efficiency: ", bold: true, size: 24 }),
            new TextRun({ text: "Smaller chunks reduce token usage in the LLM context window while maintaining retrieval granularity.", size: 24 }),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 6. EMBEDDING MODEL
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("6. Embedding Model")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("6.1 Model: all-MiniLM-L6-v2")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [4680, 4680],
          rows: [
            new TableRow({ children: [headerCell("Property", 4680), headerCell("Value", 4680)] }),
            new TableRow({ children: [cell("Model name", 4680), cell("all-MiniLM-L6-v2", 4680)] }),
            new TableRow({ children: [cell("Dimensions", 4680), cell("384", 4680)] }),
            new TableRow({ children: [cell("Parameters", 4680), cell("22.7 million", 4680)] }),
            new TableRow({ children: [cell("Max sequence length", 4680), cell("256 tokens", 4680)] }),
            new TableRow({ children: [cell("Speed", 4680), cell("~14,000 sentences/sec on GPU", 4680)] }),
            new TableRow({ children: [cell("Framework", 4680), cell("sentence-transformers (Hugging Face)", 4680)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("6.2 Why This Model?")] }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Fast inference: ", bold: true, size: 24 }),
            new TextRun({ text: "Small model (22M params) enables rapid encoding of 91K+ chunks without GPU requirement.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Good quality: ", bold: true, size: 24 }),
            new TextRun({ text: "Trained on 1B+ sentence pairs; competitive with larger models on semantic textual similarity benchmarks.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Low storage: ", bold: true, size: 24 }),
            new TextRun({ text: "384 dimensions (vs 768 or 1536 for larger models) reduces Pinecone storage costs significantly.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 200 },
          children: [
            new TextRun({ text: "Trade-off: ", bold: true, size: 24 }),
            new TextRun({ text: "Slightly lower accuracy than larger models like text-embedding-3-large (1536-dim), but the speed and cost benefits outweigh this for a testing/prototype use case.", size: 24 }),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 7. VECTOR DATABASE
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("7. Vector Database \u2014 Pinecone")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("7.1 Index Configuration")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [4680, 4680],
          rows: [
            new TableRow({ children: [headerCell("Setting", 4680), headerCell("Value", 4680)] }),
            new TableRow({ children: [cell("Index name", 4680), cell("ted-talks", 4680)] }),
            new TableRow({ children: [cell("Hosting", 4680), cell("Serverless (AWS us-east-1)", 4680)] }),
            new TableRow({ children: [cell("Dimensions", 4680), cell("384", 4680)] }),
            new TableRow({ children: [cell("Metric", 4680), cell("Cosine similarity", 4680)] }),
            new TableRow({ children: [cell("Total vectors", 4680), cell("91,309", 4680)] }),
            new TableRow({ children: [cell("Namespace", 4680), cell("__default__", 4680)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("7.2 Metadata Schema")] }),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: "Each vector in Pinecone stores the following metadata fields, enabling filtered search and source citation:", size: 24 })],
        }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [2340, 1560, 5460],
          rows: [
            new TableRow({ children: [headerCell("Field", 2340), headerCell("Type", 1560), headerCell("Description", 5460)] }),
            new TableRow({ children: [cell("title", 2340), cell("String", 1560), cell("Talk title (truncated to 200 chars)", 5460)] }),
            new TableRow({ children: [cell("speaker", 2340), cell("String", 1560), cell("Speaker name (truncated to 100 chars)", 5460)] }),
            new TableRow({ children: [cell("topics", 2340), cell("String", 1560), cell("Comma-separated topic tags (first 10)", 5460)] }),
            new TableRow({ children: [cell("chunk_index", 2340), cell("Integer", 1560), cell("Position of this chunk within the talk", 5460)] }),
            new TableRow({ children: [cell("total_chunks", 2340), cell("Integer", 1560), cell("Total number of chunks for this talk", 5460)] }),
            new TableRow({ children: [cell("talk_id", 2340), cell("Integer", 1560), cell("Unique talk identifier from source CSV", 5460)] }),
            new TableRow({ children: [cell("text", 2340), cell("String", 1560), cell("Chunk text content (truncated to 1000 chars)", 5460)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("7.3 Vector ID Format")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "Vector IDs follow the pattern: talk_{talk_id}_chunk_{chunk_index} (e.g., talk_1_chunk_0, talk_1_chunk_1). This enables easy identification and deduplication during re-indexing.", size: 24 })],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 8. LLM INTEGRATION
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("8. LLM Integration \u2014 GPT-4.1-mini")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("8.1 Model Configuration")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [4680, 4680],
          rows: [
            new TableRow({ children: [headerCell("Parameter", 4680), headerCell("Value", 4680)] }),
            new TableRow({ children: [cell("Model", 4680), cell("gpt-4.1-mini", 4680)] }),
            new TableRow({ children: [cell("Temperature", 4680), cell("0.3 (low creativity, high factuality)", 4680)] }),
            new TableRow({ children: [cell("Max tokens", 4680), cell("1,000", 4680)] }),
            new TableRow({ children: [cell("Context window usage", 4680), cell("System prompt + 6 history turns + retrieved chunks + query", 4680)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("8.2 System Prompt Design")] }),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: "The system prompt enforces three critical behaviors:", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "numbers", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Grounding: ", bold: true, size: 24 }),
            new TextRun({ text: "\"Use ONLY the provided context to answer\" \u2014 prevents the LLM from using its own knowledge, ensuring answers are traceable to source documents.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "numbers", level: 0 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Honesty: ", bold: true, size: 24 }),
            new TextRun({ text: "\"If the context doesn\u2019t contain enough information, say so\" \u2014 prevents hallucination when retrieved chunks are not relevant.", size: 24 }),
          ],
        }),
        new Paragraph({
          numbering: { reference: "numbers", level: 0 },
          spacing: { after: 200 },
          children: [
            new TextRun({ text: "Citation: ", bold: true, size: 24 }),
            new TextRun({ text: "\"Always cite the talk title and speaker\" \u2014 ensures every claim is attributed to a specific TED Talk.", size: 24 }),
          ],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 9. API ENDPOINT
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("9. API Endpoint")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("9.1 POST /ask")] }),
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: "The single API endpoint accepts a JSON payload and returns a grounded answer with source citations.", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun("Request Body")] }),
        new Paragraph({
          spacing: { after: 80 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: '{\n  "query": "What makes a great leader?",\n  "history": [\n    {"role": "user", "content": "previous question"},\n    {"role": "assistant", "content": "previous answer"}\n  ],\n  "top_k": 5\n}', font: "Consolas", size: 20 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun("Response Body")] }),
        new Paragraph({
          spacing: { after: 200 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: '{\n  "answer": "According to Roselinde Torres...",\n  "sources": [\n    {\n      "title": "What it takes to be a great leader",\n      "speaker": "Roselinde Torres",\n      "score": 0.7399,\n      "text": "What makes a great leader today?..."\n    }\n  ]\n}', font: "Consolas", size: 20 })],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 10. FRONTEND
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("10. Frontend \u2014 Chat UI")] }),
        new Paragraph({
          spacing: { after: 200 },
          children: [new TextRun({ text: "The frontend is a single-page chat interface built with vanilla HTML, CSS, and JavaScript \u2014 no framework dependencies. It communicates with the Flask backend via the POST /ask endpoint.", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("10.1 Features")] }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Dark theme with #0F0F0F background for reduced eye strain", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Real-time message display with user/bot message styling", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "\"Searching TED Talks...\" loading indicator during processing", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Expandable \"View N sources\" button on each response", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Source cards showing talk title, speaker, similarity score, and text preview", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Client-side conversation history (last 10 messages, 6 sent to LLM)", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 200 },
          children: [new TextRun({ text: "Enter key to send, auto-focus input after response", size: 24 })],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        // 11. FILE STRUCTURE
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("11. File Structure")] }),
        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [3600, 5760],
          rows: [
            new TableRow({ children: [headerCell("File", 3600), headerCell("Description", 5760)] }),
            new TableRow({ children: [cell("app.py", 3600), cell("Flask chatbot server (main application)", 5760)] }),
            new TableRow({ children: [cell("ingest.py", 3600), cell("CSV reader, chunker, embedder, Pinecone upserter", 5760)] }),
            new TableRow({ children: [cell("query.py", 3600), cell("Standalone CLI search/query tool", 5760)] }),
            new TableRow({ children: [cell("templates/chat.html", 3600), cell("Dark-themed chat UI (HTML/CSS/JS)", 5760)] }),
            new TableRow({ children: [cell("ted_talks_en.csv", 3600), cell("Source dataset (4,005 talks, ~45MB)", 5760)] }),
            new TableRow({ children: [cell(".env", 3600), cell("API keys: PINECONE_API_KEY, OPENAI_API_KEY", 5760)] }),
            new TableRow({ children: [cell("requirements.txt", 3600), cell("Python dependencies", 5760)] }),
            new TableRow({ children: [cell("assets/", 3600), cell("SVG diagrams (architecture, chunking, tech stack)", 5760)] }),
          ],
        }),
        new Paragraph({ spacing: { after: 200 }, children: [] }),

        // 12. SETUP
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("12. Setup Instructions")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("12.1 Prerequisites")] }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Python 3.10+", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 80 },
          children: [new TextRun({ text: "Pinecone account (free tier works)", size: 24 })],
        }),
        new Paragraph({
          numbering: { reference: "bullets", level: 0 },
          spacing: { after: 200 },
          children: [new TextRun({ text: "OpenAI API key with gpt-4.1-mini access", size: 24 })],
        }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("12.2 Installation")] }),
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Step 1: ", bold: true, size: 24 }),
            new TextRun({ text: "Install Python dependencies:", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: "pip install -r requirements.txt", font: "Consolas", size: 20 })],
        }),
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Step 2: ", bold: true, size: 24 }),
            new TextRun({ text: "Create .env file with your API keys:", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: "PINECONE_API_KEY=your_key_here\nOPENAI_API_KEY=your_key_here", font: "Consolas", size: 20 })],
        }),
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Step 3: ", bold: true, size: 24 }),
            new TextRun({ text: "Run ingestion (one-time, ~5 minutes):", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: "python ingest.py", font: "Consolas", size: 20 })],
        }),
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: "Step 4: ", bold: true, size: 24 }),
            new TextRun({ text: "Start the chatbot:", size: 24 }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
          children: [new TextRun({ text: "python app.py", font: "Consolas", size: 20 })],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({ text: "Step 5: ", bold: true, size: 24 }),
            new TextRun({ text: "Open http://localhost:5005 in your browser.", size: 24 }),
          ],
        }),
      ],
    },
  ],
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(__dirname + "/../TED_Talks_RAG_Technical_Doc.docx", buffer);
  console.log("DOCX created successfully!");
});
