import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import ConfigureModal from '../components/ConfigureModal';

import { API_KEY, BASE_URL, IMG_URL, IMG_URL_SMALL } from '../utils/config';

const globalStyles = `
  .scrollbar-hide::-webkit-scrollbar { display: none; }
  .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  html::-webkit-scrollbar, body::-webkit-scrollbar, #root::-webkit-scrollbar { display: none; }
  html, body { overflow-y: auto; overflow-x: hidden; background-color: #141414; }
`;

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

const Row = ({ title, fetchUrl, data, onMovieClick }) => {
    const [movies, setMovies] = useState([]);
    const rowRef = useRef(null);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (data) {
            if (data.length > 0) {
                const lastItem = data[data.length - 1];
                const loopList = [lastItem, ...data, ...data];
                setMovies(loopList);
            } else {
                setMovies([]);
            }
            return;
        }

        let isActive = true;
        const fetchData = async () => {
            try {
                const getUrl = (u, p) => {
                    if (u.includes('page=')) return u.replace(/page=\d+/, `page=${p}`);
                    return u.includes('?') ? `${u}&page=${p}` : `${u}?page=${p}`;
                };

                const [req1, req2] = await Promise.all([
                    axios.get(getUrl(fetchUrl, 1)),
                    axios.get(getUrl(fetchUrl, 2))
                ]);

                if (isActive) {
                    const r1 = req1.data.results || [];
                    const r2 = req2.data.results || [];
                    const valid = [...r1, ...r2]
                        .filter(movie => movie.poster_path)
                        .slice(0, 30);

                    if (valid.length > 0) {
                        const lastItem = valid[valid.length - 1];
                        const loopList = [lastItem, ...valid, ...valid];
                        setMovies(loopList);
                    }
                }
            } catch (error) {
                console.error("Error fetching row:", error);
            }
        };
        if (fetchUrl) fetchData();
        return () => {
            isActive = false;
        };
    }, [fetchUrl, data]);

    useLayoutEffect(() => {
        if (!hasScrolledRef.current && movies.length > 0 && rowRef.current) {
            const isDesktop = window.innerWidth >= 768;
            const cardWidth = isDesktop ? 180 : 140;
            const gap = 8;
            const titleOffset = isDesktop ? 48 : 16;
            const initialScroll = (cardWidth + gap) - titleOffset;
            rowRef.current.scrollLeft = initialScroll;
            hasScrolledRef.current = true;
        }
    }, [movies]);

    const slide = (direction) => {
        if (rowRef.current) {
            const { scrollLeft, clientWidth, scrollWidth } = rowRef.current;
            const scrollAmount = clientWidth * 0.8;

            if (direction === 'left') {
                if (scrollLeft <= 200) {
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
                if (scrollLeft + clientWidth >= scrollWidth - 200) {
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
            <h2 className="ml-4 md:ml-12 text-lg md:text-xl font-bold text-white mb-2 hover:text-blue-500 cursor-pointer transition w-fit">{title}</h2>
            <div className="relative group">
                <div onClick={() => slide('left')} className="absolute top-0 left-0 h-full w-12 bg-black/20 z-20 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/50">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </div>
                <div ref={rowRef} className="flex overflow-x-scroll overflow-y-hidden scrollbar-hide gap-2 py-4 scroll-smooth no-scrollbar w-full">
                    {movies.map((movie, index) => (
                        <div key={`${movie.id}-${index}`} onClick={() => onMovieClick(movie)} className="relative transition-transform duration-300 hover:scale-105 cursor-pointer hover:z-10 group flex-shrink-0 w-[140px] md:w-[180px]">
                            <img className="rounded md:rounded-md object-cover w-full h-full shadow-lg" src={`${IMG_URL_SMALL}${movie.poster_path}`} alt={movie.title} loading="lazy" />
                        </div>
                    ))}
                </div>
                <div onClick={() => slide('right')} className="absolute top-0 right-0 h-full w-12 bg-black/20 z-20 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/50">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </div>
            </div>
        </div>
    );
};

const ForYou = ({ onOpenModal }) => {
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
    const [showConfig, setShowConfig] = useState(false);
    const [configVersion, setConfigVersion] = useState(0);

    const getLang = () => localStorage.getItem('jflix_config_language') || 'en-US';

    useEffect(() => {
        const styleSheet = document.createElement("style");
        styleSheet.innerText = globalStyles;
        document.head.appendChild(styleSheet);

        const handleScroll = () => setIsScrolled(window.scrollY > 0);
        window.addEventListener('scroll', handleScroll);

        const fetchPersonalizedHero = async () => {
            try {
                // Load master profile to get preferred genres
                const { loadMasterProfile } = await import('../utils/recommendations');
                const profile = loadMasterProfile(activeProfile?.id || 'default');

                let heroItems = [];

                if (profile.likedMovies && profile.likedMovies.length > 0) {
                    // Get top 2 genres
                    const topGenres = Object.entries(profile.genreScores || {})
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 2)
                        .map(([id]) => id);

                    if (topGenres.length > 0) {
                        // Fetch high-rated movies from user's favorite genres
                        const response = await axios.get(`${BASE_URL}/discover/movie`, {
                            params: {
                                api_key: API_KEY,
                                with_genres: topGenres.join(','),
                                sort_by: 'vote_average.desc',
                                'vote_count.gte': 1000,
                                'vote_average.gte': 7.5,
                                page: 1,
                                language: getLang()
                            }
                        });
                        heroItems = response.data.results.slice(0, 6);
                    }
                }

                // Fallback to trending if no liked movies
                if (heroItems.length === 0) {
                    const response = await axios.get(`${BASE_URL}/trending/movie/day`, {
                        params: { api_key: API_KEY, language: getLang() }
                    });
                    // Filter for high-quality content
                    const highRatedItems = response.data.results.filter(item => item.vote_average >= 7.0);
                    heroItems = highRatedItems.slice(0, 6);
                }

                // Fetch logos for hero items
                const itemsWithLogos = await Promise.all(heroItems.map(async (item) => {
                    try {
                        const imgRes = await axios.get(`${BASE_URL}/movie/${item.id}/images`, {
                            params: { api_key: API_KEY, include_image_language: 'en,null' }
                        });
                        const logo = imgRes.data.logos.find(l => l.file_path && l.file_path.endsWith('.png'));
                        return { ...item, logo_path: logo ? logo.file_path : null, media_type: 'movie' };
                    } catch { return { ...item, media_type: 'movie' }; }
                }));
                setTrendingContent(itemsWithLogos);
            } catch (e) {
                console.error(e);
                // Ultimate fallback
                try {
                    const response = await axios.get(`${BASE_URL}/trending/movie/day`, {
                        params: { api_key: API_KEY, language: getLang() }
                    });
                    // Filter for high-quality content
                    const highRatedItems = response.data.results.filter(item => item.vote_average >= 7.0);
                    setTrendingContent(highRatedItems.slice(0, 6).map(item => ({ ...item, media_type: 'movie' })));
                } catch (err) {
                    console.error(err);
                }
            }
        };
        fetchPersonalizedHero();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            document.head.removeChild(styleSheet);
        };
    }, [activeProfile, configVersion]);

    useEffect(() => {
        if (trendingContent.length === 0) return;
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev === trendingContent.length - 1 ? 0 : prev + 1));
        }, 8000);
        return () => clearInterval(interval);
    }, [trendingContent]);

    const truncate = (str, n) => str?.length > n ? str.substr(0, n - 1) + "..." : str;

    const [recommendations, setRecommendations] = useState([]);
    const [personalizedRows, setPersonalizedRows] = useState([]);
    const [myListItems, setMyListItems] = useState([]);
    const [loadingRecs, setLoadingRecs] = useState(true);

    // Load My List items
    useEffect(() => {
        if (!activeProfile) return;

        try {
            const allData = JSON.parse(localStorage.getItem('jflix_mylist')) || {};
            const userList = allData[activeProfile.id] || [];
            // Get last 20 items (most recently added)
            const recentItems = userList.slice(-30).reverse();
            setMyListItems(recentItems);
        } catch (error) {
            console.error('Failed to load My List', error);
        }
    }, [activeProfile]);

    useEffect(() => {
        const fetchRecommendations = async () => {
            if (!activeProfile) {
                setLoadingRecs(false);
                return;
            }

            setLoadingRecs(true);
            try {
                const { generateRecommendations, loadMasterProfile } = await import('../utils/recommendations');

                // Load master profile
                const profile = loadMasterProfile(activeProfile.id);
                console.log('Master Profile:', profile);
                console.log('Liked movies count:', profile.likedMovies?.length || 0);

                if (!profile.likedMovies || profile.likedMovies.length === 0) {
                    setLoadingRecs(false);
                    return;
                }

                // Get top recommendations
                const recs = await generateRecommendations(activeProfile.id);
                console.log('Generated recommendations:', recs.length);
                setRecommendations(recs);

                // Generate personalized rows by top genres
                const genreMap = {
                    28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
                    80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
                    14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
                    9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
                    10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western'
                };

                // Get top 6 genres for more variety
                const sortedGenres = Object.entries(profile.genreScores || {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6);

                console.log('Top genres:', sortedGenres);

                // Get watched history
                const allHistory = JSON.parse(localStorage.getItem('jflix_watched_history')) || {};
                const watchedIds = (allHistory[activeProfile.id] || []).map(m => m.id);

                // Generate rows for each top genre
                const rows = [];
                const { getStableRandomPage } = await import('../utils/randomSession');

                for (const [genreId, count] of sortedGenres) {
                    const genreName = genreMap[genreId] || `Genre ${genreId}`;
                    const uniqueKey = `foryou_genre_${genreId}`;
                    const randomPage = getStableRandomPage(uniqueKey, 5);

                    try {
                        const response = await axios.get(`${BASE_URL}/discover/movie`, {
                            params: {
                                api_key: API_KEY,
                                with_genres: genreId,
                                sort_by: 'popularity.desc',
                                'vote_average.gte': 6,
                                'vote_count.gte': 100,
                                page: randomPage,
                                language: getLang()
                            }
                        });

                        // Filter out watched movies
                        const filtered = response.data.results
                            .filter(m => !watchedIds.includes(m.id) && m.poster_path)
                            .slice(0, 30);

                        if (filtered.length > 0) {
                            rows.push({
                                title: `${genreName} Picks for You`,
                                data: filtered.map(m => ({ ...m, media_type: 'movie' }))
                            });
                        }
                    } catch (error) {
                        console.error(`Error fetching ${genreName}:`, error);
                    }
                }

                setPersonalizedRows(rows);
            } catch (error) {
                console.error('Failed to load recommendations', error);
            } finally {
                setLoadingRecs(false);
            }
        };

        fetchRecommendations();
    }, [activeProfile, configVersion]);

    const requests = {
        trendingTV: `${BASE_URL}/trending/tv/week?api_key=${API_KEY}&language=en-US`,
        sciFi: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=878`,
        animation: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=16`,
        crime: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=80`,
        family: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=10751`,
        mystery: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=9648`,
        war: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=10752`,
        western: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=37}`,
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
                    <button onClick={() => setShowConfig(true)} className="text-white hover:text-gray-300 transition" title="Configure Recommendations">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </button>
                    <button onClick={() => navigate('/search')} className="text-white hover:text-gray-300 transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></button>
                    <div onClick={() => navigate('/profiles')} className="w-8 h-8 rounded overflow-hidden cursor-pointer border border-transparent hover:border-white transition">
                        {activeProfile ? <MiniFaceIcon gradient={activeProfile.gradient} /> : <div className="w-full h-full bg-gray-500"></div>}
                    </div>
                </div>
            </header>

            <div className="relative w-full h-[95vh] overflow-hidden group">
                <div className="flex transition-transform duration-[1500ms] ease-in-out h-full" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
                    {trendingContent.map((item) => (
                        <div key={item.id} className="min-w-full h-full relative">
                            <div className="absolute inset-0">
                                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-transparent z-10"></div>
                                <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent z-10"></div>
                                <img src={`${IMG_URL}${item.backdrop_path}`} alt={item.name || item.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="absolute bottom-[15%] left-4 md:left-12 max-w-lg z-20 flex flex-col justify-end space-y-2 animate-fade-in">
                                {item.logo_path ? (
                                    <img src={`${IMG_URL_SMALL}${item.logo_path}`} alt={item.name || item.title} className="h-20 md:h-32 object-contain origin-left w-auto mb-1" />
                                ) : (
                                    <h1 className="text-2xl md:text-4xl font-extrabold drop-shadow-lg tracking-tight leading-tight mb-1">{item.name || item.title}</h1>
                                )}
                                <p className="text-white text-xs md:text-sm font-medium drop-shadow-md max-w-md">{truncate(item.overview, 150)}</p>
                                <div className="flex items-center gap-3 pt-2">
                                    <Link to={`/watch/${item.id}`} className="bg-white text-black px-5 py-2 rounded flex items-center gap-2 font-bold hover:bg-gray-200 transition text-sm md:text-base"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg> Play</Link>
                                    <button onClick={() => onOpenModal(item)} className="bg-gray-500/70 text-white px-5 py-2 rounded flex items-center gap-2 font-bold hover:bg-gray-500/50 transition backdrop-blur-sm text-sm md:text-base"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> More Info</button>
                                </div>
                            </div>
                            <div className="absolute right-0 bottom-[30%] bg-gray-800/60 border-l-4 border-gray-400 py-2 pl-4 pr-10 backdrop-blur-md z-20"><span className="text-white font-bold text-lg">Rating: {item.vote_average ? item.vote_average.toFixed(1) : 'NR'}</span></div>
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
                {loadingRecs ? (
                    <div className="flex items-center justify-center h-64">
                        <p className="text-white text-xl">Loading your personalized picks...</p>
                    </div>
                ) : recommendations.length > 0 || personalizedRows.length > 0 ? (
                    <>
                        {recommendations.length > 0 && (
                            <Row title="Top Picks for You" data={recommendations} onMovieClick={onOpenModal} />
                        )}
                        {personalizedRows.map((row, index) => (
                            <Row key={index} title={row.title} data={row.data} onMovieClick={onOpenModal} />
                        ))}
                        {myListItems.length > 0 && (
                            <Row title="Recently Added to My List" data={myListItems} onMovieClick={onOpenModal} />
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-center px-4">
                        <p className="text-white text-xl mb-4">Start liking movies to get personalized recommendations!</p>
                        <p className="text-gray-400 text-sm">Click the ❤️ heart button on movie modals to build your taste profile.</p>
                    </div>
                )}
            </div>

            {/* MODAL */}
            <ConfigureModal
                isOpen={showConfig}
                onClose={() => setShowConfig(false)}
                profileId={activeProfile?.id}
                onSave={() => setConfigVersion(v => v + 1)}
            />

        </div>
    );
};

export default ForYou;