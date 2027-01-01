import api from './api';

/**
 * Upcoming Features Service
 *
 * Fetches roadmap features from the backend.
 * All CRUD methods are included for future admin panel use.
 */
const upcomingFeatureService = {
  getAll: () => api.get('/app/upcoming-features'),
  create: (data) => api.post('/app/upcoming-features', data),
  update: (id, data) => api.put(`/app/upcoming-features/${id}`, data),
  delete: (id) => api.delete(`/app/upcoming-features/${id}`),
};

export default upcomingFeatureService;
