import React, {useEffect, useState, useRef, useCallback} from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { motion, AnimatePresence } from "framer-motion";
import useOnClickOutside from "../hooks/useOnClickOutside";

// Иконки
import {
    Search,
    Plus,
    Wifi,
    WifiOff,
    Grid,
    List,
    Filter,
    X,
    RefreshCw,
    Star,
    Users,
    Clock,
    ChevronRight, UserLock
} from "lucide-react";

const RoomsList = () => {
    const [rooms, setRooms] = useState([]);
    const [filteredRooms, setFilteredRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [socketStatus, setSocketStatus] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState("grid"); // grid или list
    const [sortBy, setSortBy] = useState("activity"); // activity, participants, name
    const [filterOpen, setFilterOpen] = useState(false);
    const [selectedTopic, setSelectedTopic] = useState("all");
    const [uniqueTopics, setUniqueTopics] = useState([]);

    const token = localStorage.getItem("token");
    const navigate = useNavigate();
    const filterRef = useRef(null);

    const stompClient = useRef(null);
    const subscriptions = useRef([]);
    const hasInitialized = useRef(false);

    useOnClickOutside(filterRef, () => setFilterOpen(false));


    const isTokenValid = useCallback(() => {
        if (!token) return false;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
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
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/rooms`, {
                headers: {Authorization: `Bearer ${token}`}
            });
            const roomsData = response.data;
            setRooms(roomsData);
            applyFiltersAndSort(roomsData, searchQuery, selectedTopic, sortBy);

            const topics = [...new Set(roomsData.map(room => room.topic).filter(Boolean))];
            setUniqueTopics(topics);
            setLoading(false);
        } catch (error) {
            console.error("Ошибка при получении списка комнат:", error);
            setError("Не удалось загрузить комнаты. Попробуйте снова позже.");
            setLoading(false);
        }

    }, [token, isTokenValid, searchQuery, selectedTopic, sortBy]);


    const handleRoomUpdates = useCallback((message) => {
        try {
            const updatedRooms = JSON.parse(message.body);
            setRooms(updatedRooms);
            applyFiltersAndSort(updatedRooms, searchQuery, selectedTopic, sortBy);
        } catch (error) {
            console.error("Error processing room data:", error);
        }
    }, [searchQuery, selectedTopic, sortBy]);

    const applyFiltersAndSort = (roomsToFilter, query, topic, sort) => {
        let filtered = [...roomsToFilter];

        // Применяем поиск по тексту
        if (query) {
            filtered = filtered.filter(room =>
                room.name.toLowerCase().includes(query.toLowerCase()) ||
                (room.description && room.description.toLowerCase().includes(query.toLowerCase()))
            );
        }

        // Применяем фильтр по теме
        if (topic && topic !== "all") {
            filtered = filtered.filter(room => room.topic === topic);
        }

        // Сортировка
        switch (sort) {
            case "activity":
                filtered.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
                break;
            case "participants":
                filtered.sort((a, b) => (b.participants || 0) - (a.participants || 0));
                break;
            case "name":
                filtered.sort((a, b) => a.name.localeCompare(b.name));
                break;
            default:
                break;
        }

        setFilteredRooms(filtered);
    };

    // Эффект для подключения к WebSocket и загрузки комнат
    const initWebSocket = useCallback(() => {
        if (!isTokenValid()) return null;

        if (stompClient.current?.connected) {
            stompClient.current.deactivate();
        }

        subscriptions.current.forEach(sub => sub.unsubscribe());
        subscriptions.current = [];

        const client = new Client({
            webSocketFactory: () => new SockJS(`${process.env.REACT_APP_BASE_URL}/ws`),
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
            connectHeaders: {Authorization: `Bearer ${token}`},
            onConnect: () => {
                setSocketStatus(true);
                try {
                    const roomSub = client.subscribe('/topic/rooms', handleRoomUpdates);
                    subscriptions.current.push(roomSub);
                    client.publish({
                        destination: "/app/rooms",
                        headers: {Authorization: `Bearer ${token}`}
                    });
                } catch (error) {
                    console.error("Error subscribing to topics:", error);
                }
            },
            onStompError: (frame) => {
                console.error("STOMP error:", frame);
            },
            onWebSocketError: (error) => {
                console.error("WebSocket error:", error);
                setLoading(false);
            },
            onDisconnect: () => {
                setSocketStatus(false);
            }
        });

        client.activate();
        stompClient.current = client;
        return client;
    }, [token, isTokenValid, handleRoomUpdates]);

    useEffect(() => {
        if (hasInitialized.current) return;
        hasInitialized.current = true;

        const initialize = async () => {
            if (!isTokenValid()) {
                setLoading(false);
                return;
            }

            try {
                await fetchRooms();
                initWebSocket();
            } catch (error) {
                console.error("Error during initialization:", error);
                setLoading(false);
            }
        };

        initialize();

        return () => {
            if (stompClient.current) {
                stompClient.current.deactivate();
            }
            subscriptions.current.forEach(sub => sub.unsubscribe());
            subscriptions.current = [];
        };
    }, [fetchRooms, initWebSocket, isTokenValid]);

    // Эффект для фильтрации и сортировки при изменении критериев
    useEffect(() => {
        applyFiltersAndSort(rooms, searchQuery, selectedTopic, sortBy);
    }, [searchQuery, selectedTopic, sortBy, rooms]);

    const handleCreateRoom = () => {
        navigate("/create-room");
    };


    // Компонент карточки комнаты для сетки
    const RoomCard = ({room}) => (
        <motion.div
            layout
            initial={{opacity: 0, y: 20}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -20}}
            transition={{duration: 0.3}}
            className="rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 h-full bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 transform hover:scale-[1.02]"
        >
            <Link to={`/rooms/${room.id}`} className="block h-full">
                <div className="relative">
                    {/* Градиентный фон или изображение комнаты */}
                    <div
                        className={`h-32 sm:h-36 ${!room.coverUrl ? 'bg-gradient-to-br from-purple-500 via-indigo-600 to-blue-600' : ''} bg-cover bg-center relative`}
                        style={{backgroundImage: room.coverUrl ? `url(${room.coverUrl})` : ''}}
                    >
                        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                    </div>

                    {/* Аватар комнаты */}
                    <div className="absolute -bottom-8 left-4 sm:left-6">
                        <div
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-4 border-white dark:border-neutral-800 shadow-lg">
                            {room.avatarUrl ? (
                                <img
                                    src={room.avatarUrl}
                                    alt="Room Avatar"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <img
                                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=random&rounded=true&size=64`}
                                    alt="Room Avatar"
                                    className="w-full h-full object-cover"
                                />
                            )}
                        </div>
                    </div>

                    {/* Количество участников */}
                    <div
                        className="absolute top-3 right-3 bg-black bg-opacity-60 backdrop-blur-sm rounded-full px-2 py-1 sm:px-3 sm:py-1 flex items-center space-x-1">
                        <Users size={12} className="text-white"/>
                        <span className="text-white text-xs font-medium">{room.participantCount || 0}</span>
                    </div>
                </div>

                <div className="pt-10 px-4 pb-4 sm:pt-12 sm:px-6 sm:pb-6">
                    <h3 className="text-lg sm:text-xl font-bold mb-2 text-neutral-800 dark:text-white line-clamp-2">
                        {room.name}
                    </h3>

                    {room.topic && (
                        <div className="mb-3">
                        <span
                            className="text-xs px-2 py-1 sm:px-3 sm:py-1 rounded-full font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                            {room.topic}
                        </span>
                        </div>
                    )}

                    <p className="text-sm mb-4 line-clamp-2 h-10 text-neutral-600 dark:text-neutral-300">
                        {room.description || "Описание отсутствует."}
                    </p>

                    <div className="flex items-center text-xs text-neutral-500 dark:text-neutral-400">
                        <Clock size={12} className="mr-1 flex-shrink-0"/>
                        <span className="truncate">
                        {new Date(room.createdAt).toLocaleDateString('ru-RU', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                    </span>
                    </div>
                </div>
            </Link>
        </motion.div>
    );

// Компонент строки комнаты для списка
    const RoomRow = ({room}) => (
        <motion.div
            layout
            initial={{opacity: 0, x: -20}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: 0, x: 20}}
            transition={{duration: 0.3}}
            className="rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 p-3 sm:p-4 mb-3 bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800"
        >
            <Link to={`/rooms/${room.id}`} className="flex items-center">
                {/* Аватар комнаты */}
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden flex-shrink-0 mr-3 sm:mr-4">
                    {room.avatarUrl ? (
                        <img
                            src={room.avatarUrl}
                            alt="Room Avatar"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=random&rounded=true&size=48`}
                            alt="Room Avatar"
                            className="w-full h-full object-cover"
                        />
                    )}
                </div>

                <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-start">
                        <h3 className="text-base sm:text-lg font-semibold truncate text-neutral-800 dark:text-white pr-2">
                            {room.name}
                        </h3>
                        <div className="flex items-center ml-2 flex-shrink-0">
                            <Users size={14} className="text-neutral-500 dark:text-neutral-400"/>
                            <span className="text-xs ml-1 text-neutral-500 dark:text-neutral-400">
                            {room.participantCount || 0}
                        </span>
                        </div>
                    </div>

                    {room.topic && (
                        <div className="mt-1">
                        <span
                            className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                            {room.topic}
                        </span>
                        </div>
                    )}

                    <p className="text-sm mt-1 line-clamp-1 text-neutral-600 dark:text-neutral-300 pr-2">
                        {room.description || "Описание отсутствует."}
                    </p>

                    <div className="flex items-center mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        <Clock size={12} className="mr-1 flex-shrink-0"/>
                        <span className="truncate">
                        {new Date(room.createdAt).toLocaleDateString('ru-RU', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                        })}
                    </span>
                    </div>
                </div>

                <ChevronRight size={16} className="ml-2 text-neutral-500 dark:text-neutral-400 flex-shrink-0"/>
            </Link>
        </motion.div>
    );

// Если пользователь не авторизован
    if (!token) {
        return (
            <div
                className="flex justify-center items-center min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 text-white flex-col px-4">
                <div
                    className="max-w-sm w-full bg-white bg-opacity-10 backdrop-blur-md rounded-xl shadow-2xl p-6 sm:p-8 text-center">
                    <div
                        className="w-16 h-16 sm:w-20 sm:h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                        <UserLock size={24} className="text-white sm:w-8 sm:h-8"/>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4">Доступ ограничен</h2>
                    <p className="mb-6 sm:mb-8 opacity-80 text-sm sm:text-base">
                        Для просмотра комнат необходимо войти в систему. Пожалуйста, авторизуйтесь для продолжения.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4">
                        <Link
                            to="/login"
                            className="px-6 py-3 bg-white text-indigo-600 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 font-medium text-center"
                        >
                            Войти
                        </Link>
                        <Link
                            to="/register"
                            className="px-6 py-3 bg-transparent border border-white text-white rounded-lg hover:bg-white hover:bg-opacity-10 transition-all duration-300 text-center"
                        >
                            Регистрация
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

// Экран загрузки
    if (loading) {
        return (
            <div
                className="flex flex-col items-center justify-center min-h-screen bg-neutral-50 dark:bg-neutral-900 px-4">
                <div className="relative w-12 h-12 sm:w-16 sm:h-16">
                    <div
                        className="absolute top-0 left-0 w-full h-full rounded-full border-4 border-t-indigo-500 border-r-indigo-300 border-b-indigo-500 border-l-indigo-300 animate-spin"></div>
                </div>
                <p className="mt-4 sm:mt-6 text-lg sm:text-xl font-medium text-neutral-800 dark:text-white text-center">Загрузка
                    комнат...</p>
            </div>
        );
    }

// Экран ошибки
    if (error) {
        return (
            <div
                className="flex flex-col items-center justify-center min-h-screen p-4 bg-neutral-50 text-neutral-800 dark:bg-neutral-900 dark:text-white">
                <div
                    className="p-6 sm:p-8 max-w-md w-full rounded-xl shadow-lg text-center bg-white dark:bg-neutral-800">
                    <div
                        className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 flex items-center justify-center bg-red-100 dark:bg-red-900 rounded-full">
                        <X size={24} className="text-red-500 sm:w-8 sm:h-8"/>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">Произошла ошибка</h2>
                    <p className="mb-4 sm:mb-6 text-red-500 text-sm sm:text-base">{error}</p>
                    <button
                        onClick={fetchRooms}
                        className="px-6 py-3 rounded-lg font-medium flex items-center justify-center mx-auto bg-indigo-500 text-white hover:bg-indigo-600 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-700 transition-all duration-300"
                    >
                        <RefreshCw size={16} className="mr-2"/>
                        Повторить попытку
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-800">
            {/* Верхняя панель */}
            <div
                className="sticky top-0 z-50 bg-white dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700 shadow-sm">
                <div className="px-4 py-3 sm:px-6 lg:px-8 sm:py-4">
                    <div className="max-w-7xl mx-auto">
                        <div
                            className="flex flex-col space-y-3 sm:flex-row sm:justify-between sm:items-center sm:space-y-0">
                            <div className="flex items-center">
                                <h1 className="text-xl sm:text-2xl font-bold text-neutral-800 dark:text-white">
                                    Комнаты
                                </h1>
                                <div
                                    className={`ml-2 py-1 px-2 rounded-md ${socketStatus ? "bg-green-500" : "bg-red-500"} text-white text-xs flex items-center`}>
                                    {socketStatus ? <Wifi size={10} className="mr-1"/> :
                                        <WifiOff size={10} className="mr-1"/>}
                                    <span className="hidden sm:inline">{socketStatus ? "Онлайн" : "Офлайн"}</span>
                                    <span className="sm:hidden">{socketStatus ? "ON" : "OFF"}</span>
                                </div>
                            </div>

                            <div className="flex space-x-2">
                                <button
                                    onClick={handleCreateRoom}
                                    className="px-3 py-2 sm:px-4 sm:py-2 rounded-lg flex items-center bg-indigo-500 text-white hover:bg-indigo-600 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-700 transition-all duration-300 text-sm sm:text-base"
                                >
                                    <Plus size={14} className="mr-1 sm:mr-2"/>
                                    <span className="hidden sm:inline">Создать комнату</span>
                                    <span className="sm:hidden">Создать</span>
                                </button>

                                <button
                                    onClick={fetchRooms}
                                    className="p-2 rounded-lg bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-600 transition-all duration-300"
                                    aria-label="Обновить"
                                >
                                    <RefreshCw size={16}/>
                                </button>
                            </div>
                        </div>

                        {/* Строка поиска и фильтров */}
                        <div className="mt-3 sm:mt-4 space-y-3">
                            <div className="relative">
                                <Search size={16}
                                        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500 dark:text-neutral-400"/>
                                <input
                                    type="text"
                                    placeholder="Поиск комнат..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-10 py-2 sm:py-3 rounded-lg bg-white text-neutral-800 border-neutral-300 focus:border-indigo-400 border focus:ring-2 focus:ring-indigo-500/30 dark:bg-neutral-800 dark:text-white dark:border-neutral-600 dark:focus:border-indigo-500 transition-all duration-300 text-sm sm:text-base"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery("")}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                    >
                                        <X size={16} className="text-neutral-500 dark:text-neutral-400"/>
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2 sm:gap-3">
                                {/* Переключатель вида */}
                                <div
                                    className="flex rounded-lg overflow-hidden bg-white border border-neutral-300 dark:bg-neutral-800 dark:border-neutral-600">
                                    <button
                                        onClick={() => setViewMode("grid")}
                                        className={`p-2 ${viewMode === "grid"
                                            ? "bg-indigo-500 text-white dark:bg-indigo-600 dark:text-white"
                                            : "text-neutral-600 dark:text-neutral-300"}`}
                                        aria-label="Вид сеткой"
                                    >
                                        <Grid size={16}/>
                                    </button>
                                    <button
                                        onClick={() => setViewMode("list")}
                                        className={`p-2 ${viewMode === "list"
                                            ? "bg-indigo-500 text-white dark:bg-indigo-600 dark:text-white"
                                            : "text-neutral-600 dark:text-neutral-300"}`}
                                        aria-label="Вид списком"
                                    >
                                        <List size={16}/>
                                    </button>
                                </div>

                                {/* Сортировка */}
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="rounded-lg px-3 py-2 bg-white text-neutral-800 border-neutral-300 border dark:bg-neutral-800 dark:text-white dark:border-neutral-600 text-sm flex-grow sm:flex-grow-0 min-w-0"
                                >
                                    <option value="activity">По активности</option>
                                    <option value="participants">По участникам</option>
                                    <option value="name">По названию</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Контент страницы */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                {/* Отображение выбранной темы, если есть */}
                {selectedTopic !== "all" && (
                    <div className="mb-4 flex items-center">
                        <div
                            className="rounded-lg px-3 py-1 text-sm bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200">
                            Тема: {selectedTopic}
                        </div>
                        <button
                            onClick={() => setSelectedTopic("all")}
                            className="ml-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-800 dark:hover:text-neutral-100"
                        >
                            <X size={16}/>
                        </button>
                    </div>
                )}

                {/* Сообщение, если комнаты не найдены */}
                {filteredRooms.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center text-center py-12 sm:py-16 text-neutral-600 dark:text-neutral-300">
                        <div
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mb-4 bg-neutral-100 dark:bg-neutral-800">
                            <Search size={24} className="text-neutral-500 dark:text-neutral-400 sm:w-8 sm:h-8"/>
                        </div>
                        <h3 className="text-lg sm:text-xl font-semibold mb-2">Комнаты не найдены</h3>
                        <p className="mb-6 max-w-md text-sm sm:text-base px-4">
                            {searchQuery || selectedTopic !== "all"
                                ? "По вашему запросу не найдено комнат. Попробуйте изменить параметры поиска."
                                : "В системе пока нет комнат. Создайте первую комнату!"}
                        </p>
                        <div
                            className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 w-full max-w-sm sm:max-w-none">
                            <button
                                onClick={handleCreateRoom}
                                className="px-4 py-2 rounded-lg flex items-center justify-center bg-indigo-500 text-white hover:bg-indigo-600 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-700 transition-all duration-300"
                            >
                                <Plus size={16} className="mr-2"/>
                                <span>Создать комнату</span>
                            </button>

                            {(searchQuery || selectedTopic !== "all") && (
                                <button
                                    onClick={() => {
                                        setSearchQuery("");
                                        setSelectedTopic("all");
                                    }}
                                    className="px-4 py-2 rounded-lg bg-neutral-200 text-neutral-700 hover:bg-neutral-300 dark:bg-neutral-700 dark:text-white dark:hover:bg-neutral-600 transition-all duration-300"
                                >
                                    Сбросить фильтры
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Информация о результатах */}
                        <div className="mb-4 text-sm sm:text-base text-neutral-600 dark:text-neutral-300">
                            Найдено комнат: <span className="font-semibold">{filteredRooms.length}</span>
                        </div>

                        {/* Вид сеткой */}
                        {viewMode === "grid" && (
                            <div
                                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                                <AnimatePresence>
                                    {filteredRooms.map((room) => (
                                        <RoomCard key={room.id} room={room}/>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}

                        {/* Вид списком */}
                        {viewMode === "list" && (
                            <div className="space-y-2 sm:space-y-3">
                                <AnimatePresence>
                                    {filteredRooms.map((room) => (
                                        <RoomRow key={room.id} room={room}/>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default RoomsList;