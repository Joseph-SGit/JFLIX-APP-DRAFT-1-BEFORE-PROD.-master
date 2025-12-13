import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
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
import LicenseGate from './components/LicenseGate';
import RevokedMessage from './components/RevokedMessage';
import { isAppActivated, verifyLicenseStatus } from './utils/license';

// REMOVED: import WindowControls...

function App() {
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [isLicenseVerified, setIsLicenseVerified] = useState(false);
  const [isCheckingLicense, setIsCheckingLicense] = useState(true);
  const [isRevoked, setIsRevoked] = useState(false);

  useEffect(() => {
    const checkLicense = async () => {
      // 1. Local Check
      const activated = isAppActivated();

      if (!activated) {
        setIsLicenseVerified(false);
        setIsCheckingLicense(false);
        return;
      }

      // 2. Server Check (Startup Only)
      try {
        const { isValid, isRevoked: revokedStatus } = await verifyLicenseStatus();

        if (revokedStatus) {
          setIsRevoked(true);
          // Do NOT clear data here. Just block access.
          setIsCheckingLicense(false);
          return;
        }

        if (!isValid) {
          // Legacy user / missing key -> Force re-activation
          setIsLicenseVerified(false);
          localStorage.removeItem('jflix_status_verified');
          setIsCheckingLicense(false);
          return;
        }

        setIsLicenseVerified(true);

      } catch (e) {
        // Fail open on network error
        setIsLicenseVerified(true);
      } finally {
        setIsCheckingLicense(false);
      }
    };
    checkLicense();
    // No periodic interval check
  }, []);

  const handleLicenseVerified = () => {
    setIsLicenseVerified(true);
  };

  const handleRevocationRetry = () => {
    // Now we clear the keys to allow entry of a new one
    localStorage.removeItem('jflix_status_verified');
    localStorage.removeItem('jflix_license_key');
    setIsRevoked(false);
    setIsLicenseVerified(false);
  };

  if (isCheckingLicense) {
    return <div className="min-h-screen bg-[#141414]"></div>;
  }

  if (isRevoked) {
    return <RevokedMessage onRetry={handleRevocationRetry} />;
  }

  if (!isLicenseVerified) {
    return <LicenseGate onVerify={handleLicenseVerified} />;
  }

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