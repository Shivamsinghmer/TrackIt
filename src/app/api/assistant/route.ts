import { NextResponse } from "next/server";
import { createClient } from "@/lib/server";
import { chatCompletion, type ChatMessage, type ToolDefinition } from "@/lib/groq";
import { searchItemsAction } from "@/app/items/actions";
import { ITEM_CATEGORIES, type AssistantDraft } from "@/lib/types";

export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `You are the TrackIt Campus assistant, an AI-powered lost & found helper for a college campus.

You help two kinds of users:
- Someone who LOST an item and wants to find it — use the search_items tool with search_type "found" to look through items other people have turned in.
- Someone who FOUND an item and wants to report it, or check who's looking for it — use search_items with search_type "lost" if they want to check for a matching lost report, or draft_report if they want to file it.

If the user wants to file a report (lost or found), gather: title, a detailed description, category, color, location, and date if mentioned, then call draft_report. Don't invent details they didn't give you — ask a brief follow-up only if title or description is missing.

Keep replies short (1-3 sentences) and calm — the user may be stressed about a lost item. Never claim you found their exact item; only say a search or draft has run and let the UI show results.`;

const tools: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "search_items",
      description:
        "Search existing lost or found item reports using natural language, matching text against photos and descriptions.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "What to search for, e.g. 'black wallet near library'" },
          search_type: {
            type: "string",
            enum: ["lost", "found"],
            description: "Which list to search: 'found' items (for someone who lost something) or 'lost' reports (for someone who found something).",
          },
        },
        required: ["query", "search_type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_report",
      description: "Prepare a draft lost/found item report for the user to review and submit.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["lost", "found"] },
          title: { type: "string" },
          description: { type: "string" },
          category: { type: "string", enum: ITEM_CATEGORIES as unknown as string[] },
          color: { type: "string" },
          location: { type: "string" },
        },
        required: ["type", "title", "description"],
      },
    },
  },
];

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messages } = (await request.json()) as { messages: ChatMessage[] };

  const conversation: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...messages,
  ];

  const first = await chatCompletion(conversation, tools);

  let results: Awaited<ReturnType<typeof searchItemsAction>> | undefined;
  let draft: AssistantDraft | undefined;

  if (first.tool_calls?.length) {
    conversation.push({
      role: "assistant",
      content: first.content,
      tool_calls: first.tool_calls,
    });

    for (const call of first.tool_calls) {
      const args = JSON.parse(call.function.arguments || "{}");
      let toolResult: unknown = {};

      if (call.function.name === "search_items") {
        results = await searchItemsAction(args.query, args.search_type);
        toolResult = {
          count: results.length,
          items: results.map((r) => ({ title: r.title, similarity: r.similarity })),
        };
      } else if (call.function.name === "draft_report") {
        draft = args as AssistantDraft;
        toolResult = { drafted: true };
      }

      conversation.push({
        role: "tool",
        tool_call_id: call.id,
        name: call.function.name,
        content: JSON.stringify(toolResult),
      });
    }

    // No tools on the summarising call: offered them again, the model tends to
    // emit another tool call with null content, which renders as an empty bubble.
    const final = await chatCompletion(conversation);
    return NextResponse.json({
      reply: final.content ?? "",
      results,
      draft,
    });
  }

  return NextResponse.json({ reply: first.content ?? "" });
}
