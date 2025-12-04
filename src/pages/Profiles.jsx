import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteMasterProfile } from '../utils/recommendations';

const FaceIcon = ({ gradient }) => (
  <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center relative shadow-2xl`}>
    <div className="absolute top-[25%] w-full flex justify-between px-[22%]">
      <div className="w-4 h-4 md:w-5 md:h-5 bg-white rounded-full shadow-sm"></div>
      <div className="w-4 h-4 md:w-5 md:h-5 bg-white rounded-full shadow-sm"></div>
    </div>
    <svg className="absolute bottom-[20%] w-[50%]" viewBox="0 0 100 50">
      <path d="M10 10 Q 50 60 90 10" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" />
    </svg>
  </div>
);

const DeleteModal = ({ isOpen, onConfirm, onCancel }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-black border border-gray-700 p-8 rounded shadow-2xl max-w-sm w-full text-center">
        <h2 className="text-xl text-white font-bold mb-4">Delete Profile?</h2>
        <p className="text-gray-400 mb-8 text-sm">This profile's history, list, and settings will be permanently deleted.</p>
        <div className="flex gap-4">
          <button onClick={onConfirm} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded transition">Yes, Delete</button>
          <button onClick={onCancel} className="flex-1 border border-gray-500 hover:border-white text-gray-400 hover:text-white font-bold py-2 rounded transition">No</button>
        </div>
      </div>
    </div>
  );
};

const Profiles = () => {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [isManaging, setIsManaging] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      const storedProfiles = JSON.parse(localStorage.getItem('jflix_profiles')) || [];
      setProfiles(Array.isArray(storedProfiles) ? storedProfiles : []);
    } catch (e) {
      console.error("Error loading profiles:", e);
      setProfiles([]);
    }
  }, []);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingId]);

  const handleProfileClick = (type, profileId) => {
    if (isManaging) return;

    if (type === 'add') {
      navigate('/add-profile');
    } else {
      // --- FIX 1: FIND AND SAVE THE SPECIFIC ACTIVE PROFILE ---
      const selectedProfile = profiles.find(p => p.id === profileId);
      if (selectedProfile) {
        localStorage.setItem('jflix_active_profile', JSON.stringify(selectedProfile));
        navigate('/browse');
      }
    }
  };

  const confirmDelete = () => {
    if (profileToDelete) {
      const updated = profiles.filter(p => p.id !== profileToDelete);
      setProfiles(updated);
      localStorage.setItem('jflix_profiles', JSON.stringify(updated));

      // Delete master profile data
      deleteMasterProfile(profileToDelete);

      setProfileToDelete(null);
      if (updated.length === 0) setIsManaging(false);
    }
  };

  const startEditing = (profile) => {
    setEditingId(profile.id);
    setEditName(profile.name);
  };

  const saveEdit = () => {
    if (editingId && editName.trim()) {
      const updated = profiles.map(p =>
        p.id === editingId ? { ...p, name: editName } : p
      );
      setProfiles(updated);
      localStorage.setItem('jflix_profiles', JSON.stringify(updated));
    }
    setEditingId(null);
    setEditName("");
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') saveEdit();
  };

  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#141414] animate-fade-in relative">
      <DeleteModal isOpen={!!profileToDelete} onConfirm={confirmDelete} onCancel={() => setProfileToDelete(null)} />

      <div className="fixed top-0 left-0 p-6 z-50">
        <h1 onClick={() => navigate('/')} className="text-4xl md:text-5xl font-bold text-blue-600 tracking-tighter uppercase cursor-pointer">JFLIX</h1>
      </div>

      <h1 className="text-3xl md:text-4xl text-white mb-14 font-medium tracking-tight">
        {isManaging ? "Manage Profiles" : "Who's watching?"}
      </h1>

      <div className="flex flex-wrap justify-center gap-4 md:gap-6">
        {profiles.map((profile) => (
          <div key={profile.id} className="group flex flex-col items-center w-20 md:w-28 relative">
            <div
              onClick={() => handleProfileClick('user', profile.id)}
              className={`relative w-20 h-20 md:w-28 md:h-28 rounded-md overflow-hidden transition duration-200 ${isManaging ? 'cursor-default' : 'cursor-pointer border-2 border-transparent group-hover:border-white'}`}
            >
              <FaceIcon gradient={profile.gradient} />
              {isManaging && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 animate-fade-in">
                  <button onClick={(e) => { e.stopPropagation(); startEditing(profile); }} className="bg-white text-black p-1.5 rounded-full hover:bg-gray-200 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setProfileToDelete(profile.id); }} className="bg-blue-600 text-white p-1.5 rounded-full hover:bg-blue-700 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              )}
            </div>
            <div className="mt-3 w-full flex justify-center h-8">
              {editingId === profile.id ? (
                <input ref={inputRef} type="text" value={editName} onChange={(e) => setEditName(e.target.value)} onBlur={saveEdit} onKeyDown={handleKeyDown} className="w-full bg-black/50 text-white text-xs md:text-sm text-center border-b border-white outline-none pb-1" />
              ) : (
                <span className="text-xs md:text-base text-gray-400 group-hover:text-white transition cursor-default">{profile.name}</span>
              )}
            </div>
          </div>
        ))}

        {!isManaging && profiles.length < 5 && (
          <div onClick={() => handleProfileClick('add')} className="group flex flex-col items-center cursor-pointer w-20 md:w-28">
            <div className="w-20 h-20 md:w-28 md:h-28 rounded-md flex items-center justify-center overflow-hidden border-2 border-transparent transition duration-200 bg-transparent hover:bg-[#2a2a2a] group-hover:border-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 md:h-14 md:w-14 text-gray-500 group-hover:text-gray-200 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="10" strokeWidth="1.5" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v8m-4-4h8" /></svg>
            </div>
            <span className="mt-3 text-xs md:text-base text-gray-500 group-hover:text-white transition">Add Profile</span>
          </div>
        )}
      </div>

      <button onClick={() => setIsManaging(!isManaging)} className={`mt-12 border px-6 py-1.5 transition uppercase tracking-widest text-xs font-light ${isManaging ? 'bg-white text-black border-white hover:bg-blue-600 hover:text-white hover:border-blue-600 font-bold' : 'border-gray-500 text-gray-400 hover:text-white hover:border-white'}`}>
        {isManaging ? "Done" : "Manage Profiles"}
      </button>
    </div>
  );
};

export default Profiles;