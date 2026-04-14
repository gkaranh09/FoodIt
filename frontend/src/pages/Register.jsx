import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('User');
  const [error, setError] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await register(name, email, password, role);
    if (res.success) {
      navigate('/');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="auth-container card">
      <h2 style={{textAlign: 'center', marginBottom: '2rem'}}>Create an Account</h2>
      {error && <div style={{background: 'var(--danger)', color: 'white', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem'}}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Full Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} className="form-input" required />
        </div>
        <div className="form-group">
          <label>Email Address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="form-input" required />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="form-input" required />
        </div>
        <div className="form-group">
          <label>I want to join as a:</label>
          <select value={role} onChange={e => setRole(e.target.value)} className="form-input">
            <option value="User">Customer (Order Food)</option>
            <option value="RestaurantOwner">Restaurant Owner</option>
            <option value="DeliveryPerson">Delivery Partner</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary" style={{width: '100%', marginTop: '1rem'}}>Sign Up</button>
      </form>
      <p style={{marginTop: '1.5rem', textAlign: 'center'}}>
        Already joined? <Link to="/login" style={{color: 'var(--primary)'}}>Sign in</Link>
      </p>
    </div>
  );
};

export default Register;
