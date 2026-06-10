import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { User, LogOut, X, Home, Clock, Settings, CreditCard, MapPin, Wallet, Car } from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <>
      {/* Backdrop overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] transition-opacity"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar Panel */}
      <div 
        className={`fixed top-0 left-0 h-full w-80 bg-white shadow-2xl z-[101] transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-br-[2.5rem] shadow-lg relative">
            <button 
              onClick={onClose} 
              className="absolute top-4 right-4 p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 shadow-inner backdrop-blur-md">
              <User className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">{user.name}</h2>
            <p className="text-indigo-100 text-sm">{user.email}</p>
            <div className="mt-3 inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-semibold backdrop-blur-md uppercase tracking-wider">
              {user.role}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex-grow overflow-y-auto p-4 space-y-2 mt-4">
            <button onClick={() => handleNavigation(user.role === 'driver' ? '/driver-dashboard' : '/rider-dashboard')} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
              <Home className="w-5 h-5 mr-4" />
              Home
            </button>
            
            {user.role === 'driver' ? (
              <>
                <button onClick={() => handleNavigation('/driver-dashboard')} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
                  <Wallet className="w-5 h-5 mr-4" />
                  Wallet & Earnings
                </button>
                <button onClick={() => {}} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
                  <Car className="w-5 h-5 mr-4" />
                  Vehicle Details
                </button>
              </>
            ) : (
              <>
                <button onClick={() => {}} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
                  <CreditCard className="w-5 h-5 mr-4" />
                  Payment Methods
                </button>
                <button onClick={() => {}} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
                  <MapPin className="w-5 h-5 mr-4" />
                  Saved Places
                </button>
              </>
            )}

            <button onClick={() => {}} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
              <Clock className="w-5 h-5 mr-4" />
              Trip History
            </button>
            
            <button onClick={() => {}} className="w-full flex items-center p-4 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-2xl transition-all font-semibold">
              <Settings className="w-5 h-5 mr-4" />
              Settings
            </button>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center p-4 text-red-500 hover:bg-red-50 rounded-2xl transition-all font-semibold"
            >
              <LogOut className="w-5 h-5 mr-4" />
              Log Out
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
