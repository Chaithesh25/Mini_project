import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import MapComponent from '../components/MapComponent';
import { MapPin, Navigation, CheckCircle, Car } from 'lucide-react';

const DriverDashboard = () => {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  
  const [currentRide, setCurrentRide] = useState(null);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [driverLocation, setDriverLocation] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [otp, setOtp] = useState('');

  useEffect(() => {
    // Get driver's current location periodically if online
    if (navigator.geolocation && isOnline) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setDriverLocation(loc);
          if (socket) {
            socket.emit('driver_location_update', { driverId: user._id, location: loc });
          }
        },
        (error) => console.error("Error getting location", error),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [isOnline, socket, user._id]);

  useEffect(() => {
    // Fetch active ride if any
    const fetchCurrentRide = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('userInfo')).token;
        const res = await fetch('http://localhost:5000/api/rides/current', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data && data._id) {
          setCurrentRide(data);
          setIsOnline(true);
        }
      } catch (err) {
        console.error("Failed to fetch current ride", err);
      }
    };
    
    fetchCurrentRide();

    // Fetch user profile to get wallet balance
    const fetchProfile = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('userInfo')).token;
        const res = await fetch('http://localhost:5000/api/users/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.walletBalance !== undefined) {
          setWalletBalance(data.walletBalance);
        }
      } catch (err) {
        console.error("Failed to fetch profile", err);
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    if (isOnline) {
      const fetchPendingRides = async () => {
        try {
          const token = JSON.parse(localStorage.getItem('userInfo')).token;
          const res = await fetch('http://localhost:5000/api/rides/pending', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (Array.isArray(data)) {
            setIncomingRequests(data);
          }
        } catch (err) {
          console.error("Failed to fetch pending rides", err);
        }
      };
      fetchPendingRides();
    } else {
      setIncomingRequests([]);
    }
  }, [isOnline]);

  useEffect(() => {
    if (socket && isOnline) {
      socket.on('new_ride_request', (ride) => {
        if (!currentRide) {
          setIncomingRequests((prev) => {
            if (prev.some(r => r._id === ride._id)) return prev;
            return [...prev, ride];
          });
        }
      });

      socket.on('ride_updated', (updatedRide) => {
        // Remove from incoming requests if accepted by someone else
        setIncomingRequests((prev) => prev.filter(r => r._id !== updatedRide._id));
      });

      socket.on('ride_cancelled', (rideId) => {
        setIncomingRequests((prev) => prev.filter(r => r._id !== rideId));
        if (currentRide && currentRide._id === rideId) {
          setCurrentRide(null);
          alert("The rider has cancelled the trip.");
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('new_ride_request');
        socket.off('ride_updated');
        socket.off('ride_cancelled');
      }
    };
  }, [socket, isOnline, currentRide]);

  const acceptRide = async (rideId) => {
    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;
      const res = await fetch('http://localhost:5000/api/rides/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rideId }),
      });

      const data = await res.json();
      if (res.ok) {
        setCurrentRide(data);
        setIncomingRequests([]);
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to accept ride');
    }
  };

  const verifyOtp = async () => {
  try {
    const token = JSON.parse(localStorage.getItem('userInfo')).token;

    const res = await fetch('http://localhost:5000/api/rides/verify-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        rideId: currentRide._id,
        otp: otp,
      }),
    });

    const data = await res.json();

    if (res.ok) {
      setCurrentRide(data.ride);
      setOtp('');
      alert(data.message);
    } else {
      alert(data.message);
    }
  } catch (err) {
    console.error(err);
    alert('Failed to verify OTP');
  }
};

  const resendOtp = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;

      const res = await fetch('http://localhost:5000/api/rides/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rideId: currentRide._id,
        }),
      });

      const data = await res.json();
      alert(data.message);
    } catch (err) {
      console.error(err);
      alert('Failed to resend OTP');
    }
  };

  const handleWithdraw = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;
      const res = await fetch('http://localhost:5000/api/users/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: Number(withdrawAmount) })
      });
      const data = await res.json();
      
      if (res.ok) {
        setWalletBalance(data.walletBalance);
        setWithdrawAmount('');
        alert('Withdrawal successful! Amount has been sent to your bank.');
      } else {
        alert(data.message || 'Withdrawal failed');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to process withdrawal');
    }
  };

  const updateRideStatus = async (status) => {
    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;
      const res = await fetch(`http://localhost:5000/api/rides/${currentRide._id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (res.ok) {
        if (status === 'completed') {
          setCurrentRide(null);
          // If completed, add the fare to local wallet balance directly
          if (currentRide.fare) {
            setWalletBalance(prev => prev + currentRide.fare);
            alert(`Trip completed! ₹${currentRide.fare} added to your wallet.`);
          }
        } else {
          setCurrentRide(data);
        }
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] p-4 flex flex-col md:flex-row gap-4 bg-[#f2f2f7]">
      <div className="w-full md:w-1/3 p-8 bg-white/90 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-[2rem] z-10 flex flex-col h-full overflow-y-auto border border-white/40">
        <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-100">
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Driver Status</h2>
          <label className="flex items-center cursor-pointer">
            <div className="relative">
              <input 
                type="checkbox" 
                className="sr-only" 
                checked={isOnline}
                onChange={() => setIsOnline(!isOnline)}
                disabled={currentRide !== null}
              />
              <div className={`block w-14 h-8 rounded-full transition-colors duration-300 ease-in-out shadow-inner ${isOnline ? 'bg-green-500' : 'bg-gray-200'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full shadow-md transition-transform duration-300 ease-in-out ${isOnline ? 'transform translate-x-6' : ''}`}></div>
            </div>
          </label>
        </div>

        {/* Wallet Section */}
        <div className="mb-8 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 rounded-[1.5rem] shadow-lg shadow-indigo-200/50 text-white">
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-xs font-semibold text-indigo-100 uppercase tracking-wider">Wallet Balance</p>
              <p className="text-4xl font-bold tracking-tight">₹{walletBalance}</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <input 
              type="number" 
              placeholder="Amount" 
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="flex-grow p-3 border-0 bg-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50 text-white placeholder-indigo-200 transition-all font-medium"
            />
            <button 
              onClick={handleWithdraw}
              disabled={!withdrawAmount || Number(withdrawAmount) <= 0 || Number(withdrawAmount) > walletBalance}
              className="bg-white text-indigo-900 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
            >
              Withdraw
            </button>
          </div>
        </div>

        {!isOnline ? (
          <div className="flex-grow flex flex-col items-center justify-center text-center text-slate-500">
            <div className="bg-slate-100 p-6 rounded-full mb-6">
              <Car className="w-12 h-12 text-indigo-400" />
            </div>
            <p className="text-xl font-bold text-slate-900 mb-2">You are offline</p>
            <p className="text-sm font-medium">Go online to receive ride requests</p>
          </div>
        ) : !currentRide ? (
          <div className="flex-grow">
            <h3 className="text-xl font-bold mb-6 text-slate-900 tracking-tight">Incoming Requests</h3>
            {incomingRequests.length === 0 ? (
              <div className="text-center text-indigo-600 mt-10 p-8 bg-indigo-50 rounded-[1.5rem] border border-indigo-100/50">
                <div className="animate-spin inline-block w-8 h-8 border-[3px] border-current border-t-transparent rounded-full mb-4" role="status" aria-label="loading"></div>
                <p className="font-medium">Finding riders near you...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {incomingRequests.map((req) => (
                  <div key={req._id} className="bg-white border border-slate-100 p-6 rounded-[1.5rem] shadow-[0_4px_20px_rgb(0,0,0,0.04)] hover:shadow-md transition-shadow">
                    <div className="flex items-start mb-4">
                      <div className="bg-indigo-600 p-2 rounded-full mr-4 shadow-sm">
                        <MapPin className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Pickup</p>
                        <p className="text-sm font-bold text-slate-900">lat: {req.pickupLocation.lat.toFixed(4)}</p>
                      </div>
                    </div>
                    <div className="flex items-start mb-6">
                      <div className="bg-slate-200 p-2 rounded-full mr-4 shadow-sm">
                        <Navigation className="w-4 h-4 text-indigo-900" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Dropoff</p>
                        <p className="text-sm font-bold text-slate-900">lat: {req.dropLocation.lat.toFixed(4)}</p>
                      </div>
                    </div>
                    {req.fare && (
                      <div className="mb-6 bg-slate-50 p-4 rounded-2xl flex justify-between items-center border border-slate-100">
                        <span className="text-slate-500 font-semibold text-sm">Estimated Fare</span>
                        <span className="font-bold text-xl text-indigo-600">₹{req.fare}</span>
                      </div>
                    )}
                    <button
                      onClick={() => acceptRide(req._id)}
                      className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl font-bold text-lg hover:from-indigo-700 hover:to-violet-700 transition-all active:scale-[0.98] shadow-md shadow-indigo-200/50 flex justify-center items-center"
                    >
                      Accept Ride
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-grow flex flex-col">
            <div className="bg-slate-50 p-6 rounded-[1.5rem] border border-slate-100 flex-grow shadow-sm">
              <h3 className="text-2xl font-bold tracking-tight mb-6 text-slate-900 flex items-center">
                <span className="w-3 h-3 rounded-full bg-indigo-600 mr-3 animate-pulse"></span>
                Active Trip
              </h3>
              
              <div className="space-y-6 mb-8">
                <div className="flex items-start">
                  <div className="bg-indigo-600 p-2 rounded-full mr-4 mt-1 shadow-sm">
                    <MapPin className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pickup</div>
                    <div className="font-bold text-lg text-slate-900">Rider Location</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-slate-200 p-2 rounded-full mr-4 mt-1 shadow-sm">
                    <Navigation className="w-5 h-5 text-indigo-900" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dropoff</div>
                    <div className="font-bold text-lg text-slate-900">Destination</div>
                  </div>
                </div>
              </div>
              
              {currentRide.fare && (
                <div className="p-5 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl text-white shadow-lg shadow-indigo-200/50 text-center mb-6">
                  <span className="font-medium text-indigo-100 text-xs uppercase tracking-wider block mb-1">To Collect</span>
                  <span className="font-bold text-4xl">₹{currentRide.fare}</span>
                </div>
              )}
            </div>

            <div className="mt-8 space-y-4">
              
            
              {currentRide.status === 'accepted' && (
  <div className="space-y-3">
    <input
      type="text"
      placeholder="Enter rider OTP"
      value={otp}
      onChange={(e) => setOtp(e.target.value)}
      maxLength="4"
      className="w-full p-4 border border-gray-300 rounded-2xl text-center text-2xl font-bold"
    />

    <button
      onClick={verifyOtp}
      disabled={otp.length !== 4}
      className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl font-bold text-lg disabled:opacity-50"
    >
      Verify OTP & Start Ride
    </button>
    <button
  onClick={resendOtp}
  className="w-full py-3 bg-gray-200 text-gray-800 rounded-2xl font-bold hover:bg-gray-300"
>
  Resend OTP
</button>
  </div>
)}
              {currentRide.status === 'ongoing' && (
                <button
                  onClick={() => updateRideStatus('completed')}
                  className="w-full py-4 bg-green-500 text-white rounded-2xl font-bold text-lg hover:bg-green-600 transition-all active:scale-[0.98] shadow-md"
                >
                  Complete Trip
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex-grow w-full md:w-2/3 h-[50vh] md:h-full relative z-0 rounded-[2rem] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-gray-200">
        <MapComponent 
          driverLocation={driverLocation}
          pickupLocation={currentRide?.pickupLocation || incomingRequests[0]?.pickupLocation}
          dropLocation={currentRide?.dropLocation || incomingRequests[0]?.dropLocation}
        />
      </div>
    </div>
  );
};

export default DriverDashboard;
