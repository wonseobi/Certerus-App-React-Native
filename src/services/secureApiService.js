import { SECURITY_CONFIG, EMAIL_REGEX } from '../config/security';
import SecureAuth from '../helpers/secureAuth';

class SecureApiService {
  constructor() {
    this.baseURL = SECURITY_CONFIG.API.BASE_URL;
    this.timeout = SECURITY_CONFIG.REQUEST_TIMEOUT;
    this.defaultHeaders = SECURITY_CONFIG.DEFAULT_HEADERS;
  }

  // Create secure request with timeout and proper error handling
  async makeSecureRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Prepare headers
    const headers = {
      ...this.defaultHeaders,
      ...options.headers,
    };

    // Add authentication token if available and not a login request
    if (!endpoint.includes('/login')) {
      const token = await SecureAuth.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, this.timeout);

    const requestConfig = {
      ...options,
      headers,
      signal: controller.signal,
    };

    try {
      console.log(`Making ${options.method || 'GET'} request to: ${endpoint}`);
      
      const response = await fetch(url, requestConfig);
      clearTimeout(timeoutId);

      // Handle different response statuses
      if (response.status === 401) {
        // Token expired or invalid
        await SecureAuth.logout();
        throw new SecurityError('Session expired. Please login again.', 'SESSION_EXPIRED');
      }

      if (response.status === 403) {
        throw new SecurityError('Access denied.', 'ACCESS_DENIED');
      }

      if (response.status === 429) {
        throw new SecurityError('Too many requests. Please try again later.', 'RATE_LIMITED');
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new ApiError(`HTTP ${response.status}: ${response.statusText}`, response.status, errorText);
      }

      // Parse response
      const responseText = await response.text();
      
      // Return parsed JSON or empty object if no content
      if (responseText.trim()) {
        try {
          return JSON.parse(responseText);
        } catch (parseError) {
          console.warn('Failed to parse response as JSON:', parseError);
          return { data: responseText };
        }
      }
      
      return {};

    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new NetworkError('Request timeout. Please check your connection.', 'TIMEOUT');
      }

      if (error instanceof SecurityError || error instanceof ApiError || error instanceof NetworkError) {
        throw error;
      }

      // Network or other errors
      if (error.message.includes('Network request failed') || error.message.includes('fetch')) {
        throw new NetworkError('Network connection failed. Please check your internet connection.', 'NETWORK_ERROR');
      }

      // Unknown error
      throw new ApiError('An unexpected error occurred.', 0, error.message);
    }
  }

  // Validate input data
  validateLoginInput(email, password) {
    const errors = [];

    if (!email || !email.trim()) {
      errors.push('Email is required');
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.push('Please enter a valid email address');
    }

    if (!password || password.length < SECURITY_CONFIG.MIN_PASSWORD_LENGTH) {
      errors.push(`Password must be at least ${SECURITY_CONFIG.MIN_PASSWORD_LENGTH} characters long`);
    }

    return errors;
  }

  // Secure login with rate limiting
  async login(email, password) {
    try {
      // Validate input
      const validationErrors = this.validateLoginInput(email, password);
      if (validationErrors.length > 0) {
        throw new ValidationError(validationErrors.join(', '));
      }

      const trimmedEmail = email.trim().toLowerCase();

      // Check if user is locked out
      const isLockedOut = await SecureAuth.isUserLockedOut(trimmedEmail);
      if (isLockedOut) {
        const remainingTime = await SecureAuth.getRemainingLockoutTime(trimmedEmail);
        const minutes = Math.ceil(remainingTime / (60 * 1000));
        throw new SecurityError(
          `Account temporarily locked due to multiple failed attempts. Try again in ${minutes} minutes.`,
          'ACCOUNT_LOCKED'
        );
      }

      // Prepare login data
      const formData = new FormData();
      formData.append('email', trimmedEmail);
      formData.append('password', password);

      // Make login request
      const response = await this.makeSecureRequest(SECURITY_CONFIG.API.ENDPOINTS.LOGIN, {
        method: 'POST',
        body: formData,
        headers: {
          // Remove Content-Type to let browser set boundary for FormData
          'Accept': 'application/json',
        },
      });

      // Check if login was successful
      if (!response.token) {
        // Increment failed login attempts
        await SecureAuth.incrementLoginAttempts(trimmedEmail);
        throw new AuthenticationError('Invalid credentials. Please check your email and password.');
      }

      // Clear any existing login attempts on successful login
      await SecureAuth.clearLoginAttempts(trimmedEmail);

      return response;

    } catch (error) {
      // Increment login attempts for certain error types
      if (error instanceof AuthenticationError) {
        await SecureAuth.incrementLoginAttempts(email.trim().toLowerCase());
      }
      
      throw error;
    }
  }

  // Secure profile fetch
  async getProfile() {
    try {
      return await this.makeSecureRequest(SECURITY_CONFIG.API.ENDPOINTS.PROFILE, {
        method: 'GET',
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      throw error;
    }
  }

  // Secure control panel data fetch
  async getControlPanelData() {
    try {
      return await this.makeSecureRequest(SECURITY_CONFIG.API.ENDPOINTS.CONTROL_PANEL, {
        method: 'GET',
      });
    } catch (error) {
      console.error('Failed to fetch control panel data:', error);
      throw error;
    }
  }

  // Secure logout (if API supports it)
  async logout() {
    try {
      // Try to notify server about logout (optional)
      await this.makeSecureRequest(SECURITY_CONFIG.API.ENDPOINTS.LOGOUT, {
        method: 'POST',
      });
    } catch (error) {
      // Continue with local logout even if server logout fails
      console.warn('Server logout failed, continuing with local logout:', error);
    } finally {
      // Always clear local data
      await SecureAuth.logout();
    }
  }
}

// Custom error classes for better error handling
class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

class SecurityError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'SecurityError';
    this.code = code;
  }
}

class NetworkError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'NetworkError';
    this.code = code;
  }
}

class AuthenticationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Export the service and error classes
export default new SecureApiService();
export { 
  ApiError, 
  SecurityError, 
  NetworkError, 
  AuthenticationError, 
  ValidationError 
};
