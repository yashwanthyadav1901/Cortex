"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import PageSkeleton from "./ui/PageSkeleton";
import { useFeatures } from "@/lib/features";
import type { FeatureFlags } from "@/types";

/**
 * Route guard for an optional feature. While the flags are in flight it shows
 * a skeleton — never the page — so a disabled feature can't flash its content;
 * once they land, a disabled feature bounces to Today.
 */
export default function FeatureGate({
  feature,
  children,
}: {
  feature: keyof FeatureFlags;
  children: React.ReactNode;
}) {
  const { features, ready } = useFeatures();
  const router = useRouter();
  const allowed = features[feature];

  useEffect(() => {
    if (ready && !allowed) router.replace("/");
  }, [ready, allowed, router]);

  if (!ready || !allowed) return <PageSkeleton variant="detail" />;
  return <>{children}</>;
}
