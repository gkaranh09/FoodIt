import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';

const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const locationState = useLocation().state;
  const navigate = useNavigate();

  const cart = locationState?.cart || [];
  const cartTotal = locationState?.cartTotal || 0;

  // Use user's existing location as default, fallback to [19.0760, 72.8777] (Mumbai)
  const defaultLocation = user?.location?.coordinates || [72.8777, 19.0760];
  // MongoDB uses [lng, lat], but Leaflet uses [lat, lng]
  const [position, setPosition] = useState([defaultLocation[1], defaultLocation[0]]);
  const [address, setAddress] = useState(user?.address || 'Mumbai, India');

  useEffect(() => {
    if (cart.length === 0) {
      navigate('/user-dashboard');
    }
  }, [cart, navigate]);

  const onMarkerDragEnd = async (e) => {
    const marker = e.target;
    const pos = marker.getLatLng();
    setPosition([pos.lat, pos.lng]);
    
    // Reverse Geocoding via Nominatim (Free)
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}`);
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress('Unknown Address');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      setAddress('Fetching location...');
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress('Unknown Address');
      }
    } catch (err) {
      console.error(err);
      setAddress('Unable to fetch address');
    }
  };

  const handleAutoLocate = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPosition([latitude, longitude]);
          reverseGeocode(latitude, longitude);
        },
        (error) => {
          console.error("Auto locate failed:", error);
          alert("Please enable location services to use auto-locate.");
        },
        { enableHighAccuracy: true }
      );
    } else {
      alert("Geolocation is not supported by your browser");
    }
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    const restaurantId = cart[0].restaurant;

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('/api/orders', {
        orderItems: cart,
        restaurantId,
        totalPrice: cartTotal,
        deliveryAddress: address,
        deliveryLocation: { lat: position[0], lng: position[1] } // will be converted to [lng, lat] on backend
      }, config);
      
      alert("Payment Successful! Order Placed.");
      navigate('/user-dashboard');
    } catch (error) {
      alert("Error placing order: " + (error.response?.data?.message || error.message));
      console.error(error);
    }
  };

  const markerIcon = new L.Icon({
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
  });

  return (
    <div>
      <h2>Checkout</h2>
      
      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 50%' }}>
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ margin: 0 }}>Delivery Location</h3>
              <button 
                onClick={handleAutoLocate} 
                className="btn btn-secondary flex items-center justify-center gap-2"
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
              >
                <LocateFixed size={16} /> Auto Locate
              </button>
            </div>
            <div className="form-group">
              <label>Delivery Address</label>
              <textarea 
                className="form-input" 
                value={address} 
                onChange={(e) => setAddress(e.target.value)}
                rows="3"
              />
            </div>
            <p style={{fontSize: '0.85rem', color: 'var(--text-muted)'}}>
              Coordinates: {position[0].toFixed(5)}, {position[1].toFixed(5)}
            </p>
            <p style={{fontSize: '0.85rem'}}>Drag the marker below to adjust your delivery location precisely:</p>
            <div style={{ height: '300px', width: '100%', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
              <MapContainer center={position} zoom={15} style={{ height: '100%', width: '100%' }}>
                <MapUpdater center={position} />
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker 
                  position={position} 
                  draggable={true} 
                  eventHandlers={{ dragend: onMarkerDragEnd }}
                  icon={markerIcon}
                >
                  <Popup>Drag to select delivery location</Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>
        </div>

        <div style={{ flex: '1 1 40%' }}>
          <div className="card">
            <h3>Order Summary</h3>
            <div style={{ borderBottom: '1px solid var(--border-color)', marginBottom: '1rem', paddingBottom: '1rem' }}>
              {cart.map((item, idx) => (
                <div key={idx} className="flex justify-between" style={{ marginBottom: '0.5rem' }}>
                  <span>{item.quantity}x {item.name}</span>
                  <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between" style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '2rem' }}>
              <span>Total to Pay:</span>
              <span>₹{cartTotal.toFixed(2)}</span>
            </div>

            <button onClick={handlePlaceOrder} className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}>
              Pay Now (Dummy)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
