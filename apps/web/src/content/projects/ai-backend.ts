import type { ProjectSpec } from "../types";

export const aiBackendProjects: ProjectSpec[] = [
  {
    slug: "async-api-toolkit",
    pillar: "ai_backend",
    title: "Async High-Throughput API + Scraper",
    tagline:
      "A concurrent data-fetching service in pure asyncio — the foundation every AI backend is built on.",
    difficulty: "easy",
    estHours: 12,
    overview:
      "Build a FastAPI service that fans out to many upstream sources concurrently (public APIs and/or web pages), aggregates results, and serves them over a typed endpoint — all on asyncio with no blocking calls. The point is to internalize concurrency, backpressure, and resilience before any AI is involved: bounded concurrency with semaphores, retries with backoff, timeouts, and graceful degradation when an upstream is slow. This is the same skeleton you'll later reuse for an LLM gateway and an inference worker — which makes it a high-leverage first project and an easy, credible portfolio piece.",
    buildSteps: [
      "Scaffold a FastAPI app with uv + Ruff; add a /health endpoint and structured JSON logging with request IDs.",
      "Implement a concurrent fetcher with httpx.AsyncClient that pulls N URLs in parallel, bounded by an asyncio.Semaphore.",
      "Add resilience: per-request timeouts, a retry-with-exponential-backoff decorator, and per-source error isolation (one failure never sinks the batch).",
      "Expose GET /aggregate?sources=... that returns merged, Pydantic-validated results plus per-source status and latency.",
      "Benchmark: script a sequential version and compare wall-clock + throughput; record the numbers in the README.",
      "Containerize with a multi-stage Dockerfile and a docker-compose that adds Redis for a simple response cache.",
      "Add pytest tests (mock upstreams) covering the happy path, a timeout, and a partial-failure batch.",
    ],
    stretchGoals: [
      "Add a token-bucket rate limiter per upstream host to stay under their limits.",
      "Stream partial results to the client with Server-Sent Events as each source resolves.",
      "Deploy to AWS Lambda + API Gateway (or a small ECS task) and add a CloudWatch latency alarm.",
    ],
    skills: [
      "asyncio",
      "concurrency & backpressure",
      "FastAPI",
      "resilience patterns",
      "Docker",
      "benchmarking",
    ],
    topicSlugs: ["advanced-python", "python-for-ai-tooling", "docker-fundamentals"],
  },
  {
    slug: "llm-gateway",
    pillar: "ai_backend",
    title: "Production LLM API Gateway",
    tagline:
      "A hardened gateway in front of an LLM: streaming, auth, rate limits, caching, retries, and cost logging.",
    difficulty: "medium",
    estHours: 16,
    overview:
      "Build the service almost every AI product needs internally: a single API gateway that sits between your app and an LLM provider (Claude, OpenAI, or Bedrock). It streams tokens to clients, enforces per-key auth and rate limits, caches identical requests, retries transient failures with backoff and provider fallback, validates structured outputs with Pydantic, and logs tokens + estimated cost for every call. This is the project that proves you can operate LLMs in production — it shows up in nearly every AI-backend interview, and it becomes the front door for later RAG and agent projects.",
    buildSteps: [
      "Wrap one provider's chat + streaming API behind a clean internal interface (async, typed request/response via Pydantic).",
      "Add SSE streaming so clients receive tokens incrementally; handle client disconnects cleanly.",
      "Add API-key auth (hashed keys) and a Redis-backed sliding-window rate limiter per key.",
      "Add a semantic-free response cache (hash of normalized request) in Redis with a TTL; expose cache-hit metrics.",
      "Add resilience: timeouts, retry-with-backoff on 429/5xx, and fallback to a second provider or a smaller model.",
      "Add cost accounting: count input/output tokens per request, compute estimated $ from a pricing table, log it structured, and expose a /usage summary endpoint.",
      "Containerize, write tests (mock the provider), and load-test with 20 concurrent streaming clients; record p50/p95 latency in the README.",
    ],
    stretchGoals: [
      "Add structured-output mode: force JSON, validate against a Pydantic schema, and auto-retry on validation failure.",
      "Emit OpenTelemetry traces per request and view them in a local Jaeger.",
      "Add per-key monthly budget caps that return 402 when exceeded.",
    ],
    skills: [
      "LLM API integration",
      "SSE streaming",
      "rate limiting & auth",
      "caching",
      "cost observability",
      "resilience & fallback",
    ],
    topicSlugs: ["python-for-ai-tooling", "aws-core", "advanced-python"],
  },
];
