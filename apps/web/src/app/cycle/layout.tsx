import FeatureGate from "@/components/FeatureGate";

export default function CycleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FeatureGate feature="twelve_week">{children}</FeatureGate>;
}
