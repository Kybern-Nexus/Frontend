import { Hero } from '../Hero';
import Navbar from '../Navbar';
import HomepageUpdated from '../Homepage/HomepageUpdated';

export default function RoutesHomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Hero />
      <HomepageUpdated />
    </div>
  );
}
