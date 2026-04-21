package com.fortread.backend.books.library.service;



import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.library.dto.ReadingAnalyticsDto;
import com.fortread.backend.books.library.dto.ReadingAnalyticsDto.*;
import com.fortread.backend.domain.book.entity.Book;
import com.fortread.backend.domain.book.entity.UserBook;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import com.fortread.backend.domain.book.repository.UserBookRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ReadingAnalyticsServiceTest {

    @Mock private UserBookRepository userBookRepository;
    @Mock private UserRepository     userRepository;

    // Real ObjectMapper — pure value processor, no I/O side-effects
    private final ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private ReadingAnalyticsServiceImpl analyticsService;

    private static final String EMAIL = "user@example.com";

    private User user;

    @BeforeEach
    void setUp() {
        // Manually construct to inject the real ObjectMapper
        analyticsService = new ReadingAnalyticsServiceImpl(
                userBookRepository, userRepository, objectMapper);

        user = User.builder().id(1L).email(EMAIL).build();
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
    }

    // ── fixture builders ──────────────────────────────────────────────────────

    /** Build a completed UserBook whose updatedAt falls in the given YearMonth. */
    private UserBook completed(String title, int pageCount,
                               String authorsJson, String categoriesJson,
                               YearMonth yearMonth) {
        Book book = Book.builder()
                .title(title)
                .pageCount(pageCount)
                .authors(authorsJson)
                .categories(categoriesJson)
                .build();
        return UserBook.builder()
                .book(book)
                .readingStatus(ReadingStatus.COMPLETED)
                .updatedAt(yearMonth.atDay(15).atStartOfDay())
                .build();
    }

    /** Build a non-completed UserBook (for counting READING / WANT_TO_READ). */
    private UserBook inStatus(ReadingStatus status) {
        Book book = Book.builder().title("Some Book").pageCount(200)
                .authors(null).categories(null).build();
        return UserBook.builder().book(book).readingStatus(status)
                .updatedAt(LocalDateTime.now()).build();
    }

    private void stubLibrary(List<UserBook> books) {
        when(userBookRepository.findByUser(user)).thenReturn(books);
    }

    // =========================================================================
    // Basic counts and totals
    // =========================================================================
    @Nested
    @DisplayName("Basic counts and totals")
    class BasicCounts {

        @Test
        @DisplayName("returns zero-value analytics when library is empty")
        void emptyLibrary() {
            stubLibrary(List.of());

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getTotalBooksRead()).isZero();
            assertThat(dto.getTotalPagesRead()).isZero();
            assertThat(dto.getTotalBooksReading()).isZero();
            assertThat(dto.getTotalBooksWantToRead()).isZero();
            assertThat(dto.getGenresExplored()).isZero();
            assertThat(dto.getBooksThisYear()).isZero();
            assertThat(dto.getPagesThisYear()).isZero();
            assertThat(dto.getCurrentStreak()).isZero();
            assertThat(dto.getLongestStreak()).isZero();
            assertThat(dto.getLastReadMonth()).isNull();
            assertThat(dto.getMonthlyBooks()).hasSize(12); // always 12 months
            assertThat(dto.getGenreBreakdown()).isEmpty();
        }

        @Test
        @DisplayName("counts READING and WANT_TO_READ books separately from completed")
        void countsNonCompletedStatuses() {
            stubLibrary(List.of(
                    inStatus(ReadingStatus.READING),
                    inStatus(ReadingStatus.READING),
                    inStatus(ReadingStatus.WANT_TO_READ)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getTotalBooksReading()).isEqualTo(2);
            assertThat(dto.getTotalBooksWantToRead()).isEqualTo(1);
            assertThat(dto.getTotalBooksRead()).isZero();
        }

        @Test
        @DisplayName("sums pages only from completed books, treating null pageCount as 0")
        void sumsPagesFromCompleted() {
            YearMonth past = YearMonth.now().minusMonths(3);
            stubLibrary(List.of(
                    completed("Book A", 300, null, null, past),
                    completed("Book B", 0, null, null, past), // null pageCount → 0
                    completed("Book C", 200, null, null, past),
                    inStatus(ReadingStatus.READING)              // not counted
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getTotalBooksRead()).isEqualTo(3);
            assertThat(dto.getTotalPagesRead()).isEqualTo(500);
        }

        @Test
        @DisplayName("counts books and pages completed this calendar year only")
        void countsThisYearOnly() {
            YearMonth thisYear  = YearMonth.now().withMonth(1);
            YearMonth lastYear  = thisYear.minusYears(1);

            stubLibrary(List.of(
                    completed("New",  100, null, null, thisYear),
                    completed("Old",  250, null, null, lastYear)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getBooksThisYear()).isEqualTo(1);
            assertThat(dto.getPagesThisYear()).isEqualTo(100);
            assertThat(dto.getTotalBooksRead()).isEqualTo(2);
            assertThat(dto.getTotalPagesRead()).isEqualTo(350);
        }

        @Test
        @DisplayName("lastReadMonth is the YearMonth of the most recently completed book")
        void lastReadMonth() {
            YearMonth older  = YearMonth.now().minusMonths(6);
            YearMonth recent = YearMonth.now().minusMonths(1);

            stubLibrary(List.of(
                    completed("First",  100, null, null, older),
                    completed("Second", 200, null, null, recent)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            // Sorted by updatedAt asc → last element is the most recent
            assertThat(dto.getLastReadMonth()).isEqualTo(recent.format(
                    java.time.format.DateTimeFormatter.ofPattern("MMM yyyy")));
        }
    }

    // =========================================================================
    // Monthly timeline
    // =========================================================================
    @Nested
    @DisplayName("Monthly timeline")
    class MonthlyTimeline {

        @Test
        @DisplayName("always returns exactly 12 months in chronological order")
        void alwaysTwelveMonths() {
            stubLibrary(List.of());

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getMonthlyBooks()).hasSize(12);
            // First entry is 11 months ago, last is the current month
            String first = YearMonth.now().minusMonths(11)
                    .format(java.time.format.DateTimeFormatter.ofPattern("MMM yyyy"));
            String last  = YearMonth.now()
                    .format(java.time.format.DateTimeFormatter.ofPattern("MMM yyyy"));
            assertThat(dto.getMonthlyBooks().get(0).getMonth()).isEqualTo(first);
            assertThat(dto.getMonthlyBooks().get(11).getMonth()).isEqualTo(last);
        }

        @Test
        @DisplayName("counts completed books per month correctly")
        void countsPerMonth() {
            YearMonth twoMonthsAgo = YearMonth.now().minusMonths(2);

            stubLibrary(List.of(
                    completed("B1", 100, null, null, twoMonthsAgo),
                    completed("B2", 200, null, null, twoMonthsAgo),
                    completed("B3", 100, null, null, YearMonth.now().minusMonths(1))
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);
            List<MonthlyCount> monthly = dto.getMonthlyBooks();

            MonthlyCount twoAgo = monthly.get(9); // index 9 = 2 months ago in 12-month window
            MonthlyCount oneAgo = monthly.get(10);
            assertThat(twoAgo.getCount()).isEqualTo(2);
            assertThat(oneAgo.getCount()).isEqualTo(1);
        }

        @Test
        @DisplayName("months with no completions have count 0")
        void emptyMonthsAreZero() {
            stubLibrary(List.of(
                    completed("B1", 100, null, null, YearMonth.now())
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            // All months except the current one should be 0
            dto.getMonthlyBooks().subList(0, 11)
                    .forEach(mc -> assertThat(mc.getCount()).isZero());
        }
    }

    // =========================================================================
    // Genre breakdown
    // =========================================================================
    @Nested
    @DisplayName("Genre breakdown")
    class GenreBreakdown {

        @Test
        @DisplayName("groups completed books by primary category and sorts by count descending")
        void groupsAndSortsByCount() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("F1", 100, null, "[\"Fiction\"]",   past),
                    completed("F2", 100, null, "[\"Fiction\"]",   past),
                    completed("S1", 100, null, "[\"Science\"]",   past)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);
            List<GenreCount> genres = dto.getGenreBreakdown();

            assertThat(genres).hasSize(2);
            assertThat(genres.get(0).getGenre()).isEqualTo("Fiction");
            assertThat(genres.get(0).getCount()).isEqualTo(2);
            assertThat(genres.get(1).getGenre()).isEqualTo("Science");
            assertThat(genres.get(1).getCount()).isEqualTo(1);
        }

        @Test
        @DisplayName("extracts top-level genre from slash-separated category path")
        void extractsPrimaryGenreFromPath() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("B1", 100, null, "[\"Self-Help / Personal Growth / Success\"]", past)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getGenreBreakdown().get(0).getGenre()).isEqualTo("Self-Help");
        }

        @Test
        @DisplayName("falls back to 'Uncategorized' when categories is null or empty")
        void uncategorizedFallback() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("B1", 100, null, null, past),
                    completed("B2", 100, null, "",   past)
            ));

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getGenreBreakdown().get(0).getGenre()).isEqualTo("Uncategorized");
            assertThat(dto.getGenreBreakdown().get(0).getCount()).isEqualTo(2);
        }

        @Test
        @DisplayName("caps genre breakdown at 8 entries")
        void capsAtEight() {
            YearMonth past = YearMonth.now().minusMonths(1);
            List<UserBook> books = new java.util.ArrayList<>();
            for (int i = 1; i <= 10; i++) {
                books.add(completed("Book" + i, 100, null,
                        "[\"Genre" + i + "\"]", past));
            }
            stubLibrary(books);

            ReadingAnalyticsDto dto = analyticsService.getAnalytics(EMAIL);

            assertThat(dto.getGenreBreakdown()).hasSize(8);
        }

        @Test
        @DisplayName("genresExplored equals the number of distinct primary categories")
        void genresExploredCount() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("B1", 100, null, "[\"Fiction\"]",   past),
                    completed("B2", 100, null, "[\"Science\"]",   past),
                    completed("B3", 100, null, "[\"Fiction\"]",   past)
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getGenresExplored()).isEqualTo(2);
        }
    }

    // =========================================================================
    // Streak computation
    // =========================================================================
    @Nested
    @DisplayName("Streak computation")
    class Streaks {

        @Test
        @DisplayName("currentStreak is 0 when no books completed in recent months")
        void currentStreakZero() {
            stubLibrary(List.of(
                    completed("Old", 100, null, null, YearMonth.now().minusMonths(5))
            ));

            // The book is in month -5; months -4, -3, -2, -1, and current are empty
            // → current streak breaks at i=1 (month -1 is empty)
            assertThat(analyticsService.getAnalytics(EMAIL).getCurrentStreak()).isZero();
        }

        @Test
        @DisplayName("currentStreak counts consecutive months ending at current month")
        void currentStreakConsecutive() {
            YearMonth now = YearMonth.now();
            stubLibrary(List.of(
                    completed("B1", 100, null, null, now.minusMonths(2)),
                    completed("B2", 100, null, null, now.minusMonths(1)),
                    completed("B3", 100, null, null, now)
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getCurrentStreak()).isEqualTo(3);
        }

        @Test
        @DisplayName("currentStreak includes current month even if it only has one book")
        void currentStreakIncludesCurrentMonth() {
            stubLibrary(List.of(
                    completed("B1", 100, null, null, YearMonth.now())
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getCurrentStreak()).isEqualTo(1);
        }

        @Test
        @DisplayName("longestStreak is 0 when library is empty")
        void longestStreakZeroForEmpty() {
            stubLibrary(List.of());

            assertThat(analyticsService.getAnalytics(EMAIL).getLongestStreak()).isZero();
        }

        @Test
        @DisplayName("longestStreak finds the longest run across history")
        void longestStreakAcrossHistory() {
            YearMonth base = YearMonth.now().minusMonths(10);
            stubLibrary(List.of(
                    // run of 3: base, base+1, base+2
                    completed("A", 100, null, null, base),
                    completed("B", 100, null, null, base.plusMonths(1)),
                    completed("C", 100, null, null, base.plusMonths(2)),
                    // gap at base+3
                    // run of 2: base+4, base+5
                    completed("D", 100, null, null, base.plusMonths(4)),
                    completed("E", 100, null, null, base.plusMonths(5))
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getLongestStreak()).isEqualTo(3);
        }

        @Test
        @DisplayName("multiple books in same month count as one month for streak purposes")
        void multipleBooksInSameMonthCountsOnce() {
            YearMonth now = YearMonth.now();
            stubLibrary(List.of(
                    completed("A", 100, null, null, now),
                    completed("B", 100, null, null, now),
                    completed("C", 100, null, null, now)
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getCurrentStreak()).isEqualTo(1);
            assertThat(analyticsService.getAnalytics(EMAIL).getLongestStreak()).isEqualTo(1);
        }
    }

    // =========================================================================
    // Milestones
    // =========================================================================
    @Nested
    @DisplayName("Milestones")
    class Milestones {

        @Test
        @DisplayName("always returns exactly 13 milestone entries")
        void alwaysThirteenMilestones() {
            stubLibrary(List.of());

            assertThat(analyticsService.getAnalytics(EMAIL).getMilestones()).hasSize(13);
        }

        @Test
        @DisplayName("FIRST_BOOK milestone is locked when no books completed")
        void firstBookLockedWhenEmpty() {
            stubLibrary(List.of());

            Milestone m = findMilestone("FIRST_BOOK");
            assertThat(m.isUnlocked()).isFalse();
            assertThat(m.getUnlockedAt()).isNull();
        }

        @Test
        @DisplayName("FIRST_BOOK unlocked after completing one book, with correct month")
        void firstBookUnlocked() {
            YearMonth past = YearMonth.now().minusMonths(3);
            stubLibrary(List.of(completed("My First", 200, null, null, past)));

            Milestone m = findMilestone("FIRST_BOOK");
            assertThat(m.isUnlocked()).isTrue();
            assertThat(m.getUnlockedAt()).isEqualTo(
                    past.format(java.time.format.DateTimeFormatter.ofPattern("MMM yyyy")));
        }

        @Test
        @DisplayName("BOOKS_5 milestone is unlocked only when >= 5 books completed")
        void books5Milestone() {
            YearMonth past = YearMonth.now().minusMonths(6);
            List<UserBook> books = new java.util.ArrayList<>();
            for (int i = 0; i < 5; i++) {
                books.add(completed("B" + i, 100, null, null, past.plusMonths(i)));
            }
            stubLibrary(books);

            assertThat(findMilestone("BOOKS_5").isUnlocked()).isTrue();
        }

        @Test
        @DisplayName("GENRE_EXPLORER unlocked when 5 or more distinct genres read")
        void genreExplorer() {
            YearMonth past = YearMonth.now().minusMonths(1);
            List<UserBook> books = List.of(
                    completed("B1", 100, null, "[\"Fiction\"]",   past),
                    completed("B2", 100, null, "[\"Science\"]",   past),
                    completed("B3", 100, null, "[\"History\"]",   past),
                    completed("B4", 100, null, "[\"Biography\"]", past),
                    completed("B5", 100, null, "[\"Fantasy\"]",   past)
            );
            stubLibrary(books);

            assertThat(findMilestone("GENRE_EXPLORER").isUnlocked()).isTrue();
            assertThat(findMilestone("GENRE_MASTER").isUnlocked()).isFalse();
        }

        @Test
        @DisplayName("STREAK_3 unlocked when longest streak is 3 or more")
        void streak3Milestone() {
            YearMonth now = YearMonth.now();
            stubLibrary(List.of(
                    completed("A", 100, null, null, now.minusMonths(2)),
                    completed("B", 100, null, null, now.minusMonths(1)),
                    completed("C", 100, null, null, now)
            ));

            assertThat(findMilestone("STREAK_3").isUnlocked()).isTrue();
            assertThat(findMilestone("STREAK_6").isUnlocked()).isFalse();
        }

        @Test
        @DisplayName("PAGES_1000 unlocked when total pages reach 1000")
        void pages1000Milestone() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("A", 600, null, null, past),
                    completed("B", 400, null, null, past)
            ));

            assertThat(findMilestone("PAGES_1000").isUnlocked()).isTrue();
            assertThat(findMilestone("PAGES_10000").isUnlocked()).isFalse();
        }

        @Test
        @DisplayName("unlockedAt is null for locked milestones")
        void lockedMilestoneHasNullUnlockedAt() {
            stubLibrary(List.of()); // no books → all count-based milestones locked

            analyticsService.getAnalytics(EMAIL).getMilestones().stream()
                    .filter(m -> !m.isUnlocked())
                    .forEach(m -> assertThat(m.getUnlockedAt()).isNull());
        }

        private Milestone findMilestone(String id) {
            return analyticsService.getAnalytics(EMAIL).getMilestones().stream()
                    .filter(m -> m.getId().equals(id))
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Milestone not found: " + id));
        }
    }

    // =========================================================================
    // Year-in-review
    // =========================================================================
    @Nested
    @DisplayName("Year-in-review")
    class YearInReviewTests {

        @Test
        @DisplayName("returns zero-values when no books completed this year")
        void emptyYearInReview() {
            stubLibrary(List.of(
                    completed("Old", 300, null, null, YearMonth.now().minusYears(1))
            ));

            YearInReview yir = analyticsService.getAnalytics(EMAIL).getYearInReview();
            assertThat(yir.getBooksRead()).isZero();
            assertThat(yir.getPagesRead()).isZero();
            assertThat(yir.getTopGenre()).isNull();
            assertThat(yir.getMostProductiveMonth()).isNull();
        }

        @Test
        @DisplayName("identifies top genre for the year")
        void topGenre() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("F1", 100, null, "[\"Fiction\"]",  jan),
                    completed("F2", 100, null, "[\"Fiction\"]",  jan),
                    completed("S1", 100, null, "[\"Science\"]",  jan)
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getYearInReview().getTopGenre())
                    .isEqualTo("Fiction");
        }

        @Test
        @DisplayName("identifies the most productive month for the year")
        void mostProductiveMonth() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            YearMonth feb = YearMonth.of(YearMonth.now().getYear(), 2);
            stubLibrary(List.of(
                    completed("A", 100, null, null, jan),
                    completed("B", 100, null, null, feb),
                    completed("C", 100, null, null, feb)
            ));

            assertThat(analyticsService.getAnalytics(EMAIL).getYearInReview().getMostProductiveMonth())
                    .isEqualTo("February");
        }

        @Test
        @DisplayName("identifies longest and shortest books of the year by page count")
        void longestAndShortestBook() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("Short", 50,  null, null, jan),
                    completed("Long",  800, null, null, jan),
                    completed("Mid",   300, null, null, jan)
            ));

            YearInReview yir = analyticsService.getAnalytics(EMAIL).getYearInReview();
            assertThat(yir.getLongestBook()).isEqualTo(800);
            assertThat(yir.getLongestBookTitle()).isEqualTo("Long");
            assertThat(yir.getShortestBook()).isEqualTo(50);
            assertThat(yir.getShortestBookTitle()).isEqualTo("Short");
        }

        @Test
        @DisplayName("ignores null/zero pageCount books when finding longest/shortest")
        void ignoresNullPageCountForLongestShortest() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("Null Pages", 0, null, null, jan),
                    completed("Real Book",  200,  null, null, jan)
            ));

            YearInReview yir = analyticsService.getAnalytics(EMAIL).getYearInReview();
            assertThat(yir.getLongestBook()).isEqualTo(200);
            assertThat(yir.getShortestBook()).isEqualTo(200);
        }

        @Test
        @DisplayName("returns top 3 authors sorted by books read descending")
        void topAuthors() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("A1", 100, "[\"Alice\"]",   null, jan),
                    completed("A2", 100, "[\"Alice\"]",   null, jan),
                    completed("A3", 100, "[\"Alice\"]",   null, jan),
                    completed("B1", 100, "[\"Bob\"]",     null, jan),
                    completed("B2", 100, "[\"Bob\"]",     null, jan),
                    completed("C1", 100, "[\"Charlie\"]", null, jan),
                    completed("D1", 100, "[\"Dave\"]",    null, jan)
            ));

            List<String> topAuthors = analyticsService.getAnalytics(EMAIL)
                    .getYearInReview().getTopAuthors();
            assertThat(topAuthors).hasSize(3);
            assertThat(topAuthors.get(0)).isEqualTo("Alice");
            assertThat(topAuthors.get(1)).isEqualTo("Bob");
        }

        @Test
        @DisplayName("excludes books with null authors from top-authors calculation")
        void excludesNullAuthors() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("No Author", 100, null,         null, jan),
                    completed("Has Author", 100, "[\"Eve\"]", null, jan)
            ));

            List<String> topAuthors = analyticsService.getAnalytics(EMAIL)
                    .getYearInReview().getTopAuthors();
            assertThat(topAuthors).containsExactly("Eve");
        }

        @Test
        @DisplayName("year field reflects the current calendar year")
        void yearField() {
            stubLibrary(List.of());

            assertThat(analyticsService.getAnalytics(EMAIL).getYearInReview().getYear())
                    .isEqualTo(java.time.LocalDateTime.now().getYear());
        }
    }

    // =========================================================================
    // parseJsonArray — tested indirectly via categories / authors fields
    // =========================================================================
    @Nested
    @DisplayName("parseJsonArray – JSON and fallback parsing")
    class ParseJsonArray {

        @Test
        @DisplayName("parses a valid JSON array for categories")
        void parsesValidJsonArray() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("B", 100, null, "[\"Fiction\", \"Drama\"]", past)
            ));

            // primary category from first element
            assertThat(analyticsService.getAnalytics(EMAIL).getGenreBreakdown().get(0).getGenre())
                    .isEqualTo("Fiction");
        }

        @Test
        @DisplayName("falls back to comma-split when categories is a plain string")
        void commaSplitFallback() {
            YearMonth past = YearMonth.now().minusMonths(1);
            stubLibrary(List.of(
                    completed("B", 100, null, "Fiction, Drama", past)
            ));

            // comma-split → first element is "Fiction"
            assertThat(analyticsService.getAnalytics(EMAIL).getGenreBreakdown().get(0).getGenre())
                    .isEqualTo("Fiction");
        }

        @Test
        @DisplayName("parses a valid JSON array for authors in year-in-review")
        void parsesAuthorsJsonArray() {
            YearMonth jan = YearMonth.of(YearMonth.now().getYear(), 1);
            stubLibrary(List.of(
                    completed("B", 100, "[\"Jane Austen\", \"Charlotte Brontë\"]", null, jan)
            ));

            // primaryAuthor picks the first element
            assertThat(analyticsService.getAnalytics(EMAIL)
                    .getYearInReview().getTopAuthors()).containsExactly("Jane Austen");
        }
    }

    // =========================================================================
    // User not found
    // =========================================================================
    @Test
    @DisplayName("throws RuntimeException when user does not exist")
    void userNotFound() {
        when(userRepository.findByEmail("ghost@x.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> analyticsService.getAnalytics("ghost@x.com"))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("User not found");
    }
}
