import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface Request {
  requestId: string;
  eventDate: string;
  eventTime: string;
  mealType: string;
  serviceType: string;
  status: string;
  quoteCount: number;
  menuItems: any[];
}

const CustomerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('http://localhost:3001/requests', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setRequests(data);
        } else {
          console.error('Failed to fetch requests');
          setRequests([]);
        }
      } catch (error) {
        console.error('Error fetching requests:', error);
        setRequests([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  if (!user || user.role !== 'customer') {
    return <div>Access denied. Customer login required.</div>;
  }

  if (loading) {
    return <div className="loading">Loading your requests...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>Customer Dashboard</h1>
        <Link to="/create-request">
          <button className="btn btn-primary">Create New Request</button>
        </Link>
      </div>

      <div className="grid">
        <div className="card">
          <h3>📊 Quick Stats</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3b82f6' }}>
                {requests.length}
              </div>
              <div>Total Requests</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981' }}>
                {requests.filter(r => r.status === 'quoted').length}
              </div>
              <div>With Quotes</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f59e0b' }}>
                {requests.filter(r => r.status === 'pending').length}
              </div>
              <div>Pending</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>📋 Your Requests</h3>
        {requests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
            <p>No requests yet. Create your first bulk food order request!</p>
            <Link to="/create-request">
              <button className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Create Request
              </button>
            </Link>
          </div>
        ) : (
          <div className="grid">
            {requests.map((request) => (
              <div key={request.requestId} className="card" style={{ border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <h4>Event: {new Date(request.eventDate).toLocaleDateString()} at {request.eventTime}</h4>
                    <p style={{ color: '#6b7280', marginBottom: '0.5rem' }}>
                      {request.mealType} • {request.serviceType}
                    </p>
                  </div>
                  <span 
                    style={{ 
                      padding: '0.25rem 0.75rem', 
                      borderRadius: '1rem', 
                      fontSize: '0.875rem',
                      backgroundColor: request.status === 'quoted' ? '#dcfce7' : '#fef3c7',
                      color: request.status === 'quoted' ? '#166534' : '#92400e'
                    }}
                  >
                    {request.status}
                  </span>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <strong>Menu Items:</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                    {request.menuItems.map((item, index) => (
                      <li key={index}>{item.itemName} (Qty: {item.quantity})</li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{request.quoteCount} quotes received</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {request.quoteCount > 0 && (
                      <Link to={`/quotes/${request.requestId}`}>
                        <button className="btn btn-primary">View Quotes</button>
                      </Link>
                    )}
                    <button className="btn btn-secondary">Edit</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;