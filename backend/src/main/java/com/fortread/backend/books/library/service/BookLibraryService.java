package com.fortread.backend.books.library.service;

import com.fortread.backend.books.library.dto.LibraryStatsResponse;
import com.fortread.backend.books.library.dto.SaveBookRequest;
import com.fortread.backend.books.library.dto.SavedBookResponse;
import com.fortread.backend.books.library.dto.UpdateSavedBookRequest;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface BookLibraryService {

    SavedBookResponse saveBook(String googleBooksId, String userEmail, SaveBookRequest request);
    void unSaveBook(String googleBooksId,String suerEmail);
    boolean isBookSaved(String googleBooksId,String userEmail);
    Page<SavedBookResponse>  getUserLibrary(String userEmail, Pageable pageable);
    Page<SavedBookResponse> getBooksByStatus(String userEmail, ReadingStatus status, Pageable pageable);
    SavedBookResponse updateSavedBook(String googleBooksId, String userEmail, UpdateSavedBookRequest request);
    LibraryStatsResponse getLibraryStats(String userEmail);
    SavedBookResponse getSavedBookDetails(String googleBooksId, String userEmail);


}
