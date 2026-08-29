import FeatureGate from "@/components/FeatureGate";

export default function GymLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FeatureGate feature="gym">{children}</FeatureGate>;
}
