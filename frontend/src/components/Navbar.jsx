import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LogOut, User, Menu } from 'lucide-react';

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white/80 backdrop-blur-xl border-b border-gray-200/50 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            {user && (
              <button 
                onClick={toggleSidebar}
                className="mr-3 p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <Menu className="w-6 h-6" />
              </button>
            )}
            <Link to="/" className="text-2xl font-black tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              UBER
            </Link>
          </div>
          <div className="flex items-center space-x-3">
            {user ? (
              <>
                <span className="flex items-center text-sm font-semibold text-gray-700 bg-gray-100 px-3 py-1.5 rounded-full">
                  <User className="w-4 h-4 mr-1.5" />
                  {user.name} <span className="ml-1 text-gray-400 font-normal">({user.role})</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center text-red-500 hover:bg-red-50 transition-colors px-4 py-2 rounded-full text-sm font-semibold"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-slate-700 hover:bg-slate-100 px-5 py-2 rounded-full text-sm font-semibold transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 px-5 py-2 rounded-full text-sm font-semibold transition-all shadow-sm shadow-indigo-200 active:scale-95 transform"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
