import React from 'react';
import { FaRegFileVideo, FaPlay, FaDownload } from 'react-icons/fa';
import {useNavigate} from "react-router-dom";

const Help = () => {
    const navigate = useNavigate();

    return (
        <div
            className="max-w-6xl container mx-auto mt-12 p-10 bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-700 text-white rounded-3xl shadow-xl">
            <div className="flex justify-between items-center mb-6">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center text-lg text-neutral-200 hover:text-blue-300 dark:hover:text-blue-400 transition-colors"
                >
                    <i className="fas fa-chevron-left mr-2"></i>Назад
                </button>
            </div>
            <div className="text-center mb-12">
                <h1 className="text-5xl font-extrabold text-white mb-4">Поддерживаемые форматы видео</h1>
                <p className="text-lg text-neutral-200">Загружайте видео по прямым ссылкам для совместного просмотра с друзьями.</p>
            </div>

            {/* Информация о прямых ссылках */}
            <div className="bg-white dark:bg-neutral-800 p-8 rounded-xl shadow-2xl mb-8">
                <div className="flex items-center space-x-5 mb-6">
                    <FaRegFileVideo className="text-4xl text-blue-500"/>
                    <h2 className="text-3xl font-semibold text-gray-900 dark:text-white">Видео файлы по прямым ссылкам</h2>
                </div>

                <div className="text-gray-700 dark:text-gray-300 space-y-4">
                    <p className="text-lg">
                        Наш сервис поддерживает воспроизведение видео файлов, размещенных на серверах и доступных по прямым HTTP/HTTPS ссылкам.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div className="bg-gray-50 dark:bg-neutral-700 p-6 rounded-lg">
                            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white flex items-center">
                                <FaPlay className="mr-2 text-green-500"/>
                                Поддерживаемые форматы
                            </h3>
                            <ul className="space-y-2">
                                <li><strong>MP4</strong> - наиболее совместимый формат</li>
                                <li><strong>WebM</strong> - современный веб-формат</li>
                                <li><strong>OGG</strong> - открытый формат</li>
                                <li><strong>MOV</strong> - формат QuickTime</li>
                                <li><strong>AVI</strong> - классический формат</li>
                            </ul>
                        </div>

                        <div className="bg-gray-50 dark:bg-neutral-700 p-6 rounded-lg">
                            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white flex items-center">
                                <FaDownload className="mr-2 text-purple-500"/>
                                Требования к ссылкам
                            </h3>
                            <ul className="space-y-2">
                                <li>• Ссылка должна быть публично доступной</li>
                                <li>• Поддержка протоколов HTTP/HTTPS</li>
                                <li>• Прямая ссылка на видео файл</li>
                                <li>• Без авторизации и капчи</li>
                                <li>• Стабильное соединение с сервером</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Примеры ссылок */}
            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-lg mb-8">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">✅ Примеры правильных ссылок</h3>
                <div className="space-y-3">
                    <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                        <code className="text-sm text-green-700 dark:text-green-300 break-all">
                            https://example.com/video.mp4
                        </code>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                        <code className="text-sm text-green-700 dark:text-green-300 break-all">
                            https://cdn.example.com/movies/film.webm
                        </code>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                        <code className="text-sm text-green-700 dark:text-green-300 break-all">
                            https://storage.site.ru/videos/movie.mov
                        </code>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                        <code className="text-sm text-green-700 dark:text-green-300 break-all">
                            https://myserver.com/content/video.ogg
                        </code>
                    </div>
                </div>
            </div>

            {/* Дополнительная информация */}
            <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">💡 Полезные советы</h3>
                <ul className="text-gray-700 dark:text-gray-300 space-y-2">
                    <li>• Используйте MP4 формат для лучшей совместимости</li>
                    <li>• Убедитесь, что сервер поддерживает CORS для кросс-доменных запросов</li>
                    <li>• Проверьте ссылку в браузере - она должна сразу начать загружать видео</li>
                    <li>• Для больших файлов рекомендуется использовать CDN или быстрые серверы</li>
                    <li>• Ссылка должна заканчиваться расширением видео файла (.mp4, .webm, .ogg)</li>
                </ul>
            </div>
        </div>
    );
};

export default Help;