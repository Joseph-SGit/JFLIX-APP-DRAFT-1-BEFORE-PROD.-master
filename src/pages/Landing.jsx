import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Landing = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');

  useEffect(() => {
    try {
      const existingProfiles = JSON.parse(localStorage.getItem('jflix_profiles')) || [];
      if (Array.isArray(existingProfiles) && existingProfiles.length > 0) {
        navigate('/profiles');
      }
    } catch (e) {
      console.error("Error parsing profiles:", e);
      localStorage.removeItem('jflix_profiles'); // Clear corrupted data
    }
  }, [navigate]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (username) {
      const firstProfile = [{
        id: Date.now(),
        name: username,
        gradient: 'from-blue-500 to-blue-900'
      }];
      localStorage.setItem('jflix_profiles', JSON.stringify(firstProfile));
      navigate('/profiles');
    } else {
      alert("Please enter a name.");
    }
  };

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url('https://assets.nflxext.com/ffe/siteui/vlv3/f841d4c7-10e1-40af-bcae-07a3f8dc141a/f6d7434e-d6de-4185-a6d4-c77a2d08737b/US-en-20220502-popsignuptwoweeks-perspective_alpha_website_medium.jpg')` }}
    >
      <div className="absolute inset-0 bg-black/60"></div>

      <div className="fixed top-0 left-0 p-6 z-50">
        <h1
          className="text-4xl md:text-5xl font-bold text-blue-600 tracking-tighter uppercase drop-shadow-md"
          style={{ textShadow: '0 0 20px rgba(37, 99, 235, 0.7)' }}
        >
          JFLIX
        </h1>
      </div>

      <div className="relative z-10 flex items-center justify-center h-full">

        {/* OPACITY CHANGED TO 50% (bg-black/50) */}
        <div className="w-full max-w-[350px] bg-black/50 p-10 rounded-md shadow-2xl backdrop-blur-sm">

          <h2 className="text-2xl font-bold text-white mb-6 text-left">Add Profile</h2>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">

            <div className="relative">
              <input
                type="text"
                placeholder="Username"
                className="w-full h-10 px-3 rounded bg-white text-black text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600 border-none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded mt-4 transition"
            >
              Add Profile
            </button>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Landing;