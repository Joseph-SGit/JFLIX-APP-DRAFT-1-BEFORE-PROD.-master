import React, { useEffect, useState, useRef, useLayoutEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

import { API_KEY, BASE_URL, IMG_URL, IMG_URL_SMALL } from '../utils/config';

// --- CSS INJECTION ---
const globalStyles = `
  /* Hide scrollbars */
  .scrollbar-hide::-webkit-scrollbar { display: none; }
  .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  
  /* Global Page */
  html::-webkit-scrollbar, body::-webkit-scrollbar, #root::-webkit-scrollbar { display: none; }
  html, body { overflow-y: auto; overflow-x: hidden; background-color: #141414; }
`;

// --- SUB-COMPONENTS ---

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
        <Link to={to} className="relative group py-1.5 text-white font-medium hover:text-gray-300 transition">
            {label}
            <span className={`absolute bottom-0 left-0 w-full h-[2px] bg-blue-600 transform transition-transform duration-300 origin-left ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}></span>
        </Link>
    );
};

// --- ROW COMPONENT ---
const Row = ({ title, fetchUrl, data, onMovieClick, loop = true, showPlayOverlay = false, isContinueWatching = false, onRemove, randomize = false }) => {
    const [movies, setMovies] = useState([]);
    const rowRef = useRef(null);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        // If data is provided, use it directly
        if (data) {
            if (data.length > 0) {
                if (loop) {
                    const lastItem = data[data.length - 1];
                    const loopList = [lastItem, ...data, ...data];
                    setMovies(loopList);
                } else {
                    setMovies(data);
                }
            } else {
                setMovies([]);
            }
            return;
        }

        // Otherwise fetch from URL
        let isActive = true;
        const fetchData = async () => {
            try {
                const getUrl = (u, p) => {
                    if (u.includes('page=')) return u.replace(/page=\d+/, `page=${p}`);
                    return u.includes('?') ? `${u}&page=${p}` : `${u}?page=${p}`;
                };

                let p1 = 1;
                let p2 = 2;

                if (randomize) {
                    // Import dynamically or assume it's available if imported at top
                    // We'll use dynamic import to avoid top-level changes or assume the user added the import
                    // Ideally we should import at top, but for this tool usage let's use the helper
                    const { getStableRandomPage } = await import('../utils/randomSession');
                    // Use fetchUrl + title as key to be unique enough
                    const uniqueKey = `${fetchUrl}_${title}`;
                    // Get a random start page (1 to 5)
                    const offset = getStableRandomPage(uniqueKey, 5) - 1; // 0 to 4
                    p1 = 1 + offset;
                    p2 = 2 + offset;
                }

                const [req1, req2] = await Promise.all([
                    axios.get(getUrl(fetchUrl, p1)),
                    axios.get(getUrl(fetchUrl, p2))
                ]);

                if (isActive) {
                    const r1 = req1.data.results || [];
                    const r2 = req2.data.results || [];
                    const valid = [...r1, ...r2]
                        .filter(movie => movie.poster_path)
                        .slice(0, 30);

                    if (valid.length > 0) {
                        if (loop) {
                            const lastItem = valid[valid.length - 1];
                            const loopList = [lastItem, ...valid, ...valid];
                            setMovies(loopList);
                        } else {
                            setMovies(valid);
                        }
                    }
                }
            } catch (error) {
                console.error("Error fetching row data:", error);
            }
        };
        if (fetchUrl) fetchData();
        return () => {
            isActive = false;
        };
    }, [fetchUrl, data, loop, title, randomize]);

    // --- INITIAL "PEEK" ALIGNMENT ---
    useLayoutEffect(() => {
        if (!hasScrolledRef.current && movies.length > 0 && rowRef.current && loop) {
            const isDesktop = window.innerWidth >= 768;
            const cardWidth = isDesktop ? 180 : 140;
            const gap = 8;
            const titleOffset = isDesktop ? 48 : 16;

            const initialScroll = (cardWidth + gap) - titleOffset;

            rowRef.current.scrollLeft = initialScroll;
            hasScrolledRef.current = true;
        } else if (!hasScrolledRef.current && movies.length > 0 && rowRef.current && !loop && isContinueWatching) {
            // For Continue Watching (non-looping), ensure we start at 0 or offset if needed.
            // The user wants the first poster to be to the right of the < button.
            // The arrow is absolute positioned left-0 w-12.
            // So we need padding-left on the container or scroll offset.
            // We'll handle this via CSS in the render, but we can also reset scroll here.
            rowRef.current.scrollLeft = 0;
            hasScrolledRef.current = true;
        }
    }, [movies, loop, isContinueWatching]);

    const slide = (direction) => {
        if (rowRef.current) {
            const { scrollLeft, clientWidth, scrollWidth } = rowRef.current;
            const scrollAmount = clientWidth * 0.8;

            if (direction === 'left') {
                if (loop && scrollLeft <= 200) {
                    rowRef.current.style.scrollBehavior = 'auto';
                    const midPoint = scrollWidth / 2;
                    rowRef.current.scrollLeft = midPoint;

                    setTimeout(() => {
                        rowRef.current.style.scrollBehavior = 'smooth';
                        rowRef.current.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
                    }, 20);
                } else {
                    rowRef.current.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
                }
            } else {
                if (loop && scrollLeft + clientWidth >= scrollWidth - 200) {
                    rowRef.current.style.scrollBehavior = 'auto';
                    const isDesktop = window.innerWidth >= 768;
                    const resetPoint = (isDesktop ? 180 : 140) + 8 - (isDesktop ? 48 : 16);
                    rowRef.current.scrollLeft = resetPoint;

                    setTimeout(() => {
                        rowRef.current.style.scrollBehavior = 'smooth';
                        rowRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
                    }, 20);
                } else {
                    rowRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
                }
            }
        }
    };

    return (
        <div className="my-4 relative group w-full">
            <h2 className="ml-4 md:ml-12 text-lg md:text-xl font-bold text-white mb-2 hover:text-blue-500 cursor-pointer transition w-fit">
                {title}
            </h2>

            <div className="relative group">
                {/* LEFT ARROW */}
                <div
                    onClick={() => slide('left')}
                    className="absolute top-0 left-0 h-full w-12 bg-black/20 z-20 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/50"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                </div>

                {/* SCROLL CONTAINER */}
                <div
                    ref={rowRef}
                    className={`flex overflow-x-scroll overflow-y-hidden scrollbar-hide gap-2 py-4 scroll-smooth no-scrollbar w-full ${isContinueWatching ? 'px-12' : ''}`}
                >
                    {movies.map((movie, index) => (
                        <div
                            key={`${movie.id}-${index}`}
                            onClick={() => onMovieClick(movie)}
                            className="relative transition-transform duration-300 hover:scale-105 cursor-pointer hover:z-10 group flex-shrink-0 w-[140px] md:w-[180px]"
                        >
                            <img
                                className="rounded md:rounded-md object-cover w-full h-full shadow-lg"
                                src={`${IMG_URL_SMALL}${movie.poster_path}`}
                                alt={movie.name || movie.title}
                                loading="lazy"
                            />
                            {isContinueWatching ? (
                                <>
                                    {/* --- OVERLAY --- */}
                                    <div className="absolute inset-0 bg-black/40 rounded-md z-10"></div>

                                    {/* --- BUTTONS --- */}
                                    <div className="absolute inset-0 flex items-center justify-center z-20">
                                        {/* Play Button */}
                                        <div className="p-3">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-white drop-shadow-lg" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M8 5v14l11-7z" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* More Options Button */}
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemove(movie);
                                        }}
                                        className="absolute top-1 right-1 p-1.5 text-white cursor-pointer z-30 hover:text-blue-500 rounded-full"
                                        title="More options"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                                        </svg>
                                    </div>
                                </>
                            ) : (
                                showPlayOverlay && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded md:rounded-md">
                                        <div className="bg-white/20 backdrop-blur-sm rounded-full p-3 border border-white/50">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    ))}
                </div>

                {/* RIGHT ARROW */}
                <div
                    onClick={() => slide('right')}
                    className="absolute top-0 right-0 h-full w-12 bg-black/20 z-20 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/50"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </div>
            </div>
        </div>
    );
};

// --- MAIN PAGE ---

const Browse = ({ onOpenModal }) => {
    const navigate = useNavigate();
    const [activeProfile] = useState(() => {
        const storedActive = JSON.parse(localStorage.getItem('jflix_active_profile'));
        if (storedActive) return storedActive;
        const allProfiles = JSON.parse(localStorage.getItem('jflix_profiles')) || [];
        return allProfiles.length > 0 ? allProfiles[0] : null;
    });
    const [isScrolled, setIsScrolled] = useState(false);
    const [trendingContent, setTrendingContent] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [recommendations, setRecommendations] = useState([]);
    const [continueWatching, setContinueWatching] = useState([]);
    const [itemToRemove, setItemToRemove] = useState(null);
    const [myListItems, setMyListItems] = useState([]);

    // Load My List items
    useEffect(() => {
        if (!activeProfile) return;
        try {
            const allData = JSON.parse(localStorage.getItem('jflix_mylist')) || {};
            const userList = allData[activeProfile.id] || [];
            const recentItems = userList.slice(-30).reverse();
            setMyListItems(recentItems);
        } catch (error) {
            console.error('Failed to load My List', error);
        }
    }, [activeProfile]);

    // Load personalized recommendations & Continue Watching
    useEffect(() => {
        const fetchData = async () => {
            if (!activeProfile) return;

            try {
                // 1. Recommendations
                const { generateRecommendations } = await import('../utils/recommendations');
                let recs = await generateRecommendations(activeProfile.id);

                // Fallback: If not enough recommendations, fill with popular items from diverse genres to ensure we have 30
                if (recs.length < 30) {
                    try {
                        const { getStableRandomPage } = await import('../utils/randomSession');
                        const randomPage = getStableRandomPage('foryou_fallback_recs', 5);

                        const genresToFetch = [28, 35, 18, 878]; // Action, Comedy, Drama, Sci-Fi
                        const extraPromises = genresToFetch.map(g =>
                            axios.get(`${BASE_URL}/discover/movie`, {
                                params: {
                                    api_key: API_KEY,
                                    with_genres: g,
                                    sort_by: 'popularity.desc',
                                    page: randomPage,
                                    'vote_count.gte': 100
                                }
                            })
                        );

                        const extraResponses = await Promise.all(extraPromises);
                        const extraMovies = extraResponses.flatMap(r => r.data.results);

                        // Combine and deduplicate
                        const combined = [...recs, ...extraMovies];
                        const unique = [];
                        const seen = new Set();

                        combined.forEach(m => {
                            if (!seen.has(m.id) && m.poster_path) {
                                seen.add(m.id);
                                unique.push(m);
                            }
                        });

                        recs = unique.slice(0, 30);
                    } catch (err) {
                        console.error("Error fetching fallback recommendations:", err);
                    }
                }

                setRecommendations(recs);

                // 2. Continue Watching
                const { getContinueWatching, removeFromContinueWatching } = await import('../utils/continueWatching');
                const cw = getContinueWatching(activeProfile.id);
                setContinueWatching(cw);

                // Store remove function in ref or state if needed, but we can just import it dynamically or at top level.
                // Since we are inside useEffect, we might want to move the import to top level or attach it to a ref.
                // Actually, let's just import it at the top of the file for simplicity.

            } catch (error) {
                console.error('Failed to load personalized data', error);
            }
        };

        fetchData();

        // Listen for updates (e.g. from Watch page or other tabs)
        const handleUpdate = () => fetchData();
        window.addEventListener('continue-watching-updated', handleUpdate);

        return () => {
            window.removeEventListener('continue-watching-updated', handleUpdate);
        };
    }, [activeProfile]);

    useEffect(() => {
        const styleSheet = document.createElement("style");
        styleSheet.innerText = globalStyles;
        document.head.appendChild(styleSheet);

        const handleScroll = () => setIsScrolled(window.scrollY > 0);
        window.addEventListener('scroll', handleScroll);

        const fetchTrending = async () => {
            try {
                const response = await axios.get(`${BASE_URL}/trending/all/day`, {
                    params: { api_key: API_KEY, language: 'en-US' }
                });

                // Filter for high-quality content (7.0+ rating)
                const highRatedItems = response.data.results.filter(item => item.vote_average >= 7.0);

                // Fetch Logos for Hero items
                const topItems = highRatedItems.slice(0, 6);
                const itemsWithLogos = await Promise.all(topItems.map(async (item) => {
                    try {
                        const mediaType = item.media_type || 'movie';
                        const imgRes = await axios.get(`${BASE_URL}/${mediaType}/${item.id}/images`, {
                            params: { api_key: API_KEY, include_image_language: 'en,null' }
                        });
                        const logo = imgRes.data.logos.find(l => l.file_path && l.file_path.endsWith('.png'));
                        return { ...item, logo_path: logo ? logo.file_path : null };
                    } catch { return item; }
                }));

                setTrendingContent(itemsWithLogos);
            } catch (e) { console.error(e) }
        };
        fetchTrending();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            document.head.removeChild(styleSheet);
        };
    }, []);

    useEffect(() => {
        if (trendingContent.length === 0) return;
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev === trendingContent.length - 1 ? 0 : prev + 1));
        }, 8000);
        return () => clearInterval(interval);
    }, [trendingContent]);

    const truncate = (str, n) => str?.length > n ? str.substr(0, n - 1) + "..." : str;

    const requests = {
        trendingNow: `${BASE_URL}/trending/all/week?api_key=${API_KEY}&language=en-US`,
        bestMovies: `${BASE_URL}/movie/top_rated?api_key=${API_KEY}&language=en-US`,
        topRatedTV: `${BASE_URL}/tv/top_rated?api_key=${API_KEY}&language=en-US`,
        top10: `${BASE_URL}/trending/all/day?api_key=${API_KEY}&language=en-US`,
        action: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=28`,
        adventure: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=12`,
        scifi: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=878`,
        general: `${BASE_URL}/discover/movie?api_key=${API_KEY}&sort_by=popularity.desc&page=2`,
    };

    const handleContinueWatchingClick = (movie) => {
        // Direct play
        const link = movie.media_type === 'tv' || movie.first_air_date
            ? `/watch/${movie.id}?season=${movie.season || 1}&episode=${movie.episode || 1}`
            : `/watch/${movie.id}`;
        navigate(link);
    };

    const handleRemoveClick = (movie) => {
        setItemToRemove(movie);
    };

    const confirmRemove = async () => {
        if (itemToRemove && activeProfile) {
            const { removeFromContinueWatching } = await import('../utils/continueWatching');
            removeFromContinueWatching(activeProfile.id, itemToRemove.id);
            setItemToRemove(null);
        }
    };

    return (
        <div className="min-h-screen bg-[#141414] text-white">

            {/* HEADER */}
            <header className={`fixed top-0 w-full z-50 flex items-center justify-between pl-4 md:pl-12 pr-48 h-16 transition-colors duration-300 ${isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/80 to-transparent'}`}>
                <div className="flex items-center gap-6 md:gap-10">
                    <Link to="/browse"><h1 className="text-2xl md:text-3xl font-bold text-blue-600 tracking-tighter uppercase cursor-pointer">JFLIX</h1></Link>
                    <nav className="hidden md:flex items-center gap-6 text-sm">
                        <NavLink to="/browse" label="Home" />
                        <NavLink to="/tv-shows" label="TV Shows" />
                        <NavLink to="/movies" label="Movies" />
                        <NavLink to="/for-you" label="For You" />
                        <NavLink to="/my-list" label="My List" />
                    </nav>
                </div>
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/search')} className="text-white hover:text-gray-300 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </button>
                    <div onClick={() => navigate('/profiles')} className="w-8 h-8 rounded overflow-hidden cursor-pointer border border-transparent hover:border-white transition">
                        {activeProfile ? <MiniFaceIcon gradient={activeProfile.gradient} /> : <div className="w-full h-full bg-gray-500"></div>}
                    </div>
                </div>
            </header>

            {/* HERO SLIDER */}
            <div className="relative w-full h-[95vh] overflow-hidden group">
                <div className="flex transition-transform duration-[1500ms] ease-in-out h-full" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
                    {trendingContent.map((item) => (
                        <div key={item.id} className="min-w-full h-full relative">
                            <div className="absolute inset-0">
                                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-transparent z-10"></div>
                                <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent z-10"></div>
                                <img src={`${IMG_URL}${item.backdrop_path}`} alt={item.title} className="w-full h-full object-cover" />
                            </div>

                            <div className="absolute bottom-[15%] left-4 md:left-12 max-w-lg z-20 flex flex-col justify-end space-y-2 animate-fade-in">
                                {/* LOGO OR TEXT */}
                                {item.logo_path ? (
                                    <img src={`${IMG_URL_SMALL}${item.logo_path}`} alt={item.title || item.name} className="h-20 md:h-32 object-contain origin-left w-auto mb-1" />
                                ) : (
                                    <h1 className="text-2xl md:text-4xl font-extrabold drop-shadow-lg tracking-tight leading-tight mb-1">{item.title || item.name}</h1>
                                )}

                                <p className="text-white text-xs md:text-sm font-medium drop-shadow-md max-w-md">{truncate(item.overview, 150)}</p>
                                <div className="flex items-center gap-3 pt-2">
                                    {/* PLAY BUTTON (SMART ROUTING) */}
                                    <Link
                                        to={item.media_type === 'tv' || item.first_air_date ? `/watch/${item.id}?season=1&episode=1` : `/watch/${item.id}`}
                                        className="bg-white text-black px-5 py-2 rounded flex items-center gap-2 font-bold hover:bg-gray-200 transition text-sm md:text-base"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg> Play
                                    </Link>
                                    <button onClick={() => onOpenModal(item)} className="bg-gray-500/70 text-white px-5 py-2 rounded flex items-center gap-2 font-bold hover:bg-gray-500/50 transition backdrop-blur-sm text-sm md:text-base"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> More Info</button>
                                </div>
                            </div>

                            <div className="absolute right-0 bottom-[30%] bg-gray-800/60 border-l-4 border-gray-400 py-2 pl-4 pr-10 backdrop-blur-md z-20">
                                <span className="text-white font-bold text-lg">Rating: {item.vote_average ? item.vote_average.toFixed(1) : 'NR'}</span>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="absolute bottom-10 right-[45%] md:right-12 z-30 flex gap-2">
                    {trendingContent.map((_, idx) => (
                        <div key={idx} className={`h-1 transition-all duration-300 ease-out ${idx === currentIndex ? 'w-8 bg-gray-200' : 'w-4 bg-gray-600'}`} />
                    ))}
                </div>
            </div>

            <div className="pb-10 -mt-16 relative z-20">
                <Row title="Trending Now" fetchUrl={requests.trendingNow} onMovieClick={onOpenModal} />

                {continueWatching.length > 0 && (
                    <Row
                        title="Continue Watching"
                        data={continueWatching}
                        onMovieClick={handleContinueWatchingClick}
                        loop={false}
                        isContinueWatching={true}
                        onRemove={handleRemoveClick}
                    />
                )}

                {recommendations.length > 0 && (
                    <Row title="Recommended for You" data={recommendations} onMovieClick={onOpenModal} />
                )}

                <Row title="Best Movies" fetchUrl={requests.bestMovies} onMovieClick={onOpenModal} randomize={true} />
                <Row title="Best Shows" fetchUrl={requests.topRatedTV} onMovieClick={onOpenModal} randomize={true} />

                {myListItems.length > 0 && (
                    <Row title="Recently Added Lists" data={myListItems} onMovieClick={onOpenModal} />
                )}
            </div>



            {/* REMOVE CONFIRMATION MODAL */}
            {
                itemToRemove && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                        <div className="bg-[#1f1f1f] rounded-lg shadow-2xl max-w-md w-full p-8 border border-gray-700 transform transition-all scale-100">
                            <h3 className="text-xl font-bold text-white mb-3">Remove from list?</h3>
                            <p className="text-gray-300 mb-6">
                                Are you sure you want to remove <span className="text-white font-semibold">"{itemToRemove.title || itemToRemove.name}"</span> from your Continue Watching list?
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setItemToRemove(null)}
                                    className="px-6 py-2.5 rounded bg-gray-700/50 text-white hover:bg-gray-600/70 transition font-medium border border-gray-600/30"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmRemove}
                                    className="px-6 py-2.5 rounded bg-blue-600 text-white hover:bg-blue-700 transition font-bold shadow-lg"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default Browse;