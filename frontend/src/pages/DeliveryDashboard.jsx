import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Truck, CheckCircle, Navigation } from 'lucide-react';

const DeliveryDashboard = () => {
  const { user } = useContext(AuthContext);
  const [pendingDeliveries, setPendingDeliveries] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [otpInput, setOtpInput] = useState({});

  useEffect(() => {
    fetchData();
    const poll = setInterval(fetchData, 10000);
    return () => clearInterval(poll);
  }, []);

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const resPending = await axios.get('/api/orders/deliveries/pending', config);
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
      alert("Error accepting delivery");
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
                
                <button onClick={() => acceptDelivery(order._id)} className="btn btn-primary w-full flex justify-center items-center gap-2" style={{width: '100%'}}>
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
