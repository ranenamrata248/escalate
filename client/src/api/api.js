
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export const getComplaints = async () => {
  const response = await API.get('/complaints');
  return response.data;
};

export const createComplaint = async (complaintData) => {
  const response = await API.post('/complaints', complaintData);
  return response.data;
};

export const getComplaintById = async (id) => {
  const response = await API.get(`/complaints/${id}`);
  return response.data;
};

export const addFollowUp = async (id, description) => {
  const response = await API.post(`/complaints/${id}/follow-ups`, {
    description,
  });
  return response.data;
};

export default API;
