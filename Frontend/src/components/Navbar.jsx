import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.jpg';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3.5 shadow-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-xl sm:text-2xl font-bold tracking-tight text-purple-700 shrink-0"
        >
          <img
            src={logo}
            alt="UnboxWish Logo"
            className="h-9 w-9 rounded-lg object-cover shrink-0"
          />
          <span>UnboxWish</span>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-4">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="text-gray-700 hover:text-purple-700 font-medium text-sm whitespace-nowrap"
              >
                Dashboard
              </Link>
              <Link
                to="/create-wish"
                className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 sm:px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap"
              >
                + Schedule Wish
              </Link>
              {user?.name && (
                <span className="hidden md:inline text-sm text-gray-500 whitespace-nowrap">
                  Hi, {user.name}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-red-600 hover:text-red-700 font-medium cursor-pointer whitespace-nowrap"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-gray-700 hover:text-purple-700 font-medium text-sm whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;