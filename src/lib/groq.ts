const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

export type ChatRole = "system" | "user" | "assistant" | "tool";

export type ChatMessage = {
  role: ChatRole;
  content: string | null;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
  name?: string;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type ToolDefinition = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

type GroqChatResponse = {
  choices: {
    message: {
      role: "assistant";
      content: string | null;
      tool_calls?: ToolCall[];
    };
  }[];
};

async function callGroq(
  messages: ChatMessage[],
  tools?: ToolDefinition[]
): Promise<GroqChatResponse["choices"][number]["message"]> {
  const apiKey = process.env.GROQ_API_KEY ?? process.env.GROQ;
  if (!apiKey) throw new Error("Missing GROQ_API_KEY");

  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      ...(tools ? { tools, tool_choice: "auto" } : {}),
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq request failed: ${res.status} ${await res.text()}`);
  }

  const json: GroqChatResponse = await res.json();
  return json.choices[0].message;
}

export async function chatCompletion(
  messages: ChatMessage[],
  tools?: ToolDefinition[]
) {
  return callGroq(messages, tools);
}

export async function generateClaimQuestions(item: {
  title: string;
  description: string;
  category?: string | null;
  color?: string | null;
}): Promise<string[]> {
  const message = await callGroq([
    {
      role: "system",
      content:
        "You help campus security staff verify lost-item claims. Given an item report, " +
        "write exactly 3 short challenge questions a genuine owner could answer but a " +
        "opportunistic false claimant likely couldn't (e.g. specific contents, a mark or " +
        "scratch, what's inside a pocket/case). Do not ask about the title, category, or " +
        "color directly — those are public. Respond with a JSON array of 3 strings, nothing else.",
    },
    {
      role: "user",
      content: `Item: ${item.title}\nCategory: ${item.category ?? "n/a"}\nColor: ${
        item.color ?? "n/a"
      }\nDescription: ${item.description}`,
    },
  ]);

  try {
    const parsed = JSON.parse(message.content ?? "[]");
    if (Array.isArray(parsed)) return parsed.slice(0, 3).map(String);
  } catch {
    // fall through to fallback below
  }
  return [
    "Can you describe something inside or attached to the item that isn't visible in the photo?",
    "Where exactly were you when you lost it, and roughly what time?",
    "Is there any damage, mark, or personalization on it you can describe?",
  ];
}
