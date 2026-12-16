import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  generateArjunaReply,
  type ArjunaChatMessage,
} from "@/lib/personas/arjuna/generate";


type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getAuthorizedConversation(
  conversationId: string,
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { user: null, conversation: null };
  }

  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("id, personality_id")
    .eq("id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !conversation) {
    return { user, conversation: null };
  }

  return { user, conversation };
}

// Retrieve conversation history.
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  const { id } = await params;
  const supabase = await createClient();

  const { user, conversation } =
    await getAuthorizedConversation(id, supabase);

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in." },
      { status: 401 }
    );
  }

  if (!conversation) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Message retrieval failed:", error);

    return NextResponse.json(
      { error: "Could not retrieve messages." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { messages },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// Save the user's message and generate an Arjuna response.
export async function POST(
  request: Request,
  { params }: RouteContext
) {
  const { id } = await params;
  const supabase = await createClient();

  const { user, conversation } =
    await getAuthorizedConversation(id, supabase);

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in." },
      { status: 401 }
    );
  }

  if (!conversation) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const content =
    typeof body === "object" &&
    body !== null &&
    "content" in body &&
    typeof body.content === "string"
      ? body.content.trim()
      : "";

  if (!content || content.length > 20000) {
    return NextResponse.json(
      { error: "Message must contain 1–20,000 characters." },
      { status: 400 }
    );
  }

  // This implementation currently generates replies for Arjuna only.
  const { data: personality, error: personalityError } =
    await supabase
      .from("personalities")
      .select("slug")
      .eq("id", conversation.personality_id)
      .eq("is_published", true)
      .maybeSingle();

  if (personalityError) {
    console.error("Personality retrieval failed:", personalityError);

    return NextResponse.json(
      { error: "Could not retrieve the conversation personality." },
      { status: 500 }
    );
  }

  if (!personality) {
    return NextResponse.json(
      { error: "Personality not found." },
      { status: 404 }
    );
  }

  if (personality.slug !== "arjuna") {
    return NextResponse.json(
      { error: "AI replies are currently configured for Arjuna only." },
      { status: 409 }
    );
  }

  // Save the user's message first.
  const { data: message, error: insertError } = await supabase
    .from("messages")
    .insert({
      conversation_id: id,
      role: "user",
      content,
    })
    .select("id, role, content, created_at")
    .single();

  if (insertError || !message) {
    console.error("User message insertion failed:", insertError);

    return NextResponse.json(
      { error: "Could not save your message." },
      { status: 500 }
    );
  }

  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", id);

  // Load the most recent conversation messages.
  const { data: historyRows, error: historyError } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", id)
    .order("created_at", { ascending: false })
    .limit(12);

  if (historyError || !historyRows) {
    console.error("Conversation history retrieval failed:", historyError);

    return NextResponse.json(
      {
        message,
        assistantMessage: null,
        warning:
          "Your message was saved, but conversation history could not be loaded for Arjuna's reply.",
      },
      { status: 201 }
    );
  }

  // The query is newest-first; restore chronological order.
  const history: ArjunaChatMessage[] = historyRows
    .reverse()
    .flatMap((row): ArjunaChatMessage[] => {
      if (
        (row.role === "user" || row.role === "assistant") &&
        typeof row.content === "string"
      ) {
        return [
          {
            role: row.role,
            content: row.content,
          },
        ];
      }

      return [];
    });

  // Generate Arjuna's reply locally using Ollama.
  let reply: string;

  try {
    reply = await generateArjunaReply({
      messages: history,
    });
  } catch (generationError) {
    console.error("Arjuna generation failed:", generationError);

    return NextResponse.json(
      {
        message,
        assistantMessage: null,
        warning:
          "Your message was saved, but Arjuna could not respond. Check that Ollama is running and try again.",
      },
      { status: 201 }
    );
  }

  // Persist the assistant's response.
    // Save the AI response using the server-only privileged client.
  const adminSupabase = createAdminClient();

  const {
    data: assistantMessage,
    error: assistantInsertError,
  } = await adminSupabase
    .from("messages")
    .insert({
      conversation_id: id,
      role: "assistant",
      content: reply,
    })
    .select("id, role, content, created_at")
    .single();

  if (assistantInsertError || !assistantMessage) {
    console.error(
      "Assistant message insertion failed:",
      assistantInsertError
    );

    return NextResponse.json(
      {
        message,
        assistantMessage: null,
        warning:
          "Arjuna generated a reply, but it could not be saved.",
      },
      { status: 201 }
    );
  }

  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", id);

  return NextResponse.json(
    {
      message,
      assistantMessage,
      warning: null,
    },
    { status: 201 }
  );
}
