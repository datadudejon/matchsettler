import { HeroTrace } from "@/components/landing/HeroTrace";
import { TelemetryStrip } from "@/components/landing/TelemetryStrip";
import { MatchWorkflow } from "@/components/landing/MatchWorkflow";
import { DeterministicMath } from "@/components/landing/DeterministicMath";
import { ConnectedStack } from "@/components/landing/ConnectedStack";
import { BottomCta } from "@/components/landing/BottomCta";

export default function HomePage() {
  return (
    <main>
      <HeroTrace />
      <TelemetryStrip />
      <MatchWorkflow />
      <DeterministicMath />
      <ConnectedStack />
      <BottomCta />
    </main>
  );
}
