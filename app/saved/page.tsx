import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import SocialFeed from '@/components/feed/SocialFeed';
export default function SavedPage() {
  return (
    <>
      <PlatformHeader />
      <SocialFeed savedOnly />
      <PlatformFooter />
    </>
  );
}
