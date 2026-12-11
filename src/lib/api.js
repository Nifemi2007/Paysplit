const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://paysplit-be-dev-14573850302.europe-west1.run.app').replace(/\/$/, '')
const TOKEN_KEY = 'paysplit_access_token'

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export const getAccessToken = () => localStorage.getItem(TOKEN_KEY)
export const setAccessToken = token => token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY)
export const isApiConfigured = Boolean(API_BASE)

export async function apiRequest(path, { method = 'GET', body, token = getAccessToken(), headers = {}, signal } = {}) {
  const response = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    method,
    signal,
    headers: {
      Accept: 'application/json',
      ...(body instanceof FormData ? {} : body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}),
  })
  const contentType = response.headers.get('content-type') || ''
  const payload = response.status === 204 ? null : contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '')
  if (!response.ok) {
    const message = payload?.message || payload?.detail || payload?.error || (typeof payload === 'string' ? payload : '') || `API request failed (${response.status})`
    throw new ApiError(Array.isArray(message) ? message.join(', ') : String(message), response.status, payload)
  }
  return payload
}

// Routes below are taken from the supplied PaySplit Swagger UI export.
export const api = {
  health: () => apiRequest('/api/v1/health', { token: null }),
  auth: {
    signup: data => apiRequest('/api/v1/auth/signup', { method: 'POST', body: data, token: null }),
    verifyEmail: data => apiRequest('/api/v1/auth/email/verify', { method: 'POST', body: data, token: null }),
    resendEmailCode: data => apiRequest('/api/v1/auth/email/resend', { method: 'POST', body: data, token: null }),
    setPassword: (data, setupToken) => apiRequest('/api/v1/auth/password/set', { method: 'POST', body: data, token: setupToken }),
    login: data => apiRequest('/api/v1/auth/login', { method: 'POST', body: data, token: null }),
    me: () => apiRequest('/api/v1/auth/me'),
    logout: () => apiRequest('/api/v1/auth/logout', { method: 'POST' }),
    changePassword: data => apiRequest('/api/v1/auth/password/change', { method: 'POST', body: data }),
    forgotPassword: data => apiRequest('/api/v1/auth/password/forgot', { method: 'POST', body: data, token: null }),
    verifyResetCode: data => apiRequest('/api/v1/auth/password/verify-code', { method: 'POST', body: data, token: null }),
    resetPassword: data => apiRequest('/api/v1/auth/password/reset', { method: 'POST', body: data, token: null }),
  },
  dashboard: {
    summary: () => apiRequest('/api/v1/dashboard/summary'),
    cashFlow: () => apiRequest('/api/v1/dashboard/cash-flow'),
  },
  kyc: {
    countries: () => apiRequest('/api/v1/kyc/countries'),
    status: () => apiRequest('/api/v1/kyc/status'),
    updateProfile: data => apiRequest('/api/v1/kyc/profile', { method: 'PUT', body: data }),
    verifyNigeriaIdentity: data => apiRequest('/api/v1/kyc/identity/nigeria', { method: 'POST', body: data }),
    uploadInternationalIdentity: data => apiRequest('/api/v1/kyc/identity/international', { method: 'POST', body: data }),
    submitLiveness: data => apiRequest('/api/v1/kyc/liveness', { method: 'POST', body: data }),
  },
  salaryAccount: {
    get: () => apiRequest('/api/v1/salary-account'),
    addIdentity: data => apiRequest('/api/v1/salary-account/identity', { method: 'POST', body: data }),
    simulateCredit: data => apiRequest('/api/v1/salary-account/simulate-credit', { method: 'POST', body: data }),
  },
  profile: {
    get: () => apiRequest('/api/v1/users/me/profile'),
    update: data => apiRequest('/api/v1/users/me', { method: 'PATCH', body: data }),
    getNotificationPreferences: () => apiRequest('/api/v1/users/me/notification-preferences'),
    updateNotificationPreferences: data => apiRequest('/api/v1/users/me/notification-preferences', { method: 'PUT', body: data }),
  },
  setup: {
    getIncome: () => apiRequest('/api/v1/setup/income'),
    saveIncome: data => apiRequest('/api/v1/setup/income', { method: 'PUT', body: data }),
    progress: () => apiRequest('/api/v1/setup/progress'),
  },
  categories: () => apiRequest('/api/v1/categories'),
  wallets: {
    list: () => apiRequest('/api/v1/wallets'),
    create: data => apiRequest('/api/v1/wallets', { method: 'POST', body: data }),
    detail: id => apiRequest(`/api/v1/wallets/${encodeURIComponent(id)}`),
    update: (id, data) => apiRequest(`/api/v1/wallets/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: id => apiRequest(`/api/v1/wallets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    activity: () => apiRequest('/api/v1/wallets/activity'),
    transactions: id => apiRequest(`/api/v1/wallets/${encodeURIComponent(id)}/transactions`),
    move: (id, data) => apiRequest(`/api/v1/wallets/${encodeURIComponent(id)}/move`, { method: 'POST', body: data }),
  },
  banks: () => apiRequest('/api/v1/banks'),
  beneficiaries: {
    list: () => apiRequest('/api/v1/beneficiaries'),
    resolve: data => apiRequest('/api/v1/beneficiaries/resolve', { method: 'POST', body: data }),
    create: data => apiRequest('/api/v1/beneficiaries', { method: 'POST', body: data }),
    detail: id => apiRequest(`/api/v1/beneficiaries/${encodeURIComponent(id)}`),
    update: (id, data) => apiRequest(`/api/v1/beneficiaries/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: id => apiRequest(`/api/v1/beneficiaries/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    transactions: id => apiRequest(`/api/v1/beneficiaries/${encodeURIComponent(id)}/transactions`),
  },
  splitRules: {
    summary: () => apiRequest('/api/v1/split-rules/summary'),
    list: () => apiRequest('/api/v1/split-rules'),
    create: data => apiRequest('/api/v1/split-rules', { method: 'POST', body: data }),
    detail: id => apiRequest(`/api/v1/split-rules/${encodeURIComponent(id)}`),
    update: (id, data) => apiRequest(`/api/v1/split-rules/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: id => apiRequest(`/api/v1/split-rules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
  transactions: {
    list: params => apiRequest(`/api/v1/transactions${params ? `?${new URLSearchParams(params)}` : ''}`),
    export: params => apiRequest(`/api/v1/transactions/export${params ? `?${new URLSearchParams(params)}` : ''}`),
    detail: id => apiRequest(`/api/v1/transactions/${encodeURIComponent(id)}`),
  },
  notifications: {
    list: () => apiRequest('/api/v1/notifications'),
    markRead: id => apiRequest(`/api/v1/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
    markAllRead: () => apiRequest('/api/v1/notifications/read-all', { method: 'POST' }),
  },
  splitRuns: {
    run: data => apiRequest('/api/v1/split-runs', { method: 'POST', body: data || {} }),
    list: () => apiRequest('/api/v1/split-runs'),
    detail: id => apiRequest(`/api/v1/split-runs/${encodeURIComponent(id)}`),
  },
}

export const unwrapList = payload => {
  if (Array.isArray(payload)) return payload
  for (const key of ['data', 'items', 'results', 'records', 'wallets', 'beneficiaries', 'rules', 'transactions', 'notifications']) {
    if (Array.isArray(payload?.[key])) return payload[key]
    if (Array.isArray(payload?.data?.[key])) return payload.data[key]
  }
  return []
}
