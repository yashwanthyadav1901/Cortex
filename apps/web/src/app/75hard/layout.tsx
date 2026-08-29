import FeatureGate from "@/components/FeatureGate";

export default function ChallengeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FeatureGate feature="seventy_five_hard">{children}</FeatureGate>;
}
