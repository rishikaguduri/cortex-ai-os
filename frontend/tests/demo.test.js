import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createDocument, evidenceAnswer, searchDocuments, summarySources, vectorize } from "../src/demo/retrieval.js";

const sample = readFileSync(new URL("../src/demo/cortex-notes.txt", import.meta.url), "utf8");

test("natural-language search retrieves genuine sample evidence", () => {
  const document = createDocument("cortex-notes.txt", sample, "sample");
  const question = "How does Cortex retrieve evidence?";
  const sources = searchDocuments([document], question);
  assert.ok(sources.length > 0);
  assert.match(evidenceAnswer(question, sources), /Cortex retrieves evidence/);
  assert.equal(sources[0].document_id, "sample");
  assert.ok(sources[0].score > 0);
});

test("irrelevant searches do not invent an answer", () => {
  const doc = createDocument("sample.txt", sample, "sample");
  assert.deepEqual(searchDocuments([doc], "pineapple thunderstorm"), []);
  assert.match(evidenceAnswer("pineapple thunderstorm", []), /couldn't find/);
});

test("documents are scoped and the summary references the selected file", () => {
  const first = createDocument("first.txt", "PostgreSQL is a relational database.", "a");
  const second = createDocument("second.txt", "PostgreSQL stores rows. It supports transactions.", "b");
  const found = searchDocuments([first, second], "PostgreSQL", "b");
  assert.ok(found.length > 0);
  assert.ok(found.every(item => item.document_id === "b"));
  const summaries = summarySources(second);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].score, null);
  assert.match(evidenceAnswer("Summarize second.txt", summaries, true), /PostgreSQL stores rows/);
});

test("chunk overlap, document validation, and normalized vectors", () => {
  const input = Array.from({ length: 350 }, (_, i) => "word" + i).join(" ");
  const doc = createDocument("sample.txt", input, "sample");
  assert.equal(doc.chunks.length, 3);
  assert.deepEqual(doc.chunks[0].text.split(" ").slice(-30), doc.chunks[1].text.split(" ").slice(0, 30));
  assert.throws(() => createDocument("empty.txt", " ", "x"), /readable/);
  assert.throws(() => createDocument("large.txt", "word ".repeat(30_000), "x"), /limit/);
  const vector = vectorize("Relevant source evidence");
  assert.ok(Math.abs(vector.reduce((sum, value) => sum + value * value, 0) - 1) < 0.00001);
});
