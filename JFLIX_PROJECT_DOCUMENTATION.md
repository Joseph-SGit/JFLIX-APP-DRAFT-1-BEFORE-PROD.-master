# JFLIX Project Documentation

## 1. Executive Overview

**JFLIX** is a high-fidelity, desktop-based streaming application designed to emulate the premium experience of leading VOD platforms like Netflix. Built using **React 19** and wrapped in **Electron**, it offers a responsive, fluid interface for browsing and watching movies and TV shows.

Use **The Movie Database (TMDB)** as its primary content source, JFLIX differentiates itself with a **client-side personalized recommendation engine**, robust profile management, and a custom licensing system. The application focuses heavily on visual aesthetics (using **Tailwind CSS**) and user engagement features like "Continue Watching" and "For You" personalization.

## 2. Technology Stack

### Core Frameworks
*   **Frontend Library**: [React 19](https://react.dev/)
*   **Build Tool**: [Vite](https://vitejs.dev/) (Fast HMR and bundling)
*   **Desktop Runtime**: [Electron 39](https://www.electronjs.org/)
*   **Routing**: [React Router DOM v7](https://reactrouter.com/)

### Styling & UI
*   **CSS Framework**: [Tailwind CSS v3](https://tailwindcss.com/)
*   **Icons**: React Icons (Feather, FontAwesome, etc.)
*   **Animations**: CSS Transitions & custom keyframe animations

### Data & Logic
*   **HTTP Client**: [Axios](https://axios-http.com/)
*   **Video Playback**: [HLS.js](https://github.com/video-dev/hls.js/) (HTTP Live Streaming support)
*   **Search**: [Fuse.js](https://fusejs.io/) (Fuzzy search capability) & TMDB Search API

## 3. Architecture & Design

### High-Level Architecture
JFLIX follows a **Client-Side SPA (Single Page Application)** architecture wrapped in an Electron shell. It does not rely on a proprietary backend for content delivery; instead, it queries public APIs (TMDB) directly from the client.

1.  **Presentation Layer**: React components handling UI rendering and user interaction.
2.  **Logic Layer**: Custom hooks and utility functions processing data (recommendations, sorting, filtering).
3.  **Data Persistence**: `localStorage` is used extensively for persisting user sessions, profiles, watch history, and license keys.
4.  **Integration Layer**: Direct API calls to TMDB.

### Directory Structure
*   `electron.js`: The main process entry point for the desktop application.
*   `src/`:
    *   `App.jsx`: Main entry component handling routing and global modals (License Gate, Movie Details).
    *   `pages/`: Full-screen route components (Browse, Watch, Search, etc.).
    *   `components/`: Reusable UI elements (Row, MovieModal, LicenseGate).
    *   `utils/`: Core business logic (API config, recommendation algorithms, license verification).
    *   `assets/`: Static resources.

## 4. Key Features & Functionality

### 🔐 Licensing System
*   **Gatekeeper**: `LicenseGate` component blocks access until a valid key is provided.
*   **Verification**: `utils/license.js` handles local validation and server-side checks.
*   **Revocation**: Handles dynamic key revocation/banning.

### 👤 Profile Management
*   **Multi-User Support**: Users can create multiple profiles.
*   **Personalization**: Each profile has its own `watchHistory`, `likedMovies`, and lists.
*   **Visuals**: Profiles are assigned unique gradient avatars.

### 🎬 Content Browsing
*   **Hero Carousel**: Large, cinematic slideshow of trending content with "Smart Routing" (direct play vs. details).
*   **Infinite Rows**: Horizontal scrolling capability (`Row` component) for categories like "Trending", "Action", etc.
*   **Hover Effects**: Micro-interactions scaling cards and showing metadata on hover.

### 🧠 Recommendation Engine
Located in `utils/recommendations.js`, this is a sophisticated client-side algorithm:
*   **Scoring System**:
    *   **Genre Match (40%)**: Weights content matching the user's preferred genres.
    *   **Quality (30%)**: favor items with higher TMDB vote averages.
    *   **Recency/Popularity (20%)**: Boosts new releases and trending items.
    *   **Success (10%)**: Uses vote count as a proxy for engagement.
*   **Filtering**: Automatically removes already watched items.

### 📺 Video Player
*   **Custom Player**: The `Watch` page implements a custom video player interface.
*   **HLS Integration**: Capable of streaming `.m3u8` playlists for adaptive bitrate streaming.
*   **Continue Watching**: Tracks progress and saves playback position to resume later.

## 5. Detailed Page Breakdown

| Page Route | Component | Description |
| :--- | :--- | :--- |
| `/` | `Landing.jsx` | Initial splash screen or welcome page. |
| `/profiles` | `Profiles.jsx` | Profile selection screen. |
| `/add-profile` | `AddProfile.jsx` | Form to create a new user profile. |
| `/browse` | `Browse.jsx` | The main home dashboard. Features the Hero Slider and category rows. Aggregates "Trending", "For You", and "Best Movies". |
| `/tv-shows` | `TVShows.jsx` | Filtered view showing only TV Series. |
| `/movies` | `Movies.jsx` | Filtered view showing only Movies. |
| `/for-you` | `ForYou.jsx` | Dedicated personalized view generated entirely by the recommendation algorithm. |
| `/my-list` | `MyList.jsx` | User's saved/bookmarked content. |
| `/search` | `Search.jsx` | Search interface using TMDB API and Fuse.js for results. |
| `/watch/:id` | `Watch.jsx` | The playback interface. Handles stream loading and player controls. |

## 6. Logic & Implementation Details

### Data Fetching (`Browse.jsx`)
The `Row` component is designed to be self-sufficient. It accepts a `fetchUrl` prop. If data is not explicitly provided, it:
1.  Fetches page 1 and page 2 from TMDB to ensure a full buffer of content.
2.  Filters out items without posters.
3.  Implements "looping" logic for infinite scroll illusion.

### Recommendation Logic (`recommendations.js`)
*   **Input**: `profileId`
*   **Process**:
    1.  Loads user's top genres and liked keywords.
    2.  Fetches candidates from TMDB Discovery API using these parameters.
    3.  Filters out watched items.
    4.  Applies the weighted scoring formula.
    5.  Sorts by score descending.

### Infrastructure & Deploy
*   **Dev Server**: `npm run dev` starts the Vite server.
*   **Electron**: `npm run electron` launches the Electron window pointing to the local Vite server.
*   **Production**: `npm run electron:pack` builds the React app and packages it with Electron Builder into a generic executable.

## 7. APIs and Integration

### The Movie Database (TMDB) v3
*   **Base URL**: `https://api.themoviedb.org/3`
*   **Key Endpoints Used**:
    *   `/trending/all/day`: Hero slider content.
    *   `/discover/movie`: Genre-based fetching and recommendations.
    *   `/movie/top_rated`: "Best Movies" row.
    *   `/tv/top_rated`: "Best Shows" row.
    *   `/search/multi`: Search functionality.

### LocalStorage Keys
The app relies heavily on the browser's LocalStorage API for persistence:
*   `jflix_license_key`: Stores the user's license.
*   `jflix_profiles`: Array of user profiles.
*   `jflix_active_profile`: The currently logged-in profile.
*   `jflix_master_profile`: Stores preferences (likes/dislikes) for recommendations.
*   `jflix_watched_history`: Stores progress for "Continue Watching".
