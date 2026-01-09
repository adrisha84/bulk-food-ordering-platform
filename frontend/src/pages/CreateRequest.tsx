import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import apiService from '../services/api';

const CreateRequest: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    eventDate: '',
    eventTime: '',
    mealType: 'lunch',
    serviceType: 'delivery',
    deliveryAddress: '',
    notes: '',
  });
  const [menuItems, setMenuItems] = useState([
    { itemId: '', itemName: '', quantity: 1, traySize: 'medium' }
  ]);
  const [availableItems, setAvailableItems] = useState<any[]>([]);

  useEffect(() => {
    // Load menu items from API
    const loadMenuItems = async () => {
      try {
        const items = await apiService.getMenuItems();
        setAvailableItems(items);
      } catch (error) {
        console.error('Failed to load menu items:', error);
      }
    };
    loadMenuItems();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const requestData = {
        customerName: user!.name,
        eventDate: formData.eventDate,
        eventTime: formData.eventTime,
        mealType: formData.mealType,
        serviceType: formData.serviceType,
        deliveryAddress: formData.deliveryAddress,
        menuItems: menuItems.filter(item => item.itemId && item.itemName),
        notes: formData.notes,
      };

      await apiService.createRequest(requestData);
      alert('Request created successfully! Restaurants will be notified.');
      navigate('/customer');
    } catch (error) {
      alert('Failed to create request. Please try again.');
      console.error('Request creation failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const addMenuItem = () => {
    setMenuItems([...menuItems, { itemId: '', itemName: '', quantity: 1, traySize: 'medium' }]);
  };

  const removeMenuItem = (index: number) => {
    setMenuItems(menuItems.filter((_, i) => i !== index));
  };

  const updateMenuItem = (index: number, field: string, value: any) => {
    const updated = [...menuItems];
    updated[index] = { ...updated[index], [field]: value };
    setMenuItems(updated);
  };

  if (!user || user.role !== 'customer') {
    return <div>Access denied. Customer login required.</div>;
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1>Create Bulk Food Order Request</h1>
      <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
        Fill out the details below and we'll send your request to all registered restaurants.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <h3>📅 Event Details</h3>
          
          <div className="grid grid-2">
            <div className="form-group">
              <label htmlFor="eventDate">Event Date</label>
              <input
                type="date"
                id="eventDate"
                value={formData.eventDate}
                onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                required
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group">
              <label htmlFor="eventTime">Event Time</label>
              <input
                type="time"
                id="eventTime"
                value={formData.eventTime}
                onChange={(e) => setFormData({ ...formData, eventTime: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label htmlFor="mealType">Meal Type</label>
              <select
                id="mealType"
                value={formData.mealType}
                onChange={(e) => setFormData({ ...formData, mealType: e.target.value })}
                required
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={formData.serviceType}
                onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                required
              >
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
              </select>
            </div>
          </div>

          {formData.serviceType === 'delivery' && (
            <div className="form-group">
              <label htmlFor="deliveryAddress">Delivery Address</label>
              <input
                type="text"
                id="deliveryAddress"
                value={formData.deliveryAddress}
                onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                required
                placeholder="Enter full delivery address"
              />
            </div>
          )}
        </div>

        <div className="card">
          <h3>🍽️ Menu Items</h3>
          
          {menuItems.map((item, index) => (
            <div key={index} style={{ 
              padding: '1rem', 
              backgroundColor: '#f8fafc', 
              borderRadius: '0.375rem', 
              marginBottom: '1rem' 
            }}>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>Item</label>
                  <select
                    value={item.itemName}
                    onChange={(e) => {
                      const selectedItem = availableItems.find(i => i.name === e.target.value);
                      updateMenuItem(index, 'itemName', e.target.value);
                      updateMenuItem(index, 'itemId', selectedItem?.itemId || '');
                    }}
                    required
                  >
                    <option value="">Select an item</option>
                    {availableItems.map((menuItem) => (
                      <option key={menuItem.itemId} value={menuItem.name}>{menuItem.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tray Size</label>
                  <select
                    value={item.traySize}
                    onChange={(e) => updateMenuItem(index, 'traySize', e.target.value)}
                    required
                  >
                    <option value="small">Small (10 servings)</option>
                    <option value="medium">Medium (20 servings)</option>
                    <option value="large">Large (30 servings)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="form-group" style={{ width: '150px', marginBottom: 0 }}>
                  <label>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateMenuItem(index, 'quantity', parseInt(e.target.value))}
                    required
                  />
                </div>

                {menuItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMenuItem(index)}
                    className="btn btn-secondary"
                    style={{ marginTop: '1.5rem' }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addMenuItem}
            className="btn btn-secondary"
          >
            + Add Another Item
          </button>
        </div>

        <div className="card">
          <h3>📝 Additional Notes</h3>
          <div className="form-group">
            <label htmlFor="notes">Special Instructions (Optional)</label>
            <textarea
              id="notes"
              rows={4}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Any dietary restrictions, special requests, or additional information..."
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => navigate('/customer')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Creating Request...' : 'Create Request'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateRequest;