import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LogOut, UserCircle } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">FoodIt <span style={{fontSize: '1rem', color: 'var(--text-muted)'}}>| {user?.role || 'Welcome'}</span></Link>
      <div className="nav-links">
        {user ? (
          <>
            <button onClick={() => navigate('/profile')} className="flex items-center gap-2" style={{marginRight: '1rem', color: 'var(--text-main)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem'}}>
              <UserCircle size={20} />
              <span style={{fontWeight: 'bold'}}>{user.name}</span>
            </button>
            <button onClick={handleLogout} className="flex items-center gap-2" style={{color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem'}}>
              <LogOut size={18} /> Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn btn-primary" style={{padding: '0.5rem 1rem'}}>Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
