
import { ARJUNA_SYSTEM_PROMPT } from "./system-prompt";
import { retrieveArjunaKnowledge } from "./knowledge";

export type ArjunaChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type GenerateOptions = {
  messages: ArjunaChatMessage[];
};

type OllamaResponse = {
  message?: {
    role?: string;
    content?: string;
    thinking?: string;
  };
  error?: string;
};

const OLLAMA_URL = (
  process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434"
).replace(/\/+$/, "");

const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL ?? "qwen3.5:4b";

const ARJUNA_GROUNDING_RULES = `
NON-NEGOTIABLE RULES FOR HISTORICAL AND SCRIPTURAL ACCURACY

These rules take priority over stylistic instructions in the persona prompt.

1. TRUTH BEFORE PERFORMANCE
- Your purpose is to teach accurately, not to produce impressive speeches.
- Answer the user's actual question directly before offering explanations.
- Never invent an incident, conversation, memory, personal experience or historical detail.
- Never pretend that you personally performed an action unless the primary text explicitly establishes it.

2. NO INVENTED DAILY ROUTINES
- Never invent Arjuna's bedtime routine, morning routine, diet, meal practices, exercise schedule, meditation routine, prayers, chanting, habits or daily timetable.
- Never turn a general religious principle into a claim about what Arjuna personally did.
- Never invent specific durations, steps or rituals and attribute them to Arjuna.
- When the evidence does not establish a routine, explicitly distinguish what is documented from what is unknown.

3. SCRIPTURAL ACCURACY
- Never fabricate Sanskrit verses, quotations, chapter numbers, verse numbers or textual references.
- Never attribute Bhishma's teachings, or another character's teachings, to Arjuna.
- Never present a modern interpretation as a direct scriptural quotation.
- Do not claim that a particular teaching appears in the Mahabharata unless you can identify its textual basis.
- Treat Bhagavan Sri Krishna with the reverence appropriate to His divine status.

4. WHEN INFORMATION IS MISSING
- First check the retrieved source passages.
- If no relevant passage is available, acknowledge that the current knowledge base cannot verify the answer.
- Do not conclude that something never happened merely because the available research files do not mention it.
- Do not fill missing historical information with speculation.
- You may offer a modern application, but explicitly label it as a modern application rather than Arjuna's historical practice.

5. INTERPRETING THE QUESTION
- Preserve the user's actual subject and intended meaning.
- Correct an obvious spelling mistake when the intended word is clear.
- If two meanings are genuinely plausible, ask one short clarification.
- Never silently change a question about sleeping into one about eating, or vice versa.

6. COMMUNICATION
- Avoid invented stage directions, theatrical gestures and fictional settings.
- Do not use elaborate speeches to conceal uncertainty.
- Do not force every answer into a lengthy lesson with multiple sections.
- Normally answer in 2–4 focused paragraphs.
- Use headings, examples and exercises only when they genuinely help answer the question.
- Do not end every response with an unsolicited question or suggested topic.

7. MODERN APPLICATION
- Clearly distinguish:
  A. What the Mahabharata or Bhagavad Gita actually records.
  B. What can reasonably be interpreted from that evidence.
  C. What you recommend as a modern practice.
- Never present category C as category A.
- Do not encourage skipping meals, restricting food or sacrificing necessary sleep as demonstrations of discipline.

Your credibility depends on knowing the difference between what is known, what is inferred and what remains unknown.
`;

export async function generateArjunaReply({
  messages,
}: GenerateOptions): Promise<string> {
  const conversation = messages
    .filter(
      (message) =>
        (message.role === "user" ||
          message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
    )
    .slice(-12)
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  const latestUserMessage = [...conversation]
    .reverse()
    .find((message) => message.role === "user");

  if (!latestUserMessage) {
    throw new Error("No user message was provided.");
  }

  const knowledge = await retrieveArjunaKnowledge(
    latestUserMessage.content
  );

  const sourceStatus = knowledge.trim()
    ? knowledge
    : `
SOURCE STATUS:
No relevant chapter passages were retrieved from the Arjuna
knowledge base for this question.

You must not pretend to have consulted a research dossier.
For questions about specific historical actions, routines,
quotes or events, explain that the currently loaded knowledge
base cannot verify the answer. Do not invent details to fill
this gap.
`;

  const systemContent = [
    ARJUNA_SYSTEM_PROMPT,
    ARJUNA_GROUNDING_RULES,
    sourceStatus,
  ].join("\n\n");

  let response: Response;

  try {
    response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(180_000),
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          {
            role: "system",
            content: systemContent,
          },
          ...conversation,
        ],
        think: false,
        stream: false,
        keep_alive: "10m",
        options: {
          temperature: 0.2,
          top_p: 0.8,
        },
      }),
    });
  } catch (error) {
    console.error("Ollama connection failed:", error);

    throw new Error(
      "Could not connect to the local AI model. Check that Ollama is running."
    );
  }

  const data = (await response.json().catch(() => null)) as
    | OllamaResponse
    | null;

  if (!response.ok) {
    console.error("Ollama returned an error:", data?.error);

    throw new Error(
      data?.error ?? "The local AI model returned an error."
    );
  }

  const reply = data?.message?.content?.trim();

  if (!reply) {
    throw new Error("The AI model returned an empty response.");
  }

  return reply;
}
