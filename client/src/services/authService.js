import api from './api';

const authService = {
  registerRequest: (data) => api.post('/auth/register/request', data),
  registerVerify: (data) => api.post('/auth/register/verify', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  forgotRequest: (data) => api.post('/auth/forgot/request', data),
  forgotVerify: (data) => api.post('/auth/forgot/verify', data),
  resetPassword: (token, data) => api.post('/auth/reset-password', data, {
    headers: { Authorization: `Bearer ${token}` }
  }),
  resendOtp: (data) => api.post('/auth/resend-otp', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  forgotRequestAuth: () => api.post('/auth/forgot/request-auth'),
};

export default authService;
