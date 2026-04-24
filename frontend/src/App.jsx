import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/UserDashboard';
import RestaurantDashboard from './pages/RestaurantDashboard';
import DeliveryDashboard from './pages/DeliveryDashboard';
import Profile from './pages/Profile';
import Checkout from './pages/Checkout';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useContext(AuthContext);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their respective dashboard if they don't have access
    if (user.role === 'User') return <Navigate to="/user-dashboard" replace />;
    if (user.role === 'RestaurantOwner') return <Navigate to="/restaurant-dashboard" replace />;
    if (user.role === 'DeliveryPerson') return <Navigate to="/delivery-dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  const { user } = useContext(AuthContext);

  return (
    <Router>
      <div className="app-container">
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={
              user ? (
                user.role === 'User' ? <Navigate to="/user-dashboard" /> :
                  user.role === 'RestaurantOwner' ? <Navigate to="/restaurant-dashboard" /> :
                    <Navigate to="/delivery-dashboard" />
              ) : <Navigate to="/login" />
            } />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/user-dashboard" element={<ProtectedRoute allowedRoles={['User']}><UserDashboard /></ProtectedRoute>} />
            <Route path="/checkout" element={<ProtectedRoute allowedRoles={['User']}><Checkout /></ProtectedRoute>} />
            <Route path="/restaurant-dashboard" element={<ProtectedRoute allowedRoles={['RestaurantOwner']}><RestaurantDashboard /></ProtectedRoute>} />
            <Route path="/delivery-dashboard" element={<ProtectedRoute allowedRoles={['DeliveryPerson']}><DeliveryDashboard /></ProtectedRoute>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
