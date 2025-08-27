import { Hero } from '../Hero';
import Navbar from '../Navbar';
import Homepage from '../Homepage/Homepage';

export default function RoutesHomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Hero />
      <Homepage />
    </div>
  );
}
