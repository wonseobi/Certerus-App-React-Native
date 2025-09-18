// Security Configuration
export const SECURITY_CONFIG = {
  // Token expiration checking
  TOKEN_EXPIRY_BUFFER: 5 * 60 * 1000, // 5 minutes buffer before actual expiry
  
  // Session timeout (30 minutes of inactivity)
  SESSION_TIMEOUT: 30 * 60 * 1000,
  
  // API request timeout
  REQUEST_TIMEOUT: 15000, // 15 seconds
  
  // Maximum login attempts
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_TIME: 15 * 60 * 1000, // 15 minutes
  
  // Password validation
  MIN_PASSWORD_LENGTH: 6,
  
  // Sensitive data keys for secure storage
  STORAGE_KEYS: {
    AUTH_TOKEN: 'secure_auth_token',
    USER_DATA: 'secure_user_data',
    REFRESH_TOKEN: 'secure_refresh_token',
    LOGIN_ATTEMPTS: 'login_attempts',
    LAST_ACTIVITY: 'last_activity',
  },
  
  // API configuration
  API: {
    BASE_URL: 'https://jorge.sitios.pro/api',
    ENDPOINTS: {
      LOGIN: '/login',
      PROFILE: '/profile',
      CONTROL_PANEL: '/controlpanel',
      LOGOUT: '/logout',
    },
  },
  
  // Security headers
  DEFAULT_HEADERS: {
    'Accept': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'X-Requested-With': 'XMLHttpRequest',
  },
};

// Email validation regex
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Environment detection
export const isDevelopment = __DEV__;
export const isProduction = !__DEV__;
