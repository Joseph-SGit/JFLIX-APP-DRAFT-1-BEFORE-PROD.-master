import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AddProfile = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');

  const colors = [
    'from-blue-500 to-blue-700', 'from-red-500 to-red-700',
    'from-green-500 to-green-700', 'from-yellow-500 to-yellow-700',
    'from-purple-500 to-purple-700', 'from-pink-500 to-pink-700'
  ];

  const handleSave = (e) => {
    e.preventDefault();
    if (name) {
      const existing = JSON.parse(localStorage.getItem('jflix_profiles')) || [];
      const randomColor = colors[Math.floor(Math.random() * colors.length)];
      const newProfile = { id: Date.now(), name: name, gradient: randomColor };

      const updatedProfiles = [...existing, newProfile];
      localStorage.setItem('jflix_profiles', JSON.stringify(updatedProfiles));
      navigate('/profiles');
    }
  };

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url('https://assets.nflxext.com/ffe/siteui/vlv3/f841d4c7-10e1-40af-bcae-07a3f8dc141a/f6d7434e-d6de-4185-a6d4-c77a2d08737b/US-en-20220502-popsignuptwoweeks-perspective_alpha_website_medium.jpg')` }}
    >
      <div className="absolute inset-0 bg-black/60"></div>

      <div className="fixed top-0 left-0 p-6 z-50">
        <h1
          onClick={() => navigate('/')}
          className="text-4xl md:text-5xl font-bold text-blue-600 tracking-tighter uppercase drop-shadow-md cursor-pointer"
          style={{ textShadow: '0 0 20px rgba(37, 99, 235, 0.7)' }}
        >
          JFLIX
        </h1>
      </div>

      <div className="relative z-10 flex items-center justify-center h-full">

        {/* OPACITY CHANGED TO 50% (bg-black/50) */}
        <div className="w-full max-w-[350px] bg-black/50 p-10 rounded-md shadow-2xl backdrop-blur-sm">

          <h2 className="text-2xl font-bold text-white mb-6 text-left">Add Profile</h2>

          <form onSubmit={handleSave} className="flex flex-col gap-4">

            <div className="relative">
              <input
                type="text"
                placeholder="Profile Name"
                autoFocus
                className="w-full h-10 px-3 rounded bg-white text-black text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600 border-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded mt-4 transition"
            >
              Save
            </button>

            <button
              type="button"
              onClick={() => navigate('/profiles')}
              className="w-full h-10 border border-gray-500 text-gray-400 hover:text-white hover:border-white text-sm font-bold rounded transition uppercase tracking-wide"
            >
              Cancel
            </button>

          </form>
        </div>
      </div>
    </div>
  );
};

export default AddProfile;