import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { ShoppingBag, CheckCircle, Clock, MapPin, CheckSquare, Settings, Minus, Plus, Search, X } from 'lucide-react';
import OrderDetailsLightbox from '../components/OrderDetailsLightbox';

const UserDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    fetchFoods();
    fetchOrders();
    // In a real app, we'd use WebSockets for real-time order updates. 
    // Here we'll just poll every 10 seconds for demo tracking status.
    const poll = setInterval(fetchOrders, 10000);
    return () => clearInterval(poll);
  }, []);

  const fetchFoods = async () => {
    try {
      const { data } = await axios.get(`/api/food${user?.area ? `?area=${user.area}` : ''}`);
      setFoods(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchOrders = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get('/api/orders/myorders', config);
      setOrders(data);
    } catch (error) {
      console.error(error);
    }
  };

  const addToCart = (food) => {
    const existing = cart.find(item => item.foodItem === food._id);
    if (existing) {
      setCart(cart.map(item => item.foodItem === food._id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { foodItem: food._id, name: food.name, price: food.price, quantity: 1, restaurant: food.restaurant._id }]);
    }
  };

  const decreaseQuantity = (foodId) => {
    const existing = cart.find(item => item.foodItem === foodId);
    if (!existing) return;
    
    if (existing.quantity === 1) {
      setCart(cart.filter(item => item.foodItem !== foodId));
    } else {
      setCart(cart.map(item => item.foodItem === foodId ? { ...item, quantity: item.quantity - 1 } : item));
    }
  };
  
  const increaseQuantity = (foodId) => {
    setCart(cart.map(item => item.foodItem === foodId ? { ...item, quantity: item.quantity + 1 } : item));
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const proceedToCheckout = () => {
    if (cart.length === 0) return;
    navigate('/checkout', { state: { cart, cartTotal } });
  };

  const cancelOrder = async (orderId) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.patch(`/api/orders/${orderId}/cancel`, {}, config);
      fetchOrders();
      alert("Order cancelled successfully.");
    } catch (error) {
      alert("Error cancelling order: " + (error.response?.data?.message || error.message));
      console.error(error);
    }
  };

  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'Placed': return 'badge-placed';
      case 'Preparing': return 'badge-preparing';
      case 'Ready for Pickup': return 'badge-ready';
      case 'Out for Delivery': return 'badge-out';
      case 'Completed': return 'badge-completed';
      case 'Cancelled': return 'badge-cancelled';
      default: return '';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'Placed': return <CheckSquare size={16} />;
      case 'Preparing': return <Settings size={16} />;
      case 'Ready for Pickup': return <ShoppingBag size={16} />;
      case 'Out for Delivery': return <MapPin size={16} />;
      case 'Completed': return <CheckCircle size={16} />;
      case 'Cancelled': return <X size={16} />;
      default: return <Clock size={16} />;
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center" style={{marginBottom: '2rem'}}>
        <h2>Want something tasty, {user.name}?</h2>
      </div>

      <div style={{display: 'flex', gap: '2rem', flexWrap: 'wrap'}}>
        {/* Left Col: Menu */}
        <div style={{flex: '1 1 60%'}}>
          <div className="flex justify-between items-center" style={{marginBottom: '1rem'}}>
            <h3 style={{margin: 0}}>Menu</h3>
            <div style={{position: 'relative', width: '300px', maxWidth: '100%'}}>
              <Search size={18} style={{position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)'}} />
              <input 
                type="text" 
                placeholder="Search food by name or description..." 
                className="form-input" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{width: '100%', paddingLeft: '2.5rem', marginBottom: 0}}
              />
            </div>
          </div>
          
          <div className="grid" style={{gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))'}}>
            {foods.filter(food => food.name.toLowerCase().includes(searchQuery.toLowerCase()) || food.description.toLowerCase().includes(searchQuery.toLowerCase())).map(food => (
              <div key={food._id} className="card flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center">
                    <h4>{food.name}</h4>
                    <span style={{color: 'var(--accent)', fontWeight: 'bold'}}>₹{food.price}</span>
                  </div>
                  <p style={{fontSize: '0.875rem', marginBottom: '1rem'}}>{food.description}</p>
                  <p style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>By {food.restaurant?.name} • {food.restaurant?.area}</p>
                </div>
                <button onClick={() => addToCart(food)} className="btn btn-primary" style={{marginTop: '1rem', width: '100%', padding: '0.5rem'}}>
                  Add to Cart
                </button>
              </div>
            ))}
            {foods.length === 0 && <p>No food items available yet in your area.</p>}
            {foods.length > 0 && foods.filter(food => food.name.toLowerCase().includes(searchQuery.toLowerCase()) || food.description.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
              <p>No matches found for "{searchQuery}".</p>
            )}
          </div>
        </div>

        {/* Right Col: Cart & Active Orders */}
        <div style={{flex: '1 1 35%'}}>
          <div className="card" style={{marginBottom: '2rem'}}>
            <h3>Your Cart</h3>
            {cart.length === 0 ? <p>Cart is empty</p> : (
              <div>
                {cart.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center" style={{padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                      <button onClick={() => decreaseQuantity(item.foodItem)} style={{background: 'var(--bg-dark)', color: 'var(--text-main)', border: 'none', padding: '0.2rem', borderRadius: '4px', cursor: 'pointer'}}><Minus size={14} /></button>
                      <span style={{width: '20px', textAlign: 'center'}}>{item.quantity}</span>
                      <button onClick={() => increaseQuantity(item.foodItem)} style={{background: 'var(--bg-dark)', color: 'var(--text-main)', border: 'none', padding: '0.2rem', borderRadius: '4px', cursor: 'pointer'}}><Plus size={14} /></button>
                      <span style={{marginLeft: '0.5rem'}}>{item.name}</span>
                    </div>
                    <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center" style={{marginTop: '1rem', fontWeight: 'bold', fontSize: '1.2rem'}}>
                  <span>Total:</span>
                  <span>₹{cartTotal}</span>
                </div>
                <button onClick={proceedToCheckout} className="btn btn-success flex items-center justify-center" style={{width: '100%', marginTop: '1rem', gap: '0.5rem'}}>
                  <CheckCircle size={20} /> Proceed to Checkout
                </button>
              </div>
            )}
          </div>

          <h3>Recent Orders</h3>
          <div className="flex-col gap-4">
            {orders.map(order => (
              <div key={order._id} className="bill-panel" style={{marginTop: '0', cursor: 'pointer', transition: 'transform 0.2s'}} onClick={() => setSelectedOrder(order)} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                <div className="flex justify-between items-center" style={{marginBottom: '1rem'}}>
                  <span style={{fontSize: '0.875rem', color: 'var(--text-muted)'}}>Order ID: {order._id.substring(order._id.length - 6)}</span>
                  <span className={`badge ${getStatusBadgeClass(order.status)} flex items-center gap-2`}>
                    {getStatusIcon(order.status)} {order.status}
                  </span>
                </div>
                
                <div style={{marginBottom: '1rem'}}>
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>{item.quantity}x Item</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                
                <div className="flex justify-between items-center" style={{borderTop: '1px solid var(--border-color)', paddingTop: '1rem'}}>
                  <span style={{fontWeight: 'bold'}}>Total: ₹{order.totalPrice}</span>
                  {/* Critical Feature: OTP specifically for Delivery Verification displayed only here */}
                  <div style={{background: 'rgba(139, 92, 246, 0.2)', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--primary)'}}>
                    <span style={{fontSize: '0.75rem', display: 'block', color: 'var(--primary)'}}>DELIVERY OTP</span>
                    <span style={{fontWeight: 'bold', fontSize: '1.2rem', letterSpacing: '2px'}}>{order.otp}</span>
                  </div>
                </div>
                {['Placed', 'Preparing', 'Ready for Pickup'].includes(order.status) && (
                  <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                    <button 
                      onClick={(e) => { e.stopPropagation(); cancelOrder(order._id); }} 
                      className="btn btn-danger" 
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                      Cancel Order
                    </button>
                  </div>
                )}
              </div>
            ))}
            {orders.length === 0 && <p>You haven't ordered anything yet.</p>}
          </div>
        </div>
      </div>
      <OrderDetailsLightbox order={selectedOrder} onClose={() => setSelectedOrder(null)} currentUser={user} />
    </div>
  );
};

export default UserDashboard;
