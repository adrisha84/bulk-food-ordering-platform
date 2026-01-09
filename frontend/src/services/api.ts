const API_BASE_URL = 'http://localhost:3001';

interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

class ApiService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: this.getAuthHeaders(),
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Auth endpoints
  async registerCustomer(userData: {
    name: string;
    email: string;
    password: string;
    phoneNumber: string;
    address?: string;
  }) {
    return this.request('/auth/register/customer', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async registerRestaurant(userData: {
    restaurantName: string;
    ownerName: string;
    email: string;
    password: string;
    phoneNumber: string;
    address: string;
    cuisineTypes: string[];
  }) {
    return this.request('/auth/register/restaurant', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async login(credentials: { email: string; password: string }) {
    return this.request<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      user: {
        userId: string;
        email: string;
        role: string;
        name: string;
        restaurantName?: string;
      };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  // Menu endpoints
  async getMenuItems() {
    return this.request<any[]>('/menu');
  }

  async getMenuItem(id: string) {
    return this.request<any>(`/menu/${id}`);
  }

  // Request endpoints
  async createRequest(requestData: {
    customerName: string;
    eventDate: string;
    eventTime: string;
    mealType: string;
    serviceType: string;
    deliveryAddress?: string;
    menuItems: any[];
    notes?: string;
  }) {
    return this.request('/requests', {
      method: 'POST',
      body: JSON.stringify(requestData),
    });
  }

  async getRequests() {
    return this.request<any[]>('/requests');
  }

  async getRequest(id: string) {
    return this.request<any>(`/requests/${id}`);
  }

  // Quote endpoints
  async createQuote(quoteData: {
    requestId: string;
    itemPrices: any[];
    deliveryCharge?: number;
    preparationTime: number;
    comments?: string;
  }) {
    return this.request('/quotes', {
      method: 'POST',
      body: JSON.stringify(quoteData),
    });
  }

  async getQuotes(requestId?: string) {
    const params = requestId ? `?requestId=${requestId}` : '';
    return this.request<any[]>(`/quotes${params}`);
  }

  async acceptQuote(quoteId: string) {
    return this.request(`/quotes/${quoteId}/accept`, {
      method: 'POST',
    });
  }

  // Order endpoints
  async getOrders() {
    return this.request<any[]>('/orders');
  }

  async getOrder(id: string) {
    return this.request<any>(`/orders/${id}`);
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export const apiService = new ApiService();
export default apiService;