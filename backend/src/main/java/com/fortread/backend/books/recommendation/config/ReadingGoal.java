package com.fortread.backend.books.recommendation.config;


import lombok.Getter;

/**
 * Predefined reading goals for goal-oriented book filtering.
 * Each goal has an ID, display label, emoji, description, and
 * a hint used to guide Gemini's query generation.
 *
 * Adding a new goal = add one enum constant. No other changes needed.
 */
@Getter
public enum ReadingGoal {

    BOOST_CREATIVITY(
            "boost-creativity",
            "Boost Creativity",
            "✨",
            "Spark new ideas and unlock creative thinking",
            "books that boost creativity, lateral thinking, artistic practice, and creative problem solving"
    ),
    LEARN_LEADERSHIP(
            "learn-leadership",
            "Learn Leadership",
            "🎯",
            "Develop the skills to lead and inspire others",
            "leadership, management, team building, executive thinking, and inspiring others at work"
    ),
    FIND_ESCAPE(
            "find-escape",
            "Find Escape",
            "🌿",
            "Lose yourself in another world",
            "immersive escapist fiction, fantasy worlds, cozy mysteries, and feel-good stories to unwind"
    ),
    BUILD_HABITS(
            "build-habits",
            "Build Better Habits",
            "⚡",
            "Science-backed strategies for lasting change",
            "habit formation, behaviour change, productivity, self-discipline, and personal improvement"
    ),
    UNDERSTAND_MONEY(
            "understand-money",
            "Understand Money",
            "💰",
            "Master personal finance and investing",
            "personal finance, investing, financial independence, wealth building, and money mindset"
    ),
    REDUCE_STRESS(
            "reduce-stress",
            "Reduce Stress",
            "🧘",
            "Find calm and build resilience",
            "mindfulness, stress reduction, anxiety management, mental wellbeing, and inner peace"
    ),
    THINK_BETTER(
            "think-better",
            "Think Better",
            "🧠",
            "Sharpen critical thinking and decision-making",
            "critical thinking, cognitive biases, decision making, logic, mental models, and clear reasoning"
    ),
    FIND_PURPOSE(
            "find-purpose",
            "Find Purpose",
            "🔭",
            "Discover what drives you",
            "purpose, meaning, ikigai, life philosophy, existential questions, and living intentionally"
    ),
    IMPROVE_RELATIONSHIPS(
            "improve-relationships",
            "Improve Relationships",
            "❤️",
            "Build deeper, more meaningful connections",
            "relationships, communication, empathy, emotional intelligence, and human connection"
    ),
    UNDERSTAND_HISTORY(
            "understand-history",
            "Understand History",
            "📜",
            "Learn from the past to navigate the present",
            "history, historical narrative, forgotten stories, civilisations, and lessons from the past"
    ),
    EXPLORE_SCIENCE(
            "explore-science",
            "Explore Science",
            "🔬",
            "Satisfy your curiosity about how the world works",
            "popular science, physics, biology, technology, astronomy, and the natural world explained simply"
    ),
    SPIRITUAL_GROWTH(
            "spiritual-growth",
            "Spiritual Growth",
            "🕊️",
            "Deepen your inner life and wisdom",
            "spirituality, philosophy of life, wisdom traditions, consciousness, and the search for meaning"
    );

    private final String id;
    private final String label;
    private final String emoji;
    private final String description;
    private final String geminiHint;   // used in Gemini prompt

    ReadingGoal(String id, String label, String emoji,
                String description, String geminiHint) {
        this.id          = id;
        this.label       = label;
        this.emoji       = emoji;
        this.description = description;
        this.geminiHint  = geminiHint;
    }

    public static ReadingGoal fromId(String id) {
        for (ReadingGoal g : values()) {
            if (g.id.equals(id)) return g;
        }
        throw new IllegalArgumentException("Unknown goal id: " + id);
    }
}
