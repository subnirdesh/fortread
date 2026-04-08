package com.fortread.backend.books.library.service;


import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.library.dto.ReadingAnalyticsDto;
import com.fortread.backend.books.library.dto.ReadingAnalyticsDto.*;
import com.fortread.backend.domain.book.entity.UserBook;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import com.fortread.backend.domain.book.repository.UserBookRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReadingAnalyticsServiceImpl implements ReadingAnalyticsService {

    private final UserBookRepository userBookRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yyyy");

    // ─────────────────────────────────────────────────────────────────────────
    //  JSON helpers — categories and authors are stored as JSON array strings
    //  e.g. ["Self-Help / General", "Self-Help / Personal Growth / Success"]
    // ─────────────────────────────────────────────────────────────────────────

    private List<String> parseJsonArray(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            // Fallback: treat as comma-separated plain string
            return Arrays.stream(json.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .collect(Collectors.toList());
        }
    }

    /**
     * Returns the top-level genre segment from the first category.
     * "Self-Help / Personal Growth / Success" → "Self-Help"
     */
    private String primaryCategory(UserBook ub) {
        List<String> cats = parseJsonArray(ub.getBook().getCategories());
        if (cats.isEmpty()) return "Uncategorized";
        String raw = cats.get(0);
        return raw.contains("/") ? raw.split("/")[0].trim() : raw;
    }

    private String primaryAuthor(UserBook ub) {
        List<String> authors = parseJsonArray(ub.getBook().getAuthors());
        return authors.isEmpty() ? null : authors.get(0);
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Main entry point
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    public ReadingAnalyticsDto getAnalytics(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<UserBook> allBooks = userBookRepository.findByUser(user);
        int currentYear = LocalDateTime.now().getYear();

        List<UserBook> completed = allBooks.stream()
                .filter(ub -> ub.getReadingStatus() == ReadingStatus.COMPLETED)
                .sorted(Comparator.comparing(ub -> ub.getUpdatedAt()))
                .toList();

        long readingCount = allBooks.stream()
                .filter(ub -> ub.getReadingStatus() == ReadingStatus.READING)
                .count();

        long wantToReadCount = allBooks.stream()
                .filter(ub -> ub.getReadingStatus() == ReadingStatus.WANT_TO_READ)
                .count();

        // ── Page totals ───────────────────────────────────────────────────────
        int totalPagesRead = completed.stream()
                .mapToInt(ub -> ub.getBook().getPageCount() != null ? ub.getBook().getPageCount() : 0)
                .sum();

        List<UserBook> completedThisYear = completed.stream()
                .filter(ub -> ub.getUpdatedAt().getYear() == currentYear)
                .toList();

        int pagesThisYear = completedThisYear.stream()
                .mapToInt(ub -> ub.getBook().getPageCount() != null ? ub.getBook().getPageCount() : 0)
                .sum();

        // ── Genre breakdown ───────────────────────────────────────────────────
        Map<String, Long> genreMap = completed.stream()
                .collect(Collectors.groupingBy(this::primaryCategory, Collectors.counting()));

        List<GenreCount> genreBreakdown = genreMap.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(8)
                .map(e -> GenreCount.builder()
                        .genre(e.getKey())
                        .count(e.getValue().intValue())
                        .build())
                .toList();

        // ── Monthly timeline (last 12 months) ────────────────────────────────
        YearMonth now = YearMonth.now();
        List<MonthlyCount> monthlyBooks = new ArrayList<>();
        for (int i = 11; i >= 0; i--) {
            YearMonth ym = now.minusMonths(i);
            long count = completed.stream()
                    .filter(ub -> YearMonth.from(ub.getUpdatedAt()).equals(ym))
                    .count();
            monthlyBooks.add(MonthlyCount.builder()
                    .month(ym.format(MONTH_FMT))
                    .count((int) count)
                    .build());
        }

        // ── Streaks ───────────────────────────────────────────────────────────
        int currentStreak = computeCurrentStreak(completed, now);
        int longestStreak  = computeLongestStreak(completed, now);

        String lastReadMonth = completed.isEmpty() ? null
                : YearMonth.from(completed.get(completed.size() - 1).getUpdatedAt()).format(MONTH_FMT);

        // ── Milestones + year-in-review ───────────────────────────────────────
        List<Milestone> milestones = buildMilestones(completed, genreMap, longestStreak, totalPagesRead);
        YearInReview yearInReview  = buildYearInReview(completedThisYear, currentYear, pagesThisYear);

        return ReadingAnalyticsDto.builder()
                .currentStreak(currentStreak)
                .longestStreak(longestStreak)
                .lastReadMonth(lastReadMonth)
                .totalBooksRead(completed.size())
                .totalPagesRead(totalPagesRead)
                .totalBooksWantToRead((int) wantToReadCount)
                .totalBooksReading((int) readingCount)
                .genresExplored(genreMap.size())
                .booksThisYear(completedThisYear.size())
                .pagesThisYear(pagesThisYear)
                .monthlyBooks(monthlyBooks)
                .genreBreakdown(genreBreakdown)
                .milestones(milestones)
                .yearInReview(yearInReview)
                .build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Streak helpers
    // ─────────────────────────────────────────────────────────────────────────

    private int computeCurrentStreak(List<UserBook> completed, YearMonth now) {
        int streak = 0;
        for (int i = 0; i < 24; i++) {
            YearMonth ym = now.minusMonths(i);
            boolean hasBook = completed.stream()
                    .anyMatch(ub -> YearMonth.from(ub.getUpdatedAt()).equals(ym));
            if (hasBook) {
                streak++;
            } else {
                if (i > 0) break; // Allow current month to be empty before breaking
            }
        }
        return streak;
    }

    private int computeLongestStreak(List<UserBook> completed, YearMonth now) {
        if (completed.isEmpty()) return 0;
        YearMonth first = YearMonth.from(completed.get(0).getUpdatedAt());
        long totalMonths = first.until(now, ChronoUnit.MONTHS) + 1;
        int longest = 0;
        int running = 0;
        for (long i = 0; i < totalMonths; i++) {
            YearMonth ym = first.plusMonths(i);
            boolean hasBook = completed.stream()
                    .anyMatch(ub -> YearMonth.from(ub.getUpdatedAt()).equals(ym));
            if (hasBook) {
                running++;
                longest = Math.max(longest, running);
            } else {
                running = 0;
            }
        }
        return longest;
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Milestones
    // ─────────────────────────────────────────────────────────────────────────

    private List<Milestone> buildMilestones(List<UserBook> completed,
                                            Map<String, Long> genreMap,
                                            int longestStreak,
                                            int totalPages) {
        int total = completed.size();
        List<Milestone> milestones = new ArrayList<>();

        milestones.add(badge("FIRST_BOOK",    "First Page Turned",   "Complete your first book",            "📖", total >= 1,   nthMonth(completed, 0)));
        milestones.add(badge("BOOKS_5",       "The Bookworm",        "Complete 5 books",                    "🐛", total >= 5,   nthMonth(completed, 4)));
        milestones.add(badge("BOOKS_10",      "Double Digits",       "Complete 10 books",                   "🔟", total >= 10,  nthMonth(completed, 9)));
        milestones.add(badge("BOOKS_25",      "Quarter Century",     "Complete 25 books",                   "🏆", total >= 25,  nthMonth(completed, 24)));
        milestones.add(badge("BOOKS_50",      "Half Century",        "Complete 50 books",                   "🌟", total >= 50,  nthMonth(completed, 49)));
        milestones.add(badge("BOOKS_100",     "The Centurion",       "Complete 100 books",                  "💯", total >= 100, nthMonth(completed, 99)));
        milestones.add(badge("GENRE_EXPLORER","Genre Explorer",      "Read books from 5 different genres",  "🗺️", genreMap.size() >= 5,  null));
        milestones.add(badge("GENRE_MASTER",  "Genre Master",        "Read books from 10 different genres", "🎭", genreMap.size() >= 10, null));
        milestones.add(badge("STREAK_3",      "Consistent Reader",   "Read for 3 consecutive months",       "🔥", longestStreak >= 3,  null));
        milestones.add(badge("STREAK_6",      "Half-Year Habit",     "Read for 6 consecutive months",       "🚀", longestStreak >= 6,  null));
        milestones.add(badge("STREAK_12",     "Year-Round Reader",   "Read every month for a full year",    "👑", longestStreak >= 12, null));
        milestones.add(badge("PAGES_1000",    "A Thousand Pages",    "Read 1,000 pages total",              "📚", totalPages >= 1000,  null));
        milestones.add(badge("PAGES_10000",   "Ten Thousand Pages",  "Read 10,000 pages total",             "🏔️", totalPages >= 10000, null));

        return milestones;
    }

    private Milestone badge(String id, String title, String desc, String icon,
                            boolean unlocked, String unlockedAt) {
        return Milestone.builder()
                .id(id).title(title).description(desc).icon(icon)
                .unlocked(unlocked)
                .unlockedAt(unlocked ? unlockedAt : null)
                .build();
    }

    private String nthMonth(List<UserBook> completed, int index) {
        if (index >= completed.size()) return null;
        return YearMonth.from(completed.get(index).getUpdatedAt()).format(MONTH_FMT);
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Year-in-review
    // ─────────────────────────────────────────────────────────────────────────

    private YearInReview buildYearInReview(List<UserBook> completedThisYear,
                                           int year, int pagesThisYear) {
        if (completedThisYear.isEmpty()) {
            return YearInReview.builder().year(year).booksRead(0).pagesRead(0).build();
        }

        String topGenre = completedThisYear.stream()
                .collect(Collectors.groupingBy(this::primaryCategory, Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);

        String mostProductiveMonth = completedThisYear.stream()
                .collect(Collectors.groupingBy(
                        ub -> ub.getUpdatedAt().getMonth(), Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(e -> e.getKey().getDisplayName(TextStyle.FULL, Locale.ENGLISH))
                .orElse(null);

        List<UserBook> withPages = completedThisYear.stream()
                .filter(ub -> ub.getBook().getPageCount() != null && ub.getBook().getPageCount() > 0)
                .toList();

        UserBook longestBook  = withPages.stream().max(Comparator.comparingInt(ub -> ub.getBook().getPageCount())).orElse(null);
        UserBook shortestBook = withPages.stream().min(Comparator.comparingInt(ub -> ub.getBook().getPageCount())).orElse(null);

        List<String> topAuthors = completedThisYear.stream()
                .map(this::primaryAuthor)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(a -> a, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(3)
                .map(Map.Entry::getKey)
                .toList();

        return YearInReview.builder()
                .year(year)
                .booksRead(completedThisYear.size())
                .pagesRead(pagesThisYear)
                .topGenre(topGenre)
                .mostProductiveMonth(mostProductiveMonth)
                .longestBook(longestBook   != null ? longestBook.getBook().getPageCount()   : 0)
                .longestBookTitle(longestBook   != null ? longestBook.getBook().getTitle()   : null)
                .shortestBook(shortestBook != null ? shortestBook.getBook().getPageCount()  : 0)
                .shortestBookTitle(shortestBook != null ? shortestBook.getBook().getTitle() : null)
                .topAuthors(topAuthors)
                .build();
    }
}