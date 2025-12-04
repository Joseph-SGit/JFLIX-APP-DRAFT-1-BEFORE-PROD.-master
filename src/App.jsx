import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Profiles from './pages/Profiles';
import AddProfile from './pages/AddProfile';
import Browse from './pages/Browse';
import TVShows from './pages/TVShows';
import Movies from './pages/Movies';
import MyList from './pages/MyList';
import Search from './pages/Search';
import Watch from './pages/Watch';
import ForYou from './pages/ForYou';
import MovieModal from './components/MovieModal';
// REMOVED: import WindowControls...

function App() {
  const [selectedMovie, setSelectedMovie] = useState(null);

  return (
    <Router>
      <div className="min-h-screen w-full bg-[#141414] text-white font-sans relative">
        
        {/* REMOVED: <WindowControls /> */}

        {selectedMovie && (
          <MovieModal 
            movie={selectedMovie} 
            onClose={() => setSelectedMovie(null)} 
          />
        )}

        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/profiles" element={<Profiles />} />
          <Route path="/add-profile" element={<AddProfile />} />
          <Route path="/browse" element={<Browse onOpenModal={setSelectedMovie} />} />
          <Route path="/tv-shows" element={<TVShows onOpenModal={setSelectedMovie} />} />
          <Route path="/movies" element={<Movies onOpenModal={setSelectedMovie} />} />
          <Route path="/for-you" element={<ForYou onOpenModal={setSelectedMovie} />} />
          <Route path="/my-list" element={<MyList onOpenModal={setSelectedMovie} />} />
          <Route path="/search" element={<Search onOpenModal={setSelectedMovie} />} />
          <Route path="/watch/:id" element={<Watch />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;