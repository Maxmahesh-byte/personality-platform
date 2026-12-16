import { readFile } from "node:fs/promises";
import path from "node:path";

interface Chapter {
  id: string;
  title: string;
  file: string;
  status?: string;
  word_count?: number;
}

interface Manifest {
  edition?: string;
  editorial_status?: string;
  source_document?: string;
  chapters: Chapter[];
}

interface KnowledgeChunk {
  chapterId: string;
  chapterTitle: string;
  sectionTitle: string;
  text: string;
  terms: Set<string>;
  score: number;
}

interface TopicRule {
  pattern: RegExp;
  chapterId: string;
  sectionPattern?: RegExp;
  boost: number;
  sectionBoost: number;
  terms: string[];
}

const KNOWLEDGE_DIR = path.resolve(
  process.cwd(),
  "knowledge/arjuna"
);

const MAX_CHUNK_LENGTH = 2200;
const DEFAULT_MAX_CHUNKS = 5;
const DEFAULT_MAX_CHARACTERS = 10000;

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "was", "were", "with",
  "from", "that", "this", "what", "when", "where",
  "how", "why", "who", "you", "your", "his", "her",
  "about", "into", "have", "has", "had", "does",
  "did", "can", "could", "would", "should", "will",
  "not", "but", "all", "any", "also", "than",
  "then", "there", "their", "they", "them", "our",
  "ours", "its", "been", "being", "before", "after",
  "while", "were", "was", "are", "is", "am", "be",
  "to", "of", "in", "on", "at", "by", "as", "an",
  "a", "i", "me", "my", "we", "us", "it", "do",
  "did", "does", "going", "go", "went", "would",
  "tell", "explain", "please", "actually"
]);

// Topic rules direct questions towards the most relevant
// chapter even when the question uses different wording.
const TOPIC_RULES: TopicRule[] = [
  {
    pattern: /\b(bed|bedtime|sleep|sleeping|night|evening|rest)\b/i,
    chapterId: "15",
    sectionPattern: /15\.1|15\.3|central evidence|undocumented routine/i,
    boost: 12,
    sectionBoost: 8,
    terms: [
      "bedtime",
      "sleep",
      "sleeping",
      "routine",
      "habits",
      "daily",
      "undocumented",
      "rest"
    ]
  },
  {
    pattern: /\b(eat|eating|food|meal|meals|diet|hungry)\b/i,
    chapterId: "15",
    sectionPattern: /15\.1|15\.3|15\.4|evidence problem|undocumented routine/i,
    boost: 12,
    sectionBoost: 8,
    terms: [
      "eating",
      "food",
      "meal",
      "diet",
      "routine",
      "habits",
      "undocumented"
    ]
  },
  {
    pattern: /\b(daily|routine|routines|habit|habits|schedule|morning|discipline)\b/i,
    chapterId: "15",
    boost: 9,
    sectionBoost: 5,
    terms: ["daily", "routine", "habits", "discipline", "practice"]
  },
  {
    pattern: /\b(bhishma|bhīṣma|anushasana|anuśāsana|shanti|śānti|rajadharma|mokshadharma)\b/i,
    chapterId: "18",
    boost: 12,
    sectionBoost: 6,
    terms: [
      "bhishma",
      "bhīṣma",
      "teachings",
      "shanti",
      "anushasana",
      "rajadharma",
      "mokshadharma"
    ]
  },
  {
    pattern: /\b(wisdom|knowledge|map metaphor|discernment)\b/i,
    chapterId: "6",
    boost: 9,
    sectionBoost: 5,
    terms: ["knowledge", "wisdom", "map", "discernment", "learning"]
  },
  {
    pattern: /\b(krishna|kṛṣṇa|bhagavan|bhagavān|devotion|surrender)\b/i,
    chapterId: "13",
    boost: 8,
    sectionBoost: 4,
    terms: ["krishna", "kṛṣṇa", "bhagavan", "devotion", "surrender"]
  },
  {
    pattern: /\b(gita|gītā|battlefield|kurukshetra|kurukṣetra)\b/i,
    chapterId: "12",
    boost: 9,
    sectionBoost: 5,
    terms: ["gita", "gītā", "battlefield", "kurukshetra", "transformation"]
  },
  {
    pattern: /\b(vow|vows|promise|promises|gandiva|gāṇḍīva|yudhishthira|yudhiṣṭhira)\b/i,
    chapterId: "10",
    boost: 8,
    sectionBoost: 5,
    terms: ["vow", "promise", "gandiva", "gāṇḍīva", "yudhishthira"]
  },
  {
    pattern: /\b(uttara|brihannala|bṛhannalā|virata|virāṭa)\b/i,
    chapterId: "14",
    boost: 10,
    sectionBoost: 5,
    terms: ["uttara", "brihannala", "virata", "incognito"]
  },
  {
    pattern: /\b(anugita|anugītā|forgetting|forgot|remember)\b/i,
    chapterId: "17",
    boost: 9,
    sectionBoost: 5,
    terms: ["anugita", "anugītā", "forgetting", "teaching"]
  }
];

function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return [
    ...new Set(
      normalise(text)
        .split(" ")
        .filter(
          (word) =>
            word.length >= 2 &&
            !STOP_WORDS.has(word)
        )
    )
  ];
}

function splitLongParagraph(
  paragraph: string,
  maxLength: number
): string[] {
  if (paragraph.length <= maxLength) {
    return [paragraph];
  }

  const sentences = paragraph.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = "";
      }

      for (let i = 0; i < sentence.length; i += maxLength) {
        chunks.push(sentence.slice(i, i + maxLength));
      }

      continue;
    }

    if (current.length + sentence.length + 1 > maxLength) {
      if (current) chunks.push(current);
      current = sentence;
    } else {
      current = current
        ? `${current} ${sentence}`
        : sentence;
    }
  }

  if (current) chunks.push(current);

  return chunks;
}

function splitIntoChunks(
  markdown: string,
  chapterId: string,
  chapterTitle: string
): KnowledgeChunk[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");

  const sections: Array<{
    title: string;
    body: string;
  }> = [];

  let currentTitle = "Chapter overview";
  let currentBody: string[] = [];

  function flush() {
    const body = currentBody.join("\n").trim();

    if (body) {
      sections.push({
        title: currentTitle,
        body
      });
    }

    currentBody = [];
  }

  for (const line of lines) {
    const heading = line.match(/^(#{1,4})\s+(.+?)\s*$/);

    if (heading) {
      const level = heading[1].length;
      const title = heading[2].trim();

      if (level === 1) {
        // Do not include the chapter title as a subsection.
        flush();
        currentTitle = "Chapter overview";
        continue;
      }

      flush();
      currentTitle = title;
      continue;
    }

    currentBody.push(line);
  }

  flush();

  const results: KnowledgeChunk[] = [];

  for (const section of sections) {
    const paragraphs = section.body
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    let current = "";

    function saveCurrent() {
      if (!current.trim()) return;

      const text = current.trim();

      results.push({
        chapterId,
        chapterTitle,
        sectionTitle: section.title,
        text,
        terms: new Set(
          tokenize(
            `${chapterTitle} ${section.title} ${text}`
          )
        ),
        score: 0
      });

      current = "";
    }

    for (const paragraph of paragraphs) {
      const pieces = splitLongParagraph(
        paragraph,
        MAX_CHUNK_LENGTH
      );

      for (const piece of pieces) {
        if (
          current.length + piece.length + 2 >
          MAX_CHUNK_LENGTH
        ) {
          saveCurrent();
        }

        current = current
          ? `${current}\n\n${piece}`
          : piece;
      }
    }

    saveCurrent();
  }

  return results;
}

function calculateScore(
  query: string,
  queryTerms: string[],
  chunk: KnowledgeChunk
): number {
  const normalizedQuery = normalise(query);
  const normalizedText = normalise(chunk.text);
  const normalizedSection = normalise(chunk.sectionTitle);
  const normalizedTitle = normalise(chunk.chapterTitle);

  let score = 0;

  // Direct term matches.
  for (const term of queryTerms) {
    if (chunk.terms.has(term)) {
      score += 1;
    }

    if (normalizedSection.includes(term)) {
      score += 2;
    }

    if (normalizedTitle.includes(term)) {
      score += 2;
    }
  }

  // Exact phrase match is stronger than scattered word matches.
  if (
    normalizedQuery.length >= 5 &&
    normalizedText.includes(normalizedQuery)
  ) {
    score += 8;
  }

  // Targeted chapter boosts for specific question categories.
  for (const rule of TOPIC_RULES) {
    if (!rule.pattern.test(query)) continue;

    if (chunk.chapterId === rule.chapterId) {
      score += rule.boost;

      if (
        rule.sectionPattern?.test(
          `${chunk.sectionTitle} ${chunk.text.slice(0, 300)}`
        )
      ) {
        score += rule.sectionBoost;
      }

      for (const term of rule.terms) {
        const normalizedTerm = normalise(term);

        if (
          chunk.terms.has(normalizedTerm) ||
          normalizedSection.includes(normalizedTerm)
        ) {
          score += 0.5;
        }
      }
    }
  }

  return score;
}

export async function retrieveArjunaKnowledge(
  query: string,
  options: {
    maxChunks?: number;
    maxCharacters?: number;
  } = {}
): Promise<string> {
  const cleanQuery = query.trim();

  if (!cleanQuery) return "";

  const maxChunks = options.maxChunks ?? DEFAULT_MAX_CHUNKS;
  const maxCharacters =
    options.maxCharacters ?? DEFAULT_MAX_CHARACTERS;

  const queryTerms = tokenize(cleanQuery);

  if (queryTerms.length === 0) return "";

  try {
    const manifestPath = path.join(
      KNOWLEDGE_DIR,
      "chapters",
      "manifest.json"
    );

    const manifestText = await readFile(manifestPath, "utf8");
    const manifest = JSON.parse(manifestText) as Manifest;

    if (
      !manifest ||
      !Array.isArray(manifest.chapters) ||
      manifest.chapters.length === 0
    ) {
      throw new Error("Invalid or empty Arjuna knowledge manifest.");
    }

    const allChunks: KnowledgeChunk[] = [];

    for (const chapter of manifest.chapters) {
      if (!chapter.file || !chapter.title) continue;

      // Permit only a plain filename from the manifest.
      const filename = path.basename(chapter.file);

      if (filename !== chapter.file || !filename.endsWith(".md")) {
        console.warn("Skipping unsafe chapter filename:", chapter.file);
        continue;
      }

      const chapterPath = path.join(
        KNOWLEDGE_DIR,
        "chapters",
        filename
      );

      let markdown: string;

      try {
        markdown = await readFile(chapterPath, "utf8");
      } catch {
        console.warn("Arjuna chapter missing:", filename);
        continue;
      }

      const chunks = splitIntoChunks(
        markdown,
        chapter.id,
        chapter.title
      );

      allChunks.push(...chunks);
    }

    const ranked = allChunks
      .map((chunk) => ({
        ...chunk,
        score: calculateScore(cleanQuery, queryTerms, chunk)
      }))
      .filter((chunk) => chunk.score > 0)
      .sort((a, b) => b.score - a.score);

    // Keep a small number of passages per chapter so one chapter
    // cannot crowd out every other relevant source.
    const selected: KnowledgeChunk[] = [];
    const chapterCounts = new Map<string, number>();

    for (const chunk of ranked) {
      const count = chapterCounts.get(chunk.chapterId) ?? 0;

      if (count >= 2) continue;

      selected.push(chunk);
      chapterCounts.set(chunk.chapterId, count + 1);

      if (selected.length >= maxChunks) break;
    }

    if (selected.length === 0) {
      console.info(
        "[Arjuna retrieval] No matching passages for:",
        cleanQuery.slice(0, 120)
      );

      return "";
    }

    const sections: string[] = [];
    let totalCharacters = 0;

    for (const chunk of selected) {
      const passage = [
        `[SOURCE: Chapter ${chunk.chapterId} — ${chunk.chapterTitle}]`,
        `[SECTION: ${chunk.sectionTitle}]`,
        `[EDITION: Reconstructed persona dossier; not a primary-text quotation.]`,
        chunk.text
      ].join("\n");

      const remaining = maxCharacters - totalCharacters;

      if (remaining <= 250) break;

      const clipped =
        passage.length > remaining
          ? passage.slice(0, remaining)
          : passage;

      sections.push(clipped);
      totalCharacters += clipped.length;

      if (clipped.length < passage.length) break;
    }

    const status = manifest.edition ?? "unspecified";

    console.info(
      "[Arjuna retrieval]",
      selected.map(
        (chunk) =>
          `Chapter ${chunk.chapterId}, ${chunk.sectionTitle} (score ${chunk.score})`
      )
    );

    return [
      "ARJUNA KNOWLEDGE RETRIEVAL",
      `Knowledge-base edition: ${status}.`,
      manifest.editorial_status ??
        "The dossier's exact original wording and source references require verification.",
      "",
      "EVIDENCE RULE:",
      "This is reconstructed persona research material, not the primary Mahabharata or Bhagavad Gita text. Do not invent quotations or exact references. Distinguish textual accounts, interpretation and modern application. Attribute Bhishma's teachings to Bhishma.",
      "",
      "RETRIEVED PASSAGES:",
      "",
      sections.join("\n\n---\n\n")
    ].join("\n");
  } catch (error) {
    console.error("Arjuna knowledge retrieval failed:", error);
    return "";
  }
}
