import { NodeType, AgentType } from "@/generated/prisma";
import { NodeExecutor } from "../types";

import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { geminiExecutor } from "../components/gemini/executor";
import { openAiExecutor } from "../components/openai/executor";
import { anthropicExecutor } from "../components/anthropic/executor";
import { discordExecutor } from "../components/discord/executor";
import { slackExecutor } from "../components/slack/executor";
import { sendgridExecutor } from "../components/sendgrid/executor";
import { smtp2goExecutor } from "../components/smtp2go/executor";
import { webhookTriggerExecutor } from "@/features/triggers/components/webhook-trigger/executor";
import { waitExecutor } from "@/features/executions/components/wait/executor";
import { notionExecutor } from "../components/notion/executor";
import { hubspotExecutor } from "../components/hubspot/executor";
import { shopifyExecutor } from "../components/shopify/executor";
import { agentRegistry } from "@/features/executions/components/agent/agent-registry";

// Placeholder executor for not-yet-implemented node types
const notImplementedExecutor: NodeExecutor = async (params) => {
  console.warn(`Executor not implemented for node type: ${params.data.type}`);
  return params.context;
};

export const executorRegistry: Record<NodeType, NodeExecutor<any>> = {
  [NodeType.INITIAL]: manualTriggerExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTriggerExecutor,

  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.GOOGLE_FORM_TRIGGER]: googleFormTriggerExecutor,
  [NodeType.STRIPE_TRIGGER]: stripeTriggerExecutor,

  [NodeType.GEMINI]: geminiExecutor,
  [NodeType.ANTHROPIC]: anthropicExecutor,
  [NodeType.OPENAI]: openAiExecutor,

  [NodeType.DISCORD]: discordExecutor,
  [NodeType.SLACK]: slackExecutor,

  [NodeType.SENDGRID]: sendgridExecutor,
  [NodeType.SMTP2GO]: smtp2goExecutor,

  [NodeType.WEBHOOK_TRIGGER]: webhookTriggerExecutor,
  [NodeType.WAIT]: waitExecutor,
  [NodeType.NOTION]: notionExecutor,
  [NodeType.SHOPIFY] : shopifyExecutor,
  [NodeType.HUBSPOT]: hubspotExecutor as NodeExecutor,
  [NodeType.MCP_CLIENT]: notImplementedExecutor,
  [NodeType.MCP_CLIENT_TOOL]: notImplementedExecutor,
  [NodeType.SALESFORCE]: notImplementedExecutor,
  [NodeType.FIRECRAWL]: notImplementedExecutor,
  [NodeType.QUICKBOOKS]: notImplementedExecutor,
  
  [NodeType.MS_TEAMS]: notImplementedExecutor,
  [NodeType.GOOGLE_DRIVE]: notImplementedExecutor,
  [NodeType.CALENDLY]: notImplementedExecutor,
  [NodeType.ZENDESK]: notImplementedExecutor,

  [NodeType.AGENT]: async (params) => {
    const agentType = params.data.agentType as AgentType | undefined;

    if (!agentType) {
      // No agent type configured → no-op
      return params.context;
    }

    const exec = agentRegistry[agentType];

    if (!exec) {
      // Unknown agent type → no-op
      return params.context;
    }

    return exec(params); // run the correct sub-agent
  },
};

export const getExecutor = (type: NodeType): NodeExecutor => {
  const executor = executorRegistry[type];
  if (!executor) {
    throw new Error(`No executor found for node type: ${type}`);
  }

  return executor;
};
