import api from './api';
import storage from '../utils/storage';

/**
 * Fynn Client Service (Phase 2)
 * Connects the mobile app to the /api/fynn/* backend endpoints.
 */
const fynnService = {
  getSummary: () => api.get('/fynn/summary'),
  getSpending: () => api.get('/fynn/spending'),
  getCategories: () => api.get('/fynn/categories'),
  getStreak: () => api.get('/fynn/streak'),
  getReflections: () => api.get('/fynn/reflections'),
  getInsights: () => api.get('/fynn/insights'),
  getHistory: (sessionId) => api.get('/fynn/history', { params: { sessionId } }),
  clearHistory: () => api.delete('/fynn/history'),
  chat: (message, requestId, sessionId) => api.post('/fynn/chat', { message, requestId, sessionId }),
  
  /**
   * SSE Streaming Chat Endpoint for low-latency token streaming
   */
  chatStream: async (message, requestId, sessionId, onChunk, onDone) => {
    try {
      let readIndex = 0;
      const response = await api.post('/fynn/chat/stream', 
        { message, requestId, sessionId },
        {
          responseType: 'text',
          onDownloadProgress: (progressEvent) => {
            const rawText = progressEvent.event?.target?.responseText || progressEvent.currentTarget?.responseText || '';
            if (!rawText) return;

            const newData = rawText.slice(readIndex);
            readIndex = rawText.length;

            const lines = newData.split('\n');
            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data: ')) {
                try {
                  const data = JSON.parse(trimmed.slice(6));
                  if (!data.done && data.chunk && onChunk) {
                    onChunk(data.chunk);
                  } else if (data.done && data.result && onDone) {
                    onDone(data.result);
                  }
                } catch (_) {}
              }
            }
          }
        }
      );
      return response.data;
    } catch (err) {
      console.warn('[fynnService] Streaming request error, falling back to non-streaming:', err.message);
      const fallbackRes = await api.post('/fynn/chat', { message, requestId, sessionId });
      if (onChunk && fallbackRes.data?.response) onChunk(fallbackRes.data.response);
      if (onDone) onDone(fallbackRes.data);
      return fallbackRes.data;
    }
  },

  getWeeklyReview: () => api.get('/fynn/review/weekly'),
  getMonthlyReview: () => api.get('/fynn/review/monthly'),
  checkIdempotency: (requestId) => api.get(`/fynn/idempotency/${requestId}`),
  getSessions: () => api.get('/fynn/sessions'),
  createSession: () => api.post('/fynn/sessions'),
  updateSession: (id, title) => api.put(`/fynn/sessions/${id}`, { title }),
  deleteSession: (id) => api.delete(`/fynn/sessions/${id}`),
};

export default fynnService;
