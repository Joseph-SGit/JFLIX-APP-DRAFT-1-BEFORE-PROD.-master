import React from 'react';

const RevokedMessage = ({ onRetry }) => {
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141414] text-white">
            <div className="w-full max-w-2xl p-8 md:p-12 text-center animate-fade-in relative z-10">

                {/* Icon */}
                <div className="mb-6 flex justify-center">
                    <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                </div>

                {/* Main Heading */}
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 text-white drop-shadow-lg">
                    Your License Has Been Revoked For Misuse Of The App.
                </h1>

                {/* Description */}
                <p className="text-gray-400 text-lg md:text-xl font-medium mb-10 max-w-lg mx-auto leading-relaxed">
                    If you think there was a mistake, contact the owner.
                </p>

                {/* Action Button */}
                <button
                    onClick={onRetry}
                    className="group relative px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full transition-all duration-300 shadow-lg hover:shadow-blue-600/30 overflow-hidden"
                >
                    <span className="relative z-10 flex items-center gap-2">
                        Enter New License
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </span>
                </button>

            </div>

            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-red-900 to-red-600"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-red-900/5 to-transparent pointer-events-none"></div>
        </div>
    );
};

export default RevokedMessage;
