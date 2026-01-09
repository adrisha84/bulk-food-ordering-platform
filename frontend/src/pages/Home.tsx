import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Home: React.FC = () => {
  const { user } = useAuth();

  return (
    <div>
      <div className="card" style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#3b82f6' }}>
          🍽️ Bulk Event Food Ordering
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#6b7280', marginBottom: '2rem' }}>
          Connect event planners with restaurants for bulk food orders
        </p>
        
        {!user && (
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link to="/register">
              <button className="btn btn-primary" style={{ fontSize: '1.1rem', padding: '0.75rem 2rem' }}>
                Get Started
              </button>
            </Link>
            <Link to="/login">
              <button className="btn btn-secondary" style={{ fontSize: '1.1rem', padding: '0.75rem 2rem' }}>
                Login
              </button>
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3 style={{ color: '#3b82f6', marginBottom: '1rem' }}>👥 For Event Planners</h3>
          <ul style={{ lineHeight: '1.8' }}>
            <li>Submit bulk food order requests</li>
            <li>Receive quotes from multiple restaurants</li>
            <li>Compare prices and services</li>
            <li>Manage your orders in one place</li>
          </ul>
          {!user && (
            <Link to="/register">
              <button className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Register as Customer
              </button>
            </Link>
          )}
        </div>

        <div className="card">
          <h3 style={{ color: '#10b981', marginBottom: '1rem' }}>🏪 For Restaurants</h3>
          <ul style={{ lineHeight: '1.8' }}>
            <li>View incoming bulk order requests</li>
            <li>Submit competitive quotes</li>
            <li>Grow your catering business</li>
            <li>Manage orders efficiently</li>
          </ul>
          {!user && (
            <Link to="/register">
              <button className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Register as Restaurant
              </button>
            </Link>
          )}
        </div>
      </div>

      {user && (
        <div className="card" style={{ textAlign: 'center', marginTop: '2rem' }}>
          <h3>Welcome back, {user.name}!</h3>
          <p style={{ marginBottom: '1rem' }}>
            {user.role === 'customer' 
              ? 'Ready to create a new bulk food order request?' 
              : 'Check your dashboard for new order requests.'}
          </p>
          <Link to={user.role === 'customer' ? '/customer' : '/restaurant'}>
            <button className="btn btn-primary">Go to Dashboard</button>
          </Link>
        </div>
      )}
    </div>
  );
};

export default Home;