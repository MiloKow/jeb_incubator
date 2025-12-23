// Configuration centralisée pour l'API
export const API_BASE_URL = 'https://jeb-incubator-website.onrender.com';

// Fonction utilitaire pour construire les URLs d'API
export const getApiUrl = (endpoint: string) => {
  const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};

// Export des URLs communes
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: getApiUrl('/auth/login'),
    REGISTER: getApiUrl('/register'),
    LOGOUT: getApiUrl('/auth/logout'),
    REFRESH: getApiUrl('/auth/refresh'),
  },
  NEWS: getApiUrl('/news'),
  EVENTS: getApiUrl('/events'),
  OPPORTUNITIES: getApiUrl('/opportunities'),
  PROJECTS: getApiUrl('/projects'),
  USERS: getApiUrl('/users'),
  INVESTORS: getApiUrl('/investors'),
  FOUNDERS: getApiUrl('/founders'),
} as const;
