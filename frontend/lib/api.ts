const API_GATEWAY_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL ;

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  customerId: string;
  productId: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  product?: Product;
}

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderHistory {
  id: string;
  customerId: string;
  orderId: string;
  productName: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponseBackend {
  accessToken: string;
  userId: string;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface CreateOrderDto {
  customerId: string;
  productId: string;
  quantity: number;
}

export interface PaginatedProductsResponse {
  data: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = 'An error occurred';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
        if (errorData.message && Array.isArray(errorData.message)) {
          errorMessage = errorData.message.join(', ');
        }
      } catch {
        errorMessage = `HTTP error! status: ${response.status}`;
      }
      throw new Error(errorMessage);
    }

    return response.json();
  }

  async register(data: RegisterDto): Promise<AuthResponse> {
    const response = await this.request<AuthResponseBackend>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', response.accessToken);
    }
    
    let customer;
    let retries = 3;
    while (retries > 0) {
      try {
        await new Promise(resolve => setTimeout(resolve, 200));
        customer = await this.getCustomer(response.userId);
        break;
      } catch (error) {
        retries--;
        if (retries === 0) {
          throw new Error('Customer profile not available. Please try logging in.');
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    return {
      access_token: response.accessToken,
      user: {
        id: response.userId,
        email: response.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        address: customer.address,
      },
    };
  }

  async login(data: LoginDto): Promise<AuthResponse> {
    const response = await this.request<AuthResponseBackend>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', response.accessToken);
    }
    
    const customer = await this.getCustomer(response.userId);
    
    return {
      access_token: response.accessToken,
      user: {
        id: response.userId,
        email: response.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        address: customer.address,
      },
    };
  }

  async getProfile(): Promise<Customer> {
    return this.request<Customer>('/auth/profile');
  }

  async getProducts(params?: {
    search?: string;
    sortBy?: 'name' | 'price' | 'stock' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }): Promise<Product[] | PaginatedProductsResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.search) {
      queryParams.append('search', params.search);
    }
    if (params?.sortBy) {
      queryParams.append('sortBy', params.sortBy);
    }
    if (params?.sortOrder) {
      queryParams.append('sortOrder', params.sortOrder);
    }
    if (params?.page) {
      queryParams.append('page', params.page.toString());
    }
    if (params?.limit) {
      queryParams.append('limit', params.limit.toString());
    }

    const queryString = queryParams.toString();
    const url = `/products${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.request<any[] | PaginatedProductsResponse>(url);
    
    if (response && typeof response === 'object' && 'data' in response) {
      const paginatedResponse = response as PaginatedProductsResponse;
      return {
        ...paginatedResponse,
        data: paginatedResponse.data.map((p) => ({
          ...p,
          price: typeof p.price === 'string' ? parseFloat(p.price) : p.price,
          stock: typeof p.stock === 'string' ? parseInt(p.stock, 10) : p.stock,
        })),
      };
    }
    
    const products = response as any[];
    return products.map((p) => ({
      ...p,
      price: typeof p.price === 'string' ? parseFloat(p.price) : p.price,
      stock: typeof p.stock === 'string' ? parseInt(p.stock, 10) : p.stock,
    }));
  }

  async getProduct(id: string): Promise<Product> {
    const product = await this.request<any>(`/products/${id}`);
    return {
      ...product,
      price: typeof product.price === 'string' ? parseFloat(product.price) : product.price,
      stock: typeof product.stock === 'string' ? parseInt(product.stock, 10) : product.stock,
    };
  }

  async createOrder(data: CreateOrderDto): Promise<Order> {
    return this.request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getOrders(): Promise<Order[]> {
    return this.request<Order[]>('/orders');
  }

  async getOrder(id: string): Promise<Order> {
    return this.request<Order>(`/orders/${id}`);
  }

  async getCustomer(id: string): Promise<Customer> {
    return this.request<Customer>(`/customers/${id}`);
  }

  async getOrderHistory(customerId: string): Promise<OrderHistory[]> {
    return this.request<OrderHistory[]>(`/order-history/customer/${customerId}`);
  }
}

export const api = new ApiClient(API_GATEWAY_URL);

