import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

API.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const auth = {
  login: (username, password) => API.post('/auth/login', { username, password }),
  register: (data) => API.post('/auth/register', data),
  me: () => API.get('/auth/me'),
};

export const documents = {
  list: () => API.get('/documents'),
  get: (id) => API.get(`/documents/${id}`),
  upload: (formData) => API.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => API.delete(`/documents/${id}`),
  summary: (id) => API.get(`/documents/${id}/summary`),
};

export const chat = {
  send: (question, document_ids = null, conversation_id = null) =>
    API.post('/chat', { question, document_ids, conversation_id }),
  createConversation: (title) => API.post(`/conversations?title=${encodeURIComponent(title)}`),
  listConversations: () => API.get('/conversations'),
};

export const search = {
  query: (query, doc_type = null) => API.post('/search', { query, doc_type }),
};

export const equipment = {
  list: () => API.get('/equipment'),
  get: (id) => API.get(`/equipment/${id}`),
};

export const analytics = {
  get: () => API.get('/analytics'),
};

export const dashboard = {
  get: () => API.get('/dashboard'),
};

export const admin = {
  users: () => API.get('/admin/users'),
};

export default API;
