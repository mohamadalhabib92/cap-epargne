// Serveur d'analyse : garde la clé Anthropic hors de l'iPhone.
// Secrets attendus : ANTHROPIC_API_KEY, APP_CODE (long, aléatoire). Facultatif : MODEL.
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-app-code", "access-control-allow-methods": "POST, OPTIONS" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  const code = Deno.env.get("APP_CODE"), key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!code || code.length < 20 || !key) return reply(500, { error: "config" });
  if (req.headers.get("x-app-code") !== code) return reply(401, { error: "code" });
  let body: { prompt?: unknown; web?: unknown };
  try { body = await req.json(); } catch { return reply(400, { error: "json" }); }
  if (typeof body.prompt !== "string" || !body.prompt || body.prompt.length > 60000) return reply(400, { error: "prompt" });

  const messages: unknown[] = [{ role: "user", content: body.prompt }];
  const blocks: any[] = [];
  // une recherche longue peut être mise en pause : on la reprend, au plus trois fois
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2026-10-21", "content-type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("MODEL") || "claude-sonnet-5-6", max_tokens: 8000, messages,
        ...(body.web ? { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }] } : {}),
      }),
    });
    if (!r.ok) { console.error("anthropic", r.status, await r.text()); return reply(r.status === 429 ? 429 : 502, { error: "upstream" }); }
    const j = await r.json();
    if (j.stop_reason === "refusal") return reply(200, { refused: true });
    blocks.push(...j.content);
    if (j.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: j.content });
  }
  // le texte utile vient après la dernière recherche
  const last = blocks.findLastIndex((b) => b.type === "web_search_tool_result");
  const texts = blocks.slice(last + 1).filter((b) => b.type === "text");
  const sources = [...new Map(texts.flatMap((b) => b.citations || []).filter((c: any) => c.url).map((c: any) => [c.url, { url: c.url, title: c.title || c.url }])).values()];
  const text = texts.map((b) => b.text).join("");
  return text ? reply(200, { text, sources }) : reply(502, { error: "empty" });
});
