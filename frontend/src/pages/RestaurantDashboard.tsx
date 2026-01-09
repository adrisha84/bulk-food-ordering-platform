import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface Request {
  requestId: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  mealType: string;
  serviceType: string;
  menuItems: any[];
  deliveryAddress?: string;
}

const RestaurantDashboard: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<Request[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [quoteData, setQuoteData] = useState<any>({});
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

  const handleSubmitQuote = async (requestId: string) => {
    try {
      const token = localStorage.getItem('authToken');
      
      // Calculate item prices from quote data
      const itemPrices = selectedRequest!.menuItems.map((item, index) => ({
        itemId: `item-${index}`, // You might want to use real item IDs
        itemName: item.itemName,
        quantity: item.quantity,
        traySize: item.traySize,
        unitPrice: quoteData[`item_${index}`] || 0,
        totalPrice: (quoteData[`item_${index}`] || 0) * item.quantity
      }));

      const quotePayload = {
        requestId,
        itemPrices,
        deliveryCharge: quoteData.deliveryCharge || 0,
        preparationTime: quoteData.preparationTime || 60,
        comments: quoteData.comments || ''
      };

      const response = await fetch('http://localhost:3001/quotes', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(quotePayload)
      });

      if (response.ok) {
        alert('Quote submitted successfully!');
        setSelectedRequest(null);
        setQuoteData({});
        // Refresh requests to update quote counts
        window.location.reload();
      } else {
        throw new Error('Failed to submit quote');
      }
    } catch (error) {
      console.error('Error submitting quote:', error);
      alert('Failed to submit quote. Please try again.');
    }
  };

  if (!user || user.role !== 'restaurant') {
    return <div>Access denied. Restaurant login required.</div>;
  }

  if (loading) {
    return <div className="loading">Loading requests...</div>;
  }

  return (
    <div>
      <h1>Restaurant Dashboard</h1>
      <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
        Welcome, {user.name}! Here are the latest bulk food order requests.
      </p>

      <div className="grid">
        <div className="card">
          <h3>📊 Quick Stats</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3b82f6' }}>
                {requests.length}
              </div>
              <div>Available Requests</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981' }}>
                5
              </div>
              <div>Quotes Submitted</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f59e0b' }}>
                2
              </div>
              <div>Orders Won</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>🍽️ Available Requests</h3>
        {requests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
            <p>No new requests available at the moment.</p>
          </div>
        ) : (
          <div className="grid">
            {requests.map((request) => (
              <div key={request.requestId} className="card" style={{ border: '1px solid #e2e8f0' }}>
                <div style={{ marginBottom: '1rem' }}>
                  <h4>Request from {request.customerName}</h4>
                  <p style={{ color: '#6b7280' }}>
                    {new Date(request.eventDate).toLocaleDateString()} at {request.eventTime}
                  </p>
                  <p style={{ color: '#6b7280' }}>
                    {request.mealType} • {request.serviceType}
                    {request.deliveryAddress && ` • ${request.deliveryAddress}`}
                  </p>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <strong>Requested Items:</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                    {request.menuItems.map((item, index) => (
                      <li key={index}>
                        {item.itemName} - {item.traySize} tray (Qty: {item.quantity})
                      </li>
                    ))}
                  </ul>
                </div>

                <button 
                  className="btn btn-primary"
                  onClick={() => setSelectedRequest(request)}
                >
                  Submit Quote
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quote Modal */}
      {selectedRequest && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '500px', maxHeight: '80vh', overflow: 'auto' }}>
            <h3>Submit Quote for {selectedRequest.customerName}</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <strong>Event:</strong> {new Date(selectedRequest.eventDate).toLocaleDateString()} at {selectedRequest.eventTime}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <strong>Items to Quote:</strong>
              {selectedRequest.menuItems.map((item, index) => (
                <div key={index} style={{ marginTop: '0.5rem', padding: '0.5rem', backgroundColor: '#f8fafc', borderRadius: '0.375rem' }}>
                  <div style={{ fontWeight: '500' }}>
                    {item.itemName} - {item.traySize} tray (Qty: {item.quantity})
                  </div>
                  <div className="form-group" style={{ marginTop: '0.5rem', marginBottom: '0' }}>
                    <label>Price per tray ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      onChange={(e) => setQuoteData({
                        ...quoteData,
                        [`item_${index}`]: parseFloat(e.target.value) || 0
                      })}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="form-group">
              <label>Delivery Charge ($)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                onChange={(e) => setQuoteData({
                  ...quoteData,
                  deliveryCharge: parseFloat(e.target.value) || 0
                })}
              />
            </div>

            <div className="form-group">
              <label>Preparation Time (minutes)</label>
              <input
                type="number"
                placeholder="60"
                onChange={(e) => setQuoteData({
                  ...quoteData,
                  preparationTime: parseInt(e.target.value) || 60
                })}
              />
            </div>

            <div className="form-group">
              <label>Comments (optional)</label>
              <textarea
                rows={3}
                placeholder="Any special notes or instructions..."
                onChange={(e) => setQuoteData({
                  ...quoteData,
                  comments: e.target.value
                })}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button 
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedRequest(null);
                  setQuoteData({});
                }}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={() => handleSubmitQuote(selectedRequest.requestId)}
              >
                Submit Quote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantDashboard;