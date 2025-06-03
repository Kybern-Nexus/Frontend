import { useAuth } from '../hooks/useAuth';
import LogoutButton from './LogoutButton';
import Link from 'next/link';

const NavBar = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <nav className="bg-gray-800 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/" className="text-xl font-bold">
          MartsPlaza
        </Link>
        
        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              <span>Welcome, {user?.name || 'User'}</span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="hover:text-gray-300">
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default NavBar;