import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = import.meta.env.VITE_TMDB_BASE_URL;

const Watch = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Default: Server 1 = VidSrc
    const [server, setServer] = useState('server1');
    const [showMenu, setShowMenu] = useState(false);
    const [isUIVisible, setIsUIVisible] = useState(true);
    const [nextMovie, setNextMovie] = useState(null);
    const [previousMovie, setPreviousMovie] = useState(null);

    const inactivityTimeout = useRef(null);

    // --- UI VISIBILITY TIMER ---
    useEffect(() => {
        const handleMouseMove = () => {
            setIsUIVisible(true);
            if (inactivityTimeout.current) {
                clearTimeout(inactivityTimeout.current);
            }
            inactivityTimeout.current = setTimeout(() => {
                setIsUIVisible(false);
            }, 8000); // 8 seconds
        };

        window.addEventListener('mousemove', handleMouseMove);

        // Initial hide after 8 seconds
        handleMouseMove();

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            if (inactivityTimeout.current) {
                clearTimeout(inactivityTimeout.current);
            }
        };
    }, []);


    const query = new URLSearchParams(location.search);
    const season = query.get('season');
    const episode = query.get('episode');
    const isTvShow = season && episode;

    // --- COLLECTION & NEXT MOVIE LOGIC ---
    useEffect(() => {
        if (isTvShow) {
            setNextMovie(null);
            setPreviousMovie(null);
            return;
        }

        const fetchCollectionInfo = async () => {
            let newNextMovie = null;
            let newPreviousMovie = null;
            try {
                const movieRes = await axios.get(`${BASE_URL}/movie/${id}`, { params: { api_key: API_KEY } });
                if (movieRes.data.belongs_to_collection) {
                    const colId = movieRes.data.belongs_to_collection.id;
                    const colRes = await axios.get(`${BASE_URL}/collection/${colId}`, { params: { api_key: API_KEY } });
                    const parts = colRes.data.parts
                        .filter(p => p.release_date)
                        .sort((a, b) => new Date(a.release_date) - new Date(b.release_date));
                    const currentIndex = parts.findIndex(p => p.id.toString() === id.toString());
                    if (currentIndex !== -1) {
                        if (currentIndex < parts.length - 1) {
                            newNextMovie = parts[currentIndex + 1];
                        }
                        if (currentIndex > 0) {
                            newPreviousMovie = parts[currentIndex - 1];
                        }
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                setNextMovie(newNextMovie);
                setPreviousMovie(newPreviousMovie);
            }
        };
        fetchCollectionInfo();
    }, [id, isTvShow]);

    // --- TRACK WATCHED HISTORY & CONTINUE WATCHING ---
    useEffect(() => {
        const trackWatched = async () => {
            try {
                const activeProfile = JSON.parse(localStorage.getItem('jflix_active_profile'));
                if (!activeProfile) return;

                // 1. Track History (Existing Logic)
                const allHistory = JSON.parse(localStorage.getItem('jflix_watched_history')) || {};
                const profileHistory = allHistory[activeProfile.id] || [];
                if (!profileHistory.find(item => item.id === parseInt(id))) {
                    profileHistory.push({ id: parseInt(id), watchedAt: new Date().toISOString() });
                    allHistory[activeProfile.id] = profileHistory;
                    localStorage.setItem('jflix_watched_history', JSON.stringify(allHistory));
                }

                // 2. Add to Continue Watching (New Logic)
                // We need basic details (poster, title) to display it on Home.
                // Since we might not have full details yet if we came directly here, let's fetch minimal info if needed.
                // However, for efficiency, we can try to use what we have or fetch quickly.

                const { saveToContinueWatching } = await import('../utils/continueWatching');

                let itemDetails = null;
                try {
                    const endpoint = isTvShow ? `/tv/${id}` : `/movie/${id}`;
                    const res = await axios.get(`${BASE_URL}${endpoint}`, { params: { api_key: API_KEY } });
                    itemDetails = res.data;
                } catch (err) {
                    console.error("Could not fetch details for continue watching", err);
                }

                if (itemDetails) {
                    const itemToSave = {
                        id: itemDetails.id,
                        title: itemDetails.title || itemDetails.name,
                        name: itemDetails.name || itemDetails.title,
                        poster_path: itemDetails.poster_path,
                        backdrop_path: itemDetails.backdrop_path,
                        media_type: isTvShow ? 'tv' : 'movie',
                        vote_average: itemDetails.vote_average,
                        // If TV, save season/episode context if you want to resume exactly there (optional enhancement)
                        season: season,
                        episode: episode
                    };
                    saveToContinueWatching(activeProfile.id, itemToSave);
                }

            } catch (e) {
                console.error('Error tracking watch history:', e);
            }
        };

        // Track after a few seconds to ensure it's an intentional watch
        const timer = setTimeout(trackWatched, 5000); // Increased to 5s to be safe
        return () => clearTimeout(timer);
    }, [id, isTvShow, season, episode]);

    // --- NAVIGATION HANDLER ---
    const handleNext = () => {
        if (isTvShow) {
            const nextEp = parseInt(episode) + 1;
            navigate(`/watch/${id}?season=${season}&episode=${nextEp}`, { replace: true });
        } else if (nextMovie) {
            navigate(`/watch/${nextMovie.id}`, { replace: true });
        }
    };

    const handlePrevious = () => {
        if (isTvShow) {
            const prevEp = parseInt(episode) - 1;
            if (prevEp > 0) { // Ensure episode number doesn't go below 1
                navigate(`/watch/${id}?season=${season}&episode=${prevEp}`, { replace: true });
            }
        } else if (previousMovie) {
            navigate(`/watch/${previousMovie.id}`, { replace: true });
        }
    };

    // --- URL GENERATOR ---
    const embedUrl = useMemo(() => {
        if (server === 'server1') {
            // Server 1: VidSrc.me (Default)
            return isTvShow
                ? `https://vidsrc.me/embed/tv?tmdb=${id}&season=${season}&episode=${episode}`
                : `https://vidsrc.me/embed/movie?tmdb=${id}`;
        } else if (server === 'server2') {
            // Server 2: VidSrc-Embed.ru
            return isTvShow
                ? `https://vidsrc-embed.ru/embed/tv/${id}/${season}/${episode}`
                : `https://vidsrc-embed.ru/embed/movie/${id}`;
        } else if (server === 'server3') {
            // Server 3: VidSrc-Embed.su
            return isTvShow
                ? `https://vidsrc-embed.su/embed/tv/${id}/${season}/${episode}`
                : `https://vidsrc-embed.su/embed/movie/${id}`;
        } else if (server === 'server4') {
            // Server 4: Vsrc.su
            return isTvShow
                ? `https://vsrc.su/embed/tv/${id}/${season}/${episode}`
                : `https://vsrc.su/embed/movie/${id}`;
        } else if (server === 'server5') {
             // Server 5: MoviesAPI.club (Backup)
             return isTvShow
                ? `https://moviesapi.club/tv/${id}-${season}-${episode}`
                : `https://moviesapi.club/movie/${id}`;
        }
    }, [id, season, episode, server, isTvShow]);

    return (
        <div className="h-screen w-full bg-black relative overflow-hidden">

            {/* --- MOUSE MOVEMENT OVERLAY --- */}
            <div
                className={`absolute inset-0 z-10 ${isUIVisible ? 'pointer-events-none' : 'pointer-events-auto'}`}
            />

            {/* --- TOP OVERLAY --- */}
            <div className={`absolute top-0 left-0 w-full p-6 z-50 transition-opacity duration-300 ${isUIVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>

                {/* BACK BUTTON */}
                <button
                    onClick={() => navigate(-1)}
                    className="text-white transition mt-6"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>
            </div>

            {/* --- VIDSRC LOGO OVERLAY --- */}
            {/* Positions a black box to cover the VIDSRC logo in the player controls - Hidden on Backup Server */}
            {server !== 'server5' && (
                <div
                    className={`absolute bottom-[13px] ${isTvShow ? 'left-[196px]' : 'left-[209px]'} w-[80px] h-[24px] bg-black z-50 flex items-center justify-center pointer-events-auto`}
                >
                    <span className="text-blue-600 font-bold tracking-tighter uppercase text-sm">JFLIX</span>
                </div>
            )}

            {/* --- BOTTOM OVERLAY - SERVER SWITCHER --- */}
            <div className={`absolute ${server === 'server5' ? 'bottom-[15px] right-[calc(13%+100px)]' : 'bottom-2 right-[13%]'} z-50 transition-opacity duration-300 ${isUIVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                <div className="relative">
                    <button
                        onClick={() => setShowMenu(!showMenu)}
                        className="text-white transition hover:opacity-80"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                    </button>

                    {showMenu && (
                        <div className="absolute bottom-10 right-0 bg-[#181818] border border-gray-700 rounded-md overflow-hidden shadow-2xl w-56 z-50">
                            <button onClick={() => { setServer('server1'); setShowMenu(false); }} className={`w-full text-left px-4 py-3 text-sm hover:bg-[#333] transition border-b border-gray-700 ${server === 'server1' ? 'text-blue-500 font-bold bg-[#222]' : 'text-white'}`}>
                                Srvr 1
                            </button>
                            <button onClick={() => { setServer('server2'); setShowMenu(false); }} className={`w-full text-left px-4 py-3 text-sm hover:bg-[#333] transition border-b border-gray-700 ${server === 'server2' ? 'text-blue-500 font-bold bg-[#222]' : 'text-white'}`}>
                                Srvr 2
                            </button>
                            <button onClick={() => { setServer('server3'); setShowMenu(false); }} className={`w-full text-left px-4 py-3 text-sm hover:bg-[#333] transition border-b border-gray-700 ${server === 'server3' ? 'text-blue-500 font-bold bg-[#222]' : 'text-white'}`}>
                                Srvr 3
                            </button>
                            <button onClick={() => { setServer('server4'); setShowMenu(false); }} className={`w-full text-left px-4 py-3 text-sm hover:bg-[#333] transition border-b border-gray-700 ${server === 'server4' ? 'text-blue-500 font-bold bg-[#222]' : 'text-white'}`}>
                                Srvr 4
                            </button>
                            <button onClick={() => { setServer('server5'); setShowMenu(false); }} className={`w-full text-left px-4 py-3 text-sm hover:bg-[#333] transition ${server === 'server5' ? 'text-blue-500 font-bold bg-[#222]' : 'text-white'}`}>
                                Bckup
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* --- PREVIOUS BUTTON (Minimal Icon) --- */}
            {(isTvShow && parseInt(episode) > 1) || previousMovie ? (
                <div className={`absolute left-0 top-1/2 transform -translate-y-1/2 z-50 transition-opacity duration-300 ${isUIVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                    <button
                        onClick={handlePrevious}
                        className="p-3 bg-black/50 hover:bg-black/70 text-white rounded-r-lg transition-all duration-200 shadow-lg backdrop-blur-[2px]"
                        title={isTvShow ? "Previous Episode" : "Previous Movie"}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>
            ) : null}

            {/* --- NEXT BUTTON (Minimal Icon) --- */}
            {(isTvShow || nextMovie) ? (
                <div className={`absolute right-0 top-1/2 transform -translate-y-1/2 z-50 transition-opacity duration-300 ${isUIVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                    <button
                        onClick={handleNext}
                        className="p-3 bg-black/50 hover:bg-black/70 text-white rounded-l-lg transition-all duration-200 shadow-lg backdrop-blur-[2px]"
                        title={isTvShow ? "Next Episode" : "Next Movie"}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            ) : null}

            {/* --- IFRAME PLAYER --- */}
            <iframe
                key={server}
                src={embedUrl}
                className="w-full h-full object-cover"
                frameBorder="0"
                allowFullScreen
                allow="autoplay; encrypted-media; picture-in-picture"
                title="Stream"
            ></iframe>

        </div>
    );
};

export default Watch;