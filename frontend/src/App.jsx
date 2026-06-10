import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import { SocketProvider } from './context/SocketContext';
import RiderDashboard from './pages/RiderDashboard';
import DriverDashboard from './pages/DriverDashboard';

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
          <div className="min-h-screen bg-slate-50 flex flex-col">
          <Navbar toggleSidebar={toggleSidebar} />
          <main className="flex-grow">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route 
                path="/rider-dashboard" 
                element={
                  <ProtectedRoute role="rider">
                    <RiderDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/driver-dashboard" 
                element={
                  <ProtectedRoute role="driver">
                    <DriverDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* Default redirect based on user or to login */}
              <Route path="/" element={<Navigate to="/login" />} />
            </Routes>
          </main>
        </div>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
