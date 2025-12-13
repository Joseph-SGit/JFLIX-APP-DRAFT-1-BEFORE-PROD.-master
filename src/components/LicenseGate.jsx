import React, { useState } from 'react';
import axios from 'axios';
import { validateLicenseKey } from '../utils/license';

const LicenseGate = ({ onVerify }) => {
    const [key, setKey] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!key.trim()) return;

        setIsLoading(true);
        setError(null);

        const result = await validateLicenseKey(key.trim());

        setIsLoading(false);

        if (result.success) {
            onVerify();
        } else {
            setError(result.message);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414] text-white">
            <div className="w-full max-w-md p-8 md:p-12 bg-black/40 backdrop-blur-md rounded-xl border border-white/10 shadow-2xl animate-fade-in relative overflow-hidden">

                {/* Background Decor */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600"></div>

                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tighter text-blue-600 mb-2">JFLIX</h1>
                    <p className="text-gray-400 text-sm">Enter your license key to activate</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <input
                            type="text"
                            placeholder="License Key"
                            value={key}
                            onChange={(e) => setKey(e.target.value)}
                            className="w-full bg-[#222] border border-gray-700 focus:border-blue-500 rounded px-4 py-3 text-white placeholder-gray-500 outline-none transition-all duration-300"
                            disabled={isLoading}
                        />
                    </div>

                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-red-500 text-xs text-center font-medium">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading || !key.trim()}
                        className={`w-full py-3 rounded font-bold transition-all duration-300 ${isLoading
                                ? 'bg-blue-900/50 text-gray-400 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-blue-600/20'
                            }`}
                    >
                        {isLoading ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Activating...
                            </span>
                        ) : 'Activate JFLIX'}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <p className="text-xs text-gray-600">Secure Activation System</p>
                </div>
            </div>
        </div>
    );
};

export default LicenseGate;
