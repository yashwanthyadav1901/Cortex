import type { BlogPost } from "./types";
import { aiAgentPlaybook } from "./ai-agent-playbook";
import { buildWebAppsWithClaudeCode } from "./build-web-apps-with-claude-code";

export const BLOG_POSTS: BlogPost[] = [
  buildWebAppsWithClaudeCode,
  aiAgentPlaybook,
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
