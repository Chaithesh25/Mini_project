import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import MapComponent from '../components/MapComponent';
import { MapPin, Navigation } from 'lucide-react';

const RiderDashboard = () => {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  
  const [currentRide, setCurrentRide] = useState(null);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [dropLocation, setDropLocation] = useState(null);
  const [isSelectingPickup, setIsSelectingPickup] = useState(true);
  const [isSelectingDrop, setIsSelectingDrop] = useState(false);
  const [loading, setLoading] = useState(false);
  const [driverLocation, setDriverLocation] = useState(null);

  useEffect(() => {
    // Check for existing ride
    const fetchCurrentRide = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('userInfo')).token;
        const res = await fetch('http://localhost:5000/api/rides/current', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data) {
          setCurrentRide(data);
          setPickupLocation(data.pickupLocation);
          setDropLocation(data.dropLocation);
        }
      } catch (err) {
        console.error("Failed to fetch current ride", err);
      }
    };
    
    fetchCurrentRide();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('ride_accepted', (ride) => {
        setCurrentRide(ride);
        // You might fetch driver location here or listen for driver_location_updated
      });

      socket.on('ride_status_updated', (ride) => {
        setCurrentRide(ride);
        if (ride.status === 'completed') {
          alert("Your ride has been completed!");
          setCurrentRide(null);
          setPickupLocation(null);
          setDropLocation(null);
          setIsSelectingPickup(true);
        }
      });

      socket.on('driver_location_updated', (data) => {
        if (currentRide && currentRide.driverId === data.driverId) {
          setDriverLocation(data.location);
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('ride_accepted');
        socket.off('ride_status_updated');
        socket.off('driver_location_updated');
      }
    };
  }, [socket, currentRide]);

  const handleRequestRide = async () => {
    if (!pickupLocation || !dropLocation) return;
    setLoading(true);

    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;
      const res = await fetch('http://localhost:5000/api/rides/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pickupLocation, dropLocation }),
      });

      const data = await res.json();
      if (res.ok) {
        setCurrentRide(data);
        setIsSelectingPickup(false);
        setIsSelectingDrop(false);
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to request ride');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (!currentRide) return;
    setLoading(true);

    try {
      const token = JSON.parse(localStorage.getItem('userInfo')).token;
      const res = await fetch(`http://localhost:5000/api/rides/${currentRide._id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setCurrentRide(null);
        setPickupLocation(null);
        setDropLocation(null);
        setIsSelectingPickup(true);
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to cancel ride');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to cancel ride');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] p-4 flex flex-col md:flex-row gap-4 bg-[#f2f2f7]">
      <div className="w-full md:w-1/3 p-8 bg-white/90 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-[2rem] z-10 flex flex-col h-full overflow-y-auto border border-white/40">
        <h2 className="text-3xl font-bold tracking-tight mb-8 text-gray-900">Where to?</h2>

        {!currentRide ? (
          <div className="space-y-6 flex-grow">
            <div className="space-y-4">
              <div 
                className={`p-5 rounded-2xl cursor-pointer transition-all duration-200 flex items-center ${isSelectingPickup ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200/50 scale-[1.02]' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}
                onClick={() => { setIsSelectingPickup(true); setIsSelectingDrop(false); }}
              >
                <MapPin className={`w-6 h-6 mr-4 ${isSelectingPickup ? 'text-white' : (pickupLocation ? 'text-indigo-600' : 'text-slate-400')}`} />
                <div>
                  <div className={`text-xs font-semibold uppercase tracking-wider ${isSelectingPickup ? 'text-gray-300' : 'text-gray-500'}`}>Pickup</div>
                  <div className="font-bold text-lg">{pickupLocation ? 'Location Selected' : 'Tap map to select'}</div>
                </div>
              </div>

              <div 
                className={`p-5 rounded-2xl cursor-pointer transition-all duration-200 flex items-center ${isSelectingDrop ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200/50 scale-[1.02]' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}
                onClick={() => { setIsSelectingDrop(true); setIsSelectingPickup(false); }}
              >
                <Navigation className={`w-6 h-6 mr-4 ${isSelectingDrop ? 'text-white' : (dropLocation ? 'text-indigo-600' : 'text-slate-400')}`} />
                <div>
                  <div className={`text-xs font-semibold uppercase tracking-wider ${isSelectingDrop ? 'text-gray-300' : 'text-gray-500'}`}>Dropoff</div>
                  <div className="font-bold text-lg">{dropLocation ? 'Location Selected' : 'Tap map to select'}</div>
                </div>
              </div>
            </div>

            <button
              onClick={handleRequestRide}
              disabled={!pickupLocation || !dropLocation || loading}
              className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl font-bold text-lg disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all active:scale-[0.98] mt-auto shadow-lg shadow-indigo-200/50 hover:from-indigo-700 hover:to-violet-700"
            >
              {loading ? 'Requesting...' : 'Request Ride'}
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 p-6 rounded-[1.5rem] border border-slate-100 flex-grow shadow-sm">
            <h3 className="text-2xl font-bold tracking-tight mb-6 text-slate-900 flex items-center">
              <span className="w-3 h-3 rounded-full bg-indigo-600 mr-3 animate-pulse"></span>
              <span className="capitalize">{currentRide.status}</span>
            </h3>
            <div className="space-y-6">
              <div className="flex items-start">
                <div className="bg-indigo-600 p-2 rounded-full mr-4 mt-1 shadow-sm">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pickup</div>
                  <div className="font-bold text-lg text-slate-900">Selected Location</div>
                </div>
              </div>
              <div className="flex items-start">
                <div className="bg-slate-200 p-2 rounded-full mr-4 mt-1 shadow-sm">
                  <Navigation className="w-5 h-5 text-indigo-900" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dropoff</div>
                  <div className="font-bold text-lg text-slate-900">Selected Location</div>
                </div>
              </div>
            </div>
            
            {currentRide.fare && (
              <div className="mt-8 p-5 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl text-white shadow-lg shadow-indigo-200/50">
                <div className="text-xs font-medium text-indigo-100 uppercase tracking-wider mb-1">Estimated Fare</div>
                <div className="text-3xl font-bold">₹{currentRide.fare}</div>
              </div>
            )}

            {currentRide.status === 'requested' && (
              <button
                onClick={handleCancelRide}
                disabled={loading}
                className="mt-8 w-full py-4 bg-slate-200 text-slate-900 rounded-2xl font-bold text-lg hover:bg-red-500 hover:text-white transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? 'Cancelling...' : 'Cancel Ride'}
              </button>
            )}

            {currentRide.status === 'accepted' && (
              <div className="mt-8 p-5 bg-indigo-50 rounded-2xl text-center border border-indigo-100">
                <div className="font-semibold text-indigo-500 mb-1">Driver is on the way</div>
                <div className="font-bold text-xl text-indigo-900">Watch map for updates</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex-grow w-full md:w-2/3 h-[50vh] md:h-full relative z-0 rounded-[2rem] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-gray-200">
        <MapComponent 
          pickupLocation={pickupLocation}
          dropLocation={dropLocation}
          driverLocation={driverLocation}
          setPickupLocation={setPickupLocation}
          setDropLocation={setDropLocation}
          isSelectingPickup={isSelectingPickup}
          isSelectingDrop={isSelectingDrop}
        />
      </div>
    </div>
  );
};

export default RiderDashboard;
