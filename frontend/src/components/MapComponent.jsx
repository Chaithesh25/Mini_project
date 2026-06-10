import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';


delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const MapComponent = ({ 
  pickupLocation, 
  dropLocation, 
  driverLocation, 
  setPickupLocation, 
  setDropLocation,
  isSelectingPickup,
  isSelectingDrop
}) => {
  const defaultCenter = [12.9716, 77.5946]; // Default to Bangalore, India for example
  const [routeCoordinates, setRouteCoordinates] = useState([]);

  useEffect(() => {
    if (pickupLocation && dropLocation) {
      const fetchRoute = async () => {
        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${pickupLocation.lng},${pickupLocation.lat};${dropLocation.lng},${dropLocation.lat}?overview=full&geometries=geojson`;
          const res = await fetch(url);
          const data = await res.json();
          if (data.routes && data.routes[0]) {
            const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
            setRouteCoordinates(coords);
          }
        } catch (err) {
          console.error("Failed to fetch route", err);
        }
      };
      fetchRoute();
    } else {
      setRouteCoordinates([]);
    }
  }, [pickupLocation, dropLocation]);

  const handleMapClick = (e) => {
    const { lat, lng } = e.latlng;
    if (isSelectingPickup && setPickupLocation) {
      setPickupLocation({ lat, lng, address: 'Selected Pickup Location' });
    } else if (isSelectingDrop && setDropLocation) {
      setDropLocation({ lat, lng, address: 'Selected Drop Location' });
    }
  };

  // Add click handler to map
  const MapEvents = () => {
    const map = useMap();
    useEffect(() => {
      map.on('click', handleMapClick);
      return () => {
        map.off('click', handleMapClick);
      };
    }, [isSelectingPickup, isSelectingDrop, map]);
    return null;
  };

  return (
    <div className="h-full w-full">
      <MapContainer 
        center={pickupLocation ? [pickupLocation.lat, pickupLocation.lng] : defaultCenter} 
        zoom={13} 
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapEvents />
        <MapUpdater center={pickupLocation ? [pickupLocation.lat, pickupLocation.lng] : defaultCenter} />

        {pickupLocation && (
          <Marker position={[pickupLocation.lat, pickupLocation.lng]}>
            <Popup>Pickup Location</Popup>
          </Marker>
        )}

        {dropLocation && (
          <Marker position={[dropLocation.lat, dropLocation.lng]}>
            <Popup>Drop Location</Popup>
          </Marker>
        )}

        {routeCoordinates.length > 0 && (
          <Polyline positions={routeCoordinates} color="blue" weight={5} opacity={0.6} />
        )}

        {driverLocation && (
          <Marker position={[driverLocation.lat, driverLocation.lng]}>
            <Popup>Driver</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default MapComponent;
