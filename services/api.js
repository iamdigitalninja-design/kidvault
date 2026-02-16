import axios from 'axios';
import { API_BASE_URL } from './config';

// Configured Axios instance — all API calls go through this
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
