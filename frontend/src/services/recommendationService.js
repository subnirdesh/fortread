import apiClient from './apiClient';

/**
 * Recommendation service - handles AI discovery and curated shelves
 */
const recommendationService = {

  /**
   * GET /api/recommendations/shelves
   * Returns 4 static curated shelves — no AI, loads immediately
   */
  getStaticShelves: async () => {
    try {
      const response = await apiClient.get('/recommendations/shelves');
      return response.data.data; // { aiShelf: null, staticShelves: [...] }
    } catch (error) {
      console.error('Error fetching static shelves:', error);
      throw error;
    }
  },

  /**
   * POST /api/recommendations/discover
   * Sends natural language prompt → returns AI-curated shelf
   *
   * @param {string} prompt - e.g. "I'm burnt out and need something funny"
   */
  discover: async (prompt) => {
    try {
      const response = await apiClient.post('/recommendations/discover', { prompt });
      return response.data.data; // { aiShelf: { title, subtitle, matchTag, books[] }, staticShelves: [] }
    } catch (error) {
      console.error('Error fetching AI recommendations:', error);
      throw error;
    }
  },
  /**
   * POST /api/recommendations/ml
   * Sends query to Fortread's trained ML model via Spring Boot → Flask
   *
   * @param {string} query - natural language query
   * @param {number} k     - number of books to return (default 8)
   */
  mlDiscover: async (query, k = 8) => {
    try {
      const response = await apiClient.post('/recommendations/ml', { query, k });

      console.log("RAW GEMINI RESPONSE:", response.data);

      
      return response.data.data; // MlRecommendResponse: { shelfTitle, shelfSubtitle, matchTag, books[] }
    } catch (error) {
      console.error('Error fetching ML recommendations:', error);
      throw error;
    }
  },
};

export default recommendationService;