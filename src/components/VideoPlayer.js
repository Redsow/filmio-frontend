import React, {
    forwardRef,
    useImperativeHandle,
    useEffect,
    useRef,
    useState
} from 'react';
import { Play, Pause, SkipForward, SkipBack, Maximize, Volume2, VolumeX } from 'lucide-react';

const VideoPlayer = forwardRef(({
                                    url,
                                    playing,
                                    onPlay,
                                    onPause,
                                    onSeek,
                                    onError,
                                    thumbnailUrl,
                                    videoTitle,
                                    autoPlay = false
                                }, ref) => {
    const videoRef = useRef(null);
    const containerRef = useRef(null);
    const progressBarRef = useRef(null);

    const [isReady, setIsReady] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [userInteracted, setUserInteracted] = useState(false);
    const [pendingPlay, setPendingPlay] = useState(false);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const syncIntervalRef = useRef(null);
    const seekInProgressRef = useRef(false);
    const lastSeekTimeRef = useRef(null);
    const lastReportedTimeRef = useRef(null);
    const playbackRateRef = useRef(1);
    const controlsTimeoutRef = useRef(null);
    const isInitializingRef = useRef(false);

    const SEEK_THROTTLE_MS = 1000;
    const MIN_SEEK_DIFF_SEC = 1.0;
    const CONTROLS_HIDE_DELAY = 3000;

    // Обработка клавиш
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isReady || hasError) return;

            // Предотвращаем обработку если фокус на input элементах
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    setUserInteracted(true);
                    togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    setUserInteracted(true);
                    skipTime(-10);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    setUserInteracted(true);
                    skipTime(10);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    setUserInteracted(true);
                    adjustVolume(0.1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    setUserInteracted(true);
                    adjustVolume(-0.1);
                    break;
                case 'KeyM':
                    e.preventDefault();
                    setUserInteracted(true);
                    toggleMute();
                    break;
                case 'KeyF':
                    e.preventDefault();
                    toggleFullscreen();
                    break;
            }
        };

        // Добавляем обработчик на контейнер плеера, если он в фокусе
        const container = containerRef.current;
        if (container) {
            container.addEventListener('keydown', handleKeyDown);
        }

        // Также добавляем глобальный обработчик
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            if (container) {
                container.removeEventListener('keydown', handleKeyDown);
            }
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isReady, hasError, volume, isMuted]);

    // Отслеживание взаимодействия пользователя
    useEffect(() => {
        const handleUserInteraction = () => {
            setUserInteracted(true);
            // Если есть отложенное воспроизведение, запускаем его
            if (pendingPlay) {
                setPendingPlay(false);
                attemptPlay();
            }
        };

        // Добавляем обработчики на различные события взаимодействия
        const events = ['click', 'keydown', 'touchstart'];
        events.forEach(event => {
            document.addEventListener(event, handleUserInteraction, { once: true });
        });

        return () => {
            events.forEach(event => {
                document.removeEventListener(event, handleUserInteraction);
            });
        };
    }, [pendingPlay]);

    // Инициализация видео при изменении URL
    useEffect(() => {
        if (!url) {
            setIsReady(false);
            setHasError(false);
            return;
        }

        const video = videoRef.current;
        if (!video) return;

        const initVideo = async () => {
            try {
                isInitializingRef.current = true;
                stopSyncInterval();
                resetState();

                video.src = url;
                video.load();

                // Ждем загрузки метаданных
                await new Promise((resolve, reject) => {
                    const handleLoadedMetadata = () => {
                        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
                        video.removeEventListener('error', handleError);
                        resolve();
                    };

                    const handleError = (e) => {
                        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
                        video.removeEventListener('error', handleError);
                        reject(e);
                    };

                    video.addEventListener('loadedmetadata', handleLoadedMetadata);
                    video.addEventListener('error', handleError);
                });

                setIsReady(true);
                setIsLoading(false);

                // Попытка автовоспроизведения только если пользователь уже взаимодействовал
                if ((autoPlay || playing) && userInteracted) {
                    await attemptPlay();
                } else if (autoPlay || playing) {
                    setPendingPlay(true);
                }

            } catch (error) {
                console.error("Error initializing video:", error);
                handleVideoError(error);
            } finally {
                isInitializingRef.current = false;
            }
        };

        initVideo();

        return () => {
            stopSyncInterval();
            clearControlsTimeout();
            isInitializingRef.current = false;
        };
    }, [url, autoPlay, userInteracted]);

    // Функция безопасного воспроизведения
    const attemptPlay = async () => {
        const video = videoRef.current;
        if (!video || hasError) return false;

        try {
            await video.play();
            setIsPlaying(true);
            setPendingPlay(false);
            return true;
        } catch (error) {
            console.warn("Play attempt failed:", error.message);

            if (error.name === 'NotAllowedError' || error.message.includes('user agent')) {
                setPendingPlay(true);
                setIsPlaying(false);
                return false;
            } else {
                setIsPlaying(false);
                onError?.(error);
                return false;
            }
        }
    };

    // Синхронизация с внешним состоянием playing
    useEffect(() => {
        if (!isReady || isInitializingRef.current) return;

        const video = videoRef.current;
        if (!video) return;

        console.log('Syncing external playing state:', playing, 'current isPlaying:', isPlaying, 'video.paused:', video.paused);

        if (playing !== undefined) {
            if (playing && video.paused && !hasError) {
                console.log('External state says play, video is paused - attempting play');
                if (userInteracted) {
                    attemptPlay();
                } else {
                    setPendingPlay(true);
                }
            } else if (!playing && !video.paused) {
                console.log('External state says pause, video is playing - pausing');
                video.pause();
                setIsPlaying(false);
            }
        }
    }, [playing, isReady, hasError, userInteracted]);

    // Обработчики событий видео
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handlePause = () => {
            if (isInitializingRef.current) return;
            console.log('Video pause event fired');
            setIsPlaying(false);
            onPause?.();
            stopSyncInterval();
        };

        const handlePlay = () => {
            if (isInitializingRef.current) return;
            console.log('Video play event fired');
            setIsPlaying(true);
            setPendingPlay(false);
            onPlay?.();
            resetControlsTimeout();
        };

        const handleTimeUpdate = () => {
            if (seekInProgressRef.current || isInitializingRef.current) return;

            const currentVideoTime = video.currentTime;
            const videoDuration = video.duration;

            setCurrentTime(currentVideoTime);
            setProgress(videoDuration > 0 ? (currentVideoTime / videoDuration) * 100 : 0);
        };

        const handleDurationChange = () => {
            if (video.duration && !isNaN(video.duration)) {
                setDuration(video.duration);
            }
        };

        const handleSeeking = () => {
            seekInProgressRef.current = true;
            setIsLoading(true);
        };

        const handleSeeked = () => {
            setIsLoading(false);

            requestAnimationFrame(() => {
                seekInProgressRef.current = false;

                const now = Date.now();
                const currentVideoTime = video.currentTime;

                if ((!lastSeekTimeRef.current || now - lastSeekTimeRef.current > SEEK_THROTTLE_MS) &&
                    (!lastReportedTimeRef.current || Math.abs(currentVideoTime - lastReportedTimeRef.current) > MIN_SEEK_DIFF_SEC)) {
                    lastSeekTimeRef.current = now;
                    lastReportedTimeRef.current = currentVideoTime;
                    onSeek?.(currentVideoTime);
                }
            });
        };

        const handleWaiting = () => {
            setIsLoading(true);
        };

        const handleCanPlay = () => {
            setIsLoading(false);
        };

        const handleEnded = () => {
            setIsPlaying(false);
            onPause?.();
            stopSyncInterval();
        };

        const handleError = (e) => {
            handleVideoError(e);
        };

        const handleVolumeChange = () => {
            setVolume(video.volume);
            setIsMuted(video.muted);
        };

        // Добавляем обработчики
        video.addEventListener('play', handlePlay);
        video.addEventListener('pause', handlePause);
        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('durationchange', handleDurationChange);
        video.addEventListener('seeking', handleSeeking);
        video.addEventListener('seeked', handleSeeked);
        video.addEventListener('waiting', handleWaiting);
        video.addEventListener('canplay', handleCanPlay);
        video.addEventListener('ended', handleEnded);
        video.addEventListener('error', handleError);
        video.addEventListener('volumechange', handleVolumeChange);

        return () => {
            video.removeEventListener('play', handlePlay);
            video.removeEventListener('pause', handlePause);
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('durationchange', handleDurationChange);
            video.removeEventListener('seeking', handleSeeking);
            video.removeEventListener('seeked', handleSeeked);
            video.removeEventListener('waiting', handleWaiting);
            video.removeEventListener('canplay', handleCanPlay);
            video.removeEventListener('ended', handleEnded);
            video.removeEventListener('error', handleError);
            video.removeEventListener('volumechange', handleVolumeChange);
        };
    }, [onPlay, onPause, onSeek, onError]);

    // Полная очистка при размонтировании
    useEffect(() => {
        return () => {
            stopSyncInterval();
            clearControlsTimeout();
            resetRefs();
        };
    }, []);

    // Вспомогательные функции
    const resetState = () => {
        setIsReady(false);
        setIsPlaying(false);
        setProgress(0);
        setCurrentTime(0);
        setIsLoading(true);
        setHasError(false);
        setErrorMessage('');
        setPendingPlay(false);
        resetRefs();
    };

    const resetRefs = () => {
        seekInProgressRef.current = false;
        lastSeekTimeRef.current = null;
        lastReportedTimeRef.current = null;
    };

    const clearControlsTimeout = () => {
        if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
            controlsTimeoutRef.current = null;
        }
    };

    const handleVideoError = (error) => {
        const video = videoRef.current;
        let errorMessage = 'Ошибка воспроизведения видео';

        if (video?.error) {
            switch (video.error.code) {
                case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
                    errorMessage = 'Формат видео не поддерживается';
                    break;
                case MediaError.MEDIA_ERR_NETWORK:
                    errorMessage = 'Ошибка сети. Проверьте подключение';
                    break;
                case MediaError.MEDIA_ERR_DECODE:
                    errorMessage = 'Ошибка декодирования видео';
                    break;
                case MediaError.MEDIA_ERR_ABORTED:
                    errorMessage = 'Загрузка видео прервана';
                    break;
            }
        }

        setErrorMessage(errorMessage);
        setHasError(true);
        setIsLoading(false);
        setIsPlaying(false);
        onError?.(error);
    };

    const stopSyncInterval = () => {
        if (syncIntervalRef.current) {
            clearInterval(syncIntervalRef.current);
            syncIntervalRef.current = null;
        }
    };

    // Методы управления видео
    const togglePlay = async () => {
        const video = videoRef.current;
        if (!video || hasError) return;

        console.log('togglePlay called, current isPlaying:', isPlaying, 'video.paused:', video.paused);

        setUserInteracted(true);

        try {
            if (isPlaying) {
                console.log('Attempting to pause video');
                video.pause();
            } else {
                console.log('Attempting to play video');
                const success = await attemptPlay();
                if (!success && !userInteracted) {
                    console.log("Для воспроизведения требуется взаимодействие пользователя");
                }
            }
        } catch (error) {
            console.error("Error toggling play state:", error);
            onError?.(error);
        }
    };

    const seekTo = (time) => {
        const video = videoRef.current;
        if (!video || hasError) return;

        seekInProgressRef.current = true;
        video.currentTime = Math.max(0, Math.min(time, duration));

        setCurrentTime(time);
        setProgress(duration > 0 ? (time / duration) * 100 : 0);
        lastReportedTimeRef.current = time;

        requestAnimationFrame(() => {
            seekInProgressRef.current = false;
        });
    };

    const handleProgressBarClick = (e) => {
        if (!progressBarRef.current || !duration) return;

        setUserInteracted(true);

        const rect = progressBarRef.current.getBoundingClientRect();
        const clickPosition = (e.clientX - rect.left) / rect.width;
        const newTime = clickPosition * duration;

        seekTo(newTime);
        onSeek?.(newTime);
    };

    const handleProgressMouseDown = (e) => {
        setIsDragging(true);
        handleProgressBarClick(e);
    };

    const handleProgressMouseMove = (e) => {
        if (!isDragging) return;
        handleProgressBarClick(e);
    };

    const handleProgressMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            document.addEventListener('mousemove', handleProgressMouseMove);
            document.addEventListener('mouseup', handleProgressMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleProgressMouseMove);
            document.removeEventListener('mouseup', handleProgressMouseUp);
        };
    }, [isDragging]);

    const skipTime = (seconds) => {
        const video = videoRef.current;
        if (!video) return;

        setUserInteracted(true);

        const newTime = Math.max(0, Math.min(video.currentTime + seconds, duration));
        seekTo(newTime);
        onSeek?.(newTime);
    };

    const adjustVolume = (delta) => {
        const video = videoRef.current;
        if (!video) return;

        const newVolume = Math.max(0, Math.min(1, volume + delta));
        video.volume = newVolume;
        setVolume(newVolume);

        if (newVolume === 0) {
            setIsMuted(true);
            video.muted = true;
        } else if (isMuted) {
            setIsMuted(false);
            video.muted = false;
        }
    };

    const toggleMute = () => {
        const video = videoRef.current;
        if (!video) return;

        const newMuted = !isMuted;
        video.muted = newMuted;
        setIsMuted(newMuted);
    };

    // Управление полноэкранным режимом
    const toggleFullscreen = async () => {
        if (!containerRef.current) return;

        try {
            if (!document.fullscreenElement) {
                await containerRef.current.requestFullscreen();
                setIsFullscreen(true);
            } else {
                await document.exitFullscreen();
                setIsFullscreen(false);
            }
        } catch (error) {
            console.error(`Error toggling fullscreen: ${error.message}`);
        }
    };

    // Управление отображением контролов
    const handleMouseMove = () => {
        if (!showControls) {
            setShowControls(true);
        }
        resetControlsTimeout();
    };

    const resetControlsTimeout = () => {
        clearControlsTimeout();

        controlsTimeoutRef.current = setTimeout(() => {
            if (isPlaying && !isDragging) {
                setShowControls(false);
            }
        }, CONTROLS_HIDE_DELAY);
    };

    // Imperative handle для внешнего управления
    useImperativeHandle(ref, () => ({
        play: async () => {
            setUserInteracted(true);
            return await attemptPlay();
        },
        pause: () => {
            const video = videoRef.current;
            if (!video) return;
            console.log('Pause called via ref');
            video.pause();
            setIsPlaying(false);
        },
        seekTo: (time) => {
            setUserInteracted(true);
            seekTo(time);
            onSeek?.(time);
        },
        getCurrentTime: () => {
            return videoRef.current?.currentTime || 0;
        },
        setPlaybackRate: (rate) => {
            const video = videoRef.current;
            if (video) {
                playbackRateRef.current = rate;
                video.playbackRate = rate;
            }
        },
        toggleFullscreen,
        canPlay: () => userInteracted
    }));

    // Форматирование времени
    const formatTime = (timeInSeconds) => {
        if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';

        const hours = Math.floor(timeInSeconds / 3600);
        const minutes = Math.floor((timeInSeconds % 3600) / 60);
        const seconds = Math.floor(timeInSeconds % 60);

        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        } else {
            return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    };

    // Обработчик клика по видео
    const handleVideoClick = () => {
        setUserInteracted(true);
        togglePlay();
    };

    return (
        <div
            ref={containerRef}
            className="video-player-container relative w-full h-full bg-gradient-to-br from-gray-900 to-black rounded-xl overflow-hidden shadow-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/50"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => isPlaying && !isDragging && setShowControls(false)}
            tabIndex={0}
        >
            <video
                ref={videoRef}
                className="w-full h-full object-contain"
                preload="auto"
                playsInline
                poster={thumbnailUrl}
                onClick={handleVideoClick}
            >
                {url && <source src={url} type={getVideoType(url)} />}
                Ваш браузер не поддерживает видео тег.
            </video>

            {isLoading && !hasError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="flex flex-col items-center">
                        <div className="h-16 w-16 rounded-full border-4 border-transparent border-t-blue-500 border-r-blue-500/30 animate-spin mb-4"></div>
                        <p className="text-white/80 text-sm">Загрузка видео...</p>
                    </div>
                </div>
            )}

            {hasError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm text-white">
                    <div className="text-center p-6 bg-red-500/10 rounded-xl border border-red-500/20">
                        <div className="text-red-400 text-5xl mb-4">⚠️</div>
                        <p className="text-xl font-semibold mb-2">{errorMessage}</p>
                        <p className="text-sm text-white/70">
                            Пожалуйста, проверьте URL видео или обновите страницу
                        </p>
                    </div>
                </div>
            )}

            {(!isPlaying || pendingPlay) && !isLoading && !hasError && isReady && (
                <div
                    className="absolute inset-0 flex items-center justify-center cursor-pointer group"
                    onClick={handleVideoClick}
                >
                    <div className="relative">
                        <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl group-hover:bg-blue-400/30 transition-all duration-300"></div>
                        <div className="relative rounded-full bg-blue-500/90 backdrop-blur-sm p-6 hover:bg-blue-500 transition-all duration-300 transform group-hover:scale-110 shadow-2xl border border-blue-400/30">
                            <Play size={40} className="text-white ml-1" />
                        </div>
                        {pendingPlay && (
                            <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 bg-black/80 text-white text-xs px-3 py-1 rounded-full whitespace-nowrap backdrop-blur-sm border border-white/20">
                                Нажмите для воспроизведения
                            </div>
                        )}
                    </div>
                </div>
            )}

            {videoTitle && showControls && (
                <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent text-white">
                    <h3 className="text-xl font-semibold truncate drop-shadow-lg">{videoTitle}</h3>
                </div>
            )}

            <div
                className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/70 to-transparent transition-all duration-300 backdrop-blur-sm ${
                    showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                }`}
            >
                {/* Progress Bar */}
                <div className="relative mb-4 group">
                    <div
                        ref={progressBarRef}
                        className="relative h-1.5 bg-white/20 rounded-full cursor-pointer group-hover:h-2 transition-all duration-200"
                        onMouseDown={handleProgressMouseDown}
                    >
                        <div
                            className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full shadow-lg"
                            style={{ width: `${progress}%` }}
                        >
                            <div className="absolute right-0 top-1/2 w-3 h-3 bg-blue-400 rounded-full transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"></div>
                        </div>
                    </div>

                    {/* Time Tooltip */}
                    <div className="absolute -top-8 left-0 bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 backdrop-blur-sm"
                         style={{ left: `${progress}%`, transform: 'translateX(-50%)' }}>
                        {formatTime(currentTime)}
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <button
                            className="text-white/80 hover:text-white hover:scale-110 focus:outline-none disabled:opacity-50 transition-all duration-200 p-1"
                            onClick={() => skipTime(-10)}
                            disabled={hasError}
                            title="Назад 10 сек (←)"
                        >
                            <SkipBack size={22} />
                        </button>

                        <button
                            className="text-white hover:scale-110 focus:outline-none disabled:opacity-50 transition-all duration-200 bg-white/10 hover:bg-white/20 rounded-full p-3 backdrop-blur-sm"
                            onClick={togglePlay}
                            disabled={hasError}
                            title={isPlaying ? "Пауза (Пробел)" : "Воспроизведение (Пробел)"}
                        >
                            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                        </button>

                        <button
                            className="text-white/80 hover:text-white hover:scale-110 focus:outline-none disabled:opacity-50 transition-all duration-200 p-1"
                            onClick={() => skipTime(10)}
                            disabled={hasError}
                            title="Вперед 10 сек (→)"
                        >
                            <SkipForward size={22} />
                        </button>

                        <div className="text-white/90 text-sm font-mono bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
                            {formatTime(currentTime)} / {formatTime(duration)}
                        </div>
                    </div>

                    <div className="flex items-center space-x-4">
                        {/* Volume Control */}
                        <div className="flex items-center space-x-2 group">
                            <button
                                className="text-white/80 hover:text-white hover:scale-110 focus:outline-none transition-all duration-200"
                                onClick={toggleMute}
                                title={isMuted ? "Включить звук (M)" : "Выключить звук (M)"}
                            >
                                {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                            </button>

                            <div className="relative w-20 h-1 bg-white/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <div
                                    className="absolute top-0 left-0 h-full bg-white rounded-full"
                                    style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                                ></div>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    value={isMuted ? 0 : volume}
                                    onChange={(e) => {
                                        const video = videoRef.current;
                                        if (video) {
                                            const newVolume = parseFloat(e.target.value);
                                            video.volume = newVolume;
                                            setVolume(newVolume);
                                            if (newVolume === 0) {
                                                setIsMuted(true);
                                                video.muted = true;
                                            } else {
                                                setIsMuted(false);
                                                video.muted = false;
                                            }
                                        }
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                            </div>
                        </div>

                        <button
                            className="text-white/80 hover:text-white hover:scale-110 focus:outline-none transition-all duration-200"
                            onClick={toggleFullscreen}
                            title="Полный экран (F)"
                        >
                            <Maximize size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
});

// Функция определения типа видео по URL
const getVideoType = (url) => {
    if (!url) return '';

    const extension = url.split('.').pop()?.toLowerCase();
    switch (extension) {
        case 'mp4':
            return 'video/mp4';
        case 'webm':
            return 'video/webm';
        case 'ogg':
            return 'video/ogg';
        case 'avi':
            return 'video/avi';
        case 'mov':
            return 'video/quicktime';
        case 'wmv':
            return 'video/x-ms-wmv';
        case 'flv':
            return 'video/x-flv';
        case 'm4v':
            return 'video/x-m4v';
        default:
            return 'video/mp4'; // Дефолтный тип
    }
};

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;