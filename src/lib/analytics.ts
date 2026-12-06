"use client";

export type FunnelEventName =
  | "step_1_location"
  | "step_2_sqm_condition"
  | "teaser_viewed"
  | "contact_submitted"
  | "pool_opt_in"
  | "buyer_capacity_calculated"
  | "buyer_interest_submitted";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    posthog?: {
      capture: (event: string, properties?: Record<string, unknown>) => void;
    };
  }
}

export function getUtmParams(): {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
} {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const utm_source = params.get("utm_source") ?? undefined;
  const utm_medium = params.get("utm_medium") ?? undefined;
  const utm_campaign = params.get("utm_campaign") ?? undefined;
  return { utm_source, utm_medium, utm_campaign };
}

export function trackEvent(
  event: FunnelEventName,
  payload: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;

  const utms = getUtmParams();
  const eventBody = {
    event,
    timestamp: new Date().toISOString(),
    ...utms,
    ...payload,
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(eventBody);

  if (window.posthog?.capture) {
    window.posthog.capture(event, { ...utms, ...payload });
  }

  if (process.env.NODE_ENV === "development") {
    console.info("[Valora Analytics]", event, eventBody);
  }
}
