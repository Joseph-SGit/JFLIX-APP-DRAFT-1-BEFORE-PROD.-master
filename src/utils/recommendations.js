import axios from 'axios';

import { API_KEY, BASE_URL } from './config';

// Load master profile from localStorage
export const loadMasterProfile = (profileId) => {
    try {
        const allProfiles = JSON.parse(localStorage.getItem('jflix_master_profile')) || {};
        return allProfiles[profileId] || { likedMovies: [], genreScores: {}, keywordScores: {} };
    } catch (e) {
        console.error('Error loading master profile:', e);
        return { likedMovies: [], genreScores: {}, keywordScores: {} };
    }
};

// Save master profile to localStorage
export const saveMasterProfile = (profileId, profile) => {
    try {
        const allProfiles = JSON.parse(localStorage.getItem('jflix_master_profile')) || {};
        allProfiles[profileId] = profile;
        localStorage.setItem('jflix_master_profile', JSON.stringify(allProfiles));
    } catch (e) {
        console.error('Error saving master profile:', e);
    }
};

// Delete master profile for a user
export const deleteMasterProfile = (profileId) => {
    try {
        const allProfiles = JSON.parse(localStorage.getItem('jflix_master_profile')) || {};
        delete allProfiles[profileId];
        localStorage.setItem('jflix_master_profile', JSON.stringify(allProfiles));
    } catch (e) {
        console.error('Error deleting master profile:', e);
    }
};

// Add liked movie to master profile
export const addLikedMovie = (profileId, movie) => {
    const profile = loadMasterProfile(profileId);

    // Check if already liked
    if (profile.likedMovies.find(m => m.id === movie.id)) {
        return profile;
    }

    // Add movie to liked list
    profile.likedMovies.push({
        id: movie.id,
        title: movie.title || movie.name,
        media_type: movie.media_type,
        genres: movie.genres || [],
        keywords: movie.keywords || []
    });

    // Update genre scores
    (movie.genres || []).forEach(genre => {
        profile.genreScores[genre.id] = (profile.genreScores[genre.id] || 0) + 1;
    });

    // Update keyword scores
    (movie.keywords || []).forEach(keyword => {
        profile.keywordScores[keyword.id] = (profile.keywordScores[keyword.id] || 0) + 1;
    });

    saveMasterProfile(profileId, profile);
    return profile;
};

// Remove liked movie from master profile
export const removeLikedMovie = (profileId, movieId) => {
    const profile = loadMasterProfile(profileId);

    const movieIndex = profile.likedMovies.findIndex(m => m.id === movieId);
    if (movieIndex === -1) return profile;

    const movie = profile.likedMovies[movieIndex];

    // Remove from liked list
    profile.likedMovies.splice(movieIndex, 1);

    // Update genre scores
    (movie.genres || []).forEach(genre => {
        if (profile.genreScores[genre.id]) {
            profile.genreScores[genre.id]--;
            if (profile.genreScores[genre.id] <= 0) {
                delete profile.genreScores[genre.id];
            }
        }
    });

    // Update keyword scores
    (movie.keywords || []).forEach(keyword => {
        if (profile.keywordScores[keyword.id]) {
            profile.keywordScores[keyword.id]--;
            if (profile.keywordScores[keyword.id] <= 0) {
                delete profile.keywordScores[keyword.id];
            }
        }
    });

    saveMasterProfile(profileId, profile);
    return profile;
};

// Check if movie is liked
export const isMovieLiked = (profileId, movieId) => {
    const profile = loadMasterProfile(profileId);
    return profile.likedMovies.some(m => m.id === movieId);
};

// Load watched history from localStorage
const loadWatchedHistory = (profileId) => {
    try {
        const allHistory = JSON.parse(localStorage.getItem('jflix_watched_history')) || {};
        return allHistory[profileId] || [];
    } catch (e) {
        return [];
    }
};

// Calculate relevancy score for a movie
const calculateRelevancyScore = (movie, profile) => {
    let score = 0;

    // 1. Genre & Keyword Match (40%)
    let genreKeywordScore = 0;
    const movieGenres = movie.genre_ids || (movie.genres ? movie.genres.map(g => g.id) : []);
    const genreScores = profile.genreScores || {};

    // Genre matching
    const totalGenreScore = Object.values(genreScores).reduce((a, b) => a + b, 0) || 1;
    let genreMatchScore = 0;
    movieGenres.forEach(genreId => {
        if (genreScores[genreId]) {
            genreMatchScore += genreScores[genreId] / totalGenreScore;
        }
    });

    // Genre contributes 70% of the 40%
    genreKeywordScore += genreMatchScore * 28;

    // Keyword matching (30% of 40%) - simplified bonus if genre matches
    if (movieGenres.some(g => genreScores[g])) {
        genreKeywordScore += 12;
    }

    score += genreKeywordScore;

    // 2. Quality - Vote Average (30%)
    const voteAverage = movie.vote_average || 0;
    score += (voteAverage / 10) * 30;

    // 3. Popularity / Recency (20%)
    // Popularity (10%)
    const popularityScore = Math.min((movie.popularity || 0) / 100, 1) * 10;
    score += popularityScore;

    // Recency (10%) - favor movies from last 3 years
    const releaseDate = movie.release_date || movie.first_air_date;
    if (releaseDate) {
        const releaseYear = new Date(releaseDate).getFullYear();
        const currentYear = new Date().getFullYear();
        const yearDiff = currentYear - releaseYear;

        if (yearDiff <= 1) score += 10;
        else if (yearDiff <= 3) score += 7;
        else if (yearDiff <= 5) score += 4;
        else if (yearDiff <= 10) score += 2;
    }

    // 4. Success / Vote Count (10%)
    // Using vote_count as proxy for success since revenue data is often missing
    const voteCount = movie.vote_count || 0;
    const voteCountScore = Math.min(voteCount / 1000, 1) * 10;
    score += voteCountScore;

    return score;
};

// Generate recommendations
export const generateRecommendations = async (profileId) => {
    const profile = loadMasterProfile(profileId);

    // If no liked movies, return empty
    if (profile.likedMovies.length === 0) {
        return [];
    }

    // Get watched history
    const watchedIds = loadWatchedHistory(profileId).map(m => m.id);

    // Get top genres
    const sortedGenres = Object.entries(profile.genreScores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([id]) => id);

    // Get Keywords
    const likedKeywords = (profile.likedKeywords || []).map(k => k.id);
    const dislikedKeywords = (profile.dislikedKeywords || []).map(k => k.id);

    if (sortedGenres.length === 0) {
        return [];
    }

    try {
        // Fetch recommendations from TMDB
        const genreString = sortedGenres.join(',');

        // API Params
        const params = {
            api_key: API_KEY,
            with_genres: genreString,
            sort_by: 'popularity.desc',
            'vote_average.gte': 6,
            'vote_count.gte': 100,
            language: localStorage.getItem('jflix_config_language') || 'en-US'
        };

        // Add Keywords to Params
        // with_keywords can be comma (AND) or pipe (OR). We want recommended items to contain AT LEAST ONE of the liked keywords if possible.
        // BUT strict filtering might result in zero results if the intersection is too small.
        // Better strategy: Don't force 'with_keywords' unless user really wants it. 
        // OR: Use 'without_keywords' to strictly exclude.
        if (dislikedKeywords.length > 0) {
            params.without_keywords = dislikedKeywords.join(',');
        }

        // Strategy for Liked Keywords:
        // We can pass them as 'with_keywords' (OR logic) but checking genreString AND keywords might be too restrictive?
        // Let's try adding them with OR logic.
        // Actually, let's keep it simple: Exclude disliked, but don't force liked because we primarily filter by Genre.
        // IF we use 'with_keywords', it acts as an intersection with 'with_genres'.
        // Let's rely on scoring/sorting if we had keyword data, but we don't.
        // So relying on `without_keywords` is critical for 'dislike'.
        // For 'like', maybe we can do a separate fetch? 
        // For now, let's just add the exclusion logic.

        // Fetch multiple pages to get more candidates
        const promises = [1, 2, 3].map(page =>
            axios.get(`${BASE_URL}/discover/movie`, {
                params: { ...params, page }
            })
        );

        const responses = await Promise.all(promises);
        let allMovies = responses.flatMap(r => r.data.results);

        // Filter out watched movies and movies without posters
        allMovies = allMovies.filter(movie =>
            !watchedIds.includes(movie.id) && movie.poster_path
        );

        // Remove duplicates
        const uniqueMovies = [];
        const seenIds = new Set();
        allMovies.forEach(movie => {
            if (!seenIds.has(movie.id)) {
                seenIds.add(movie.id);
                uniqueMovies.push(movie);
            }
        });

        // Calculate scores and sort
        const scoredMovies = uniqueMovies.map(movie => ({
            ...movie,
            media_type: 'movie',
            relevancyScore: calculateRelevancyScore(movie, profile)
        }));

        scoredMovies.sort((a, b) => b.relevancyScore - a.relevancyScore);

        // Return top 30
        return scoredMovies.slice(0, 30);

    } catch (error) {
        console.error('Error generating recommendations:', error);
        return [];
    }
};
