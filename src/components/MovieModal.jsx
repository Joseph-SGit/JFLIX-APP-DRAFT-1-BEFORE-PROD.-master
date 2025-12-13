import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { addLikedMovie, removeLikedMovie, isMovieLiked } from '../utils/recommendations';
import { playNotificationSound } from '../utils/sound';
import { FaBell, FaRegBell } from 'react-icons/fa';

import { API_KEY, BASE_URL, IMG_URL, IMG_URL_SMALL } from '../utils/config';

const MovieModal = ({ movie, onClose }) => {
    const navigate = useNavigate();
    const [currentMovie, setCurrentMovie] = useState(movie);
    const [details, setDetails] = useState(null);
    const [cast, setCast] = useState([]);
    const [logoPath, setLogoPath] = useState(null);
    const [episodes, setEpisodes] = useState([]);
    const [similar, setSimilar] = useState([]);
    const [videoKey, setVideoKey] = useState(null);
    const [showVideo, setShowVideo] = useState(false);
    const [isMuted, setIsMuted] = useState(() => {
        const savedMuteState = localStorage.getItem('isMuted');
        return savedMuteState !== null ? JSON.parse(savedMuteState) : false;
    });
    const [selectedSeason, setSelectedSeason] = useState(1);
    const [availableSeasons, setAvailableSeasons] = useState([]);
    const [isInList, setIsInList] = useState(false);
    const [logoOpacity, setLogoOpacity] = useState(1);
    const [isHovering, setIsHovering] = useState(false);
    const [similarLogos, setSimilarLogos] = useState({});
    const [reminders, setReminders] = useState({});
    const [selectedSeasonDetails, setSelectedSeasonDetails] = useState(null);

    useEffect(() => {
        const loadedReminders = JSON.parse(localStorage.getItem('jflix_reminders')) || {};
        setReminders(loadedReminders);
    }, []);

    const toggleItemReminder = (itemId) => {
        playNotificationSound(); // Play sound
        const newReminders = { ...reminders };
        if (newReminders[itemId]) {
            delete newReminders[itemId];
        } else {
            newReminders[itemId] = true;
        }
        setReminders(newReminders);
        localStorage.setItem('jflix_reminders', JSON.stringify(newReminders));
    };

    const [keywords, setKeywords] = useState([]);
    const [isLiked, setIsLiked] = useState(false);
    const [contentRating, setContentRating] = useState(null);

    // Animation State
    const [isVisible, setIsVisible] = useState(false);

    const playerRef = useRef(null);

    useEffect(() => {
        localStorage.setItem('isMuted', JSON.stringify(isMuted));
    }, [isMuted]);

    useEffect(() => {
        setCurrentMovie(movie);
    }, [movie]);

    // Trigger Animation on Mount
    useEffect(() => {
        console.log('MovieModal mounted');
        requestAnimationFrame(() => setIsVisible(true));
    }, []);

    const [alertMessage, setAlertMessage] = useState(null);

    const showThemedAlert = (msg) => {
        setAlertMessage(msg);
        setTimeout(() => setAlertMessage(null), 3000);
    };

    const mediaType = currentMovie.media_type || (currentMovie.first_air_date ? 'tv' : 'movie');

    // --- MY LIST LOGIC ---
    const loadData = () => {
        const list = JSON.parse(localStorage.getItem('jflix_mylist'));
        return Array.isArray(list) ? {} : (list || {});
    };

    const saveData = (data) => {
        localStorage.setItem('jflix_mylist', JSON.stringify(data));
        window.dispatchEvent(new Event('mylist-updated'));
    };

    useEffect(() => {
        const checkList = () => {
            const activeProfile = JSON.parse(localStorage.getItem('jflix_active_profile')) || { id: 'default' };
            const allData = loadData();
            const userList = allData[activeProfile.id] || [];
            const exists = userList.find(item => item.id === currentMovie.id);
            setIsInList(!!exists);
        };
        checkList();

        // Check if liked
        const activeProfile = JSON.parse(localStorage.getItem('jflix_active_profile')) || { id: 'default' };
        setIsLiked(isMovieLiked(activeProfile.id, currentMovie.id));
    }, [currentMovie]);

    const toggleMyList = () => {
        const activeProfile = JSON.parse(localStorage.getItem('jflix_active_profile')) || { id: 'default' };
        const allData = loadData();
        let userList = allData[activeProfile.id] || [];

        if (isInList) {
            userList = userList.filter(item => item.id !== currentMovie.id);
        } else {
            const itemToSave = {
                id: currentMovie.id,
                title: currentMovie.title || currentMovie.name,
                name: currentMovie.name || currentMovie.title,
                poster_path: currentMovie.poster_path,
                backdrop_path: currentMovie.backdrop_path,
                media_type: mediaType,
                vote_average: currentMovie.vote_average,
                release_date: currentMovie.release_date || currentMovie.first_air_date,
                genres: details?.genres || [],
                keywords: keywords || []
            };
            userList.push(itemToSave);
        }

        allData[activeProfile.id] = userList;
        saveData(allData);
        setIsInList(!isInList);
    };

    const toggleLike = () => {
        const activeProfile = JSON.parse(localStorage.getItem('jflix_active_profile')) || { id: 'default' };

        if (isLiked) {
            removeLikedMovie(activeProfile.id, currentMovie.id);
            setIsLiked(false);
        } else {
            const movieData = {
                id: currentMovie.id,
                title: currentMovie.title || currentMovie.name,
                name: currentMovie.name || currentMovie.title,
                media_type: mediaType,
                genres: details?.genres || [],
                keywords: keywords || []
            };
            addLikedMovie(activeProfile.id, movieData);
            setIsLiked(true);
        }
    };

    // --- FETCH DETAILS ---
    useEffect(() => {
        if (!currentMovie) return;

        setDetails(null);
        setShowVideo(false);
        setVideoKey(null);
        setLogoOpacity(1);
        setSimilar([]);
        setSimilarLogos({});
        setKeywords([]);
        setContentRating(null);

        const fetchDetails = async () => {
            try {
                const detailRes = await axios.get(`${BASE_URL}/${mediaType}/${currentMovie.id}`, {
                    params: { api_key: API_KEY, append_to_response: 'credits,images,videos,similar' }
                });

                setDetails(detailRes.data);
                setCast(detailRes.data.credits.cast.slice(0, 4));

                // Advanced Recommendations
                const fetchSmartRecommendations = async (baseDetails) => {
                    // Import dynamically to avoid top-level load if not needed
                    const { getAdvancedRecommendations } = await import('../utils/advancedRecommendations');

                    try {
                        const topPicks = await getAdvancedRecommendations(baseDetails.id, mediaType);

                        // Logos are not fetched in utility (kept lean), so fetch logos for top picks here
                        const picksWithLogos = await Promise.all(topPicks.map(async (item) => {
                            try {
                                const itemType = item.media_type || (item.first_air_date ? 'tv' : 'movie');
                                const imgRes = await axios.get(`${BASE_URL}/${itemType}/${item.id}/images`, {
                                    params: { api_key: API_KEY, include_image_language: 'en,null' }
                                });
                                const logo = imgRes.data.logos.find(l =>
                                    l.file_path && l.file_path.endsWith('.png')
                                );
                                return { ...item, logo_path: logo ? logo.file_path : null };
                            } catch (e) {
                                return item;
                            }
                        }));

                        setSimilar(picksWithLogos);

                        const logosMap = {};
                        picksWithLogos.forEach(item => {
                            logosMap[item.id] = item.logo_path;
                        });
                        setSimilarLogos(logosMap);

                    } catch (e) {
                        console.error("Advanced Recs Failed", e);
                        setSimilar([]);
                    }
                };

                fetchSmartRecommendations(detailRes.data);

                if (detailRes.data.seasons) {
                    const seasons = detailRes.data.seasons.filter(s => s.season_number > 0);
                    setAvailableSeasons(seasons);
                    if (seasons.length > 0) {
                        setSelectedSeasonDetails(seasons[0]);
                    }
                }

                const logos = detailRes.data.images.logos.filter(l => l.iso_639_1 === 'en');
                setLogoPath(logos.length > 0 ? logos[0].file_path : null);

                const videos = detailRes.data.videos.results;
                const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
                if (trailer) setVideoKey(trailer.key);

                if (mediaType === 'tv') fetchEpisodes(1);

                // Fetch content rating
                try {
                    if (mediaType === 'movie') {
                        const releaseDatesRes = await axios.get(`${BASE_URL}/movie/${currentMovie.id}/release_dates`, {
                            params: { api_key: API_KEY }
                        });
                        const usRelease = releaseDatesRes.data.results.find(r => r.iso_3166_1 === 'US');
                        if (usRelease && usRelease.release_dates.length > 0) {
                            const certification = usRelease.release_dates[0].certification;
                            if (certification) setContentRating(certification);
                        }
                    } else {
                        const contentRatingRes = await axios.get(`${BASE_URL}/tv/${currentMovie.id}/content_ratings`, {
                            params: { api_key: API_KEY }
                        });
                        const usRating = contentRatingRes.data.results.find(r => r.iso_3166_1 === 'US');
                        if (usRating && usRating.rating) {
                            setContentRating(usRating.rating);
                        }
                    }
                } catch (error) {
                    console.error("Error fetching content rating:", error);
                }

            } catch (error) { console.error("Error fetching details:", error); }
        };

        fetchDetails();

        const timer = setTimeout(() => {
            setShowVideo(true);
            // Fade out logo when trailer starts
            setLogoOpacity(0);
        }, 5000);

        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            document.body.appendChild(tag);
        }

        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'auto';
            clearTimeout(timer);
        };
    }, [currentMovie, mediaType]);

    useEffect(() => {
        if (showVideo && videoKey && window.YT && window.YT.Player) {
            // Capture the current mute state when creating the player
            const initialMuteState = isMuted;

            setTimeout(() => {
                const player = new window.YT.Player(`youtube-player-${currentMovie.id}`, {
                    events: {
                        'onReady': (event) => {
                            playerRef.current = event.target;
                            // Apply the mute state that was active when player was created
                            if (initialMuteState) {
                                event.target.mute();
                            } else {
                                event.target.unMute();
                            }
                        },
                        'onStateChange': (event) => {
                            if (event.data === 0) setShowVideo(false);
                        },
                        'onError': () => setShowVideo(false)
                    }
                });
            }, 500);
        }
        // Cleanup: clear player ref when video stops showing
        return () => {
            playerRef.current = null;
        };
    }, [showVideo, videoKey, currentMovie.id]);

    const fetchEpisodes = async (seasonNum) => {
        try {
            const res = await axios.get(`${BASE_URL}/tv/${currentMovie.id}/season/${seasonNum}`, { params: { api_key: API_KEY } });
            setEpisodes(res.data.episodes);
        } catch (error) { console.error(error); }
    };

    const handleSeasonChange = (e) => {
        const newSeasonNumber = parseInt(e.target.value);
        const seasonDetails = availableSeasons.find(s => s.season_number === newSeasonNumber);

        setSelectedSeason(newSeasonNumber);
        setSelectedSeasonDetails(seasonDetails);

        if (seasonDetails && new Date(seasonDetails.air_date) <= new Date()) {
            fetchEpisodes(newSeasonNumber);
        } else {
            setEpisodes([]); // Clear episodes if season is not released
        }
    };

    const toggleMute = () => {
        if (playerRef.current) {
            const newMuteState = !isMuted;
            if (newMuteState) {
                playerRef.current.mute();
            } else {
                playerRef.current.unMute();
            }
            setIsMuted(newMuteState);
        }
    };

    const switchMovie = (newMovie) => {
        const type = newMovie.media_type || (newMovie.first_air_date ? 'tv' : 'movie');
        setCurrentMovie({ ...newMovie, media_type: type });
    };

    const handlePlayClick = () => {
        onClose();
        if (mediaType === 'movie') {
            navigate(`/watch/${currentMovie.id}`);
        } else {
            navigate(`/watch/${currentMovie.id}?season=1&episode=1`);
        }
    };

    const handleEpisodeClick = (epNumber) => {
        onClose();
        navigate(`/watch/${currentMovie.id}?season=${selectedSeason}&episode=${epNumber}`);
    };

    if (!currentMovie || !details) return null;

    const getDuration = () => {
        if (mediaType === 'movie') {
            const h = Math.floor(details.runtime / 60);
            const m = details.runtime % 60;
            return `${h}h ${m}m`;
        } else {
            return `${details.number_of_seasons} Season${details.number_of_seasons > 1 ? 's' : ''}`;
        }
    };

    const getRatingDescription = (rating) => {
        const ratingDescriptions = {
            // Movie Ratings
            'G': 'General Audiences',
            'PG': 'Parental Guidance Suggested',
            'PG-13': 'Parents Strongly Cautioned',
            'R': 'Restricted',
            'NC-17': 'Adults Only',
            // TV Ratings
            'TV-Y': 'All Children',
            'TV-Y7': 'Directed to Older Children',
            'TV-Y7-FV': 'Directed to Older Children - Fantasy Violence',
            'TV-G': 'General Audience',
            'TV-PG': 'Parental Guidance Suggested',
            'TV-14': 'Parents Strongly Cautioned',
            'TV-MA': 'Mature Audience Only',
            // UK Ratings
            'U': 'Universal',
            // 'PG': 'Parental Guidance', // Duplicate of US PG
            '12': 'Suitable for 12 years and over',
            '12A': 'Suitable for 12 years and over',
            '15': 'Suitable only for 15 years and over',
            '18': 'Suitable only for adults',
            'R18': 'Restricted to adults',
        };
        return ratingDescriptions[rating] || rating;
    };

    const renderEpisodesContent = () => {
        if (episodes && episodes.length > 0) {
            return (
                <div className="pr-4">
                    {episodes.map((ep, index) => {
                        const isReleased = new Date(ep.air_date) <= new Date();
                        return (
                            <div
                                key={ep.id}
                                className="flex items-center gap-4 p-3 cursor-pointer rounded-md transition-colors duration-200 group hover:bg-neutral-800 border-b border-gray-700"
                                onClick={() => isReleased && handleEpisodeClick(ep.episode_number)}
                            >
                                <span className="text-xl text-gray-400 font-semibold">{index + 1}</span>
                                <div className="flex-shrink-0 w-36 h-20 relative overflow-hidden rounded-md bg-gray-900">
                                    {isReleased ? (
                                        <>
                                            <img
                                                src={ep.still_path ? `${IMG_URL_SMALL}${ep.still_path}` : '/placeholder.png'}
                                                alt={ep.name}
                                                className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white fill-current" viewBox="0 0 24 24">
                                                    <path d="M8 5v14l11-7z" />
                                                </svg>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500 text-xs font-medium">
                                            Unavailable
                                        </div>
                                    )}
                                </div>
                                <div className="flex-grow">
                                    <div className="flex justify-between items-baseline">
                                        <h5 className="text-sm font-bold truncate">{ep.name}</h5>
                                        <span className="text-xs text-gray-400">{ep.runtime ? `${ep.runtime}m` : ''}</span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{ep.overview}</p>
                                    {!isReleased && (
                                        <div className="mt-2 flex items-center gap-2 text-xs text-blue-600">
                                            <span>Coming in {new Date(ep.air_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                                            <button
                                                className={`ml-auto flex items-center gap-2 text-xs pr-2 ${reminders[ep.id] ? 'text-white' : 'text-gray-400 hover:text-white'}`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleItemReminder(ep.id);
                                                    if (!reminders[ep.id]) {
                                                        showThemedAlert(`We'll notify you when the season/episode of ${currentMovie.name || currentMovie.title} is released.`);
                                                    }
                                                }}
                                            >
                                                {reminders[ep.id] ? <FaBell /> : <FaRegBell />}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            );
        }

        if (selectedSeasonDetails && new Date(selectedSeasonDetails.air_date) > new Date()) {
            return (
                <div className="unreleased-season-info text-center py-10">
                    <p className="text-blue-600">Coming in {new Date(selectedSeasonDetails.air_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}</p>
                    <button
                        onClick={() => {
                            toggleItemReminder(selectedSeasonDetails.id);
                            if (!reminders[selectedSeasonDetails.id]) {
                                showThemedAlert(`We'll notify you when the season/episode of ${currentMovie.name || currentMovie.title} is released.`);
                            }
                        }}
                        className="reminder-button text-white mt-2"
                    >
                        {reminders[selectedSeasonDetails.id] ? <FaBell style={{ fontSize: '24px' }} /> : <FaRegBell style={{ fontSize: '24px' }} />}
                    </button>
                </div>
            );
        }

        return (
            <div className="text-center py-10 text-gray-400">
                <p>No episodes found for this season.</p>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto pt-10 pb-10 bg-black/70 backdrop-blur-sm no-scrollbar">
            <style>{`
        .custom-select-scroll::-webkit-scrollbar { width: 8px; }
        .custom-select-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-select-scroll::-webkit-scrollbar-thumb { background: #000; border-radius: 4px; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>


            {/* ALERT TOAST */}
            {alertMessage && createPortal(
                <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-[9999] flex items-center gap-3 px-6 py-3 rounded-lg bg-black border border-blue-900 shadow-[0_0_15px_rgba(30,58,138,0.5)] transition-all duration-300">
                    <FaBell className="text-blue-600 text-xl" />
                    <span className="text-white font-medium text-sm">{alertMessage}</span>
                </div>,
                document.body
            )}

            <div className="absolute inset-0" onClick={onClose}></div>

            {/* ANIMATED CONTAINER */}
            <div
                className={`relative bg-[#181818] w-full max-w-[850px] rounded-lg overflow-hidden shadow-2xl text-white z-10 transform transition-all duration-500 ease-out ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-10 opacity-0'}`}
            >

                <button onClick={onClose} className="absolute top-4 right-4 z-30 bg-[#181818] rounded-full p-1.5 hover:bg-white hover:text-black transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                <div
                    className="relative h-[480px] w-full bg-black overflow-hidden group"
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                >
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent z-10"></div>

                    {showVideo && videoKey ? (
                        <div className="w-full h-full relative">
                            <iframe
                                id={`youtube-player-${currentMovie.id}`}
                                className="w-full h-[130%] -mt-[5%] object-cover transform scale-110 pointer-events-none"
                                src={`https://www.youtube.com/embed/${videoKey}?autoplay=1&controls=0&showinfo=0&rel=0&modestbranding=1&enablejsapi=1`}
                                title="Trailer"
                                frameBorder="0"
                                allow="autoplay; encrypted-media"
                                allowFullScreen
                            ></iframe>
                            <div className="absolute inset-0 w-full h-full"></div>
                        </div>
                    ) : (
                        <img
                            src={`${IMG_URL}${details.backdrop_path || currentMovie.backdrop_path}`}
                            alt={details.title}
                            className="w-full h-full object-cover"
                        />
                    )}

                    <div className="absolute bottom-[5%] left-8 z-20 w-[60%]">
                        {logoPath ? (
                            <img
                                src={`${IMG_URL_SMALL}${logoPath}`}
                                alt="Logo"
                                className={`h-16 md:h-24 object-contain mb-4 origin-left transition-opacity duration-500 ${showVideo && !isHovering ? 'opacity-0' : 'opacity-100'}`}
                            />
                        ) : (
                            <h1
                                className={`text-3xl font-bold mb-4 transition-opacity duration-500 ${showVideo && !isHovering ? 'opacity-0' : 'opacity-100'}`}
                            >
                                {details.title || details.name}
                            </h1>
                        )}

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handlePlayClick}
                                className="bg-white text-black px-6 py-1.5 rounded font-bold flex items-center gap-2 hover:bg-gray-200 transition text-base"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                Play
                            </button>

                            <button onClick={toggleMyList} className="w-9 h-9 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white hover:bg-white/10 transition">
                                {isInList ? <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>}
                            </button>

                            <button onClick={toggleLike} className="w-9 h-9 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white hover:bg-white/10 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill={isLiked ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                            </button>
                        </div>
                    </div>

                    {showVideo && videoKey && (
                        <div className="absolute bottom-[5%] right-8 z-20">
                            <button onClick={toggleMute} className="w-9 h-9 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white hover:bg-white/10 transition pointer-events-auto">
                                {isMuted ? <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" /><path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>}
                            </button>
                        </div>
                    )}
                </div>

                <div className="px-8 pb-8">
                    <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-8 mb-8">
                        <div>
                            <div className="flex items-center gap-3 text-sm font-bold mb-4 text-gray-300">
                                <span className="text-green-400">{details.vote_average?.toFixed(1)} Rated</span>
                                <span>{details.release_date?.split('-')[0] || details.first_air_date?.split('-')[0]}</span>
                                <span className="border border-gray-500 px-1 text-[10px] rounded">HD</span>
                                <span>{getDuration()}</span>
                            </div>
                            <p className="text-white text-sm leading-relaxed">{details.overview}</p>
                        </div>

                        <div className="text-xs space-y-3 mt-9">
                            <div><span className="text-gray-500">Cast: </span><span className="text-gray-300">{cast.map(c => c.name).join(', ')}</span></div>
                            <div><span className="text-gray-500">Genres: </span><span className="text-gray-300">{details.genres.map(g => g.name).join(', ')}</span></div>
                            {contentRating && (
                                <div>
                                    <span className="text-gray-500">Rating: </span>
                                    <span className="text-gray-300">{contentRating} ({getRatingDescription(contentRating)})</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {mediaType === 'tv' && availableSeasons.length > 0 && (
                        <div className="w-full border-t border-gray-700 pt-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-bold">Episodes</h3>
                                {availableSeasons.length > 1 ? (
                                    <div className="relative">
                                        <select value={selectedSeason} onChange={handleSeasonChange} className="bg-[#242424] text-white border border-gray-600 px-3 py-1.5 rounded focus:outline-none focus:border-gray-400 cursor-pointer text-sm font-medium appearance-none pr-8 custom-select-scroll">
                                            {availableSeasons.map((season) => (<option key={season.id} value={season.season_number}>{season.name} ({season.episode_count} Episodes)</option>))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-300"><svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg></div>
                                    </div>
                                ) : (<span className="text-gray-400 text-sm font-medium">Season 1</span>)}
                            </div>
                            <div className="space-y-1 w-full">
                                {renderEpisodesContent()}
                            </div>
                        </div>
                    )}

                    {/* --- MORE LIKE THIS --- */}
                    {mediaType === 'movie' && similar.length > 0 && (
                        <div className="w-full border-t border-gray-700 pt-6">
                            <h3 className="text-lg font-bold mb-4">More Like This</h3>
                            <div className="space-y-4">
                                {/* Row 1 */}
                                <div className="grid grid-cols-3 gap-4">
                                    {similar.slice(0, 9).map((item) => (
                                        <div
                                            key={item.id}
                                            onClick={() => switchMovie(item)}
                                            className="bg-[#2f2f2f] rounded overflow-hidden cursor-pointer group relative aspect-video overflow-hidden"
                                        >
                                            {item.backdrop_path ? (
                                                <img src={`${IMG_URL_SMALL}${item.backdrop_path}`} alt={item.title || item.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-[#202020] flex items-center justify-center text-gray-500 text-xs">No Image</div>
                                            )}

                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors duration-300"></div>

                                            {/* LOGO (ANIMATED) */}
                                            {similarLogos[item.id] || item.logo_path ? (
                                                <div className="absolute left-3 bottom-2 w-[60%] h-10 transition-all duration-500 ease-in-out transform origin-bottom-left group-hover:bottom-1/2 group-hover:left-1/2 group-hover:w-[80%] group-hover:h-16 group-hover:-translate-x-1/2 group-hover:translate-y-1/2">
                                                    <img
                                                        src={`${IMG_URL_SMALL}${similarLogos[item.id] || item.logo_path}`}
                                                        className="w-full h-full object-contain"
                                                        alt="Logo"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="absolute left-3 bottom-2 w-[80%] transition-all duration-500 ease-in-out group-hover:bottom-1/2 group-hover:left-1/2 group-hover:-translate-x-1/2 group-hover:translate-y-1/2 group-hover:scale-110">
                                                    <span className="text-white font-bold text-xs drop-shadow-md leading-tight text-center">{item.title || item.name}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                {/* Row 2 */}
                                {similar.length > 9 && (
                                    <div className="grid grid-cols-3 gap-4">
                                        {similar.slice(9, 18).map((item) => (
                                            <div
                                                key={item.id}
                                                onClick={() => switchMovie(item)}
                                                className="bg-[#2f2f2f] rounded overflow-hidden cursor-pointer group relative aspect-video overflow-hidden"
                                            >
                                                {item.backdrop_path ? (
                                                    <img src={`${IMG_URL_SMALL}${item.backdrop_path}`} alt={item.title || item.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full bg-[#202020] flex items-center justify-center text-gray-500 text-xs">No Image</div>
                                                )}

                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors duration-300"></div>

                                                {/* LOGO (ANIMATED) */}
                                                {similarLogos[item.id] || item.logo_path ? (
                                                    <div className="absolute left-3 bottom-2 w-[60%] h-10 transition-all duration-500 ease-in-out transform origin-bottom-left group-hover:bottom-1/2 group-hover:left-1/2 group-hover:w-[80%] group-hover:h-16 group-hover:-translate-x-1/2 group-hover:translate-y-1/2">
                                                        <img
                                                            src={`${IMG_URL_SMALL}${similarLogos[item.id] || item.logo_path}`}
                                                            className="w-full h-full object-contain"
                                                            alt="Logo"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="absolute left-3 bottom-2 w-[80%] transition-all duration-500 ease-in-out group-hover:bottom-1/2 group-hover:left-1/2 group-hover:-translate-x-1/2 group-hover:translate-y-1/2 group-hover:scale-110">
                                                        <span className="text-white font-bold text-xs drop-shadow-md leading-tight text-center">{item.title || item.name}</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {/* Row 3 */}
                                {similar.length > 18 && (
                                    <div className="grid grid-cols-3 gap-4">
                                        {similar.slice(18, 27).map((item) => (
                                            <div
                                                key={item.id}
                                                onClick={() => switchMovie(item)}
                                                className="bg-[#2f2f2f] rounded overflow-hidden cursor-pointer group relative aspect-video overflow-hidden"
                                            >
                                                {item.backdrop_path ? (
                                                    <img src={`${IMG_URL_SMALL}${item.backdrop_path}`} alt={item.title || item.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full bg-[#202020] flex items-center justify-center text-gray-500 text-xs">No Image</div>
                                                )}

                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors duration-300"></div>

                                                {/* LOGO (ANIMATED) */}
                                                {similarLogos[item.id] || item.logo_path ? (
                                                    <div className="absolute left-3 bottom-2 w-[60%] h-10 transition-all duration-500 ease-in-out transform origin-bottom-left group-hover:bottom-1/2 group-hover:left-1/2 group-hover:w-[80%] group-hover:h-16 group-hover:-translate-x-1/2 group-hover:translate-y-1/2">
                                                        <img
                                                            src={`${IMG_URL_SMALL}${similarLogos[item.id] || item.logo_path}`}
                                                            className="w-full h-full object-contain"
                                                            alt="Logo"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="absolute left-3 bottom-2 w-[80%] transition-all duration-500 ease-in-out group-hover:bottom-1/2 group-hover:left-1/2 group-hover:-translate-x-1/2 group-hover:translate-y-1/2 group-hover:scale-110">
                                                        <span className="text-white font-bold text-xs drop-shadow-md leading-tight text-center">{item.title || item.name}</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MovieModal;