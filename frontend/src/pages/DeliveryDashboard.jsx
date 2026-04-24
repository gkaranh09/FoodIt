import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Truck, CheckCircle, Navigation } from 'lucide-react';
import { io } from 'socket.io-client';
import TrackingMap from '../components/TrackingMap';

const DeliveryDashboard = () => {
  const { user } = useContext(AuthContext);
  const [pendingDeliveries, setPendingDeliveries] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [otpInput, setOtpInput] = useState({});

  const [myLocation, setMyLocation] = useState(null);

  useEffect(() => {
    // Fetch initial location to sync with DB and use for nearby queries
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setMyLocation({ lat: latitude, lng: longitude });
          
          // Save immediately upon login/mount
          axios.put('/api/delivery-partners/location', { latitude, longitude }, {
             headers: { Authorization: `Bearer ${user.token}` }
          }).catch(err => console.error(err));
        },
        (error) => {
          console.warn('Geolocation Error:', error.message);
        }
      );
    }
  }, [user.token]);

  useEffect(() => {
    fetchData();
    const poll = setInterval(fetchData, 10000);
    return () => clearInterval(poll);
  }, [myLocation]);

  const activeOrderId = myDeliveries.find(m => m.status === 'Out for Delivery')?._id;

  // Real-time location tracking logic
  useEffect(() => {
    let watchId;
    let socket;

    if (activeOrderId) {
      const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
      
      socket.on('connect', () => {
        console.log('Driver Socket Connected');
      });

      if ('geolocation' in navigator) {
        watchId = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setMyLocation({ lat: latitude, lng: longitude }); // Immediately update local Driver View Map
            // Emit to server
            socket.emit('locationUpdate', {
              orderId: activeOrderId,
              location: { lat: latitude, lng: longitude }
            });

            // Phase A requirement: also update via API for $near queries
            if (Math.random() < 0.1) { // 10% chance to update DB just to simulate throttling
               axios.put('/api/delivery-partners/location', { latitude, longitude }, {
                 headers: { Authorization: `Bearer ${user.token}` }
               }).catch(err => console.error(err));
            }
          },
          (error) => {
            console.error('Geolocation Error:', error.message);
            if (error.code === 1) alert("Please allow Location Access for Live Tracking to work.");
          },
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
        );
      }
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      if (socket) socket.disconnect();
    };
  }, [activeOrderId, user.token]);

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      let queryUrl = '/api/orders/deliveries/pending';
      if (myLocation) {
        queryUrl += `?lat=${myLocation.lat}&lng=${myLocation.lng}`;
      }
      
      const resPending = await axios.get(queryUrl, config);
      setPendingDeliveries(resPending.data);
      
      const resMine = await axios.get('/api/orders/deliveries/mine', config);
      setMyDeliveries(resMine.data);
    } catch (error) {
      console.error(error);
    }
  };

  const acceptDelivery = async (id) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`/api/orders/${id}/accept-delivery`, {}, config);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Error accepting delivery");
    }
  };

  const verifyOTPAndComplete = async (id) => {
    const otp = otpInput[id];
    if (!otp) return alert("Please enter OTP");
    
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`/api/orders/${id}/verify-delivery`, { otp }, config);
      alert("Verification successful! Delivery complete.");
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Invalid OTP. Handover denied.");
    }
  };

  const handleOtpChange = (id, value) => {
    setOtpInput({ ...otpInput, [id]: value });
  };

  const hasActiveDelivery = myDeliveries.some(m => m.status === 'Out for Delivery');

  return (
    <div className="flex gap-6 flex-col">
      <h2>Delivery Partner Dashboard</h2>

      <div style={{display: 'flex', gap: '2rem', flexWrap: 'wrap'}}>
        {/* Left Col: Pending Requests */}
        <div style={{flex: '1 1 45%'}}>
          <h3>Available Pickup Requests</h3>
          <div className="flex-col gap-4">
            {pendingDeliveries.map(order => (
              <div key={order._id} className="card" style={{borderLeft: '4px solid var(--accent)'}}>
                <div className="flex justify-between items-start" style={{marginBottom: '1rem'}}>
                  <div>
                    <h4 style={{marginBottom: '0.25rem', color: 'var(--accent)'}}>Pickup from: {order.restaurant?.name}</h4>
                    <p style={{fontSize: '0.875rem', margin: 0}}>Deliver to: {order.user?.name}</p>
                  </div>
                  <span className="badge badge-ready">Waiting</span>
                </div>
                
                <button 
                  onClick={() => acceptDelivery(order._id)} 
                  className={`btn ${hasActiveDelivery ? 'btn-secondary' : 'btn-primary'} w-full flex justify-center items-center gap-2`} 
                  style={{width: '100%', opacity: hasActiveDelivery ? 0.5 : 1, cursor: hasActiveDelivery ? 'not-allowed' : 'pointer'}}
                  disabled={hasActiveDelivery}
                >
                  <Truck size={18} /> Accept Delivery Request
                </button>
              </div>
            ))}
            {pendingDeliveries.length === 0 && <p className="text-muted">No pickup requests available near you.</p>}
          </div>
        </div>

        {/* Right Col: Active Deliveries */}
        <div style={{flex: '1 1 45%'}}>
          <h3>My Active Deliveries</h3>
          <div className="flex-col gap-4">
            {myDeliveries.filter(m => m.status === 'Out for Delivery').map(order => (
              <div key={order._id} className="card" style={{background: 'var(--bg-dark)', borderSize: '2px', borderColor: 'var(--primary)'}}>
                <div className="flex justify-between items-center" style={{marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)'}}>
                  <div className="flex items-center gap-2" style={{color: 'var(--primary)'}}>
                    <Navigation size={20} />
                    <span style={{fontWeight: 'bold'}}>In Transit</span>
                  </div>
                  <span>Order: {order._id.substring(order._id.length-6)}</span>
                </div>
                
                <div style={{marginBottom: '1.5rem'}}>
                  <p><strong>Customer:</strong> {order.user?.name}</p>
                  <p><strong>Amount:</strong> ₹{order.totalPrice}</p>
                </div>

                <div style={{marginBottom: '1.5rem'}}>
                  <TrackingMap 
                    orderId={order._id}
                    initialCustomerLocation={
                      order.deliveryLocation?.coordinates?.length === 2 
                        ? [order.deliveryLocation.coordinates[1], order.deliveryLocation.coordinates[0]]
                        : [19.0760, 72.8777]
                    }
                    token={user.token}
                    isDriver={true}
                    driverCurrentLocation={myLocation ? [myLocation.lat, myLocation.lng] : null}
                  />
                </div>

                <div style={{background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px'}}>
                  <p style={{fontSize: '0.875rem', marginBottom: '0.5rem'}}>Customer Verification Required</p>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Enter 6-digit OTP" 
                      className="form-input" 
                      style={{flex: 1, letterSpacing: '2px', textAlign: 'center'}}
                      value={otpInput[order._id] || ''}
                      onChange={(e) => handleOtpChange(order._id, e.target.value)}
                    />
                    <button onClick={() => verifyOTPAndComplete(order._id)} className="btn btn-success flex items-center justify-center gap-2">
                      <CheckCircle size={18} /> Verify
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {myDeliveries.filter(m => m.status === 'Out for Delivery').length === 0 && <p className="text-muted">You have no active deliveries. Accept a request to get started!</p>}
          </div>

          <h3 style={{marginTop: '2rem'}}>Completed Deliveries</h3>
          <div className="flex-col gap-2">
            {myDeliveries.filter(m => m.status === 'Completed').map(order => (
              <div key={order._id} className="flex justify-between items-center" style={{padding: '1rem', background: 'var(--bg-card)', borderRadius: '8px', opacity: 0.7}}>
                <span>Order to {order.user?.name}</span>
                <span className="badge badge-completed">Done</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeliveryDashboard;
