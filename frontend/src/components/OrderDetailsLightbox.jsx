import React from 'react';
import { X } from 'lucide-react';
import TrackingMap from './TrackingMap';

const OrderDetailsLightbox = ({ order, onClose, currentUser }) => {
  if (!order) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
      display: 'flex', justifyContent: 'center', alignItems: 'center'
    }}>
      <style>{`
        .hide-scroll-modal::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="hide-scroll-modal" style={{
        background: 'var(--bg-card, #fff)', color: 'var(--text-main, #f8fafc)',
        padding: '2rem', borderRadius: '12px', width: '90%', maxWidth: '500px',
        maxHeight: '90vh', overflowY: 'auto', overflowX: 'hidden', position: 'relative',
        scrollbarWidth: 'none', msOverflowStyle: 'none'
      }}>
        <button onClick={onClose} style={{
          position: 'absolute', top: '1rem', right: '1rem',
          background: 'none', border: 'none', cursor: 'pointer', color: 'inherit'
        }}>
          <X size={24} />
        </button>

        <h3 style={{ marginTop: 0, borderBottom: '1px solid var(--border-color, #ccc)', paddingBottom: '0.5rem' }}>Order Details</h3>
        
        <p><strong>Order ID:</strong> {order._id}</p>
        <p><strong>Status:</strong> <span className={`badge badge-${order.status?.split(' ')[0].toLowerCase()}`}>{order.status}</span></p>
        <p><strong>Ordered By:</strong> {order.user?.name || currentUser?.name || 'Unknown User'}</p>
        {currentUser?.role !== 'RestaurantOwner' && (
          <p><strong>Restaurant:</strong> {order.restaurant?.name || 'Unknown Restaurant'}</p>
        )}
        <p><strong>Time:</strong> {new Date(order.createdAt).toLocaleString()}</p>
        
        <h4 style={{ marginTop: '1.5rem', marginBottom: '0.5rem' }}>Items</h4>
        <div style={{ background: 'var(--bg-dark, #f5f5f5)', padding: '1rem', borderRadius: '8px' }}>
          {order.items?.map((item, idx) => (
             <div key={idx} className="flex justify-between" style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
               <span>{item.quantity}x {item.name || 'Food Item'}</span>
               <span style={{ fontWeight: 'bold' }}>₹{(item.price * item.quantity).toFixed(2)}</span>
             </div>
          ))}
          <div className="flex justify-between" style={{ borderTop: '1px solid var(--border-color, #ccc)', paddingTop: '0.5rem', marginTop: '0.5rem', fontWeight: 'bold' }}>
             <span>Total Bill:</span>
             <span>₹{order.totalPrice?.toFixed(2)}</span>
          </div>
        </div>

        {order.status === 'Out for Delivery' && currentUser?.role === 'User' && (
          <TrackingMap 
            orderId={order._id} 
            initialCustomerLocation={
              order.deliveryLocation?.coordinates?.length === 2 
                ? [order.deliveryLocation.coordinates[1], order.deliveryLocation.coordinates[0]]
                : [19.0760, 72.8777]
            }
            token={currentUser.token} 
          />
        )}
      </div>
    </div>
  );
};

export default OrderDetailsLightbox;
