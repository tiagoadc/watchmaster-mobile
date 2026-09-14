import { createClient } from "npm:@supabase/supabase-js@2.49.8";

const encoder = new TextEncoder();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const bytesToHex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const timingSafeEqual = (a: string, b: string) => {
  const aa = encoder.encode(a.toLowerCase());
  const bb = encoder.encode(b.toLowerCase());
  if (aa.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < aa.length; i += 1) diff |= aa[i] ^ bb[i];
  return diff === 0;
};

const validUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    .test(value);

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  const secret = Deno.env.get("EDITORIAL_WEBHOOK_SECRET");
  const authorId = Deno.env.get("EDITORIAL_AUTHOR_ID") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !validUuid(authorId) || !supabaseUrl || !serviceRoleKey) {
    console.error("Missing or invalid editorial function secrets");
    return json({ error: "server_misconfigured" }, 500);
  }

  const timestampHeader = request.headers.get("x-editorial-timestamp") ?? "";
  const signatureHeader = request.headers.get("x-editorial-signature") ?? "";
  const externalRunId = (request.headers.get("x-editorial-run-id") ?? "").trim();
  const timestamp = Number(timestampHeader);
  if (
    !Number.isFinite(timestamp) ||
    Math.abs(Date.now() - timestamp * 1000) > 300_000 ||
    externalRunId.length < 8 ||
    externalRunId.length > 200
  ) {
    return json({ error: "invalid_or_expired_request" }, 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 1_000_000) {
    return json({ error: "payload_too_large" }, 413);
  }
  const rawBody = await request.text();
  if (encoder.encode(rawBody).length > 1_000_000) {
    return json({ error: "payload_too_large" }, 413);
  }

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expectedSignature = bytesToHex(
    await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(`${timestampHeader}.${rawBody}`),
    ),
  );
  const suppliedSignature = signatureHeader.replace(/^sha256=/i, "");
  if (!timingSafeEqual(suppliedSignature, expectedSignature)) {
    return json({ error: "invalid_signature" }, 401);
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const decision = String(payload.decision ?? "");
  const confidence = payload.confidence_score;
  if (
    !["publish", "reject"].includes(decision) ||
    (decision === "publish" &&
      (typeof confidence !== "number" || confidence < 0 || confidence > 1))
  ) {
    return json({ error: "invalid_editorial_payload" }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("publish_editorial_post", {
    p_external_run_id: externalRunId,
    p_author_id: authorId,
    p_payload: payload,
  });

  if (error) {
    console.error("Editorial publish failed", {
      externalRunId,
      code: error.code,
      message: error.message,
    });
    return json({ error: "publication_failed", run_id: externalRunId }, 422);
  }
  return json(data);
});
