package com.fortread.backend.books.library.dto;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ReadingAnalyticsDto {

    // ── Streak ──────────────────────────────────────────────────────────────
    private int currentStreak;       // consecutive months with ≥1 book completed
    private int longestStreak;
    private String lastReadMonth;    // "April 2026"

    // ── Lifetime stats ───────────────────────────────────────────────────────
    private int totalBooksRead;      // COMPLETED count
    private int totalPagesRead;
    private int totalBooksWantToRead;
    private int totalBooksReading;
    private int genresExplored;      // distinct categories across completed books

    // ── This year ────────────────────────────────────────────────────────────
    private int booksThisYear;
    private int pagesThisYear;

    // ── Monthly timeline (last 12 months) ────────────────────────────────────
    private List<MonthlyCount> monthlyBooks; // [{ month:"Apr 2025", count:3 }, ...]

    // ── Genre breakdown ──────────────────────────────────────────────────────
    private List<GenreCount> genreBreakdown; // [{ genre:"Fiction", count:8 }, ...]

    // ── Milestones (badges) ───────────────────────────────────────────────────
    private List<Milestone> milestones;

    // ── Year-in-review (always current year) ─────────────────────────────────
    private YearInReview yearInReview;

    // ── Nested types ─────────────────────────────────────────────────────────

    @Data
    @Builder
    public static class MonthlyCount {
        private String month;   // "Apr 2025"
        private int count;
    }

    @Data
    @Builder
    public static class GenreCount {
        private String genre;
        private int count;
    }

    @Data
    @Builder
    public static class Milestone {
        private String id;           // "FIRST_BOOK", "BOOKS_5", etc.
        private String title;
        private String description;
        private String icon;         // emoji
        private boolean unlocked;
        private String unlockedAt;   // "March 2026" — null if locked
    }

    @Data
    @Builder
    public static class YearInReview {
        private int year;
        private int booksRead;
        private int pagesRead;
        private String topGenre;        // most-read genre this year
        private String mostProductiveMonth; // "March" — month with most completions
        private int longestBook;        // page count of longest book completed this year
        private String longestBookTitle;
        private int shortestBook;
        private String shortestBookTitle;
        private List<String> topAuthors; // top 3 authors by books read this year
    }
}
