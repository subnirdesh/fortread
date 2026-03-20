import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Search, BookOpen, Sparkles, SlidersHorizontal,
  ChevronDown, ChevronUp, X, ArrowRight,
  Flame, Clock, Star, TrendingUp,
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import bookService from '../services/bookSearchService';
import recommendationService from '../services/recommendationService';

const MOODS = [
  'Light & funny', 'Emotional', 'Thrilling', 'Hopeful',
  'Calming', 'Adventurous', 'Romantic', 'Mind-expanding',
];

const SHELF_META = {
  TRENDING:       { icon: <Flame className="h-4 w-4" />,      accent: '#e11d48', light: '#fff1f2' },
  QUICK_READS:    { icon: <Clock className="h-4 w-4" />,      accent: '#7c3aed', light: '#f5f3ff' },
  ACCLAIMED:      { icon: <Star className="h-4 w-4" />,       accent: '#0369a1', light: '#f0f9ff' },
  MIND_EXPANDING: { icon: <TrendingUp className="h-4 w-4" />, accent: '#047857', light: '#f0fdf4' },
  AI_CURATED:     { icon: <Sparkles className="h-4 w-4" />,   accent: '#7c3aed', light: '#f5f3ff' },
};

const BookCard = ({ book, matchTag, accent = '#6366f1', onNavigate }) => (
  <div onClick={() => onNavigate(book.googleBooksId)}
    className="group cursor-pointer flex-shrink-0" style={{ width: '148px' }}>
    <div className="relative mb-3 overflow-hidden rounded-xl shadow-md transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1"
      style={{ aspectRatio: '2/3' }}>
      {book.coverImage ? (
        <img src={book.coverImage} alt={book.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-100">
          <BookOpen className="h-10 w-10 text-indigo-300" />
        </div>
      )}
      {matchTag && (
        <div className="absolute bottom-2 left-2">
          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm"
            style={{ background: accent + '22', color: accent, border: `1px solid ${accent}44` }}>
            {matchTag}
          </span>
        </div>
      )}
    </div>
    <h4 className="text-xs font-semibold text-gray-900 line-clamp-2 leading-tight mb-0.5">{book.title}</h4>
    <p className="text-[11px] text-gray-400 line-clamp-1">{book.authors?.slice(0, 1).join(', ')}</p>
  </div>
);

const ShelfSkeleton = () => (
  <div className="flex gap-4 overflow-hidden">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="flex-shrink-0" style={{ width: '148px' }}>
        <div className="rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse mb-3" style={{ aspectRatio: '2/3' }} />
        <div className="h-3 bg-gray-200 rounded animate-pulse mb-1.5 w-4/5" />
        <div className="h-2.5 bg-gray-100 rounded animate-pulse w-3/5" />
      </div>
    ))}
  </div>
);

const ShelfRow = ({ shelf, loading, navigate }) => {
  const meta = SHELF_META[shelf.shelfType] || SHELF_META.AI_CURATED;
  return (
    <div className="mb-12">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg flex-shrink-0"
            style={{ background: meta.light, color: meta.accent }}>
            {meta.icon}
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">{shelf.title}</h3>
            {shelf.subtitle && <p className="text-xs text-gray-400 mt-0.5">{shelf.subtitle}</p>}
          </div>
        </div>
        <button className="flex items-center gap-1 text-xs font-medium text-indigo-500 hover:text-indigo-700 transition-colors flex-shrink-0 ml-4">
          See all <ArrowRight className="h-3 w-3" />
        </button>
      </div>
      {loading ? <ShelfSkeleton /> : shelf.books?.length > 0 ? (
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
          {shelf.books.map((book) => (
            <BookCard key={book.googleBooksId} book={book}
              matchTag={shelf.matchTag} accent={meta.accent}
              onNavigate={navigate} />
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3 py-6 text-sm text-gray-400">
          <BookOpen className="h-5 w-5" /> No books found for this shelf right now.
        </div>
      )}
    </div>
  );
};

const DiscoverPage = () => {
  const navigate = useNavigate();
  const aiRef = useRef(null);
  const [activeTab, setActiveTab] = useState('discover');

  // Discover state
  const [prompt, setPrompt] = useState('');
  const [selectedMood, setSelectedMood] = useState(null);
  const [aiShelf, setAiShelf] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [staticShelves, setStaticShelves] = useState([]);
  const [shelvesLoading, setShelvesLoading] = useState(true);

  // Search state
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [searchType, setSearchType] = useState('ALL');
  const [category, setCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('RELEVANCE');
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters = searchType !== 'ALL' || category || sortOrder !== 'RELEVANCE';

  useEffect(() => {
    const load = async () => {
      setShelvesLoading(true);
      try {
        const data = await recommendationService.getStaticShelves();
        setStaticShelves(data.staticShelves || []);
      } catch { setStaticShelves([]); }
      finally { setShelvesLoading(false); }
    };
    load();
  }, []);

  const handleDiscover = async (overridePrompt) => {
    const text = (overridePrompt || prompt).trim();
    if (!text) return;
    setAiLoading(true);
    setAiError(null);
    setAiShelf(null);
    try {
      const data = await recommendationService.discover(text);
      setAiShelf(data.aiShelf);
      setTimeout(() => aiRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch { setAiError('Could not process your request. Please try again.'); }
    finally { setAiLoading(false); }
  };

  const handleMoodClick = (mood) => {
    setSelectedMood(mood);
    setPrompt(mood);
    handleDiscover(mood);
  };

  const handleSearch = async (page = 0) => {
    if (!query.trim()) { setSearchError('Please enter a search term'); return; }
    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const filters = { searchType, sortOrder };
      if (category) filters.category = category;
      const results = await bookService.searchBooks(query, page, 12, filters);
      setBooks(results.items || []);
      setCurrentPage(results.page);
      setTotalPages(results.totalPages);
      setTotalElements(results.totalElements);
    } catch { setSearchError('Failed to search books. Please try again.'); setBooks([]); }
    finally { setSearchLoading(false); }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      <Header />
      <main className="flex-1">

        {/* Hero */}
        <section className="relative overflow-hidden px-4 pb-10 pt-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/20 via-purple-400/15 to-pink-400/10 blur-3xl" />
            <div className="absolute bottom-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-400/15 to-purple-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-8 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700 backdrop-blur-sm">
                <Sparkles className="h-3 w-3 text-indigo-500" /> AI-powered book discovery
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
                <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Discover
                </span>
              </h1>
              <p className="max-w-2xl text-lg text-gray-600">
                Tell us how you feel — we'll find exactly what you need to read right now.
              </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit mb-8">
              {[{ id: 'discover', label: '✦ Curate for me' }, { id: 'search', label: '⌕ Search books' }].map(({ id, label }) => (
                <button key={id} onClick={() => setActiveTab(id)}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    activeTab === id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {/* Discover panel */}
            {activeTab === 'discover' && (
              <div className="max-w-3xl space-y-4">
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-400" />
                    <input type="text" value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleDiscover()}
                      placeholder="e.g. I'm burnt out and need something light and funny..."
                      className="w-full h-12 pl-11 pr-4 rounded-xl border border-indigo-200 bg-white/90 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 shadow-sm transition-all" />
                  </div>
                  <Button onClick={() => handleDiscover()} disabled={aiLoading || !prompt.trim()}
                    className="h-12 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white text-sm font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100 whitespace-nowrap">
                    {aiLoading ? (
                      <span className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                        Finding...
                      </span>
                    ) : 'Curate for me'}
                  </Button>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-2.5 font-medium uppercase tracking-wider">Or pick a mood</p>
                  <div className="flex flex-wrap gap-2">
                    {MOODS.map((mood) => (
                      <button key={mood} onClick={() => handleMoodClick(mood)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all duration-150 ${
                          selectedMood === mood
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                            : 'bg-white text-gray-600 border-indigo-100 hover:border-indigo-300 hover:text-indigo-600'
                        }`}>
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Search panel */}
            {activeTab === 'search' && (
              <div className="max-w-4xl space-y-4">
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input type="text" placeholder="Search by title, author, ISBN..."
                      value={query} onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearch(0)}
                      className="h-12 pl-12 text-base border-indigo-200 bg-white/80 backdrop-blur-sm focus:border-indigo-400 rounded-xl shadow-sm text-gray-900 placeholder:text-gray-500"
                      disabled={searchLoading} />
                  </div>
                  <Button onClick={() => handleSearch(0)} disabled={searchLoading || !query.trim()}
                    className="h-12 gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-6 text-base font-semibold text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100">
                    {searchLoading ? (
                      <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Searching</>
                    ) : (
                      <><Search className="h-4 w-4" />Search</>
                    )}
                  </Button>
                </div>

                <Button onClick={() => setShowFilters(!showFilters)} variant="ghost"
                  className="h-10 gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg">
                  <SlidersHorizontal className="h-4 w-4" />
                  Advanced Filters
                  {hasActiveFilters && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-xs text-white">
                      {[searchType !== 'ALL', category, sortOrder !== 'RELEVANCE'].filter(Boolean).length}
                    </span>
                  )}
                  {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>

                {showFilters && (
                  <Card className="border border-indigo-100 bg-white/80 backdrop-blur-sm p-5 shadow-lg">
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                          { label: 'Search in', value: searchType, onChange: setSearchType, options: [['ALL','All Fields'],['TITLE','Title'],['AUTHOR','Author'],['ISBN','ISBN']] },
                          { label: 'Category',  value: category,    onChange: setCategory,    placeholder: 'All Categories', options: [['fiction','Fiction'],['computers','Computers'],['business','Business'],['science','Science'],['history','History'],['biography','Biography']] },
                          { label: 'Sort by',   value: sortOrder,   onChange: setSortOrder,   options: [['RELEVANCE','Relevance'],['NEWEST','Newest First'],['OLDEST','Oldest First']] },
                        ].map(({ label, value, onChange, options, placeholder }) => (
                          <div key={label} className="space-y-2">
                            <label className="text-sm text-gray-600 font-medium">{label}</label>
                            <Select value={value} onValueChange={onChange}>
                              <SelectTrigger className="h-10 border-indigo-200 bg-white text-sm rounded-lg text-gray-900">
                                <SelectValue placeholder={placeholder} />
                              </SelectTrigger>
                              <SelectContent className="bg-white border-indigo-100 rounded-lg">
                                {options.map(([val, lbl]) => (
                                  <SelectItem key={val} value={val} className="text-gray-900">{lbl}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ))}
                      </div>
                      {hasActiveFilters && (
                        <div className="flex items-center justify-between pt-3 border-t border-indigo-100">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-gray-600 font-medium">Active:</span>
                            {searchType !== 'ALL' && <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">{searchType}<X className="h-3 w-3 cursor-pointer" onClick={() => setSearchType('ALL')} /></span>}
                            {category && <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">{category}<X className="h-3 w-3 cursor-pointer" onClick={() => setCategory('')} /></span>}
                            {sortOrder !== 'RELEVANCE' && <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-3 py-1 text-xs font-medium text-pink-700">{sortOrder}<X className="h-3 w-3 cursor-pointer" onClick={() => setSortOrder('RELEVANCE')} /></span>}
                          </div>
                          <Button onClick={() => { setSearchType('ALL'); setCategory(''); setSortOrder('RELEVANCE'); }} variant="ghost" className="h-9 text-indigo-600 hover:bg-indigo-50 text-sm font-medium rounded-lg">Reset All</Button>
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Discover shelves */}
        {activeTab === 'discover' && (
          <section className="px-4 pb-20 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              {(aiLoading || aiShelf || aiError) && (
                <div ref={aiRef}>
                  <div className="h-px bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200 mb-10" />
                  {aiError && <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 mb-10">{aiError}</div>}
                  {(aiLoading || aiShelf) && (
                    <ShelfRow
                      shelf={aiShelf || { title: '', subtitle: '', books: [], shelfType: 'AI_CURATED' }}
                      loading={aiLoading}
                      navigate={(id) => navigate(`/books/${id}`)} />
                  )}
                  <div className="h-px bg-gradient-to-r from-indigo-100 via-purple-100 to-transparent mb-12" />
                </div>
              )}

              {shelvesLoading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="mb-12">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="h-8 w-8 rounded-lg bg-gray-100 animate-pulse" />
                      <div>
                        <div className="h-4 w-48 bg-gray-200 rounded animate-pulse mb-1.5" />
                        <div className="h-3 w-64 bg-gray-100 rounded animate-pulse" />
                      </div>
                    </div>
                    <ShelfSkeleton />
                  </div>
                ))
              ) : (
                staticShelves.map((shelf) => (
                  <ShelfRow key={shelf.shelfType} shelf={shelf} loading={false}
                    navigate={(id) => navigate(`/books/${id}`)} />
                ))
              )}
            </div>
          </section>
        )}

        {/* Search results */}
        {activeTab === 'search' && (
          <section className="px-4 pb-20 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl space-y-8">
              {searchError && <div className="rounded-xl border border-red-200 bg-red-50 p-4"><p className="text-sm text-red-700">{searchError}</p></div>}

              {hasSearched && !searchLoading && !searchError && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600">
                    {totalElements > 0 ? <>Found <span className="font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{totalElements.toLocaleString()}</span> results for "<span className="font-medium text-gray-900">{query}</span>"</> : <>No books found for "{query}"</>}
                  </p>
                  {totalElements > 0 && <p className="text-xs text-gray-500">Page {currentPage + 1} of {totalPages}</p>}
                </div>
              )}

              {searchLoading && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="relative mb-4 h-16 w-16">
                    <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
                    <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
                  </div>
                  <p className="text-sm text-gray-600">Searching books...</p>
                </div>
              )}

              {!searchLoading && books.length > 0 && (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {books.map((book) => (
                      <Card key={book.googleBooksId}
                        className="group cursor-pointer overflow-hidden border border-indigo-100 bg-white/80 backdrop-blur-sm p-3 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:border-indigo-300"
                        onClick={() => navigate(`/books/${book.googleBooksId}`)}>
                        <div className="mb-3 aspect-[2/3] overflow-hidden rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50">
                          {book.coverImage ? (
                            <img src={book.coverImage} alt={book.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center"><BookOpen className="h-12 w-12 text-indigo-300" /></div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <h3 className="min-h-[2.5rem] text-sm font-semibold leading-tight text-gray-900 line-clamp-2">{book.title}</h3>
                          {book.authors?.length > 0 && <p className="text-xs text-gray-600 line-clamp-1">{book.authors.slice(0, 2).join(', ')}</p>}
                        </div>
                      </Card>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-4 pt-4">
                      <Button onClick={() => handleSearch(currentPage - 1)} disabled={currentPage === 0}
                        variant="outline" className="h-11 gap-2 rounded-lg border-2 border-indigo-200 bg-white px-6 font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-30">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        Previous
                      </Button>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <span>Page</span>
                        <span className="font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{currentPage + 1}</span>
                        <span>of</span>
                        <span className="font-semibold text-gray-900">{totalPages}</span>
                      </div>
                      <Button onClick={() => handleSearch(currentPage + 1)} disabled={currentPage >= totalPages - 1}
                        variant="outline" className="h-11 gap-2 rounded-lg border-2 border-indigo-200 bg-white px-6 font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-30">
                        Next
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                      </Button>
                    </div>
                  )}
                </>
              )}

              {!searchLoading && hasSearched && books.length === 0 && !searchError && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100">
                    <Search className="h-10 w-10 text-indigo-400" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold text-gray-900">No books found</h3>
                  <p className="max-w-md text-center text-sm text-gray-600">Try adjusting your filters or searching with different keywords</p>
                </div>
              )}

              {!searchLoading && !hasSearched && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-indigo-500/25">
                    <BookOpen className="h-12 w-12 text-white" />
                  </div>
                  <h3 className="mb-2 text-2xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">Start exploring</h3>
                  <p className="max-w-md text-center text-sm text-gray-700">Search for your next favourite book using our advanced filters</p>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default DiscoverPage;