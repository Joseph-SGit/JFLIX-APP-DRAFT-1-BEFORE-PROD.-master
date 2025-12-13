import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { loadMasterProfile, saveMasterProfile } from '../utils/recommendations';
import { API_KEY, BASE_URL } from '../utils/config';

const GENRE_MAP = {
    28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
    80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
    14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
    9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi',
    10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western'
};

const ConfigureModal = ({ isOpen, onClose, profileId, onSave }) => {
    const [activeTab, setActiveTab] = useState('general');
    const [language, setLanguage] = useState('en-US');
    const [age, setAge] = useState('');
    const [genres, setGenres] = useState([]);

    // Keywords State
    const [likedKeywords, setLikedKeywords] = useState([]);
    const [dislikedKeywords, setDislikedKeywords] = useState([]);
    const [keywordInput, setKeywordInput] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        // Load specific config
        const storedLang = localStorage.getItem('jflix_config_language') || 'en-US';
        const storedAge = localStorage.getItem('jflix_config_age') || '';
        setLanguage(storedLang);
        setAge(storedAge);

        // Load Genres from Master Profile
        const profile = loadMasterProfile(profileId);

        // Load Keywords
        setLikedKeywords(profile.likedKeywords || []);
        setDislikedKeywords(profile.dislikedKeywords || []);

        const scores = profile.genreScores || {};
        const sorted = Object.entries(scores)
            .map(([id, score]) => ({ id: parseInt(id), score, name: GENRE_MAP[id] || `Genre ${id}` }))
            .sort((a, b) => b.score - a.score);
        setGenres(sorted);
    }, [isOpen, profileId]);

    // Search Keywords
    useEffect(() => {
        if (!keywordInput || keywordInput.length < 2) {
            setSearchResults([]);
            return;
        }

        const delaySearch = setTimeout(async () => {
            setSearching(true);
            try {
                const res = await axios.get(`${BASE_URL}/search/keyword`, {
                    params: { api_key: API_KEY, query: keywordInput, page: 1 }
                });
                setSearchResults(res.data.results.slice(0, 5));
            } catch (e) {
                console.error(e);
            }
            setSearching(false);
        }, 500);

        return () => clearTimeout(delaySearch);
    }, [keywordInput]);

    const addKeyword = (keyword, type) => {
        if (type === 'like') {
            if (!likedKeywords.find(k => k.id === keyword.id)) {
                setLikedKeywords([...likedKeywords, keyword]);
            }
        } else {
            if (!dislikedKeywords.find(k => k.id === keyword.id)) {
                setDislikedKeywords([...dislikedKeywords, keyword]);
            }
        }
        setKeywordInput('');
        setSearchResults([]);
    };

    const removeKeyword = (id, type) => {
        if (type === 'like') {
            setLikedKeywords(likedKeywords.filter(k => k.id !== id));
        } else {
            setDislikedKeywords(dislikedKeywords.filter(k => k.id !== id));
        }
    };

    const handleSave = () => {
        localStorage.setItem('jflix_config_language', language);
        localStorage.setItem('jflix_config_age', age);

        const profile = loadMasterProfile(profileId);

        // Save Genres
        const newScores = {};
        genres.forEach((g, index) => {
            newScores[g.id] = 1000 - (index * 10);
        });
        profile.genreScores = newScores;

        // Save Keywords
        profile.likedKeywords = likedKeywords;
        profile.dislikedKeywords = dislikedKeywords;

        saveMasterProfile(profileId, profile);

        onSave();
        onClose();
    };

    const moveGenre = (index, direction) => {
        const newGenres = [...genres];
        if (direction === 'up' && index > 0) {
            [newGenres[index], newGenres[index - 1]] = [newGenres[index - 1], newGenres[index]];
        } else if (direction === 'down' && index < newGenres.length - 1) {
            [newGenres[index], newGenres[index + 1]] = [newGenres[index + 1], newGenres[index]];
        }
        setGenres(newGenres);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-[#181818] w-full max-w-lg rounded-lg shadow-2xl overflow-hidden border border-gray-800">

                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-700 bg-[#202020]">
                    <h2 className="text-xl font-bold text-white">Configure Recommendations</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-700">
                    <button onClick={() => setActiveTab('general')} className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'general' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-gray-200'}`}>General</button>
                    <button onClick={() => setActiveTab('keywords')} className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'keywords' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-gray-200'}`}>Keywords</button>
                    <button onClick={() => setActiveTab('profile')} className={`flex-1 py-3 text-sm font-medium transition ${activeTab === 'profile' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-gray-200'}`}>Ranking</button>
                </div>

                {/* Content */}
                <div className="p-6 max-h-[500px] overflow-y-auto scrollbar-hide">
                    {activeTab === 'general' ? (
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Content Language</label>
                                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full bg-[#333] border border-gray-600 rounded p-2 text-white focus:outline-none focus:border-blue-500">
                                    <option value="en-US">English (United States)</option>
                                    <option value="es-ES">Spanish (Español)</option>
                                    <option value="fr-FR">French (Français)</option>
                                    <option value="de-DE">German (Deutsch)</option>
                                    <option value="it-IT">Italian (Italiano)</option>
                                    <option value="pt-BR">Portuguese (Brasil)</option>
                                    <option value="ja-JP">Japanese (日本語)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">My Age</label>
                                <input
                                    type="text"
                                    value={age}
                                    onChange={(e) => setAge(e.target.value)}
                                    placeholder="e.g. 25"
                                    className="w-full bg-[#333] border border-gray-600 rounded p-2 text-white focus:outline-none focus:border-blue-500"
                                />
                            </div>
                        </div>
                    ) : activeTab === 'keywords' ? (
                        <div className="space-y-6">
                            {/* Search Input */}
                            <div className="relative">
                                <label className="block text-sm font-medium text-gray-400 mb-2">Add Keywords</label>
                                <input
                                    type="text"
                                    value={keywordInput}
                                    onChange={(e) => setKeywordInput(e.target.value)}
                                    placeholder="Search keywords (e.g. superhero, space)..."
                                    className="w-full bg-[#333] border border-gray-600 rounded p-2 text-white focus:outline-none focus:border-blue-500"
                                />
                                {searchResults.length > 0 && (
                                    <div className="absolute top-full left-0 w-full bg-[#222] border border-gray-700 rounded mt-1 z-20 shadow-xl">
                                        {searchResults.map(k => (
                                            <div key={k.id} className="p-2 hover:bg-[#333] flex justify-between items-center group">
                                                <span className="text-white text-sm">{k.name}</span>
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                                                    <button onClick={() => addKeyword(k, 'like')} className="text-green-400 hover:text-green-300 text-xs px-2 py-1 border border-green-500 rounded">Like</button>
                                                    <button onClick={() => addKeyword(k, 'dislike')} className="text-red-400 hover:text-red-300 text-xs px-2 py-1 border border-red-500 rounded">Dislike</button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Lists */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <h4 className="text-green-400 text-sm font-bold mb-2">Liked</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {likedKeywords.map(k => (
                                            <span key={k.id} className="bg-green-900/30 text-green-300 px-2 py-1 rounded text-xs flex items-center gap-1 border border-green-800">
                                                {k.name}
                                                <button onClick={() => removeKeyword(k.id, 'like')} className="hover:text-white">&times;</button>
                                            </span>
                                        ))}
                                        {likedKeywords.length === 0 && <span className="text-gray-600 text-xs italic">No liked keywords</span>}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="text-red-400 text-sm font-bold mb-2">Disliked</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {dislikedKeywords.map(k => (
                                            <span key={k.id} className="bg-red-900/30 text-red-300 px-2 py-1 rounded text-xs flex items-center gap-1 border border-red-800">
                                                {k.name}
                                                <button onClick={() => removeKeyword(k.id, 'dislike')} className="hover:text-white">&times;</button>
                                            </span>
                                        ))}
                                        {dislikedKeywords.length === 0 && <span className="text-gray-600 text-xs italic">No disliked keywords</span>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <p className="text-sm text-gray-400 mb-4">Rearrange your top genres to influence what you see first.</p>

                            {genres.length === 0 ? (
                                <div className="text-center text-gray-500 py-10">
                                    No genre data yet. Start liking movies!
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {genres.map((genre, index) => (
                                        <div key={genre.id} className="flex items-center justify-between bg-[#2a2a2a] p-3 rounded border border-gray-700">
                                            <span className="text-white font-medium">
                                                {index + 1}. {genre.name}
                                            </span>
                                            <div className="flex gap-1">
                                                <button onClick={() => moveGenre(index, 'up')} disabled={index === 0} className={`p-1 rounded ${index === 0 ? 'text-gray-600' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}>
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                                                </button>
                                                <button onClick={() => moveGenre(index, 'down')} disabled={index === genres.length - 1} className={`p-1 rounded ${index === genres.length - 1 ? 'text-gray-600' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}>
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-700 bg-[#202020] flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-gray-300 hover:text-white font-medium">Cancel</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold shadow-lg transition">Save Changes</button>
                </div>

            </div>
        </div>
    );
};

export default ConfigureModal;
