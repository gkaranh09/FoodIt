import React, { useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const Profile = () => {
  const { user, updateUserData } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    gender: user?.gender || 'Rather not say',
    address: user?.address || 'India',
    area: user?.area || 'Mumbai',
  });
  
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        gender: user.gender || 'Rather not say',
        address: user.address || 'India',
        area: user.area || 'Mumbai',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.put('/api/auth/profile', formData, config);
      updateUserData(data);
      setMessage('Profile updated successfully!');
      setIsEditing(false);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Error updating profile');
    }
  };

  return (
    <div className="card" style={{ maxWidth: '600px', margin: '2rem auto' }}>
      <h2 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>Your Profile</h2>
      
      {message && <div style={{ background: message.includes('Error') ? 'var(--danger)' : 'var(--success, #38c172)', color: 'white', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}>{message}</div>}

      <div className="form-group">
        <label>Name</label>
        <input type="text" className="form-input" disabled value={formData.name} style={{ opacity: 0.7 }} />
      </div>

      <div className="form-group">
        <label>Email</label>
        <input type="email" className="form-input" disabled value={formData.email} style={{ opacity: 0.7 }} />
      </div>

      <div className="form-group">
        <label>Gender (Optional)</label>
        {isEditing ? (
          <select 
            name="gender" 
            value={formData.gender} 
            onChange={handleChange} 
            className="form-input"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
            <option value="Rather not say">Rather not say</option>
          </select>
        ) : (
          <div className="form-input" style={{ opacity: 0.8, cursor: 'not-allowed' }}>{formData.gender}</div>
        )}
      </div>

      <div className="form-group">
        <label>Address</label>
        <input 
          type="text" 
          name="address" 
          className="form-input" 
          value={formData.address} 
          onChange={handleChange} 
          disabled={!isEditing} 
          style={{ opacity: isEditing ? 1 : 0.8 }} 
        />
      </div>

      <div className="form-group">
        <label>Area</label>
        <input 
          type="text" 
          name="area" 
          className="form-input" 
          value={formData.area} 
          onChange={handleChange} 
          disabled={!isEditing} 
          style={{ opacity: isEditing ? 1 : 0.8 }} 
        />
      </div>

      <div className="flex justify-between" style={{ marginTop: '2rem' }}>
        {isEditing ? (
          <>
            <button onClick={() => { setIsEditing(false); setFormData({ ...user, gender: user.gender || 'Rather not say', address: user.address || 'India', area: user.area || 'Mumbai' }); }} className="btn" style={{ background: 'var(--bg-dark)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}>Cancel</button>
            <button onClick={handleSave} className="btn btn-primary">Save Changes</button>
          </>
        ) : (
          <button onClick={() => setIsEditing(true)} className="btn btn-primary" style={{ width: '100%' }}>Edit Profile</button>
        )}
      </div>
    </div>
  );
};

export default Profile;
