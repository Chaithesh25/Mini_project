import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { UserPlus } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('rider');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const submitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('http://localhost:5000/api/users/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();

      if (res.ok) {
        login(data);
        if (data.role === 'driver') {
          navigate('/driver-dashboard');
        } else {
          navigate('/rider-dashboard');
        }
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white/90 backdrop-blur-2xl p-10 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100/50">
        <div>
          <div className="mx-auto h-16 w-16 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl shadow-indigo-200 shadow-lg flex items-center justify-center transform -rotate-6 transition-transform hover:rotate-0">
            <UserPlus className="h-8 w-8 text-white transform rotate-6 hover:rotate-0 transition-transform" />
          </div>
          <h2 className="mt-8 text-center text-3xl font-bold tracking-tight text-slate-900">
            Create an account
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={submitHandler}>
          {error && (
            <div className="bg-red-50 text-red-500 p-3 rounded-md text-sm text-center">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <input
                type="text"
                required
                className="appearance-none rounded-2xl relative block w-full px-5 py-4 border-0 bg-slate-100/80 placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all sm:text-sm"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <input
                type="email"
                required
                className="appearance-none rounded-2xl relative block w-full px-5 py-4 border-0 bg-slate-100/80 placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all sm:text-sm"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <input
                type="password"
                required
                className="appearance-none rounded-2xl relative block w-full px-5 py-4 border-0 bg-slate-100/80 placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all sm:text-sm"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="pt-2">
              <label className="block text-sm font-semibold text-slate-700 mb-3 ml-1">Account Type</label>
              <div className="flex gap-4 p-1 bg-slate-100/80 rounded-2xl">
                <label className={`flex-1 cursor-pointer rounded-xl p-3 text-center transition-all duration-200 font-semibold text-sm ${role === 'rider' ? 'bg-white text-indigo-600 shadow-sm shadow-slate-200 scale-[0.98]' : 'text-slate-500 hover:text-slate-700'}`}>
                  <input type="radio" name="role" value="rider" checked={role === 'rider'} onChange={() => setRole('rider')} className="hidden" />
                  Rider
                </label>
                <label className={`flex-1 cursor-pointer rounded-xl p-3 text-center transition-all duration-200 font-semibold text-sm ${role === 'driver' ? 'bg-white text-indigo-600 shadow-sm shadow-slate-200 scale-[0.98]' : 'text-slate-500 hover:text-slate-700'}`}>
                  <input type="radio" name="role" value="driver" checked={role === 'driver'} onChange={() => setRole('driver')} className="hidden" />
                  Driver
                </label>
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-4 px-4 border border-transparent text-sm font-semibold rounded-2xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all active:scale-[0.98] shadow-lg shadow-indigo-200"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </div>
          <div className="text-center text-sm">
            <span className="text-slate-500">Already have an account? </span>
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 hover:underline">
              Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
