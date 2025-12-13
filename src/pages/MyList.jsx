import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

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

const MyList = ({ onOpenModal }) => {
    const navigate = useNavigate();
    const [activeProfile, setActiveProfile] = useState(null);
    const [myList, setMyList] = useState([]);
    const [filter, setFilter] = useState('all');

    // 1. Load Profile
    useEffect(() => {
        const storedActive = JSON.parse(localStorage.getItem('jflix_active_profile'));
        if (storedActive) setActiveProfile(storedActive);
        else {
            const allProfiles = JSON.parse(localStorage.getItem('jflix_profiles')) || [];
            if (allProfiles.length > 0) setActiveProfile(allProfiles[0]);
        }
    }, []);

    // 2. Load Data when Profile is ready
    useEffect(() => {
        if (activeProfile) {
            loadList();
            window.addEventListener('mylist-updated', loadList);
            return () => window.removeEventListener('mylist-updated', loadList);
        }
    }, [activeProfile]);

    // 3. Profile-Specific Load Logic
    const loadList = () => {
        const allData = JSON.parse(localStorage.getItem('jflix_mylist')) || {};
        const userList = allData[activeProfile?.id] || [];
        setMyList(userList);
    };

    // 4. Remove Logic
    const removeFromList = (e, movie) => {
        e.stopPropagation(); // Prevent opening modal

        const allData = JSON.parse(localStorage.getItem('jflix_mylist')) || {};
        const currentList = allData[activeProfile?.id] || [];
        const newList = currentList.filter(item => item.id !== movie.id);

        allData[activeProfile?.id] = newList;
        localStorage.setItem('jflix_mylist', JSON.stringify(allData));

        // Update State locally instantly
        setMyList(newList);
        window.dispatchEvent(new Event('mylist-updated')); // Notify modal if open
    };

    const filteredList = myList.filter(item => {
        if (filter === 'all') return true;
        return item.media_type === filter;
    });

    // Hide scrollbar
    useEffect(() => {
        const style = document.createElement('style');
        style.innerHTML = `
            html, body, #root {
                overflow-y: auto;
                scrollbar-width: none;
                -ms-overflow-style: none;
            }
            html::-webkit-scrollbar, body::-webkit-scrollbar, #root::-webkit-scrollbar {
                display: none;
            }
        `;
        document.head.appendChild(style);
        return () => document.head.removeChild(style);
    }, []);

    return (
        <div className="min-h-screen bg-[#141414] text-white animate-fade-in">
            <header className="fixed top-0 w-full z-50 h-16 bg-[#141414] flex items-center justify-between pl-4 md:pl-12 pr-48 border-b border-transparent shadow-md">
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
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/search')} className="text-white hover:text-gray-300 transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></button>
                    <div onClick={() => navigate('/profiles')} className="w-8 h-8 rounded overflow-hidden cursor-pointer border border-transparent hover:border-white transition">
                        {activeProfile ? <MiniFaceIcon gradient={activeProfile.gradient} /> : <div className="w-full h-full bg-gray-500"></div>}
                    </div>
                </div>
            </header>

            <div className="pt-24 px-4 md:px-12 pb-10">

                <div className="flex items-center gap-8 mb-6">
                    <h1 className="text-xl md:text-2xl font-bold text-white">My List</h1>
                    <div className="flex items-center gap-6 text-sm font-medium text-gray-400">
                        <button onClick={() => setFilter('all')} className={`transition ${filter === 'all' ? 'text-blue-600 font-bold' : 'hover:text-white'}`}>Show All</button>
                        <button onClick={() => setFilter('movie')} className={`transition ${filter === 'movie' ? 'text-blue-600 font-bold' : 'hover:text-white'}`}>Movies</button>
                        <button onClick={() => setFilter('tv')} className={`transition ${filter === 'tv' ? 'text-blue-600 font-bold' : 'hover:text-white'}`}>TV Shows</button>
                    </div>
                </div>

                {filteredList.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {filteredList.map((item) => (
                            <div key={item.id} onClick={() => onOpenModal(item)} className="group relative cursor-pointer">
                                <div className="relative aspect-[2/3] overflow-hidden rounded-md">
                                    <img
                                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                                        alt={item.title || item.name}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {/* Minus Button Overlay */}
                                        <div className="absolute bottom-2 right-2">
                                            <button
                                                onClick={(e) => removeFromList(e, item)}
                                                className="w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white hover:bg-white/20 transition"
                                                title="Remove from list"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center mt-20 text-gray-500">
                        <p className="text-lg">You haven't added any {filter === 'all' ? 'titles' : filter === 'movie' ? 'movies' : 'TV shows'} to your list yet.</p>
                    </div>
                )}

            </div>
        </div>
    );
};

export default MyList;
