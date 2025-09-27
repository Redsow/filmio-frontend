import React, { useEffect, useState } from 'react';
import { Outlet } from "react-router-dom";

const BaseLayout = () => {
    return (
        <div className="relative min-h-screen w-full bg-gradient-to-br from-gray-100 to-gray-300 dark:from-gray-800 dark:to-gray-900 text-gray-900 dark:text-gray-100">
            {/* Анимированный градиентный фон */}
            <div className="fixed inset-0 w-full h-full bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-700 dark:from-indigo-800 dark:via-purple-900 dark:to-blue-900 animate-gradient-background"></div>

            {/* Декоративные элементы */}
            <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-blue-300/20 dark:bg-blue-700/10 blur-2xl"></div>
                <div className="absolute bottom-10 right-10 w-40 h-40 rounded-full bg-purple-300/20 dark:bg-purple-700/10 blur-3xl"></div>
                <div className="absolute top-1/3 right-1/4 w-24 h-24 rounded-full bg-indigo-300/20 dark:bg-indigo-700/10 blur-xl"></div>
            </div>

            {/* Основной контейнер с контентом - теперь с правильным размещением */}
            <div className="relative z-10 container mx-auto px-4 py-8 min-h-screen flex flex-col">
                <div className="flex-grow flex items-center justify-center py-10">
                    <div className={`w-full max-w-6xl transition-all duration-700 ease-out`}>
                            <div className="p-6 md:p-8">
                                <Outlet />
                            </div>
                    </div>
                </div>
            </div>

            <style jsx="true">{`
                @keyframes gradientBackground {
                    0% {
                        background-position: 0% 50%;
                    }
                    50% {
                        background-position: 100% 50%;
                    }
                    100% {
                        background-position: 0% 50%;
                    }
                }

                .animate-gradient-background {
                    background-size: 300% 300%;
                    animation: gradientBackground 15s ease infinite;
                }

                /* Стили для светлой темы */
                .animate-gradient-background {
                    background: linear-gradient(45deg, #6bd3ff, #3073f0, #824f9c, #3073f0);
                }

                /* Стили для темной темы */
                .dark .animate-gradient-background {
                    background: linear-gradient(45deg, #192f5e, #472c70, #0a1535, #241752);
                }
            `}</style>
        </div>
    );
};

export default BaseLayout;