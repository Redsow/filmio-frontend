import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { Link, useLocation } from "react-router-dom";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Lock,
    LockOpen,
    LogInIcon,
    Plus,
    UserLock
} from "lucide-react";
import {FaComments} from "react-icons/fa";
import { motion, AnimatePresence } from 'framer-motion';


const Sidebar = () => {
    const [rooms, setRooms] = useState([]);
    const [avatarUrl, setAvatarUrl] = useState("");
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedCards, setExpandedCards] = useState({});
    const stompClient = useRef(null);
    const token = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    const location = useLocation();
    const subscriptions = useRef([]);
    const hasInitialized = useRef(false);

    const isTokenValid = useCallback(() => {
        if (!token) return false;
        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            return Date.now() < payload.exp * 1000;
        } catch (error) {
            console.error("Invalid token:", error);
            return false;
        }
    }, [token]);

    const fetchRooms = useCallback(async () => {
        if (!isTokenValid()) {
            localStorage.removeItem("token");
            setRooms([]);
            setIsLoading(false);
            return;
        }

        try {
            const response = await axios.get(
                `${process.env.REACT_APP_API_URL}/rooms`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log("Rooms loaded successfully:", response.data.length);
            setRooms(response.data);
            setIsLoading(false);
        } catch (error) {
            console.error("Error loading rooms:", error);
            setIsLoading(false);
        }
    }, [token, isTokenValid]);

    // Handle WebSocket messages
    const handleRoomUpdates = useCallback((message) => {
        try {
            const updatedRooms = JSON.parse(message.body);
            console.log("Real-time room update received:", updatedRooms);
            setRooms(updatedRooms);
        } catch (error) {
            console.error("Error processing room data:", error);
        }
    }, []);

    // Initialize WebSocket connection
    const initWebSocket = useCallback(() => {
        if (!isTokenValid()) {
            console.log("Token invalid, skipping WebSocket connection");
            return null;
        }

        console.log("Setting up WebSocket connection");

        try {
            // Close existing connection if any
            if (stompClient.current?.connected) {
                console.log("Closing existing WebSocket connection");
                stompClient.current.deactivate();
            }

            // Clean up existing subscriptions
            if (subscriptions.current.length > 0) {
                console.log("Cleaning up existing subscriptions");
                subscriptions.current.forEach(sub => {
                    try { sub.unsubscribe(); } catch (e) {}
                });
                subscriptions.current = [];
            }

            // Create socket and client
            const socket = new SockJS(`${process.env.REACT_APP_BASE_URL}/ws`);
            const client = new Client({
                webSocketFactory: () => socket,
                reconnectDelay: 5000,
                heartbeatIncoming: 4000,
                heartbeatOutgoing: 4000,
                connectHeaders: { Authorization: `Bearer ${token}` }
            });

            // Set up connection handlers
            client.onConnect = () => {
                console.log("WebSocket connected successfully");

                // Subscribe to room updates
                try {
                    const roomSubscription = client.subscribe(
                        "/topic/rooms",
                        handleRoomUpdates
                    );
                    subscriptions.current.push(roomSubscription);

                    // Request initial rooms data
                    client.publish({
                        destination: "/app/rooms",
                        headers: { Authorization: `Bearer ${token}` }
                    });
                } catch (error) {
                    console.error("Error subscribing to topics:", error);
                }
            };

            client.onStompError = (frame) => {
                console.error("STOMP error:", frame);
            };

            client.onWebSocketError = (event) => {
                console.error("WebSocket error:", event);
                setIsLoading(false); // Ensure loading state is cleared on error
            };

            client.onDisconnect = () => {
                console.log("WebSocket disconnected");
            };

            // Activate the connection
            client.activate();
            stompClient.current = client;

            return client;
        } catch (error) {
            console.error("Error initializing WebSocket:", error);
            setIsLoading(false);
            return null;
        }
    }, [token, isTokenValid, handleRoomUpdates]);

    // Initialize component
    useEffect(() => {
        // Prevent duplicate initialization
        if (hasInitialized.current) return;
        hasInitialized.current = true;

        console.log("Initializing Sidebar component");

        const initialize = async () => {
            if (!isTokenValid()) {
                console.log("No valid token, skipping initialization");
                setIsLoading(false);
                return;
            }

            try {
                // 1. Load user profile
                console.log("Loading user profile");
                const userResponse = await axios.get(
                    `${process.env.REACT_APP_API_URL}/auth/me`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setAvatarUrl(userResponse.data.avatarUrl);

                // 2. Load initial rooms data
                await fetchRooms();

                // 3. Initialize WebSocket connection
                initWebSocket();
            } catch (error) {
                console.error("Error during component initialization:", error);
                setIsLoading(false);
            }
        };

        initialize();

        // Cleanup function
        return () => {
            console.log("Cleaning up Sidebar component");
            if (stompClient.current) {
                try {
                    stompClient.current.deactivate();
                } catch (e) {
                    console.error("Error deactivating WebSocket:", e);
                }
            }

            subscriptions.current.forEach(sub => {
                try { sub.unsubscribe(); } catch (e) {}
            });
            subscriptions.current = [];
        };
    }, [token, isTokenValid, fetchRooms, initWebSocket]);

    // Handle route changes to collapse sidebar when in room
    useEffect(() => {
        const shouldCollapse = location.pathname.startsWith("/rooms/");
        setIsCollapsed(shouldCollapse);
    }, [location]);

    // Safety timeout to prevent infinite loading
    useEffect(() => {
        const safetyTimer = setTimeout(() => {
            if (isLoading) {
                console.log("Safety timeout triggered - forcing loading to complete");
                setIsLoading(false);
            }
        }, 5000); // Force loading to end after 5 seconds

        return () => clearTimeout(safetyTimer);
    }, [isLoading]);

    // Функция для переключения развернутого состояния карточки
    const toggleCardExpansion = useCallback((roomId, event) => {
        event.preventDefault(); // Предотвращаем переход по ссылке
        event.stopPropagation(); // Предотвращаем всплытие события

        setExpandedCards(prev => ({
            ...prev,
            [roomId]: !prev[roomId]
        }));
    }, []);

    const sidebarRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (window.innerWidth < 768 &&
                !isCollapsed &&
                sidebarRef.current &&
                !sidebarRef.current.contains(event.target)) {  // Закрывающая скобка добавлена здесь
                setIsCollapsed(true);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isCollapsed]);

    // Улучшенный скелетон загрузки
    if (isLoading) {
        return (
            <div className="bg-gray-100 dark:bg-neutral-900 w-full md:w-96 h-screen p-4 overflow-hidden">
                {/* Header skeleton */}
                <div className="flex items-center mb-6">
                    <div className="h-8 bg-gray-300 dark:bg-neutral-700 rounded-lg w-40 animate-pulse"></div>
                </div>

                {/* Room cards skeleton */}
                <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="rounded-xl overflow-hidden animate-pulse">
                            <div className="bg-gray-200 dark:bg-neutral-800 p-4 rounded-xl">
                                <div className="flex items-center space-x-4">
                                    {/* Avatar skeleton */}
                                    <div className="w-12 h-12 rounded-full bg-gray-300 dark:bg-neutral-700 flex-shrink-0"></div>

                                    <div className="flex-1">
                                        {/* Title skeleton */}
                                        <div className="h-5 bg-gray-300 dark:bg-neutral-700 rounded-md w-3/4 mb-2"></div>
                                        {/* Description skeleton */}
                                        <div className="h-4 bg-gray-300 dark:bg-neutral-700 rounded-md w-full"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer skeleton */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-300 dark:border-neutral-800">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-neutral-700 animate-pulse"></div>
                            <div className="space-y-2">
                                <div className="h-4 bg-gray-300 dark:bg-neutral-700 rounded-md w-24 animate-pulse"></div>
                                <div className="h-3 bg-gray-300 dark:bg-neutral-700 rounded-md w-16 animate-pulse"></div>
                            </div>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-blue-500 animate-pulse"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`relative flex h-screen z-[999]  ${isCollapsed ? "ml-[96px]" : "ml-[384px]"}`}>
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className={`fixed top-3 ${isCollapsed ? "left-10" : "left-80"} transform translate-x-full bg-gray-100 dark:bg-neutral-900 text-black dark:text-white rounded-full p-2 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors z-40 shadow-md`}
            >
                {isCollapsed ? <ChevronRight className="w-5 h-5"/> : <ChevronLeft className="w-5 h-5"/>}
            </button>

            <div
                className={`fixed left-0 top-0 bg-gray-100 dark:bg-neutral-900 text-gray-700 dark:text-gray-300 h-screen ${isCollapsed ? "w-24" : "w-96"} transition-all duration-300 flex flex-col overflow-hidden z-30`}
            >
                {!isCollapsed && (
                    <div className="p-4 border-b border-neutral-300 dark:border-neutral-800">
                        <h1 className="text-2xl font-bold text-black dark:text-white">Комнаты</h1>
                    </div>
                )}

                {isCollapsed && (
                    <div className="p-4 border-b border-neutral-300 dark:border-neutral-800">
                        <div className="flex items-center justify-center">
                            <img src='/logo2.svg' alt="Logo" className="w-8 h-8"/>
                        </div>
                    </div>
                )}

                {token ? (
                    <div
                        className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-neutral-700">
                        <ul className="p-4 space-y-4">
                            {rooms.length > 0 ? (
                                rooms.map(room => (
                            <motion.li
                                key={room.id}
                                className="relative"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.3 }}
                                layout
                            >
                            <motion.div
                                className={`rounded-xl overflow-hidden bg-white dark:bg-neutral-800 shadow-sm transition-all duration-200 ${expandedCards[room.id] ? 'shadow-md' : ''}`}
                                whileHover={{
                                    scale: 1.02,
                                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
                                }}
                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            >
                                <Link
                                    to={`/rooms/${room.id}`}
                                    className={`block ${isCollapsed ? "p-2 flex justify-center" : "p-4"}`}
                                    onClick={(e) => {
                                        if (expandedCards[room.id]) {
                                            e.preventDefault();
                                        }
                                    }}
                                >
                                    <motion.div
                                        className={`flex items-center ${isCollapsed ? "flex-col" : ""}`}
                                        layout
                                    >
                                        <motion.div
                                            className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-black dark:text-white flex-shrink-0 overflow-hidden"
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.95 }}
                                            transition={{ type: "spring", stiffness: 400, damping: 25 }}
                                        >
                                            <motion.img
                                                src={room.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=random&rounded=true`}
                                                alt={`${room.name} avatar`}
                                                className="w-12 h-12 rounded-full object-cover"
                                                key={`${room.id}-${room.avatarUrl || ''}`}
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=random&rounded=true`;
                                                }}
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                            />
                                        </motion.div>

                                        <AnimatePresence>
                                            {!isCollapsed && (
                                                <motion.div
                                                    className="ml-4 flex-1 truncate"
                                                    initial={{ opacity: 0, x: -20 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: -20 }}
                                                    transition={{ duration: 0.2 }}
                                                    layout
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center space-x-2">
                                                            <motion.p
                                                                className="font-semibold text-black dark:text-white truncate"
                                                                initial={{ opacity: 0 }}
                                                                animate={{ opacity: 1 }}
                                                                transition={{ delay: 0.1 }}
                                                            >
                                                                {room.name}
                                                            </motion.p>
                                                            <motion.div
                                                                initial={{ opacity: 0, scale: 0 }}
                                                                animate={{ opacity: 1, scale: 1 }}
                                                                transition={{ delay: 0.2, type: "spring", stiffness: 500 }}
                                                            >
                                                                {room.hasPassword ? (
                                                                    <Lock className="text-red-500 text-sm w-4 h-4" />
                                                                ) : (
                                                                    <LockOpen className="text-green-500 text-sm w-4 h-4" />
                                                                )}
                                                            </motion.div>
                                                        </div>

                                                        <motion.button
                                                            onClick={(e) => toggleCardExpansion(room.id, e)}
                                                            className="text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors p-1"
                                                            whileHover={{ scale: 1.1 }}
                                                            whileTap={{ scale: 0.9 }}
                                                            transition={{ type: "spring", stiffness: 400, damping: 25 }}
                                                        >
                                                            <motion.div
                                                                animate={{ rotate: expandedCards[room.id] ? 180 : 0 }}
                                                                transition={{ duration: 0.3, ease: "easeInOut" }}
                                                            >
                                                                <ChevronDown className="w-5 h-5" />
                                                            </motion.div>
                                                        </motion.button>
                                                    </div>
                                                    <motion.p
                                                        className="text-sm text-neutral-500 dark:text-neutral-400 truncate"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        transition={{ delay: 0.15 }}
                                                    >
                                                        {room.description || 'Нет описания'}
                                                    </motion.p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                </Link>

                                {/* Развернутая часть карточки */}
                                <AnimatePresence>
                                    {!isCollapsed && expandedCards[room.id] && (
                                        <motion.div
                                            className="px-4 pb-4 pt-2 border-t border-neutral-200 dark:border-neutral-700"
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{
                                                opacity: 1,
                                                height: "auto",
                                                transition: {
                                                    height: { duration: 0.3, ease: "easeOut" },
                                                    opacity: { duration: 0.2, delay: 0.1 }
                                                }
                                            }}
                                            exit={{
                                                opacity: 0,
                                                height: 0,
                                                transition: {
                                                    opacity: { duration: 0.1 },
                                                    height: { duration: 0.2, delay: 0.1, ease: "easeIn" }
                                                }
                                            }}
                                            layout
                                        >
                                            <motion.div
                                                className="space-y-3"
                                                initial={{ y: 20 }}
                                                animate={{ y: 0 }}
                                                transition={{ delay: 0.2, duration: 0.3 }}
                                            >
                                                {/* Полное описание */}
                                                <motion.div
                                                    initial={{ opacity: 0, x: -20 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: 0.3, duration: 0.3 }}
                                                >
                                                    <h4 className="text-sm font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                                                        Описание:
                                                    </h4>
                                                    <p className="text-black dark:text-white text-sm">
                                                        {room.description || 'Нет описания'}
                                                    </p>
                                                </motion.div>

                                                {/* Дополнительная информация о комнате */}
                                                <motion.div
                                                    className="grid grid-cols-2 gap-3 text-sm"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    transition={{ delay: 0.4, duration: 0.3 }}
                                                >
                                                    {[
                                                        { label: 'Тип', value: room.hasPassword ? 'Закрытая' : 'Открытая' },
                                                        { label: 'Участники', value: `${room.participantCount || 0} чел.` },
                                                        { label: 'Создана', value: new Date(room.createdAt).toLocaleDateString() },
                                                        { label: 'Владелец', value: room.owner || 'Неизвестно' }
                                                    ].map((item, index) => (
                                                        <motion.div
                                                            key={item.label}
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{
                                                                delay: 0.5 + index * 0.1,
                                                                duration: 0.3,
                                                                ease: "easeOut"
                                                            }}
                                                        >
                                                            <h4 className="font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                                                                {item.label}:
                                                            </h4>
                                                            <p className="text-black dark:text-white">
                                                                {item.value}
                                                            </p>
                                                        </motion.div>
                                                    ))}
                                                </motion.div>

                                                {/* Кнопка перехода */}
                                                <motion.div
                                                    className="pt-2"
                                                    initial={{ opacity: 0, scale: 0.9 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    transition={{ delay: 0.7, duration: 0.3, type: "spring", stiffness: 300 }}
                                                >
                                                    <motion.div
                                                        whileHover={{ scale: 1.02 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        transition={{ type: "spring", stiffness: 400, damping: 25 }}
                                                    >
                                                        <Link
                                                            to={`/rooms/${room.id}`}
                                                            className="w-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center group"
                                                        >
                                                            <motion.div
                                                                className="mr-2"
                                                                animate={{ x: 0 }}
                                                                whileHover={{ x: 2 }}
                                                                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                                                            >
                                                                <LogInIcon className="w-4 h-4" />
                                                            </motion.div>
                                                            Войти в комнату
                                                        </Link>
                                                    </motion.div>
                                                </motion.div>
                                            </motion.div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        </motion.li>
                                ))
                            ) : (
                                <li className="text-center py-8 text-neutral-500 bg-white dark:bg-neutral-800 rounded-xl p-6 shadow-sm">
                                    <div className="flex flex-col items-center space-y-3">
                                        <FaComments className="text-4xl text-neutral-400 dark:text-neutral-600"/>
                                        <p>Нет доступных комнат</p>
                                        <Link
                                            to="/create-room"
                                            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors text-sm"
                                        >
                                            Создать комнату
                                        </Link>
                                    </div>
                                </li>
                            )}
                        </ul>
                    </div>
                ) : (
                    !isCollapsed ? (
                        <div className="flex-1 p-4 flex items-center justify-center">
                            <div
                                className="bg-white dark:bg-neutral-800 rounded-xl p-8 shadow-sm w-full max-w-xs text-center">
                                <UserLock
                                    className="w-12 h-12 mx-auto text-neutral-400 dark:text-neutral-600 mb-4"></UserLock>
                                <p className="text-neutral-500 dark:text-neutral-400 mb-4">Войдите в аккаунт, чтобы
                                    увидеть список комнат.</p>
                                <Link
                                    to="/login"
                                    className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white py-2 px-6 rounded-lg transition-colors inline-block"
                                >
                                    Войти
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 p-4 flex items-center justify-center">
                            <UserLock className="w-10 h-10 text-yellow-500"></UserLock>
                        </div>
                    )
                )}

                <div
                    className="p-4 border-t border-neutral-300 dark:border-neutral-800 flex items-center justify-between bg-white dark:bg-neutral-800 shadow-inner">
                    {token ? (
                        <div className={`flex items-center ${isCollapsed ? "justify-center w-full" : "space-x-3"}`}>
                            {isCollapsed && (
                                <Link to="/profile">
                                    <img
                                        src={avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&rounded=true`}
                                        alt="User avatar"
                                        className="w-10 h-10 rounded-full object-cover bg-neutral-200 dark:bg-neutral-700"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&rounded=true`;
                                        }}
                                    />
                                </Link>
                            )}
                            {!isCollapsed && (
                                <div className="flex items-center space-x-3">
                                    <img
                                        src={avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&rounded=true`}
                                        alt="User avatar"
                                        className="w-10 h-10 rounded-full object-cover bg-neutral-200 dark:bg-neutral-700"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&rounded=true`;
                                        }}
                                    />
                                    <div className="truncate">
                                        <p className="text-black dark:text-white font-medium truncate">{username || "Пользователь"}</p>
                                        <Link to="/profile"
                                              className="text-sm text-blue-500 dark:text-blue-400 hover:underline">
                                            Профиль
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="relative flex items-center justify-center p-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors duration-200 group"
                        >
                            Войти
                        </Link>
                    )}

                    {token && !isCollapsed && (
                        <Link
                            to="/create-room"
                            className="relative flex items-center justify-center w-10 h-10 bg-blue-600 dark:bg-blue-500 text-white rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors duration-200 group shadow-lg"
                        >
                            <Plus className="text-lg"/>

                            {/* Тултип */}
                            <span
                                className="absolute bottom-full left-1/5 transform -translate-x-1/4 mb-2 bg-gray-700 dark:bg-gray-600 text-white text-sm px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
            Создать комнату
        </span>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
};




export default Sidebar;