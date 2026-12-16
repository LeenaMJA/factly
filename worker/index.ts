import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(
    request: Request,
    env: Cloudflare.Env,
    ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>,
  ) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt)
            return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return {
              status: "request_context_expired",
              message: "This request has expired. Please try again.",
            };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const path = new URL(request.url).pathname;
    const api = path.startsWith("/api/");
    const nonce = btoa(crypto.randomUUID());
    const policy = api
      ? "default-src 'none'; frame-ancestors 'none'"
      : `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'`;
    // Vinext reads the request policy to nonce server-rendered script tags.
    const input = new Request(request);
    input.headers.set("Content-Security-Policy", policy);
    const response = await runWithConnectorBinding(binding, () =>
      handler.fetch(input, env, ctx),
    );
    if (
      api ||
      path === "/" ||
      path.startsWith("/dashboard") ||
      response.headers.get("content-type")?.includes("text/html")
    ) {
      const fresh = new Response(response.body, response);
      const h = fresh.headers;
      h.set("Cache-Control", "private, no-store");
      h.set("X-Content-Type-Options", "nosniff");
      h.set("Referrer-Policy", "no-referrer");
      h.set(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=()",
      );
      h.set("X-Frame-Options", "DENY");
      h.set("Content-Security-Policy", policy);
      if (api || path.startsWith("/dashboard"))
        h.set("X-Robots-Tag", "noindex, nofollow");
      return fresh;
    }
    return response;
  },
};
export default worker;
