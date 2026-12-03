import { requireSession } from "@/lib/auth/guards";
import { getOwnProfile } from "@/lib/services/user.service";
import { ProfileManager } from "@/components/profil/ProfileManager";

export default async function ProfilPage() {
  const user = await requireSession();
  const profile = await getOwnProfile(user.userId);
  return <ProfileManager profile={profile} />;
}
