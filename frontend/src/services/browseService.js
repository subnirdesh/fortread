import apiClient from './apiClient';

/**
 * browseService.js
 *
 * Handles curated/editorial shelf data for the Library page.
 * Completely separate from recommendationService.js (AI discovery).
 *
 * Endpoint: GET /api/browse/shelves
 * Returns:  { shelves: [{ shelfType, title, subtitle, matchTag, books[] }] }
 */
const browseService = {

  /**
   * Fetches all curated shelves:
   *   NYT_BESTSELLERS  — NYT Bestsellers (with Google Books covers)
   *   TRENDING         — Trending on Google Books
   *   QUICK_READS      — Short, highly rated books
   *   ACCLAIMED        — Award winners
   *   MIND_EXPANDING   — Popular non-fiction
   *
   * @returns {Promise<{ shelves: BrowseShelfDto[] }>}
   */
  getShelves: async () => {
    const response = await apiClient.get('/browse/shelves');
    return response.data.data; // ApiResponse wrapper → { shelves: [...] }
  },

  /**
   * Convenience — get just the NYT Bestsellers shelf.
   * @returns {Promise<BrowseShelfDto|null>}
   */
  getNytBestsellers: async () => {
    const data = await browseService.getShelves();
    return (data?.shelves || []).find(s => s.shelfType === 'NYT_BESTSELLERS') || null;
  },

};

export default browseService;