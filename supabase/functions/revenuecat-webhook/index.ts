import { createClient } from "npm:@supabase/supabase-js@2.49.8";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const timingSafeEqual = (a: string, b: string) => {
  const encoder = new TextEncoder();
  const aa = encoder.encode(a);
  const bb = encoder.encode(b);
  if (aa.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < aa.length; i += 1) diff |= aa[i] ^ bb[i];
  return diff === 0;
};

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    console.error("Missing required function secrets");
    return json({ error: "server_misconfigured" }, 500);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${webhookSecret}`;
  if (!timingSafeEqual(authorization, expected)) {
    return json({ error: "unauthorized" }, 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 1_000_000) {
    return json({ error: "payload_too_large" }, 413);
  }

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const event = payload.event as Record<string, unknown> | undefined;
  const eventId = typeof event?.id === "string" ? event.id.trim() : "";
  const eventType = typeof event?.type === "string" ? event.type.trim() : "";
  const appUserId =
    typeof event?.app_user_id === "string" ? event.app_user_id.trim() : "";
  if (
    !eventId ||
    eventId.length > 200 ||
    !eventType ||
    (!appUserId && eventType.toUpperCase() !== "TRANSFER")
  ) {
    return json({ error: "invalid_event" }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("process_revenuecat_event", {
    p_event_id: eventId,
    p_payload: payload,
  });

  if (error) {
    console.error("RevenueCat processing failed", {
      eventId,
      code: error.code,
      message: error.message,
    });
    return json({ error: "processing_failed", event_id: eventId }, 500);
  }
  return json(data ?? { processed: true, event_id: eventId });
});
