import type { Roadmap } from "../types";

export const aiBackendRoadmap: Roadmap = {
  pillar: "ai_backend",
  title: "AI Backend Engineer",
  description:
    "A 12–18 month path from strong backend engineer → Senior AI Backend Engineer who ships production AI systems: LLM APIs, RAG, agents & multi-agent orchestration, AI infra, and AWS. Backend fundamentals are compressed; depth goes into applied AI, production, and interview readiness. Built for ~2h/weekday + ~5h/weekend, with spaced revision via the quiz on each topic.",
  stages: [
    {
      title: "Start Here",
      nodes: [
        {
          slug: "how-to-use-this-roadmap",
          title: "How to Use This Roadmap",
          summary:
            "Your operating manual: the weekly cadence, how to track progress and revise, and how each topic ends in a shippable artifact — not just notes.",
          why: "A roadmap only works if you run it like a system. Deliberate cadence + spaced revision + a portfolio-first bias is what turns 12 months of study into offers.",
          tasks: [
            "Commit to a schedule: ~2h on each weekday, ~5h across the weekend (≈15h/week). Block it on your calendar now and treat it as non-negotiable.",
            "Adopt the loop for every topic: read official docs first → build the hands-on exercise → mark the topic In progress/Done → take the topic Quiz → write 3-5 lines in Notes on what clicked.",
            "Set a revision rhythm: re-take a topic's Quiz 1 week and 1 month after marking it Done (spaced repetition). Anything under ~70% gets re-studied, not re-skimmed.",
            "Keep a public build log: create a GitHub repo + README today where every checkpoint project will live, and write one commit or note per study session.",
            "Explain your goal in your own words in Notes: what does 'Senior AI Backend Engineer' mean for the roles you're targeting, and which 3 projects will anchor your resume?",
          ],
          estHours: 2,
          resources: [
            {
              title: "Make It Stick — the science of spaced/retrieval practice (summary)",
              url: "https://fs.blog/make-it-stick/",
              type: "article",
              note: "Why quizzing yourself beats re-reading — the basis for the revision rhythm",
            },
            {
              title: "How to Learn Machine Learning (the hard parts) — Chip Huyen",
              url: "https://huyenchip.com/2018/03/30/guide-to-Artificial-Intelligence-Startups.html",
              type: "article",
            },
            {
              title: "Learning How to Learn — Coursera (Barbara Oakley)",
              url: "https://www.coursera.org/learn/learning-how-to-learn",
              type: "course",
              note: "Audit for free; the definitive meta-learning course",
            },
            {
              title: "The Pragmatic Engineer — how senior engineers grow",
              url: "https://blog.pragmaticengineer.com/",
              type: "article",
            },
            {
              title: "Build in public — why a public portfolio compounds (Swyx)",
              url: "https://www.swyx.io/learn-in-public",
              type: "article",
            },
          ],
        },
      ],
    },
    {
      title: "Foundations",
      nodes: [
        {
          slug: "advanced-python",
          title: "Advanced Python",
          summary:
            "AsyncIO and concurrency, generators, decorators, type hints, packaging, testing, and performance profiling — the parts of Python that production AI backends live and die on.",
          why: "Every AI backend you build (API gateways, agents, inference workers) is Python under load. Async + typing + testing fluency is what separates a prototype from a service.",
          tasks: [
            "Read the official asyncio docs, then build a script that fetches 50 URLs concurrently with asyncio + httpx and compare wall-clock time against a sequential version.",
            "Read the concurrency section of the docs and write a one-page cheat-sheet: when to use asyncio vs threads vs processes (I/O-bound vs CPU-bound, the GIL).",
            "Implement a retry decorator with exponential backoff and a generator-based paginator; add full type hints and run mypy --strict until it passes clean.",
            "Package a small library with pyproject.toml (using uv or hatch), write pytest tests to ~90% coverage, and profile a hot path with cProfile — fix the biggest bottleneck.",
            "Explain in your own words: what does `await` actually yield control to, and why can one blocking call stall an entire event loop?",
          ],
          estHours: 14,
          resources: [
            {
              title: "asyncio — official Python docs",
              url: "https://docs.python.org/3/library/asyncio.html",
              type: "docs",
            },
            {
              title: "Python typing — official docs",
              url: "https://docs.python.org/3/library/typing.html",
              type: "docs",
            },
            {
              title: "Fluent Python, 2nd ed. — Luciano Ramalho",
              url: "https://www.oreilly.com/library/view/fluent-python-2nd/9781492056348/",
              type: "book",
              note: "The canonical deep-dive: decorators, generators, async, data model",
            },
            {
              title: "Real Python — Async IO in Python: a complete walkthrough",
              url: "https://realpython.com/async-io-python/",
              type: "article",
            },
            {
              title: "pytest — official documentation",
              url: "https://docs.pytest.org/en/stable/",
              type: "docs",
            },
            {
              title: "Python Packaging User Guide (pyproject.toml, building & publishing)",
              url: "https://packaging.python.org/en/latest/",
              type: "docs",
            },
            {
              title: "mypy — optional static typing docs",
              url: "https://mypy.readthedocs.io/en/stable/",
              type: "docs",
            },
          ],
          projectSlugs: ["async-api-toolkit"],
        },
        {
          slug: "python-for-ai-tooling",
          title: "Python AI Backend Toolkit",
          summary:
            "The modern stack every AI service is built on: FastAPI, Pydantic v2 for validation & structured data, httpx, uv for envs, Ruff, and structured logging.",
          why: "These are the exact tools you'll reach for in every project here. Pydantic in particular is the backbone of structured LLM outputs and typed tool schemas.",
          tasks: [
            "Read the FastAPI tutorial and build a typed CRUD API with request/response models, dependency injection, and automatic OpenAPI docs.",
            "Read the Pydantic docs and model a nested domain object with validation, custom validators, and JSON (de)serialization — this is the pattern behind structured LLM outputs.",
            "Set up a project with uv (deps + virtualenv) and Ruff (lint + format); wire both into a pre-commit hook.",
            "Add structured JSON logging (structlog or stdlib logging) with request IDs to your FastAPI app, and stream logs while hitting the API with httpx.",
            "Explain in your own words: how does Pydantic turn an LLM's free-text JSON into a validated Python object, and what happens when the model returns a malformed field?",
          ],
          estHours: 10,
          row: 1,
          resources: [
            {
              title: "FastAPI — official docs & tutorial",
              url: "https://fastapi.tiangolo.com/",
              type: "docs",
            },
            {
              title: "Pydantic — official documentation (v2)",
              url: "https://docs.pydantic.dev/latest/",
              type: "docs",
            },
            {
              title: "uv — an extremely fast Python package & project manager (Astral)",
              url: "https://docs.astral.sh/uv/",
              type: "docs",
            },
            {
              title: "Ruff — linter & formatter docs (Astral)",
              url: "https://docs.astral.sh/ruff/",
              type: "docs",
            },
            {
              title: "httpx — async HTTP client docs",
              url: "https://www.python-httpx.org/",
              type: "docs",
            },
            {
              title: "structlog — structured logging for Python",
              url: "https://www.structlog.org/en/stable/",
              type: "docs",
            },
          ],
          projectSlugs: ["async-api-toolkit", "llm-gateway"],
        },
        {
          slug: "ml-math-fasttrack",
          title: "ML Math Fast-Track",
          summary:
            "Just-enough linear algebra, calculus, and probability to reason about models, embeddings, and evaluation — intuition over proofs.",
          why: "You don't need a math degree to be an AI backend engineer, but you do need to read a model card, debug an embedding, and reason about a loss curve without hand-waving.",
          tasks: [
            "Watch 3Blue1Brown's Essence of Linear Algebra (vectors, matrix multiply as transformation, dot product) and note what each operation does geometrically.",
            "Work the relevant sections of Mathematics for ML: gradients & the chain rule (why backprop works) and cosine similarity (why it powers embeddings/RAG).",
            "Watch StatQuest on distributions, Bayes' rule, and cross-entropy; then explain why cross-entropy loss is 'how surprised the model is'.",
            "Implement cosine similarity and dot-product from scratch in NumPy and verify against a library on 5 random vectors — this is the core of vector search.",
            "Explain in your own words: what does an embedding vector represent, and why does 'closer in cosine distance' mean 'more semantically similar'?",
          ],
          estHours: 10,
          row: 2,
          resources: [
            {
              title: "Essence of Linear Algebra — 3Blue1Brown",
              url: "https://www.3blue1brown.com/topics/linear-algebra",
              type: "video",
            },
            {
              title: "Mathematics for Machine Learning (free book)",
              url: "https://mml-book.github.io/",
              type: "book",
            },
            {
              title: "StatQuest — statistics & ML fundamentals",
              url: "https://www.youtube.com/@statquest",
              type: "video",
            },
            {
              title: "Khan Academy — linear algebra",
              url: "https://www.khanacademy.org/math/linear-algebra",
              type: "course",
            },
            {
              title: "Seeing Theory — visual probability & statistics",
              url: "https://seeing-theory.brown.edu/",
              type: "article",
            },
          ],
        },
        {
          slug: "classical-ml-essentials",
          title: "Classical ML Essentials",
          summary:
            "Feature engineering, train/test discipline, model evaluation (precision/recall/F1/AUC), and the bias-variance / overfitting picture — using scikit-learn.",
          why: "Before LLMs, you need the ML mental model: what a model learns, how to measure it honestly, and how leakage lies to you. This transfers directly to LLM evals.",
          tasks: [
            "Work through the scikit-learn 'getting started' guide: train a classifier end-to-end (split → fit → predict → score) on a tabular dataset.",
            "Read the model-evaluation guide and compute precision, recall, F1, and ROC-AUC by hand from a confusion matrix, then verify with sklearn.metrics.",
            "Build a deliberately leaky pipeline (scale before split) vs. a correct one and measure the performance gap to internalize why leakage matters.",
            "Read ISLR ch. 2 and explain the bias-variance tradeoff by training the same model at increasing complexity and plotting train vs. validation error.",
            "Explain in your own words: why is a model with 99% accuracy on an imbalanced dataset often useless, and which metric would you use instead?",
          ],
          estHours: 12,
          row: 2,
          resources: [
            {
              title: "scikit-learn — getting started & user guide",
              url: "https://scikit-learn.org/stable/getting_started.html",
              type: "docs",
            },
            {
              title: "scikit-learn — model evaluation metrics guide",
              url: "https://scikit-learn.org/stable/modules/model_evaluation.html",
              type: "docs",
            },
            {
              title: "An Introduction to Statistical Learning (ISLR) — free PDF",
              url: "https://www.statlearning.com/",
              type: "book",
              note: "The gold-standard intro; ch. 2-5 cover evaluation & validation",
            },
            {
              title: "Google — Machine Learning Crash Course",
              url: "https://developers.google.com/machine-learning/crash-course",
              type: "course",
            },
            {
              title: "Kaggle Learn — Intro to Machine Learning",
              url: "https://www.kaggle.com/learn/intro-to-machine-learning",
              type: "practice",
            },
            {
              title: "StatQuest — ROC & AUC, clearly explained",
              url: "https://www.youtube.com/watch?v=4jRBRDbJemM",
              type: "video",
            },
          ],
        },
        {
          slug: "docker-fundamentals",
          title: "Docker Fundamentals",
          summary:
            "Images, layers, Dockerfiles, multi-stage builds, Docker Compose, and volumes/networking — packaging a Python service so it runs identically everywhere.",
          why: "Every deployment target (ECS, EKS, model servers, CI) starts from a container. A lean, reproducible image is the unit of shipping in modern AI infra.",
          tasks: [
            "Follow the official Docker 'get started' guide and containerize your FastAPI toolkit app from a written Dockerfile.",
            "Rewrite it as a multi-stage build (builder + slim runtime) and measure the image-size reduction; apply the Dockerfile best-practices checklist.",
            "Write a docker-compose.yml that runs your API + Postgres + Redis together with named volumes and a shared network; bring the whole stack up with one command.",
            "Add a HEALTHCHECK and a non-root user to your image, then explain in your own words why layer caching order matters for build speed.",
            "Explain in your own words: what's the difference between an image and a container, and why does copying requirements before source code speed up rebuilds?",
          ],
          estHours: 8,
          row: 3,
          resources: [
            {
              title: "Docker — official get started guide",
              url: "https://docs.docker.com/get-started/",
              type: "docs",
            },
            {
              title: "Dockerfile best practices — official docs",
              url: "https://docs.docker.com/develop/develop-images/dockerfile_best-practices/",
              type: "docs",
            },
            {
              title: "Docker Compose — official documentation",
              url: "https://docs.docker.com/compose/",
              type: "docs",
            },
            {
              title: "Docker Curriculum — a hands-on beginner-to-intermediate guide",
              url: "https://docker-curriculum.com/",
              type: "article",
            },
            {
              title: "Play with Docker — free in-browser Docker playground",
              url: "https://labs.play-with-docker.com/",
              type: "practice",
            },
          ],
        },
        {
          slug: "aws-core",
          title: "AWS Core for AI Backends",
          summary:
            "The AWS primitives you'll use constantly: IAM (least privilege), S3, Lambda, API Gateway, CloudWatch, and Secrets Manager — driven from the console and boto3.",
          why: "AWS is where most production AI runs. A solid grip on IAM, storage, serverless, and secrets is the base layer for Bedrock, SageMaker, and everything in the Production stage.",
          tasks: [
            "Read the IAM docs and create a least-privilege user + role; explain the difference between a user, a role, and a policy, and why you never use the root account.",
            "Use boto3 to upload/download objects to S3 with a presigned URL, and store an API key in Secrets Manager instead of an env var.",
            "Deploy a Python Lambda behind API Gateway that returns JSON; view its logs and set an alarm in CloudWatch.",
            "Read the AWS Well-Architected pillars and write a one-paragraph note on how each applies to a small AI API you'd deploy.",
            "Explain in your own words: how does an IAM role let your Lambda call S3 without hard-coded credentials, and why is that safer than an access key?",
          ],
          estHours: 12,
          row: 3,
          resources: [
            {
              title: "AWS IAM — official user guide",
              url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html",
              type: "docs",
            },
            {
              title: "AWS Lambda — developer guide",
              url: "https://docs.aws.amazon.com/lambda/latest/dg/welcome.html",
              type: "docs",
            },
            {
              title: "boto3 — AWS SDK for Python docs",
              url: "https://boto3.amazonaws.com/v1/documentation/api/latest/index.html",
              type: "docs",
            },
            {
              title: "AWS Well-Architected Framework",
              url: "https://aws.amazon.com/architecture/well-architected/",
              type: "docs",
            },
            {
              title: "AWS Skill Builder — free digital training",
              url: "https://skillbuilder.aws/",
              type: "course",
            },
            {
              title: "freeCodeCamp — AWS fundamentals (full course)",
              url: "https://www.youtube.com/watch?v=ulprqHHWlng",
              type: "video",
            },
          ],
        },
        {
          slug: "cert-aws-ai-practitioner",
          title: "Cert: AWS Certified AI Practitioner",
          summary:
            "Your first credential (foundational, exam code AIF-C01): AI/ML concepts, generative AI, and AWS AI services. ~20-30 study hours; ideal capstone for the Foundations stage.",
          why: "A recognized, résumé-visible signal that you know the AWS AI landscape — and a low-stress on-ramp to the harder ML Engineer Associate cert later. Best taken right after the AWS Core node.",
          tasks: [
            "Download the official AIF-C01 exam guide and map each exam domain to what you've already covered vs. what you still need to review.",
            "Complete the free AWS Skill Builder 'Exam Prep: AI Practitioner' plan and take the official practice question set.",
            "Study the AWS AI/ML service line-up: Bedrock, SageMaker, Q, Rekognition, Comprehend, Textract, Transcribe — know what each is for in one sentence.",
            "Take at least two full-length timed practice exams (Tutorials Dojo or similar) and drill every question you miss until you can explain why each wrong option is wrong.",
            "Schedule and sit the exam; afterward, write a short retro in Notes on which domains were weakest — those feed your Production-stage priorities.",
          ],
          estHours: 25,
          row: 4,
          resources: [
            {
              title: "AWS Certified AI Practitioner (AIF-C01) — official exam page & guide",
              url: "https://aws.amazon.com/certification/certified-ai-practitioner/",
              type: "docs",
            },
            {
              title: "AWS Skill Builder — Exam Prep: AWS Certified AI Practitioner",
              url: "https://skillbuilder.aws/exam-prep/ai-practitioner",
              type: "course",
            },
            {
              title: "AWS whitepaper — Overview of Amazon Web Services",
              url: "https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html",
              type: "docs",
            },
            {
              title: "Tutorials Dojo — AI Practitioner practice exams",
              url: "https://tutorialsdojo.com/aws-certified-ai-practitioner/",
              type: "practice",
              note: "High-quality practice questions with detailed explanations",
            },
            {
              title: "AWS Ramp-Up Guide — Machine Learning",
              url: "https://d1.awsstatic.com/training-and-certification/ramp-up-guides/Ramp-Up_Guide_Machine_Learning.pdf",
              type: "docs",
            },
          ],
        },
      ],
    },
  ],
};
