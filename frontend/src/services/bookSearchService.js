import apiClient from './apiClient';

/**
 * Book service - handles all book-related API calls
 */


const bookService={




    /**
   * Search for books
   * 
   * @param {string} query - Search term (e.g., "java programming")
   * @param {number} page - Page number (0-based)
   * @param {number} size - Results per page
   * @returns {Promise<BookSearchResponse>}
   */

    searchBooks: async(query,page=0,size=12,filters = {})=>{

        try{

            //Buidling query paramters
            const params={
                q:query,
                page:page,
                size:size
            };

            // Adding filters if provided:
            if(filters.searchType){
                params.searchType=filters.searchType;
            }

            if(filters.category){
                params.category=filters.category
            }

            if(filters.sortOrder){
                params.sortOrder=filters.sortOrder
            }

            const response = await apiClient.get(`/books/search`, { params });
            

            const data =response.data.data;

            return {
            items: data.items,               // the book array
            page: data.page,                   // current page
            size: data.size,                   // page size
            totalElements: data.totalElements, // total results
            totalPages: data.totalPages,       // total pages
            last: data.last,                   // is last page
            hasNext: !data.last,               
            hasPrevious: data.page > 0,       
        };

        }catch(error){
            console.error("Error searching books: ",error)
            // Re-throwing so component can handle it
            throw error;
        }
},

/**
   * Get detailed information about a single book
   * 
   * @param {string} googleBooksId - Google's book ID
   * @returns {Promise<BookDetailResponse>}
   */
  getBookDetails: async(googleBooksId)=>{
    try{
        const response=await apiClient.get(`/books/${googleBooksId}`);
        return response.data.data;

    }catch(error){
        console.error("Error fetching book details: ",error);
        throw error;
    }
  },

    // TODO:  To be added later
    // saveBook: async (googleBooksId) => { ... },
    // unsaveBook: async (googleBooksId) => { ... },
    // getSavedBooks: async () => { ... },

};


export default bookService;


