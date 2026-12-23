import { RetroTvExperience } from "@/components/RetroTvExperience";
import { getAppState, toPublicState } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const state = await getAppState();
  const publicState = toPublicState(state);

  return (
    <RetroTvExperience
      initialDonation={publicState.donation}
      initialCapsule={publicState.capsule}
    />
  );
}
