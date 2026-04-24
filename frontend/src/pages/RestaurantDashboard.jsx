import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { ChefHat, Truck, Trash2 } from 'lucide-react';
import OrderDetailsLightbox from '../components/OrderDetailsLightbox';

const RestaurantDashboard = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [myFoods, setMyFoods] = useState([]);
  const [newFood, setNewFood] = useState({ name: '', description: '', price: '' });
  const [message, setMessage] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'past-orders', 'listings'
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
    fetchMyFoods();
    const poll = setInterval(fetchOrders, 10000);
    return () => clearInterval(poll);
  }, []);

  const fetchOrders = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get('/api/orders/restaurant', config);
      setOrders(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchMyFoods = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get('/api/food/myfood', config);
      setMyFoods(data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddFood = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('/api/food', newFood, config);
      setMessage('Food item added successfully!');
      setNewFood({ name: '', description: '', price: '' });
      fetchMyFoods();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to add food item.');
    }
  };

  const handleDeleteFood = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.delete(`/api/food/${id}`, config);
      fetchMyFoods();
    } catch (error) {
      alert("Error deleting food item");
    }
  };

  const updateOrderStatus = async (id, action, e) => {
    if (e) e.stopPropagation(); // prevent modal opening
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`/api/orders/${id}/${action}`, {}, config);
      fetchOrders();
    } catch (error) {
      alert("Error updating order status");
    }
  };

  const cancelOrder = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`/api/orders/${id}/cancel`, {}, config);
      fetchOrders();
      alert("Order cancelled successfully.");
    } catch (error) {
      alert("Error cancelling order: " + (error.response?.data?.message || error.message));
      console.error(error);
    }
  };

  const activeOrders = orders.filter(o => ['Placed', 'Preparing'].includes(o.status));
  const pastOrders = orders.filter(o => !['Placed', 'Preparing'].includes(o.status));

  const renderOrderCard = (order, isActive) => (
    <div key={order._id} className="card" style={{ borderLeft: isActive ? '4px solid var(--primary)' : '4px solid var(--text-muted)', cursor: 'pointer', transition: 'transform 0.2s' }} onClick={() => setSelectedOrder(order)} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.01)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}>
      <div className="flex justify-between items-center" style={{ marginBottom: '1rem' }}>
        <div>
          <h4 style={{ marginBottom: '0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Order from {order.user?.name || 'Unknown'}
          </h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Time: {new Date(order.createdAt).toLocaleTimeString()}</span>
        </div>
        <span className={`badge badge-${order.status.split(' ')[0].toLowerCase()}`}>{order.status}</span>
      </div>

      <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between" style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>
            <span>{item.quantity}x Item ID ({item.foodItem ? item.foodItem.substring(item.foodItem.length - 4) : item._id.substring(item._id.length - 4)})</span>
          </div>
        ))}
        <div className="flex justify-between" style={{ fontWeight: 'bold', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
          <span>Total Bill:</span>
          <span>₹{order.totalPrice?.toFixed(2)}</span>
        </div>
      </div>

      <div className="flex gap-4">
        {order.status === 'Placed' && (
          <button onClick={(e) => updateOrderStatus(order._id, 'preparing', e)} className="btn btn-primary flex items-center justify-center" style={{ flex: 1 }}>
            <ChefHat size={18} /> Start Preparing
          </button>
        )}
        {order.status === 'Preparing' && (
          <button onClick={(e) => updateOrderStatus(order._id, 'ready-for-pickup', e)} className="btn btn-success flex items-center justify-center" style={{ flex: 1 }}>
            <Truck size={18} /> Request Delivery Pickup
          </button>
        )}
        {['Ready for Pickup', 'Out for Delivery'].includes(order.status) && (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>Waiting on delivery partner...</p>
        )}
        {['Placed', 'Preparing', 'Ready for Pickup'].includes(order.status) && (
          <button onClick={(e) => cancelOrder(order._id, e)} className="btn btn-danger flex items-center justify-center" style={{ flex: 1, padding: '0.4rem 0.8rem' }}>
            Cancel Order
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex gap-6 flex-col">
      <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        <h2>Restaurant Dashboard</h2>
        <div className="tabs-container">
          <select 
            className="form-input mobile-tabs" 
            value={activeTab} 
            onChange={(e) => setActiveTab(e.target.value)}
          >
            <option value="dashboard">Live Orders</option>
            <option value="past-orders">Past Orders</option>
            <option value="listings">Show Listings</option>
          </select>
          <div className="flex gap-4 desktop-tabs">
            <button className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : ''}`} style={{ background: activeTab !== 'dashboard' ? 'var(--bg-dark)' : undefined, color: activeTab !== 'dashboard' ? 'var(--text-main)' : undefined, border: '1px solid var(--border-color)' }} onClick={() => setActiveTab('dashboard')}>
              Live Orders
            </button>
            <button className={`btn ${activeTab === 'past-orders' ? 'btn-primary' : ''}`} style={{ background: activeTab !== 'past-orders' ? 'var(--bg-dark)' : undefined, color: activeTab !== 'past-orders' ? 'var(--text-main)' : undefined, border: '1px solid var(--border-color)' }} onClick={() => setActiveTab('past-orders')}>
              Past Orders
            </button>
            <button className={`btn ${activeTab === 'listings' ? 'btn-primary' : ''}`} style={{ background: activeTab !== 'listings' ? 'var(--bg-dark)' : undefined, color: activeTab !== 'listings' ? 'var(--text-main)' : undefined, border: '1px solid var(--border-color)' }} onClick={() => setActiveTab('listings')}>
              Show Listings
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>

        {activeTab === 'dashboard' && (
          <div style={{ flex: '1 1 100%' }}>
            <h3>Live Orders (Unplaced/Processing)</h3>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
              {activeOrders.map(order => renderOrderCard(order, true))}
              {activeOrders.length === 0 && <p>No active orders right now.</p>}
            </div>
          </div>
        )}

        {activeTab === 'past-orders' && (
          <div style={{ flex: '1 1 100%' }}>
            <h3>Past Orders</h3>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
              {pastOrders.map(order => renderOrderCard(order, false))}
              {pastOrders.length === 0 && <p>No past orders found.</p>}
            </div>
          </div>
        )}

        {activeTab === 'listings' && (
          <div style={{ flex: '1 1 100%', display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 60%' }}>
              <h3>My Food Listings</h3>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                {myFoods.map(food => (
                  <div key={food._id} className="card flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center">
                        <h4>{food.name}</h4>
                        <span style={{ color: 'var(--accent)', fontWeight: 'bold' }}>₹{food.price}</span>
                      </div>
                      <p style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>{food.description}</p>
                    </div>
                    <button onClick={() => handleDeleteFood(food._id)} className="btn btn-danger" style={{ marginTop: '1rem', width: '100%', padding: '0.5rem', background: '#e3342f', color: '#fff', border: 'none', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                      <Trash2 size={16} /> Delete Item
                    </button>
                  </div>
                ))}
                {myFoods.length === 0 && <p>You haven't listed any items yet.</p>}
              </div>
            </div>

            <div style={{ flex: '1 1 35%' }}>
              <div className="card">
                <h3>Add New Menu Item</h3>
                {message && <div style={{ background: 'var(--success, #38c172)', color: 'white', padding: '0.5rem', borderRadius: '4px', marginBottom: '1rem' }}>{message}</div>}
                <form onSubmit={handleAddFood}>
                  <div className="form-group">
                    <label>Food Name</label>
                    <input type="text" value={newFood.name} onChange={e => setNewFood({ ...newFood, name: e.target.value })} className="form-input" required />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea value={newFood.description} onChange={e => setNewFood({ ...newFood, description: e.target.value })} className="form-input" rows="3" required />
                  </div>
                  <div className="form-group">
                    <label>Price (₹)</label>
                    <input type="number" min="0" step="0.01" value={newFood.price} onChange={e => setNewFood({ ...newFood, price: e.target.value })} className="form-input" required />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Publish Item</button>
                </form>
              </div>
            </div>
          </div>
        )}

      </div>
      <OrderDetailsLightbox order={selectedOrder} onClose={() => setSelectedOrder(null)} currentUser={user} />
    </div>
  );
};

export default RestaurantDashboard;
