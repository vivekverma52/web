import { API_BASE_URL } from "./api";

export interface AuthUser {
  id: number;
  username: string;
  name: string | null;
  active: boolean;
  permissions: string[];
  roles: string[];
  createdOn: string | null;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  refresh_expires_in: number;
  token_type: string;
  user: AuthUser;
  expires_in: number;
}

export interface LoginPayload {
  username: string;
  password: string;
}

const AUTH_TOKEN_KEY = "auth_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const USER_KEY = "auth_user";
const TOKEN_REFRESH_THRESHOLD = 60; // Refresh if token expires within 60 seconds

// Decode JWT to get payload (without verification)
export const decodeToken = (token: string): { exp: number; [key: string]: unknown } | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

// Check if token is expired or will expire soon
export const isTokenExpiringSoon = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) return true;
  
  const currentTime = Math.floor(Date.now() / 1000);
  const timeUntilExpiry = decoded.exp - currentTime;
  
  return timeUntilExpiry < TOKEN_REFRESH_THRESHOLD;
};

// Ensure we have a valid token, refresh if needed
let refreshPromise: Promise<RefreshTokenResponse | null> | null = null;

export const ensureValidToken = async (): Promise<string | null> => {
  const token = getAccessToken();
  
  if (!token) return null;
  
  // Check if token is expiring soon
  if (!isTokenExpiringSoon(token)) {
    return token; // Token is still valid
  }
  
  // Token is expiring soon, refresh it
  // Use a singleton promise to prevent multiple simultaneous refresh calls
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  
  const result = await refreshPromise;
  return result?.access_token || null;
};

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export const login = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Invalid credentials");
  }

  const data: AuthResponse = await response.json();
  
  // Store tokens and user info
  localStorage.setItem(AUTH_TOKEN_KEY, data.access_token);
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));

  return data;
};

export const logout = async (): Promise<void> => {
  const token = getAccessToken();
  const user = localStorage.getItem(USER_KEY); // assuming this stores username or user object

  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
  } catch (error) {
    console.error("Logout API error:", error);
  } finally {
    // ✅ Clear CRM session data
    if (user) {
      try {
        const parsedUser = JSON.parse(user);
        const username = parsedUser?.username || parsedUser;
        sessionStorage.removeItem(`crm-dashboard-${username}`);
      } catch {
        sessionStorage.removeItem(`crm-dashboard-${user}`);
      }
    }

    // ✅ Clear auth data
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
};


export const getAccessToken = (): string | null => {
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const getUser = (): AuthUser | null => {
  const user = localStorage.getItem(USER_KEY);
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = (): boolean => {
  return !!getAccessToken();
};

export const getUserPermissions = (): string[] => {
  const user = getUser();
  return user?.permissions || [];
};

export const hasPermission = (path: string): boolean => {
  const permissions = getUserPermissions();
  return permissions.includes(path);
};

export const refreshAccessToken = async (): Promise<RefreshTokenResponse | null> => {
  const refreshToken = getRefreshToken();
  
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      // Refresh failed, clear tokens
      logout();
      return null;
    }

    const data: RefreshTokenResponse = await response.json();
    
    // Update stored tokens
    localStorage.setItem(AUTH_TOKEN_KEY, data.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);

    return data;
  } catch (error) {
    console.error("Failed to refresh token:", error);
    logout();
    return null;
  }
};
