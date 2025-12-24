import { NextRequest } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  createSystemPrompt,
  getWorkflowContext,
} from "@/features/editor/actions/ai-generator-actions";
import { 
  applyWorkflowChanges,
  triggerAIWorkflowGeneration 
} from "@/features/editor/actions/workflow-mutations";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const userId = session.user.id as string;
    const { workflowId, message } = await request.json();

    if (!workflowId || !message) {
      return new Response("Missing required fields", { status: 400 });
    }

    // Verify workflow ownership
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId, userId },
    });

    if (!workflow) {
      return new Response("Workflow not found", { status: 404 });
    }

    // Load chat history directly from workflow messages
    let messages: any[] = [];
    try {
      messages = await prisma.aIConversationMessage.findMany({
        where: { workflowId },
        orderBy: { createdAt: "asc" },
      });
    } catch (err: any) {
      // If the table is missing (migration not applied), proceed without history
      if (err?.code === "P2021" || /does not exist/i.test(err?.message || "")) {
        console.warn("AIConversationMessage table missing; continuing without history");
        messages = [];
      } else {
        throw err;
      }
    }

    const fullHistory = messages.map((msg) => ({
      role: msg.role.toLowerCase() as "user" | "assistant",
      content: msg.content,
      timestamp: msg.createdAt,
    }));

    // Detect language from the current user message
    const detectLanguage = (text: string): string => {
      // Devanagari (Hindi)
      if (/[\u0900-\u097F]/.test(text)) return 'Hindi';
      // Tamil
      if (/[\u0B80-\u0BFF]/.test(text)) return 'Tamil';
      // Telugu
      if (/[\u0C00-\u0C7F]/.test(text)) return 'Telugu';
      // Kannada
      if (/[\u0C80-\u0CFF]/.test(text)) return 'Kannada';
      // Arabic
      if (/[\u0600-\u06FF]/.test(text)) return 'Arabic';
      // Check for Spanish keywords
      if (/\b(crear|construir|flujo|trabajo|agregar|español)\b/i.test(text)) return 'Spanish';
      // Check for French keywords
      if (/\b(créer|construire|flux|travail|ajouter|français)\b/i.test(text)) return 'French';
      // Check for German keywords
      if (/\b(erstellen|bauen|workflow|arbeit|hinzufügen|deutsch)\b/i.test(text)) return 'German';
      return 'English';
    };
    
    const userLanguage = detectLanguage(message);

    // Get system prompt with all context
    const systemPrompt = await createSystemPrompt(workflowId);
    
    // Add explicit language instruction
    const languageInstruction = `\n\nIMPORTANT: The user is writing in ${userLanguage}. You MUST respond in ${userLanguage} to match their language. Do not switch languages automatically.`;

    // Convert history to Gemini format
    const chatHistory = fullHistory.map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Create a streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

          // Start chat with history
          const chat = model.startChat({
            history: chatHistory,
            generationConfig: {
              temperature: 0.7,
              topP: 0.95,
              topK: 40,
              maxOutputTokens: 8192,
            },
          });

          // Send progress update
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "progress",
                progress: 10,
                step: "Analyzing your request...",
              })}\n\n`
            )
          );

          // Construct the full prompt with system context and language instruction
          const fullMessage = `${systemPrompt}${languageInstruction}\n\n---\n\nUser Request: ${message}`;

          // Stream the response
          const result = await chat.sendMessageStream(fullMessage);

          let fullResponse = "";
          let chunkCount = 0;

          for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            fullResponse += chunkText;
            chunkCount++;

            // Send content chunks
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "content",
                  content: chunkText,
                })}\n\n`
              )
            );

            // Send progress updates periodically
            if (chunkCount % 5 === 0) {
              const progress = Math.min(10 + chunkCount * 2, 90);
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "progress",
                    progress,
                    step: "Generating workflow...",
                  })}\n\n`
                )
              );
            }
          }

          // Check if user is asking to create or modify a workflow
          // Support multiple languages: English, Hindi, Tamil, Telugu, Kannada, Spanish, French, German, Arabic
          const isWorkflowCreation = 
            // English keywords
            message.toLowerCase().includes("create") ||
            message.toLowerCase().includes("build") ||
            message.toLowerCase().includes("add") ||
            message.toLowerCase().includes("make") ||
            message.toLowerCase().includes("set up") ||
            message.toLowerCase().includes("generate") ||
            message.toLowerCase().includes("workflow") ||
            message.toLowerCase().includes("modify") ||
            message.toLowerCase().includes("update") ||
            // Hindi keywords
            message.includes("बनाएं") ||
            message.includes("बनाओ") ||
            message.includes("जोड़ें") ||
            message.includes("वर्कफ़्लो") ||
            message.includes("वर्कफ्लो") ||
            // Tamil keywords
            message.includes("உருவாக்கவும்") ||
            message.includes("உருவாக்கு") ||
            message.includes("சேர்க்கவும்") ||
            message.includes("பணிப்பாய்வை") ||
            message.includes("பணிப்பாய்") ||
            // Telugu keywords
            message.includes("సృష్టించండి") ||
            message.includes("నిర్మించండి") ||
            message.includes("జోడించండి") ||
            message.includes("వర్క్‌ఫ్లోను") ||
            message.includes("వర్క్‌ఫ్లో") ||
            // Kannada keywords
            message.includes("ರಚಿಸಿ") ||
            message.includes("ನಿರ್ಮಿಸಿ") ||
            message.includes("ಸೇರಿಸಿ") ||
            message.includes("ಕಾರ್ಯವನ್ನು") ||
            message.includes("ಕಾರ್ಯ") ||
            // Spanish keywords
            message.toLowerCase().includes("crear") ||
            message.toLowerCase().includes("construir") ||
            message.toLowerCase().includes("generar") ||
            message.toLowerCase().includes("agregar") ||
            message.toLowerCase().includes("añadir") ||
            message.toLowerCase().includes("modificar") ||
            message.toLowerCase().includes("flujo") ||
            // French keywords
            message.toLowerCase().includes("créer") ||
            message.toLowerCase().includes("construire") ||
            message.toLowerCase().includes("générer") ||
            message.toLowerCase().includes("ajouter") ||
            message.toLowerCase().includes("modifier") ||
            message.toLowerCase().includes("workflow") ||
            message.toLowerCase().includes("flux") ||
            // German keywords
            message.toLowerCase().includes("erstellen") ||
            message.toLowerCase().includes("bauen") ||
            message.toLowerCase().includes("generieren") ||
            message.toLowerCase().includes("hinzufügen") ||
            message.toLowerCase().includes("ändern") ||
            message.toLowerCase().includes("workflow") ||
            // Arabic keywords
            message.includes("إنشاء") ||
            message.includes("بناء") ||
            message.includes("توليد") ||
            message.includes("إضافة") ||
            message.includes("تعديل") ||
            message.includes("سير عمل");

          if (isWorkflowCreation) {
            // Trigger background job to actually create the workflow
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "progress",
                  progress: 95,
                  step: "Creating workflow nodes...",
                })}\n\n`
              )
            );

            try {
              // Trigger Inngest background job with the user's request
              await triggerAIWorkflowGeneration(
                workflowId,
                message,
                chatHistory.map((h) => ({
                  role: h.role === "user" ? "user" : "assistant",
                  content: h.parts[0].text,
                }))
              );
              
              // Notify that creation is in progress
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "progress",
                    progress: 98,
                    step: "Workflow nodes will appear shortly...",
                  })}\n\n`
                )
              );
            } catch (error) {
              console.error("Failed to trigger background generation:", error);
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "error",
                    error: "Failed to create workflow. Please try again.",
                  })}\n\n`
                )
              );
            }
          }

          // Send completion
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "complete",
                fullResponse,
              })}\n\n`
            )
          );

          // Save messages directly to workflow
          try {
            await prisma.aIConversationMessage.createMany({
              data: [
                {
                  workflowId,
                  role: "USER",
                  content: message,
                },
                {
                  workflowId,
                  role: "ASSISTANT",
                  content: fullResponse,
                  metadata: {
                    language: userLanguage,
                  },
                },
              ],
            });
          } catch (err: any) {
            if (err?.code === "P2021" || /does not exist/i.test(err?.message || "")) {
              console.warn("AIConversationMessage table missing; skipping message persistence");
            } else {
              throw err;
            }
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error:
                  error instanceof Error ? error.message : "An error occurred",
              })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("API error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "An error occurred",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
