/** Browser-only lexical retrieval for the GitHub Pages demo. No network calls. */
const STOP_WORDS = new Set(
  "a an the to of and or is are was were in on for with by at from about what which when where why how who does do did can could would should be it its this that these those i me my you your our us their they them please tell find give show explain list information document".split(" "),
);

const DIMENSIONS = 2048;
const MAX_CHARS = 120_000;
const MAX_CHUNKS = 160;
export const DEMO_MAX_FILES = 12;
export const DEMO_MAX_BYTES = 1024 * 1024;

export function terms(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length > 1 && !STOP_WORDS.has(word))
    .map(word => {
      if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
      if (word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
      return word;
    });
}

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function vectorize(text) {
  const words = terms(text);
  const features = [...words, ...words.slice(1).map((word, i) => words[i] + "_" + word)];
  const counts = new Map();
  for (const feature of features) counts.set(feature, (counts.get(feature) || 0) + 1);
  const vector = new Float64Array(DIMENSIONS);
  for (const [feature, count] of counts) {
    const value = hash(feature);
    const sign = (hash("sign:" + feature) & 1) ? 1 : -1;
    const weight = feature.includes("_") ? 0.35 : 1;
    vector[value % DIMENSIONS] += sign * (1 + Math.log(count)) * weight;
  }
  const norm = Math.sqrt(vector.reduce((total, item) => total + item * item, 0));
  return norm ? vector.map(item => item / norm) : vector;
}

export function createDocument(name, contents, id) {
  const text = contents.trim();
  if (!text || text.includes("\0")) throw new Error("Choose a readable text document.");
  if (text.length > MAX_CHARS) throw new Error("Document exceeds the demo’s 120,000 character limit.");
  const words = text.split(/\s+/);
  const chunks = [];
  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + 160, words.length);
    const content = words.slice(start, end).join(" ");
    chunks.push({ position: chunks.length + 1, text: content, vector: vectorize(content) });
    if (end === words.length) break;
    start = end - 30;
  }
  if (chunks.length > MAX_CHUNKS) throw new Error("Split the document into smaller files.");
  return { id, name, text, chunks, created_at: new Date().toISOString() };
}

function source(document, chunk, score) {
  return {
    document_id: document.id,
    name: document.name,
    chunk: chunk.position,
    text: chunk.text,
    score: score == null ? null : Math.max(-1, Math.min(1, Number(score.toFixed(4)))),
  };
}

export function searchDocuments(documents, query, documentId = "", limit = 5) {
  const queryTerms = new Set(terms(query));
  if (!queryTerms.size) return [];
  const vector = vectorize(query);
  const results = [];
  for (const document of documents) {
    if (documentId && documentId !== document.id) continue;
    for (const chunk of document.chunks) {
      if (!terms(chunk.text).some(term => queryTerms.has(term))) continue;
      const score = chunk.vector.reduce((similarity, value, i) => similarity + value * vector[i], 0);
      if (score >= 0.02) results.push(source(document, chunk, score));
    }
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function evidenceAnswer(question, sources, summary = false) {
  if (!sources.length) return "I couldn't find relevant information in these documents. Try a different question or add a relevant text file.";
  const queryTerms = new Set(terms(question));
  const passages = sources.map((item, i) => {
    const sentences = item.text.split(/(?<=[.!?])\s+/);
    const score = value => new Set(terms(value).filter(term => queryTerms.has(term))).size;
    const excerpt = summary ? sentences.slice(0, 2).join(" ") :
      sentences.reduce((best, current) => score(current) > score(best) ? current : best, "");
    return `[${i + 1}] ${excerpt.slice(0, 700)}`;
  });
  return "Relevant passages from your documents:\n\n" + passages.join("\n\n");
}

export function summarySources(document) {
  const indices = [];
  for (let i = 0; i < 6; i++) {
    const index = Math.round(i * (document.chunks.length - 1) / 5);
    if (!indices.includes(index)) indices.push(index);
  }
  return indices.map(i => source(document, document.chunks[i], null));
}
