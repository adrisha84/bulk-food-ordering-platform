import { Quote } from '../Quote';
import { QuoteStatus } from '../types';
import type { Quote as IQuote } from '../types';

describe('Quote Model', () => {
  const mockQuoteData: IQuote = {
    quoteId: '550e8400-e29b-41d4-a716-446655440010',
    requestId: '550e8400-e29b-41d4-a716-446655440011',
    restaurantId: '550e8400-e29b-41d4-a716-446655440012',
    restaurantName: 'Great Restaurant',
    itemPrices: [
      {
        itemId: '550e8400-e29b-41d4-a716-446655440013',
        itemName: 'Caesar Salad',
        quantity: 2,
        traySize: 'large',
        unitPrice: 12.50,
        totalPrice: 25.00
      },
      {
        itemId: '550e8400-e29b-41d4-a716-446655440014',
        itemName: 'Grilled Chicken',
        quantity: 3,
        traySize: 'medium',
        unitPrice: 25.00,
        totalPrice: 75.00
      }
    ],
    subtotal: 100.00,
    deliveryCharge: 15.00,
    totalAmount: 115.00,
    preparationTime: 120,
    comments: 'All items can be prepared vegetarian upon request',
    status: 'pending' as QuoteStatus,
    createdAt: '2024-12-01T10:00:00Z',
    updatedAt: '2024-12-01T10:00:00Z'
  };

  describe('serialization', () => {
    it('should serialize and deserialize correctly', () => {
      const quote = new Quote(mockQuoteData);
      const serialized = quote.toJSON();
      const deserialized = Quote.fromJSON(serialized);

      expect(deserialized.quoteId).toBe(mockQuoteData.quoteId);
      expect(deserialized.requestId).toBe(mockQuoteData.requestId);
      expect(deserialized.restaurantId).toBe(mockQuoteData.restaurantId);
      expect(deserialized.restaurantName).toBe(mockQuoteData.restaurantName);
      expect(deserialized.itemPrices).toEqual(mockQuoteData.itemPrices);
      expect(deserialized.subtotal).toBe(mockQuoteData.subtotal);
      expect(deserialized.deliveryCharge).toBe(mockQuoteData.deliveryCharge);
      expect(deserialized.totalAmount).toBe(mockQuoteData.totalAmount);
      expect(deserialized.preparationTime).toBe(mockQuoteData.preparationTime);
      expect(deserialized.comments).toBe(mockQuoteData.comments);
      expect(deserialized.status).toBe(mockQuoteData.status);
    });
  });

  describe('total calculation', () => {
    it('should calculate total correctly for multiple items', () => {
      const quote = new Quote(mockQuoteData);
      expect(quote.totalAmount).toBe(115.00); // subtotal + delivery charge
      expect(quote.subtotal).toBe(100.00);
      expect(quote.deliveryCharge).toBe(15.00);
    });

    it('should calculate subtotal from item prices', () => {
      const itemPrices = [
        { itemId: '550e8400-e29b-41d4-a716-446655440015', itemName: 'Pizza', quantity: 2, unitPrice: 15.00, totalPrice: 30.00 },
        { itemId: '550e8400-e29b-41d4-a716-446655440016', itemName: 'Salad', quantity: 1, unitPrice: 10.00, totalPrice: 10.00 }
      ];

      const subtotal = Quote.calculateSubtotal(itemPrices);
      expect(subtotal).toBe(40.00);
    });

    it('should calculate total with delivery charge', () => {
      const subtotal = 100.00;
      const deliveryCharge = 20.00;
      const total = Quote.calculateTotal(subtotal, deliveryCharge);
      expect(total).toBe(120.00);
    });
  });

  describe('validation', () => {
    it('should create a valid quote with required fields', () => {
      const quote = new Quote(mockQuoteData);
      expect(quote.quoteId).toBe(mockQuoteData.quoteId);
      expect(quote.itemPrices.length).toBe(2);
      expect(quote.restaurantName).toBe(mockQuoteData.restaurantName);
    });

    it('should handle empty items array', () => {
      const emptyItemsData: IQuote = {
        ...mockQuoteData,
        itemPrices: [],
        subtotal: 0,
        totalAmount: 15.00 // only delivery charge
      };

      const quote = new Quote(emptyItemsData);
      expect(quote.itemPrices).toEqual([]);
      expect(quote.subtotal).toBe(0);
      expect(quote.totalAmount).toBe(15.00);
    });
  });
});