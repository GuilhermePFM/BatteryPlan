// Viewer request, on the site and on /api/*.
//
// Known AI crawlers and LLM agents get a 403, except for /robots.txt and
// /llms.txt, which say why (web/public/llms.txt). The match is on the
// User-Agent, so it stops the agents that name themselves, not one that
// pretends to be a browser.
//
// Outside /api/, a path whose last segment has no dot is a client-side route
// of the SPA, served by index.html. Doing it here instead of with custom error
// responses keeps the API's own 404s and 403s intact, and makes /index.html
// the cache key of every route.
var AI_AGENTS = /GPTBot|ChatGPT|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|claude-web|Google-Extended|GoogleOther|Applebot-Extended|PerplexityBot|Perplexity-User|CCBot|Bytespider|meta-externalagent|meta-externalfetcher|FacebookBot|Amazonbot|cohere-ai|cohere-training-data-crawler|Diffbot|YouBot|MistralAI|DuckAssistBot|AI2Bot|Ai2Bot-Dolma|omgili|Timpibot|ImagesiftBot|PetalBot/i;

var POLICY_FILES = { "/robots.txt": true, "/llms.txt": true };

function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var agent = request.headers["user-agent"];
  if (agent && AI_AGENTS.test(agent.value) && !POLICY_FILES[uri]) {
    return {
      statusCode: 403,
      statusDescription: "Forbidden",
      headers: {
        "content-type": { value: "text/plain; charset=utf-8" },
        "cache-control": { value: "no-store" },
      },
      body: "AI agents may not use this site. See /llms.txt.\n",
    };
  }
  if (uri.indexOf("/api/") === 0) {
    return request;
  }
  var last = uri.substring(uri.lastIndexOf("/") + 1);
  if (last.indexOf(".") === -1) {
    request.uri = "/index.html";
  }
  return request;
}
