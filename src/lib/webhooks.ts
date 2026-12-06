export type WebhookEventType =
  | "owner_lead_submitted"
  | "owner_pool_published"
  | "buyer_capacity_submitted"
  | "double_sided_match_created";

export async function dispatchIntegrationWebhooks(
  event: WebhookEventType,
  payload: Record<string, unknown>
): Promise<void> {
  const targets = [
    { name: "n8n", url: process.env.N8N_WEBHOOK_URL },
    { name: "make", url: process.env.MAKE_WEBHOOK_URL },
    { name: "hubspot", url: process.env.HUBSPOT_WEBHOOK_URL },
  ].filter((t): t is { name: string; url: string } => Boolean(t.url));

  if (targets.length === 0) return;

  const body = JSON.stringify({
    source: "valora-inmo-smart",
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  await Promise.allSettled(
    targets.map(async ({ name, url }) => {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) {
          console.warn(`[Webhook ${name}] status ${res.status}`);
        }
      } catch (err) {
        console.warn(`[Webhook ${name}] failed:`, err);
      }
    })
  );
}
