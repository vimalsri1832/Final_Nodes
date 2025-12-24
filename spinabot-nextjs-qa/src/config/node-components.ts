import { InitialNode } from "@/components/initial-node";
import { NodeType } from "@/generated/prisma";
import type { NodeTypes } from "@xyflow/react";

import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { GoogleFormTrigger } from "@/features/triggers/components/google-form-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { GeminiNode } from "@/features/executions/components/gemini/node";
import { OpenAiNode } from "@/features/executions/components/openai/node";
import { AnthropicNode } from "@/features/executions/components/anthropic/node";
import { DiscordNode } from "@/features/executions/components/discord/node";
import { SlackNode } from "@/features/executions/components/slack/node";
import { SendgridNode } from "@/features/executions/components/sendgrid/node";
import { Smtp2goNode } from "@/features/executions/components/smtp2go/node";
import { WebhookTrigger } from "@/features/triggers/components/webhook-trigger/node";
import { WaitNode } from "@/features/executions/components/wait/node";
import { AgentNode } from "@/features/executions/components/agent/agent-node";
import { NotionNode } from "@/features/executions/components/notion/node";
import { HubSpotNode } from "@/features/executions/components/hubspot/node";
import { ShopifyNode } from "@/features/executions/components/shopify/node";



export const nodeComponents = {
  [NodeType.INITIAL]: InitialNode,
  [NodeType.HTTP_REQUEST]: HttpRequestNode,
  [NodeType.MANUAL_TRIGGER]: ManualTriggerNode,
  [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTrigger,
  [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
  [NodeType.GEMINI]: GeminiNode,
  [NodeType.OPENAI]: OpenAiNode,
  [NodeType.ANTHROPIC]: AnthropicNode,
  [NodeType.DISCORD]: DiscordNode,
  [NodeType.SLACK]: SlackNode,
   [NodeType.SENDGRID]: SendgridNode,
   [NodeType.SMTP2GO]: Smtp2goNode, 
    [NodeType.WEBHOOK_TRIGGER]: WebhookTrigger,
    [NodeType.WAIT]: WaitNode,
    [NodeType.AGENT]: AgentNode,
    [NodeType.NOTION]: NotionNode,
    [NodeType.HUBSPOT]: HubSpotNode,
    [NodeType.SHOPIFY]: ShopifyNode,
} as const satisfies NodeTypes;

export type RegisteredNodeType = keyof typeof nodeComponents;
