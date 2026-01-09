import { Request } from '../Request';
import { RequestStatus, MealType, ServiceType } from '../types';
import type { Request as IRequest } from '../types';

describe('Request Model', () => {
  const mockRequestData: IRequest = {
    requestId: '550e8400-e29b-41d4-a716-446655440000',
    customerId: '550e8400-e29b-41d4-a716-446655440001',
    customerName: 'John Doe',
    eventDate: '2024-12-25',
    eventTime: '12:00',
    mealType: 'lunch' as MealType,
    serviceType: 'delivery' as ServiceType,
    deliveryAddress: '123 Main St, City, State 12345',
    menuItems: [
      {
        itemId: '550e8400-e29b-41d4-a716-446655440002',
        itemName: 'Caesar Salad',
        quantity: 2,
        traySize: 'large',
        notes: 'Extra dressing'
      }
    ],
    notes: 'Vegetarian options needed',
    status: 'pending' as RequestStatus,
    quoteCount: 0,
    createdAt: '2024-12-01T10:00:00Z',
    updatedAt: '2024-12-01T10:00:00Z'
  };

  describe('serialization', () => {
    it('should serialize and deserialize correctly', () => {
      const request = new Request(mockRequestData);
      const serialized = request.toJSON();
      const deserialized = Request.fromJSON(serialized);

      expect(deserialized.requestId).toBe(mockRequestData.requestId);
      expect(deserialized.customerId).toBe(mockRequestData.customerId);
      expect(deserialized.customerName).toBe(mockRequestData.customerName);
      expect(deserialized.eventDate).toBe(mockRequestData.eventDate);
      expect(deserialized.eventTime).toBe(mockRequestData.eventTime);
      expect(deserialized.mealType).toBe(mockRequestData.mealType);
      expect(deserialized.serviceType).toBe(mockRequestData.serviceType);
      expect(deserialized.deliveryAddress).toBe(mockRequestData.deliveryAddress);
      expect(deserialized.menuItems).toEqual(mockRequestData.menuItems);
      expect(deserialized.notes).toBe(mockRequestData.notes);
      expect(deserialized.status).toBe(mockRequestData.status);
    });

    it('should handle optional fields correctly', () => {
      const minimalData: IRequest = {
        requestId: '550e8400-e29b-41d4-a716-446655440003',
        customerId: '550e8400-e29b-41d4-a716-446655440004',
        customerName: 'Jane Doe',
        eventDate: '2024-12-25',
        eventTime: '18:00',
        mealType: 'dinner' as MealType,
        serviceType: 'pickup' as ServiceType,
        menuItems: [
          {
            itemId: '550e8400-e29b-41d4-a716-446655440005',
            itemName: 'Grilled Chicken',
            quantity: 1
          }
        ],
        status: 'pending' as RequestStatus,
        quoteCount: 0,
        createdAt: '2024-12-01T10:00:00Z',
        updatedAt: '2024-12-01T10:00:00Z'
      };

      const request = new Request(minimalData);
      const serialized = request.toJSON();
      const deserialized = Request.fromJSON(serialized);

      expect(deserialized.requestId).toBe(minimalData.requestId);
      expect(deserialized.deliveryAddress).toBeUndefined();
      expect(deserialized.notes).toBeUndefined();
    });
  });

  describe('validation', () => {
    it('should create a valid request with required fields', () => {
      const request = new Request(mockRequestData);
      expect(request.requestId).toBe(mockRequestData.requestId);
      expect(request.menuItems.length).toBe(mockRequestData.menuItems.length);
    });

    it('should handle menu items validation', () => {
      const validRequest = new Request(mockRequestData);
      expect(validRequest.menuItems).toEqual(mockRequestData.menuItems);
      expect(validRequest.menuItems[0].itemName).toBe('Caesar Salad');
    });
  });
});