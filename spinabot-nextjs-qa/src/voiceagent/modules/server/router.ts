
// import { createTRPCRouter, publicProcedure } from "@/trpc/init";
// import { z } from "zod";
// import apiClient from "@/lib/keycloak/interceptor";
// import { computeSpinabotSignature } from "@/lib/keycloak/keycloak-client";
// import { TRPCError } from "@trpc/server";

// /* -------------------------------------------------------
//    ZOD SCHEMAS
// ------------------------------------------------------- */
// const AgentSchema = z.object({
//   id: z.string(),
//   name: z.string(),
//   assistantId: z.string(),
//   phone: z.string(),
//   status: z.string(),
//   type: z.string(),
// });

// const AssistantSchema = z.object({
//   id: z.string(),
//   name: z.string(),
// });

// const PhoneSchema = z.object({
//   id: z.string(),
//   number: z.string(),
//   assistant_id: z.string().nullable(),
// });

// const PhonesApiResponse = z.object({
//   tenant_id: z.string(),
//   phones: z.array(PhoneSchema),
// });

// const AssistantsApiResponse = z.object({
//   tenant_id: z.string(),
//   assistants: z.array(AssistantSchema),
// });

// // TODO: Replace with your dynamic tenant context
// // const TENANT_ID = "119d1380-2cf1-4df9-9ad6-3692fd26afe3";
// const TENANT_ID="d204bed5-a5e2-4e9e-b267-3b10b4989ec0";

// /* -------------------------------------------------------
//    ROUTER
// ------------------------------------------------------- */
// export const voiceAgentsRouter = createTRPCRouter({
//   /* -------------------------------------------
//      LIST AGENTS
//   ------------------------------------------- */
//   list: publicProcedure
//     .output(z.array(AgentSchema))
//     .query(async ({ ctx }) => {
//       if (!ctx.token) {
//         throw new TRPCError({
//           code: "UNAUTHORIZED",
//           message: "No access token",
//         });
//       }

//       const signature = await computeSpinabotSignature(ctx.token);

//       const headers = {
//         Authorization: `Bearer ${ctx.token}`,
//         "X-Spinabot-Sign": signature,
//       };

//       // Call external API
//       const [phonesRes, assistantsRes] = await Promise.all([
//         apiClient.get(`/voice/tenant/${TENANT_ID}/phones`, { headers }),
//         apiClient.get(`/voice/tenant/${TENANT_ID}/assistants`, { headers }),
//       ]);

//       const phones = PhonesApiResponse.parse(phonesRes.data).phones;
//       const assistants = AssistantsApiResponse.parse(assistantsRes.data)
//         .assistants;

//       const assistantMap = new Map(
//         assistants.map((a) => [a.id, a.name])
//       );

//       const agents = phones
//         .filter((p) => p.assistant_id !== null)
//         .map((p) => ({
//           id: p.id,
//           name: assistantMap.get(p.assistant_id!) ?? "Voice Agent",
//           assistantId: p.assistant_id!,
//           phone: p.number,
//           status: "active",
//           type: "Support",
//         }));

//       return agents;
//     }),


//       // create phone
//   createPhone: publicProcedure
//     .input(z.object({ name: z.string(), area_code: z.string() }))
//     .mutation(async ({ input, ctx }) => {
//       const token = (ctx as any).token;
//       if (!token) throw new TRPCError({ code: "UNAUTHORIZED" });

//       const signature = await computeSpinabotSignature(token);
//       const headers = { Authorization: `Bearer ${token}`, "X-Spinabot-Sign": signature };

//       const res = await apiClient.post(`/voice/tenant/${TENANT_ID}/phone`, input, { headers });
//       return res.data;
//     }),

// createAssistant: publicProcedure
//   .input(
//     z.object({
//       name: z.string(),
//       entity_id: z.string(),
//       config: z.any(),       // full assistant config from UI
//     })
//   )
//   .mutation(async ({ input, ctx }) => {
//     const token = ctx.token;
//     if (!token) throw new TRPCError({ code: "UNAUTHORIZED" });

//     const signature = await computeSpinabotSignature(token);

//     const headers = {
//       Authorization: `Bearer ${token}`,
//       "X-Spinabot-Sign": signature,
//     };

//     // 🔥 Server always injects entity_id (DO NOT let frontend send it)
//     const body = {
//       name: input.name,
//       entity_id: TENANT_ID,
//       config: input.config,
//     };

//     const res = await apiClient.post(`/voice/assistant`, body, { headers });

//     return res.data;
//   }),




// uploadKB: publicProcedure
//   .input(
//     z.object({
//       assistantId: z.string(),
//       kb_name: z.string(),
//     })
//   )
//   .mutation(async ({ input, ctx }) => {
//     if (!ctx.token)
//       throw new TRPCError({ code: "UNAUTHORIZED" });

//     const signature = await computeSpinabotSignature(ctx.token);

//     return {
//       uploadUrl: `/voice/assistant/${input.assistantId}/upload_kb`,
//       headers: {
//         Authorization: `Bearer ${ctx.token}`,
//         "X-Spinabot-Sign": signature,
//       },
//     };
//   }),

//   // attach phone to assistant
//   attachPhone: publicProcedure
//     .input(z.object({ assistant_id: z.string(), phone_id: z.string() }))
//     .mutation(async ({ input, ctx }) => {
//       const token = (ctx as any).token;
//       if (!token) throw new TRPCError({ code: "UNAUTHORIZED" });

//       const signature = await computeSpinabotSignature(token);
//       const headers = { Authorization: `Bearer ${token}`, "X-Spinabot-Sign": signature };

//       const res = await apiClient.post(`/voice/attach_phone`, input, { headers });
//       return res.data;
//     }),




//   remove: publicProcedure
//   .input(
//     z.object({
//       id: z.string(),           // phone id
//       assistantId: z.string(),  // assistant id
//     })
//   )
//   .mutation(async ({ ctx, input }) => {
//     if (!ctx.token) {
//       throw new TRPCError({ code: "UNAUTHORIZED" });
//     }

//     const signature = await computeSpinabotSignature(ctx.token);
//     const headers = {
//       Authorization: `Bearer ${ctx.token}`,
//       "X-Spinabot-Sign": signature,
//     };

//     const deletePromises: Promise<any>[] = [];

//     // DELETE PHONE
//     deletePromises.push(
//       apiClient.delete(`/voice/phone/${input.id}`, { headers })
//     );

//     // DELETE ASSISTANT
//     deletePromises.push(
//       apiClient.delete(`/voice/assistant/${input.assistantId}`, { headers })
//     );

//     const results = await Promise.allSettled(deletePromises);

//     const failures = results.filter(r => r.status === "rejected");

//     if (failures.length > 0) {
//       console.error("Delete failures:", failures);
//       throw new TRPCError({
//         code: "INTERNAL_SERVER_ERROR",
//         message: "Failed to delete phone or assistant.",
//       });
//     }

//     return { success: true };
//   }),

// });



// import { createTRPCRouter, publicProcedure } from "@/trpc/init";
// import { z } from "zod";
// import apiClient from "@/lib/keycloak/interceptor";

// /* -------------------------------------------------------
//    ZOD SCHEMAS
// ------------------------------------------------------- */
// const AgentSchema = z.object({
//   id: z.string(),
//   name: z.string(),
//   assistantId: z.string(),
//   phone: z.string(),
//   status: z.string(),
//   type: z.string(),
// });

// const AssistantSchema = z.object({
//   id: z.string(),
//   name: z.string(),
// });

// const PhoneSchema = z.object({
//   id: z.string(),
//   number: z.string(),
//   assistant_id: z.string().nullable(),
// });

// const PhonesApiResponse = z.object({
//   tenant_id: z.string(),
//   phones: z.array(PhoneSchema),
// });

// const AssistantsApiResponse = z.object({
//   tenant_id: z.string(),
//   assistants: z.array(AssistantSchema),
// });

// // const TENANT_ID = "d204bed5-a5e2-4e9e-b267-3b10b4989ec0";
// const TENANT_ID = "119d1380-2cf1-4df9-9ad6-3692fd26afe3";


// /* -------------------------------------------------------
//    ROUTER
// ------------------------------------------------------- */
// export const voiceAgentsRouter = createTRPCRouter({
//   /* -------------------------------------------
//      LIST AGENTS
//   ------------------------------------------- */
//   list: publicProcedure
//     .output(z.array(AgentSchema))
//     .query(async () => {
//       const [phonesRes, assistantsRes] = await Promise.all([
//         apiClient.get(`/voice/tenant/${TENANT_ID}/phones`),
//         apiClient.get(`/voice/tenant/${TENANT_ID}/assistants`),
//       ]);

//       const phones = PhonesApiResponse.parse(phonesRes.data).phones;
//       const assistants = AssistantsApiResponse.parse(
//         assistantsRes.data
//       ).assistants;

//       const assistantMap = new Map(
//         assistants.map((a) => [a.id, a.name])
//       );

//       return phones
//         .filter((p) => p.assistant_id !== null)
//         .map((p) => ({
//           id: p.id,
//           name: assistantMap.get(p.assistant_id!) ?? "Voice Agent",
//           assistantId: p.assistant_id!,
//           phone: p.number,
//           status: "active",
//           type: "Support",
//         }));
//     }),

//   /* -------------------------------------------
//      CREATE PHONE
//   ------------------------------------------- */
//   createPhone: publicProcedure
//     .input(z.object({ name: z.string(), area_code: z.string() }))
//     .mutation(async ({ input }) => {
//       const res = await apiClient.post(
//         `/voice/tenant/${TENANT_ID}/phone`,
//         input
//       );
//       return res.data;
//     }),

//   /* -------------------------------------------
//      CREATE ASSISTANT
//   ------------------------------------------- */
//   createAssistant: publicProcedure
//     .input(
//       z.object({
//         name: z.string(),
//         config: z.any(),
//       })
//     )
//     .mutation(async ({ input }) => {
//       const body = {
//         name: input.name,
//         entity_id: TENANT_ID,
//         config: input.config,
//       };

//       const res = await apiClient.post(`/voice/assistant`, body);
//       return res.data;
//     }),

//   /* -------------------------------------------
//      UPLOAD KB
//   ------------------------------------------- */
//   uploadKB: publicProcedure
//     .input(
//       z.object({
//         assistantId: z.string(),
//         kb_name: z.string(),
//       })
//     )
//     .mutation(async ({ input }) => {
//       return {
//         uploadUrl: `/voice/assistant/${input.assistantId}/upload_kb`,
//       };
//     }),

//   /* -------------------------------------------
//      ATTACH PHONE
//   ------------------------------------------- */
//   attachPhone: publicProcedure
//     .input(
//       z.object({
//         assistant_id: z.string(),
//         phone_id: z.string(),
//       })
//     )
//     .mutation(async ({ input }) => {
//       const res = await apiClient.post(`/voice/attach_phone`, input);
//       return res.data;
//     }),

//   /* -------------------------------------------
//      REMOVE AGENT
//   ------------------------------------------- */
//   remove: publicProcedure
//     .input(
//       z.object({
//         id: z.string(),
//         assistantId: z.string(),
//       })
//     )
//     .mutation(async ({ input }) => {
//       await Promise.all([
//         apiClient.delete(`/voice/phone/${input.id}`),
//         apiClient.delete(`/voice/assistant/${input.assistantId}`),
//       ]);

//       return { success: true };
//     }),
// });




import { createTRPCRouter, publicProcedure } from "@/trpc/init";
import { z } from "zod";
import apiClient from "@/lib/keycloak/interceptor";

/* -------------------------------------------------------
   ZOD SCHEMAS
------------------------------------------------------- */
const AgentSchema = z.object({
  id: z.string(),
  name: z.string(),
  assistantId: z.string(),
  phone: z.string(),
  status: z.string(),
  type: z.string(),
});

const AssistantSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const PhoneSchema = z.object({
  id: z.string(),
  number: z.string(),
  assistant_id: z.string().nullable(),
});

const PhonesApiResponse = z.object({
  tenant_id: z.string(),
  phones: z.array(PhoneSchema),
});

const AssistantsApiResponse = z.object({
  tenant_id: z.string(),
  assistants: z.array(AssistantSchema),
});

/* -------------------------------------------------------
   CONFIG
------------------------------------------------------- */
const TENANT_ID = "119d1380-2cf1-4df9-9ad6-3692fd26afe3";

/* -------------------------------------------------------
   ROUTER
------------------------------------------------------- */
export const voiceAgentsRouter = createTRPCRouter({
  /* -------------------------------------------
     LIST AGENTS
  ------------------------------------------- */
  list: publicProcedure
    .output(z.array(AgentSchema))
    .query(async () => {
      const [phonesRes, assistantsRes] = await Promise.all([
        apiClient.get(`/voice/tenant/${TENANT_ID}/phones`),
        apiClient.get(`/voice/tenant/${TENANT_ID}/assistants`),
      ]);

      const phones = PhonesApiResponse.parse(phonesRes.data).phones;
      const assistants = AssistantsApiResponse.parse(
        assistantsRes.data
      ).assistants;

      const assistantMap = new Map(
        assistants.map((a) => [a.id, a.name])
      );

      return phones
        .filter((p) => p.assistant_id !== null)
        .map((p) => ({
          id: p.id,
          name: assistantMap.get(p.assistant_id!) ?? "Voice Agent",
          assistantId: p.assistant_id!,
          phone: p.number,
          status: "active",
          type: "Support",
        }));
    }),

  /* -------------------------------------------
     CREATE PHONE
  ------------------------------------------- */
  createPhone: publicProcedure
    .input(z.object({ name: z.string(), area_code: z.string() }))
    .mutation(async ({ input }) => {
      const res = await apiClient.post(
        `/voice/tenant/${TENANT_ID}/phone`,
        input
      );
      return res.data;
    }),

  /* -------------------------------------------
     CREATE ASSISTANT
  ------------------------------------------- */
  createAssistant: publicProcedure
    .input(
      z.object({
        name: z.string(),
        config: z.any(),
      })
    )
    .mutation(async ({ input }) => {
      const body = {
        name: input.name,
        entity_id: TENANT_ID,
        config: input.config,
      };

      const res = await apiClient.post(`/voice/assistant`, body);
      return res.data;
    }),

  /* -------------------------------------------
     UPLOAD KB  ✅ FIXED
  ------------------------------------------- */
  uploadKB: publicProcedure
    .input(
      z.object({
        assistantId: z.string(),
        kb_name: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      return {
        uploadUrl: `/voice/assistant/${input.assistantId}/upload_kb`,
      };
    }),

  /* -------------------------------------------
     ATTACH PHONE
  ------------------------------------------- */
  attachPhone: publicProcedure
    .input(
      z.object({
        assistant_id: z.string(),
        phone_id: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await apiClient.post(`/voice/attach_phone`, input);
      return res.data;
    }),

  /* -------------------------------------------
     REMOVE AGENT
  ------------------------------------------- */
  remove: publicProcedure
    .input(
      z.object({
        id: z.string(),
        assistantId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      await Promise.all([
        apiClient.delete(`/voice/phone/${input.id}`),
        apiClient.delete(`/voice/assistant/${input.assistantId}`),
      ]);

      return { success: true };
    }),
});
