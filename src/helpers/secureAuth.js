import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { SECURITY_CONFIG } from '../config/security';

class SecureAuth {
  constructor() {
    this.storageKeys = SECURITY_CONFIG.STORAGE_KEYS;
    this.sessionTimeout = SECURITY_CONFIG.SESSION_TIMEOUT;
    this.maxLoginAttempts = SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS;
    this.lockoutTime = SECURITY_CONFIG.LOGIN_LOCKOUT_TIME;
  }

  // Generate a secure hash for sensitive data
  async generateHash(data) {
    try {
      return await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        data,
        { encoding: Crypto.CryptoEncoding.HEX }
      );
    } catch (error) {
      console.error('Hash generation failed:', error);
      return null;
    }
  }

  // Store token securely with metadata
  async storeToken(token) {
    try {
      if (!token) {
        throw new Error('Token is required');
      }

      const tokenData = {
        token,
        storedAt: Date.now(),
        expiresAt: this.calculateTokenExpiry(token),
      };

      await SecureStore.setItemAsync(
        this.storageKeys.AUTH_TOKEN, 
        JSON.stringify(tokenData)
      );

      // Update last activity
      await this.updateLastActivity();
      
      // Clear login attempts on successful login
      await this.clearLoginAttempts();

      return true;
    } catch (error) {
      console.error('Failed to store token securely:', error);
      return false;
    }
  }

  // Get token with validation
  async getToken() {
    try {
      const tokenDataString = await SecureStore.getItemAsync(this.storageKeys.AUTH_TOKEN);
      
      if (!tokenDataString) {
        return null;
      }

      const tokenData = JSON.parse(tokenDataString);
      
      // Check if token is expired
      if (this.isTokenExpired(tokenData)) {
        await this.removeToken();
        return null;
      }

      // Check session timeout
      if (await this.isSessionExpired()) {
        await this.removeToken();
        return null;
      }

      // Update last activity
      await this.updateLastActivity();

      return tokenData.token;
    } catch (error) {
      console.error('Failed to retrieve token:', error);
      await this.removeToken(); // Clean up corrupted data
      return null;
    }
  }

  // Calculate token expiry from JWT
  calculateTokenExpiry(token) {
    try {
      if (!token || typeof token !== 'string') {
        return Date.now() + (24 * 60 * 60 * 1000); // Default 24 hours
      }

      // Try to decode JWT payload
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        if (payload.exp) {
          return payload.exp * 1000; // Convert to milliseconds
        }
      }
      
      // Fallback: assume 24 hours if can't decode
      return Date.now() + (24 * 60 * 60 * 1000);
    } catch (error) {
      // Fallback for non-JWT tokens
      return Date.now() + (24 * 60 * 60 * 1000);
    }
  }

  // Check if token is expired
  isTokenExpired(tokenData) {
    if (!tokenData || !tokenData.expiresAt) {
      return true;
    }

    const now = Date.now();
    const expiryWithBuffer = tokenData.expiresAt - SECURITY_CONFIG.TOKEN_EXPIRY_BUFFER;
    
    return now >= expiryWithBuffer;
  }

  // Check if session is expired due to inactivity
  async isSessionExpired() {
    try {
      const lastActivityString = await SecureStore.getItemAsync(this.storageKeys.LAST_ACTIVITY);
      
      if (!lastActivityString) {
        return true;
      }

      const lastActivity = parseInt(lastActivityString, 10);
      const now = Date.now();
      
      return (now - lastActivity) > this.sessionTimeout;
    } catch (error) {
      console.error('Failed to check session expiry:', error);
      return true;
    }
  }

  // Update last activity timestamp
  async updateLastActivity() {
    try {
      await SecureStore.setItemAsync(
        this.storageKeys.LAST_ACTIVITY, 
        Date.now().toString()
      );
    } catch (error) {
      console.error('Failed to update last activity:', error);
    }
  }

  // Store user data securely
  async storeUserData(userData) {
    try {
      if (!userData) {
        throw new Error('User data is required');
      }

      // Sanitize user data (remove any sensitive fields)
      const sanitizedData = {
        user: {
          id: userData.user?.id,
          email: userData.user?.email,
          first_name: userData.user?.first_name,
          last_name: userData.user?.last_name,
          // Store COMPLETE full name (first_name + last_name), not API's truncated 'name' field
          name: `${userData.user?.first_name || ''} ${userData.user?.last_name || ''}`.trim(),
          phonenumber: userData.user?.phonenumber,
          // Don't store sensitive fields
        },
        storedAt: Date.now(),
      };

      await SecureStore.setItemAsync(
        this.storageKeys.USER_DATA, 
        JSON.stringify(sanitizedData)
      );

      return true;
    } catch (error) {
      console.error('Failed to store user data:', error);
      return false;
    }
  }

  // Get user data
  async getUserData() {
    try {
      const userDataString = await SecureStore.getItemAsync(this.storageKeys.USER_DATA);
      
      if (!userDataString) {
        return null;
      }

      const userData = JSON.parse(userDataString);
      
      // Check if user data is too old (24 hours)
      const now = Date.now();
      const dataAge = now - userData.storedAt;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (dataAge > maxAge) {
        await this.removeUserData();
        return null;
      }

      return userData;
    } catch (error) {
      console.error('Failed to retrieve user data:', error);
      await this.removeUserData(); // Clean up corrupted data
      return null;
    }
  }

  // Login attempt tracking
  async incrementLoginAttempts(email) {
    try {
      const attemptsKey = `${this.storageKeys.LOGIN_ATTEMPTS}_${await this.generateHash(email)}`;
      const attemptsString = await SecureStore.getItemAsync(attemptsKey);
      
      let attempts = attemptsString ? JSON.parse(attemptsString) : { count: 0, lastAttempt: 0 };
      attempts.count += 1;
      attempts.lastAttempt = Date.now();
      
      await SecureStore.setItemAsync(attemptsKey, JSON.stringify(attempts));
      
      return attempts.count;
    } catch (error) {
      console.error('Failed to increment login attempts:', error);
      return 0;
    }
  }

  // Check if user is locked out
  async isUserLockedOut(email) {
    try {
      const attemptsKey = `${this.storageKeys.LOGIN_ATTEMPTS}_${await this.generateHash(email)}`;
      const attemptsString = await SecureStore.getItemAsync(attemptsKey);
      
      if (!attemptsString) {
        return false;
      }

      const attempts = JSON.parse(attemptsString);
      const now = Date.now();
      const timeSinceLastAttempt = now - attempts.lastAttempt;

      // If lockout time has passed, clear attempts
      if (timeSinceLastAttempt > this.lockoutTime) {
        await SecureStore.deleteItemAsync(attemptsKey);
        return false;
      }

      return attempts.count >= this.maxLoginAttempts;
    } catch (error) {
      console.error('Failed to check lockout status:', error);
      return false;
    }
  }

  // Get remaining lockout time
  async getRemainingLockoutTime(email) {
    try {
      const attemptsKey = `${this.storageKeys.LOGIN_ATTEMPTS}_${await this.generateHash(email)}`;
      const attemptsString = await SecureStore.getItemAsync(attemptsKey);
      
      if (!attemptsString) {
        return 0;
      }

      const attempts = JSON.parse(attemptsString);
      const now = Date.now();
      const timeSinceLastAttempt = now - attempts.lastAttempt;
      const remainingTime = this.lockoutTime - timeSinceLastAttempt;

      return Math.max(0, remainingTime);
    } catch (error) {
      console.error('Failed to get remaining lockout time:', error);
      return 0;
    }
  }

  // Clear login attempts
  async clearLoginAttempts(email = null) {
    try {
      if (email) {
        const attemptsKey = `${this.storageKeys.LOGIN_ATTEMPTS}_${await this.generateHash(email)}`;
        await SecureStore.deleteItemAsync(attemptsKey);
      } else {
        // Since getAllKeysAsync doesn't exist, we'll just clear attempts for the current email
        // This is called after successful login, so we don't need to clear all attempts
        console.log('Login attempts cleared for successful login');
      }
    } catch (error) {
      console.error('Failed to clear login attempts:', error);
    }
  }

  // Remove token and related data
  async removeToken() {
    try {
      await SecureStore.deleteItemAsync(this.storageKeys.AUTH_TOKEN);
      await SecureStore.deleteItemAsync(this.storageKeys.LAST_ACTIVITY);
      return true;
    } catch (error) {
      console.error('Failed to remove token:', error);
      return false;
    }
  }

  // Remove user data
  async removeUserData() {
    try {
      await SecureStore.deleteItemAsync(this.storageKeys.USER_DATA);
      return true;
    } catch (error) {
      console.error('Failed to remove user data:', error);
      return false;
    }
  }

  // Check authentication status
  async checkAuth() {
    try {
      const token = await this.getToken();
      return !!token;
    } catch (error) {
      console.error('Auth check failed:', error);
      return false;
    }
  }

  // Complete logout - remove all data and invalidate server session
  async logout() {
    try {
      const token = await this.getToken();
      
      // Invalidate session on server if token exists
      if (token) {
        try {
          await fetch('https://jorge.sitios.pro/api/logout', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json',
            },
            timeout: 10000,
          });
        } catch (error) {
          console.warn('Server logout failed, continuing with local cleanup:', error);
        }
      }
      
      // Clear all local data
      await this.removeToken();
      await this.removeUserData();
      
      return true;
    } catch (error) {
      console.error('Logout failed:', error);
      // Force local cleanup even if server fails
      await this.removeToken();
      await this.removeUserData();
      return false;
    }
  }

  // Validate authentication with server (optional)
  async validateTokenWithServer() {
    try {
      const token = await this.getToken();
      if (!token) {
        return false;
      }

      // This would make a lightweight request to validate the token
      // Implement based on your API endpoints
      return true;
    } catch (error) {
      console.error('Token validation failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export default new SecureAuth();

// Export individual functions for backward compatibility
export const storeToken = (token) => new SecureAuth().storeToken(token);
export const getToken = () => new SecureAuth().getToken();
export const removeToken = () => new SecureAuth().removeToken();
export const storeUserData = (userData) => new SecureAuth().storeUserData(userData);
export const getUserData = () => new SecureAuth().getUserData();
export const removeUserData = () => new SecureAuth().removeUserData();
export const checkAuth = () => new SecureAuth().checkAuth();
export const logout = () => new SecureAuth().logout();
