import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = import.meta.env.VITE_TMDB_BASE_URL;
const IMG_URL_SMALL = "https://image.tmdb.org/t/p/w500";

// --- CSS INJECTION FOR THIS PAGE ---
const searchStyles = `
  html, body, #root {
    overflow-y: auto;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE */
  }
  ::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }
  /* Hide number input spinners */
  input[type=number]::-webkit-inner-spin-button, 
  input[type=number]::-webkit-outer-spin-button { 
    -webkit-appearance: none; 
    margin: 0; 
  }
  input[type=number] {
    -moz-appearance: textfield; /* Firefox */
  }
  /* Custom select arrow positioning */
  select.custom-select {
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
    background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12"><path fill="white" d="M6 9L1 4h10z"/></svg>');
    background-repeat: no-repeat;
    background-position: right 0.3rem center;
    padding-right: 5rem;
  }
`;

const GENRE_MAP = {
    "action": 28, "adventure": 12, "animation": 16, "comedy": 35,
    "crime": 80, "documentary": 99, "drama": 18, "family": 10751,
    "fantasy": 14, "history": 36, "horror": 27, "music": 10402,
    "mystery": 9648, "romance": 10749, "scifi": 878, "sci-fi": 878,
    "thriller": 53, "war": 10752, "western": 37
};

const MiniFaceIcon = ({ gradient }) => (
    <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center relative`}>
        <div className="absolute top-[30%] w-full flex justify-between px-[20%]">
            <div className="w-1.5 h-1.5 bg-white rounded-full shadow-sm"></div>
            <div className="w-1.5 h-1.5 bg-white rounded-full shadow-sm"></div>
        </div>
        <svg className="absolute bottom-[20%] w-[60%]" viewBox="0 0 100 50">
            <path d="M10 10 Q 50 60 90 10" fill="none" stroke="white" strokeWidth="10" strokeLinecap="round" />
        </svg>
    </div>
);

const NavLink = ({ to, label }) => {
    const location = useLocation();
    const isActive = location.pathname === to;
    return (
        <Link to={to} className="relative group py-1.5 text-white font-medium hover:text-gray-300 transition text-sm">
            {label}
            <span className={`absolute bottom-0 left-0 w-full h-[2px] bg-blue-600 transform transition-transform duration-300 origin-left ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}></span>
        </Link>
    );
};

const extractEntities = (query) => {
    const lowerQ = query.toLowerCase();
    let detectedGenre = null;
    let detectedYear = null;
    let cleanQuery = lowerQ;

    const yearMatch = lowerQ.match(/\b(19|20)\d{2}\b/);
    if (yearMatch) {
        detectedYear = yearMatch[0];
        cleanQuery = cleanQuery.replace(yearMatch[0], "").trim();
    }

    Object.keys(GENRE_MAP).forEach(key => {
        if (lowerQ.includes(key)) detectedGenre = GENRE_MAP[key];
    });

    return { cleanQuery, detectedYear, detectedGenre };
};

const calculateScore = (item, query) => {
    let score = 0;
    const lowerTitle = (item.title || item.name || '').toLowerCase();
    const lowerQuery = query.toLowerCase();

    if (lowerTitle === lowerQuery) score += 35;
    else if (lowerTitle.startsWith(lowerQuery)) score += 25;
    else if (lowerTitle.includes(lowerQuery)) score += 15;

    const popScore = Math.min(item.popularity || 0, 300) / 300;
    score += popScore * 35;

    const revenue = item.revenue || 0;
    const revScore = Math.min(revenue, 1000000000) / 1000000000;
    score += revScore * 20;

    const dateStr = item.release_date || item.first_air_date;
    if (dateStr) {
        const year = parseInt(dateStr.split('-')[0]);
        const currentYear = new Date().getFullYear();
        if (year === currentYear) score += 10;
        else if (year > currentYear - 5) score += 5;
    }

    return score;
};

const Search = ({ onOpenModal }) => {
    const navigate = useNavigate();
    const [query, setQuery] = useState(() => sessionStorage.getItem('jflix_search_query') || '');
    const [searchType, setSearchType] = useState('multi'); // 'multi', 'movie', 'tv'
    const [selectedGenre, setSelectedGenre] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [sortBy, setSortBy] = useState('popularity.desc'); // 'popularity.desc', 'vote_average.desc', 'revenue.desc'

    const [results, setResults] = useState([]);
    const [collections, setCollections] = useState([]);
    const [related, setRelated] = useState([]);
    const [defaultContent, setDefaultContent] = useState([]);
    const [activeProfile, setActiveProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [nextPage, setNextPage] = useState(4); // Start at 4 because initial load fetches 1, 2, 3

    const handleQueryChange = (e) => {
        const val = e.target.value;
        setQuery(val);
        sessionStorage.setItem('jflix_search_query', val);
    };

    // Reset filters when query changes significantly (optional, but keeps UI clean)
    // For now, we keep filters persistent as user might want to search "Avatar" and then filter by "Year".

    useEffect(() => {
        // Inject Styles
        const styleSheet = document.createElement("style");
        styleSheet.innerText = searchStyles;
        document.head.appendChild(styleSheet);

        const storedActive = JSON.parse(localStorage.getItem('jflix_active_profile'));
        if (storedActive) setActiveProfile(storedActive);

        const fetchDefault = async () => {
            try {
                const response = await axios.get(`${BASE_URL}/trending/all/week`, {
                    params: { api_key: API_KEY, language: 'en-US' }
                });
                setDefaultContent(response.data.results);
            } catch (e) { console.error(e); }
        };
        fetchDefault();

        return () => document.head.removeChild(styleSheet);
    }, []);

    useEffect(() => {
        const performSearch = async () => {
            setIsLoading(true);
            setCollections([]); // Clear collections in advanced mode to focus on grid results
            setRelated([]);
            setNextPage(4); // Reset pagination

            try {
                let fetchedResults = [];

                // --- SCENARIO A: TEXT SEARCH (Client-side filtering) ---
                if (query.trim().length > 0) {
                    const { cleanQuery, detectedYear } = extractEntities(query);
                    // Use detected year from text if explicit year filter is not set
                    const yearToUse = selectedYear || detectedYear;

                    const endpoint = searchType === 'multi' ? 'multi' : searchType;

                    // Fetch 3 pages to get ~60 results
                    const pagePromises = [1, 2, 3].map(page =>
                        axios.get(`${BASE_URL}/search/${endpoint}`, {
                            params: {
                                api_key: API_KEY,
                                query: cleanQuery,
                                include_adult: false,
                                language: 'en-US',
                                year: yearToUse, // TMDB supports year param for search
                                page: page
                            }
                        }).then(res => res.data.results).catch(() => [])
                    );

                    const pagesResults = await Promise.all(pagePromises);
                    fetchedResults = pagesResults.flat();

                    // Client-side Filtering
                    if (selectedGenre) {
                        fetchedResults = fetchedResults.filter(item => item.genre_ids && item.genre_ids.includes(parseInt(selectedGenre)));
                    }
                    if (searchType !== 'multi') {
                        fetchedResults = fetchedResults.filter(item => item.media_type === searchType || (searchType === 'movie' ? !item.first_air_date : item.first_air_date));
                    }

                    // Client-side Sorting
                    fetchedResults.sort((a, b) => {
                        if (sortBy === 'vote_average.desc') return (b.vote_average || 0) - (a.vote_average || 0);
                        if (sortBy === 'revenue.desc') {
                            // Revenue is not always available in search results, might need popularity as proxy or just rely on what we have
                            // For search results, popularity is often a good proxy for "box office" success if revenue isn't explicit
                            return (b.popularity || 0) - (a.popularity || 0);
                        }
                        // Default: Popularity (and custom score relevance)
                        const scoreA = calculateScore(a, cleanQuery);
                        const scoreB = calculateScore(b, cleanQuery);
                        return scoreB - scoreA;
                    });

                }
                // --- SCENARIO B: DISCOVER MODE (Server-side filtering) ---
                else {
                    // Discover API requires specific type (movie or tv). 'multi' isn't supported directly.
                    // If 'multi' is selected, we'll default to 'movie' for discover or fetch both?
                    // Let's fetch based on selection, default to movie if multi.
                    const typeToDiscover = searchType === 'multi' ? 'movie' : searchType;

                    const params = {
                        api_key: API_KEY,
                        sort_by: sortBy,
                        include_adult: false,
                        language: 'en-US',
                        'vote_count.gte': 50 // Filter out junk
                    };

                    if (selectedGenre) params.with_genres = selectedGenre;
                    if (selectedYear) {
                        if (typeToDiscover === 'movie') params.primary_release_year = selectedYear;
                        else params.first_air_date_year = selectedYear;
                    }

                    // Fetch 3 pages
                    const pagePromises = [1, 2, 3].map(page =>
                        axios.get(`${BASE_URL}/discover/${typeToDiscover}`, {
                            params: { ...params, page }
                        }).then(res => res.data.results).catch(() => [])
                    );

                    const pagesResults = await Promise.all(pagePromises);
                    fetchedResults = pagesResults.flat().map(item => ({ ...item, media_type: typeToDiscover }));
                }

                // Filter out people and items without posters, and remove duplicates
                const validResults = fetchedResults.filter(i => i.media_type !== 'person' && i.poster_path);
                const uniqueResults = Array.from(new Map(validResults.map(item => [item.id, item])).values());

                setResults(uniqueResults);

            } catch (error) {
                console.error("Search Error:", error);
            } finally {
                setIsLoading(false);
            }
        };

        const timeoutId = setTimeout(() => {
            performSearch();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [query, searchType, selectedGenre, selectedYear, sortBy]);

    const handleLoadMore = async () => {
        setIsLoadingMore(true);
        try {
            let newResults = [];
            const pagesToFetch = [nextPage, nextPage + 1, nextPage + 2];

            if (query.trim().length > 0) {
                // Text Search Load More
                const { cleanQuery, detectedYear } = extractEntities(query);
                const yearToUse = selectedYear || detectedYear;
                const endpoint = searchType === 'multi' ? 'multi' : searchType;

                const pagePromises = pagesToFetch.map(page =>
                    axios.get(`${BASE_URL}/search/${endpoint}`, {
                        params: {
                            api_key: API_KEY,
                            query: cleanQuery,
                            include_adult: false,
                            language: 'en-US',
                            year: yearToUse,
                            page: page
                        }
                    }).then(res => res.data.results).catch(() => [])
                );

                const pagesResults = await Promise.all(pagePromises);
                newResults = pagesResults.flat();

                // Apply same client-side filters
                if (selectedGenre) {
                    newResults = newResults.filter(item => item.genre_ids && item.genre_ids.includes(parseInt(selectedGenre)));
                }
                if (searchType !== 'multi') {
                    newResults = newResults.filter(item => item.media_type === searchType || (searchType === 'movie' ? !item.first_air_date : item.first_air_date));
                }

                // Apply same sorting
                newResults.sort((a, b) => {
                    if (sortBy === 'vote_average.desc') return (b.vote_average || 0) - (a.vote_average || 0);
                    if (sortBy === 'revenue.desc') return (b.popularity || 0) - (a.popularity || 0);
                    const scoreA = calculateScore(a, cleanQuery);
                    const scoreB = calculateScore(b, cleanQuery);
                    return scoreB - scoreA;
                });

            } else {
                // Discover Mode Load More
                const typeToDiscover = searchType === 'multi' ? 'movie' : searchType;
                const params = {
                    api_key: API_KEY,
                    sort_by: sortBy,
                    include_adult: false,
                    language: 'en-US',
                    'vote_count.gte': 50
                };
                if (selectedGenre) params.with_genres = selectedGenre;
                if (selectedYear) {
                    if (typeToDiscover === 'movie') params.primary_release_year = selectedYear;
                    else params.first_air_date_year = selectedYear;
                }

                const pagePromises = pagesToFetch.map(page =>
                    axios.get(`${BASE_URL}/discover/${typeToDiscover}`, {
                        params: { ...params, page }
                    }).then(res => res.data.results).catch(() => [])
                );

                const pagesResults = await Promise.all(pagePromises);
                newResults = pagesResults.flat().map(item => ({ ...item, media_type: typeToDiscover }));
            }

            const validNewResults = newResults.filter(i => i.media_type !== 'person' && i.poster_path);

            setResults(prev => {
                const combined = [...prev, ...validNewResults];
                // Remove duplicates
                return Array.from(new Map(combined.map(item => [item.id, item])).values());
            });

            setNextPage(prev => prev + 3);

        } catch (error) {
            console.error("Load More Error:", error);
        } finally {
            setIsLoadingMore(false);
        }
    };

    const isSearching = query.length > 0 || selectedGenre || selectedYear || searchType !== 'multi';

    return (
        <div className="min-h-screen bg-[#141414] text-white animate-fade-in">

            {/* HEADER */}
            <header className="fixed top-0 w-full z-50 bg-[#141414]/95 backdrop-blur-md border-b border-gray-800 shadow-md">
                <div className="flex items-center justify-between h-16 pl-4 md:pl-12 pr-48">
                    <div className="flex items-center gap-6 md:gap-10">
                        <Link to="/browse"><h1 className="text-2xl md:text-3xl font-bold text-blue-600 tracking-tighter uppercase cursor-pointer">JFLIX</h1></Link>
                        <nav className="hidden md:flex items-center gap-6">
                            <NavLink to="/browse" label="Home" />
                            <NavLink to="/tv-shows" label="TV Shows" />
                            <NavLink to="/movies" label="Movies" />
                            <NavLink to="/for-you" label="For You" />
                            <NavLink to="/my-list" label="My List" />
                        </nav>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* SEARCH INPUT */}
                        <div className="flex items-center bg-black border border-gray-700 focus-within:border-blue-600 rounded px-3 py-1.5 w-64 transition-all relative z-[60]" style={{ WebkitAppRegion: 'no-drag' }}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            <input
                                type="text"
                                placeholder="Search titles..."
                                className="bg-transparent border-none outline-none text-white w-full placeholder-gray-500 text-sm"
                                value={query}
                                onChange={handleQueryChange}
                                autoFocus
                            />
                            {query && <button onClick={() => handleQueryChange({ target: { value: '' } })}><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>}
                        </div>

                        <div onClick={() => navigate('/profiles')} className="w-8 h-8 rounded overflow-hidden cursor-pointer border border-transparent hover:border-white transition">
                            {activeProfile ? <MiniFaceIcon gradient={activeProfile.gradient} /> : <div className="w-full h-full bg-gray-500"></div>}
                        </div>
                    </div>
                </div>

                {/* FILTERS BAR */}
                <div className="px-4 md:px-12 py-3 border-t border-gray-800 flex flex-wrap items-center gap-4 text-sm" style={{ WebkitAppRegion: 'no-drag' }}>

                    {/* TYPE TOGGLE */}
                    <div className="flex bg-black rounded p-1 border border-gray-700">
                        {['multi', 'movie', 'tv'].map(type => (
                            <button
                                key={type}
                                onClick={() => setSearchType(type)}
                                className={`px-3 py-1 rounded capitalize transition ${searchType === type ? 'bg-blue-600 text-white font-bold' : 'text-gray-400 hover:text-white'}`}
                            >
                                {type === 'multi' ? 'All' : type === 'tv' ? 'TV Shows' : 'Movies'}
                            </button>
                        ))}
                    </div>

                    {/* GENRE SELECT */}
                    <select
                        value={selectedGenre}
                        onChange={(e) => setSelectedGenre(e.target.value)}
                        className="custom-select bg-black text-white border border-gray-700 rounded px-3 py-1.5 outline-none focus:border-gray-500"
                    >
                        <option value="">All Genres</option>
                        {Object.entries(GENRE_MAP).sort().map(([name, id]) => (
                            <option key={id} value={id} className="capitalize">{name.charAt(0).toUpperCase() + name.slice(1)}</option>
                        ))}
                    </select>

                    {/* YEAR SELECT */}
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="custom-select bg-black text-white border border-gray-700 rounded px-3 py-1.5 outline-none focus:border-gray-500"
                    >
                        <option value="">All Years</option>
                        {Array.from({ length: new Date().getFullYear() - 2000 + 1 }, (_, i) => new Date().getFullYear() - i).map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>

                    {/* SORT SELECT */}
                    <div className="flex items-center gap-2 ml-auto">
                        <span className="text-gray-400 hidden md:inline">Sort by:</span>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="custom-select bg-black text-white border border-gray-700 rounded px-3 py-1.5 outline-none focus:border-gray-500"
                        >
                            <option value="popularity.desc">Most Popular</option>
                            <option value="vote_average.desc">Top Rated</option>
                            <option value="revenue.desc">Box Office / Revenue</option>
                        </select>
                    </div>
                </div>
            </header>

            <div className="pt-40 px-4 md:px-12 pb-10">
                {isLoading && (
                    <div className="flex justify-center mt-20">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
                    </div>
                )}

                {!isLoading && results.length === 0 && isSearching && (
                    <div className="text-center mt-10 text-gray-400">
                        <p>No results found matching your criteria.</p>
                        <button onClick={() => { setQuery(''); setSelectedGenre(''); setSelectedYear(''); setSearchType('multi'); }} className="mt-4 text-blue-500 hover:underline">Clear all filters</button>
                    </div>
                )}

                {!isLoading && results.length > 0 && (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                            {results.map((item) => (
                                <div
                                    key={`${item.id}-${item.poster_path}`}
                                    onClick={() => onOpenModal(item)}
                                    className="group relative cursor-pointer"
                                >
                                    <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-gray-800">
                                        <img
                                            src={`${IMG_URL_SMALL}${item.poster_path}`}
                                            alt={item.title || item.name}
                                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            loading="lazy"
                                        />
                                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                                        {/* RATING BADGE */}
                                        {item.vote_average > 0 && (
                                            <div className="absolute top-2 right-2 bg-blue-900/90 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs font-bold text-blue-100 border border-blue-500/30">
                                                {item.vote_average.toFixed(1)}
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-2">
                                        <h3 className="text-sm font-medium truncate text-gray-200 group-hover:text-white">{item.title || item.name}</h3>
                                        <p className="text-xs text-gray-500">{item.release_date?.split('-')[0] || item.first_air_date?.split('-')[0] || 'N/A'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* LOAD MORE BUTTON */}
                        {results.length < 360 && (
                            <div className="flex justify-center mt-12">
                                <button
                                    onClick={handleLoadMore}
                                    disabled={isLoadingMore}
                                    className="flex items-center gap-2 px-6 py-3 bg-transparent hover:bg-white/10 text-white rounded-md font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoadingMore ? (
                                        <>
                                            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                                            Loading...
                                        </>
                                    ) : (
                                        <>
                                            More Results
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                            </svg>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </>
                )}

                {/* DEFAULT CONTENT (Only show if no search/filters active) */}
                {/* DEFAULT CONTENT (Only show if no search/filters active) */}
                {!isSearching && !isLoading && defaultContent.length > 0 && (
                    <div className="mt-10">
                        {/* Removed Trending This Week section as requested */}
                    </div>
                )}

            </div>
        </div>
    );
};

export default Search;