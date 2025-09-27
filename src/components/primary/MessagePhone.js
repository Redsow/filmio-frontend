import React, { useEffect, useState } from 'react';

const RotatePhonePrompt = () => {
    const [isPortrait, setIsPortrait] = useState(true);
    const [isVisible, setIsVisible] = useState(false);

    const handleOrientationChange = () => {
        setIsPortrait(window.innerHeight > window.innerWidth);
    };

    useEffect(() => {
        window.addEventListener('resize', handleOrientationChange);
        handleOrientationChange();


        const timer = setTimeout(() => setIsVisible(true), 100);

        return () => {
            window.removeEventListener('resize', handleOrientationChange);
            clearTimeout(timer);
        };
    }, []);

    if (isPortrait) {
        return (
            <div className={`
                flex items-center justify-center min-h-screen bg-gray-800 bg-opacity-75
            `}>
                <div className={`
                    bg-gray-900/80 backdrop-blur-lg border border-purple-500/30
                    p-8 rounded-3xl shadow-2xl text-center max-w-xs mx-4
                    transform transition-all duration-700
                    ${isVisible ? 'scale-100' : 'scale-90'}
                `}>
                    <div className="animate-bounce-slow mx-auto mb-6">
                        <div className="bg-gray-800 border-2 border-purple-500/50 rounded-3xl p-5 w-32 h-32 mx-auto relative">
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full w-16 h-16 flex items-center justify-center animate-spin-slow">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>

                    <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
                        Переверните телефон
                    </h2>

                    <p className="text-purple-200/90 mb-6 leading-relaxed">
                        Для оптимального просмотра используйте ландшафтный режим
                    </p>

                    <div className="flex justify-center">
                        <div className="w-12 h-1 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full"></div>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};

export default RotatePhonePrompt;