import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { io } from 'socket.io-client';

// Fix for default marker icons in Leaflet with Webpack/Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Icons
const customerIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/25/25694.png',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

const driverIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/1048/1048314.png',
  iconSize: [35, 35],
  iconAnchor: [17, 35],
});

// Haversine formula to calculate distance in km
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  const d = R * c; 
  return d;
};

const TrackingMap = ({ orderId, initialCustomerLocation, token, isDriver, driverCurrentLocation }) => {
  const [driverLocation, setDriverLocation] = useState(isDriver ? driverCurrentLocation : null);
  const [customerLoc, setCustomerLoc] = useState(initialCustomerLocation || [19.0760, 72.8777]);
  const [address, setAddress] = useState('Fetching address...');
  const [distance, setDistance] = useState(null);
  const socketRef = useRef(null);
  
  const reverseGeocode = async (lat, lon) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
      if (!response.ok) throw new Error('API error');
      const data = await response.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress('Address not found');
      }
    } catch (error) {
      console.warn("Geocoding failed:", error);
      setAddress('Coordinates: ' + lat.toFixed(4) + ', ' + lon.toFixed(4));
    }
  };

  useEffect(() => {
    reverseGeocode(customerLoc[0], customerLoc[1]);
  }, []);

  useEffect(() => {
    // Connect to Socket.io server
    const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socketRef.current.on('connect', () => {
      console.log('Connected to Tracking Server');
      socketRef.current.emit('joinOrderRoom', orderId);
    });

    if (!isDriver) {
      socketRef.current.on('locationUpdate', (location) => {
        // location corresponds to { lat, lng }
        setDriverLocation([location.lat, location.lng]);
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [orderId, isDriver]);

  useEffect(() => {
    if (isDriver && driverCurrentLocation) {
      setDriverLocation(driverCurrentLocation);
    }
  }, [isDriver, driverCurrentLocation]);

  useEffect(() => {
    if (customerLoc && driverLocation) {
      const dist = calculateDistance(
        customerLoc[0], customerLoc[1],
        driverLocation[0], driverLocation[1]
      );
      setDistance(dist.toFixed(2));
    }
  }, [customerLoc, driverLocation]);

  // Handle marker drag
  const onMarkerDragEnd = (e) => {
    const marker = e.target;
    const position = marker.getLatLng();
    setCustomerLoc([position.lat, position.lng]);
    setAddress('Fetching new address...');
    reverseGeocode(position.lat, position.lng);
  };

  const center = customerLoc;

  return (
    <div style={{ marginTop: '1rem', border: '2px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden', position: 'relative', zIndex: 10 }}>
      <div style={{ padding: '0.5rem 1rem', background: 'var(--bg-dark)' }}>
        <h4 style={{ margin: 0 }}>Live GPS Tracking {isDriver && '(Driver View)'}</h4>
        <p style={{ margin: 0, fontSize: '0.85rem' }}>Delivery To: <strong style={{color: 'var(--primary)'}}>{address}</strong> {!isDriver && '(Drag marker to update)'}</p>
        {distance && <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--accent)' }}>Estimated Distance: {distance} km</p>}
      </div>
      <div style={{ height: '300px', width: '100%' }}>
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          {/* Customer Marker - Draggable only by Customer */}
          {customerLoc && (
            <Marker 
              position={customerLoc} 
              icon={customerIcon} 
              draggable={!isDriver}
              eventHandlers={{ dragend: !isDriver ? onMarkerDragEnd : () => {} }}
            >
              <Popup>Delivery Address (You)</Popup>
            </Marker>
          )}

          {/* Driver Marker */}
          {driverLocation && (
            <Marker position={driverLocation} icon={driverIcon}>
              <Popup>Delivery Partner</Popup>
            </Marker>
          )}

          {/* Path between customer and driver */}
          {customerLoc && driverLocation && (
            <Polyline positions={[customerLoc, driverLocation]} color="blue" dashArray="5, 10" />
          )}

        </MapContainer>
      </div>
    </div>
  );
};

export default TrackingMap;
