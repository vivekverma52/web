// API Configuration
import { getAccessToken, refreshAccessToken, ensureValidToken } from "./auth";


// export const API_BASE_URL = "http://172.19.21.137:8083";
// export const WS_BROKER_URL = "ws://172.19.21.137:8083/ws/websocket";
// export const API_BASE_URL = "http://192.168.100.28:8083";
// export const WS_BROKER_URL = "ws://192.168.100.28:8083/ws/websocket";
export const API_BASE_URL = "http://localhost:8083";
export const WS_BROKER_URL = "ws://localhost:8083/ws/websocket";

export const ENDPOINTS = {
  // Audit Reports
  CALL_AUDIT: "/audit/filter",
  IP_PHONE_AUDIT: "/ipPhoneAdit/getAllData",                      
  IP_PHONE_DISCONNECT: "/ipPhoneDisconnect/getAllData",   
  TURRET_DISCONNECT: "/turretDisconnect/getAllData",

  // Turret Management (Analytics)
  TURRETS: "/turrets",
  TURRETS_ACTIVE: "/turrets/active",
  CREATE_TURRET: "/turrets",
  UPDATE_TURRET: "/turrets",
  DELETE_TURRET: "/turrets",

  // Dashboard Channels
  CHANNELS: "/turrets",

  // Device Management
  DEVICES: "/ipPhones",
  CREATE_DEVICE: "/ipPhones",
  UPDATE_DEVICE: "/ipPhones",
  DELETE_DEVICE: "/ipPhones",

  // Location
  LOCATIONS: "/location",
  TURRETS_BY_COORDINATES: "/turrets/active/by-coordinates",

  ROLES: "/roles",
  ROLE_PERMISSIONS: "/role-permissions",

  // Upload
  UPLOAD_CSV: "/turrets/upload",

  // Login/Logout Audit
  LOGIN_LOGOUT_SESSIONS: "/turret-login-logout/sessions",

  // Dashboard
  TOP_DEALERS: "/dashboard/summary",

  // Host IP Configuration
  HOST_IP_CONFIGS: "/host-ip-configs",
  HOST_IP_CONFIGS_GET_ALL: "/host-ip-configs/getAll",
  HOST_IP_CONFIGS_BY_IP: "/host-ip-configs/ip",
} as const;

// Helper function to build full URL
export const buildUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

// Generic fetch wrapper with error handling and proactive token refresh
export const apiFetch = async <T,>(endpoint: string, options?: RequestInit): Promise<T> => {
  const url = buildUrl(endpoint);
  
  // Proactively ensure token is valid before making request
  let token = await ensureValidToken();

  const makeRequest = async (accessToken: string | null) => {
    return fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        ...options?.headers,
      },
    });
  };

  let response = await makeRequest(token);

  // If still unauthorized (401), try to refresh the token one more time
  if (response.status === 401) {
    const refreshResult = await refreshAccessToken();
    
    if (refreshResult) {
      // Retry with new token
      token = refreshResult.access_token;
      response = await makeRequest(token);
    } else {
      // Refresh failed, redirect to login
      window.location.href = "/myapp";
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
};

