import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import NotificationBell from './NotificationBell';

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

const Header = ({ transparentOnTop = false }) => {
    const navigate = useNavigate();
    const { activeProfile } = useNotifications();
    const [isScrolled, setIsScrolled] = useState(false);

    React.useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 0);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const headerBg = transparentOnTop 
        ? (isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/80 to-transparent') 
        : 'bg-[#141414]';

    return (
        <header className={`fixed top-0 w-full z-50 h-16 flex items-center justify-between pl-4 md:pl-12 pr-12 md:pr-48 border-b border-transparent shadow-md transition-all duration-500 ${headerBg}`}>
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
                
                {/* Notification Bell */}
                <NotificationBell />

                {/* Search */}
                <button onClick={() => navigate('/search')} className="text-white hover:text-gray-300 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </button>

                {/* Profile */}
                <div onClick={() => navigate('/profiles')} className="w-8 h-8 rounded overflow-hidden cursor-pointer border border-transparent hover:border-white transition">
                    {activeProfile ? <MiniFaceIcon gradient={activeProfile.gradient} /> : <div className="w-full h-full bg-gray-500"></div>}
                </div>
            </div>
        </header>
    );
};

export default Header;
