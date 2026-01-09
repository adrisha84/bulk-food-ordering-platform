import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface Quote {
  quoteId: string;
  restaurantName: string;
  totalAmount: number;
  deliveryCharge: number;
  preparationTime: number;
  comments?: string;
  itemPrices: Array<{
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

const ViewQuotes: React.FC = () => {
  const { requestId } = useParams<{ requestId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'price' | 'time'>('price');

  useEffect(() => {
    const fetchQuotes = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`http://localhost:3001/quotes?requestId=${requestId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setQuotes(data);
        } else {
          console.error('Failed to fetch quotes');
          setQuotes([]);
        }
      } catch (error) {
        console.error('Error fetching quotes:', error);
        setQuotes([]);
      } finally {
        setLoading(false);
      }
    };

    if (requestId) {
      fetchQuotes();
    }
  }, [requestId]);

  const handleAcceptQuote = async (quoteId: string, restaurantName: string) => {
    if (window.confirm(`Accept quote from ${restaurantName}?`)) {
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`http://localhost:3001/quotes/${quoteId}/accept`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          alert(`Quote accepted! Order confirmed with ${restaurantName}.`);
          navigate('/customer');
        } else {
          throw new Error('Failed to accept quote');
        }
      } catch (error) {
        console.error('Error accepting quote:', error);
        alert('Failed to accept quote. Please try again.');
      }
    }
  };

  const sortedQuotes = [...quotes].sort((a, b) => {
    if (sortBy === 'price') {
      return a.totalAmount - b.totalAmount;
    } else {
      return a.preparationTime - b.preparationTime;
    }
  });

  if (!user || user.role !== 'customer') {
    return <div>Access denied. Customer login required.</div>;
  }

  if (loading) {
    return <div className="loading">Loading quotes...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1>Compare Quotes</h1>
          <p style={{ color: '#6b7280' }}>Request #{requestId} - {quotes.length} quotes received</p>
        </div>
        <button onClick={() => navigate('/customer')} className="btn btn-secondary">
          Back to Dashboard
        </button>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>📊 Quote Comparison</h3>
          <div>
            <label style={{ marginRight: '0.5rem' }}>Sort by:</label>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value as 'price' | 'time')}
              style={{ padding: '0.25rem 0.5rem' }}
            >
              <option value="price">Price (Low to High)</option>
              <option value="time">Preparation Time</option>
            </select>
          </div>
        </div>

        {quotes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
            <p>No quotes received yet. Restaurants will be notified of your request.</p>
          </div>
        ) : (
          <div className="grid">
            {sortedQuotes.map((quote, index) => (
              <div 
                key={quote.quoteId} 
                className="card" 
                style={{ 
                  border: index === 0 && sortBy === 'price' ? '2px solid #10b981' : '1px solid #e2e8f0',
                  position: 'relative'
                }}
              >
                {index === 0 && sortBy === 'price' && (
                  <div style={{
                    position: 'absolute',
                    top: '-10px',
                    left: '1rem',
                    backgroundColor: '#10b981',
                    color: 'white',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '1rem',
                    fontSize: '0.875rem',
                    fontWeight: '500'
                  }}>
                    Best Price
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <h4 style={{ color: '#3b82f6', marginBottom: '0.5rem' }}>
                      {quote.restaurantName}
                    </h4>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1f2937' }}>
                      ${quote.totalAmount.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>Prep Time</div>
                    <div style={{ fontWeight: '500' }}>{quote.preparationTime} min</div>
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <h5 style={{ marginBottom: '0.5rem' }}>Item Breakdown:</h5>
                  {quote.itemPrices.map((item, itemIndex) => (
                    <div key={itemIndex} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      padding: '0.25rem 0',
                      borderBottom: itemIndex < quote.itemPrices.length - 1 ? '1px solid #f3f4f6' : 'none'
                    }}>
                      <span>{item.itemName} (x{item.quantity})</span>
                      <span>${item.totalPrice.toFixed(2)}</span>
                    </div>
                  ))}
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    padding: '0.25rem 0',
                    fontWeight: '500'
                  }}>
                    <span>Delivery Charge</span>
                    <span>${quote.deliveryCharge.toFixed(2)}</span>
                  </div>
                </div>

                {quote.comments && (
                  <div style={{ 
                    backgroundColor: '#f8fafc', 
                    padding: '0.75rem', 
                    borderRadius: '0.375rem', 
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                  }}>
                    <strong>Restaurant Notes:</strong> {quote.comments}
                  </div>
                )}

                <button
                  onClick={() => handleAcceptQuote(quote.quoteId, quote.restaurantName)}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  Accept This Quote
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3>💡 Tips for Choosing</h3>
        <ul style={{ lineHeight: '1.8', color: '#6b7280' }}>
          <li><strong>Price:</strong> Compare total costs including delivery charges</li>
          <li><strong>Preparation Time:</strong> Ensure the restaurant can meet your event timeline</li>
          <li><strong>Restaurant Notes:</strong> Look for special accommodations or quality indicators</li>
          <li><strong>Reviews:</strong> Consider the restaurant's rating and reputation</li>
        </ul>
      </div>
    </div>
  );
};

export default ViewQuotes;