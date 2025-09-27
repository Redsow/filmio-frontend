import React, { useEffect, useState, useCallback, useRef } from "react";
import SockJS from "sockjs-client";
import { Stomp } from "@stomp/stompjs";
import axios from "axios";
import { useParams, useNavigate, Link } from "react-router-dom";
import Chat from "./Main/Chat";
import toast from "react-hot-toast";
import SettingsModal from "./SettingsModal";
import { AnimatePresence, motion } from "framer-motion";
import VideoPlayer from "./VideoPlayer";
import { FaSync } from "react-icons/fa";
import PingCounter from "./PingCounter";
import RemovedFromRoomModal from "./RemovedFromRoomModal";

const Room = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);
    const [password, setPassword] = useState("");
    const [accessGranted, setAccessGranted] = useState(false);
    const [participants, setParticipants] = useState([]);
    const [videoUrl, setVideoUrl] = useState("");
    const [stompClient, setStompClient] = useState(null);
    const [connected, setConnected] = useState(false);
    const playerRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const token = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const connectionAttemptedRef = useRef(false);

    const lastControlRef = useRef(null);
    const seekToleranceSec = 3; // Допустимая разница для автоматической синхронизации в секундах
    const syncIntervalRef = useRef(null);
    const lastSeekTimeRef = useRef(null);

    const [isRemovedModalOpen, setIsRemovedModalOpen] = useState(false);
    const [removalMessage, setRemovalMessage] = useState("");

    const [latency, setLatency] = useState(1);
    const pingIntervalRef = useRef();
    const pingTimestampRef = useRef(null);


    const sendPing = useCallback(() => {
        if (stompClient && connected) {
            const pingTime = Date.now();
            pingTimestampRef.current = pingTime;

            console.log('Sending ping at:', pingTime);
            stompClient.send(`/app/ping/${id}`, {}, JSON.stringify({
                username,
                timestamp: pingTime
            }));
        }
    }, [stompClient, connected, id, username]);

    const startPing = useCallback(() => {
        if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
        }

        sendPing();

        pingIntervalRef.current = setInterval(sendPing, 5000);
    }, [sendPing]);

    useEffect(() => {
        if (stompClient) {
            console.log('Subscribing to pong messages');

            const sub = stompClient.subscribe(`/user/queue/pong`, (message) => {
                const receiveTime = Date.now();
                console.log('Received pong at:', receiveTime);

                try {
                    const data = JSON.parse(message.body);
                    console.log('Pong message content:', data);

                    if (data.timestamp !== pingTimestampRef.current) {
                        console.log('Ignoring outdated pong message');
                        return;
                    }

                    const { timestamp } = data;

                    const rtt = receiveTime - timestamp;
                    console.log('RTT (round-trip time):', rtt, 'ms');

                    // Пинг - это половина RTT
                    const calculatedPing = Math.max(1, Math.round(rtt / 2));
                    console.log('Calculated ping:', calculatedPing, 'ms');

                    // Обновляем состояние только если значение изменилось
                    setLatency(prevLatency => {
                        if (prevLatency !== calculatedPing) {
                            console.log('Updating latency from', prevLatency, 'to', calculatedPing);
                            return calculatedPing;
                        }
                        return prevLatency;
                    });
                } catch (error) {
                    console.error('Error processing ping response:', error);
                    console.error('Message body:', message.body);
                }
            });

            // Запускаем пинг сразу после подписки
            startPing();

            return () => {
                console.log('Unsubscribing from pong messages');
                sub.unsubscribe();
                if (pingIntervalRef.current) {
                    clearInterval(pingIntervalRef.current);
                    pingIntervalRef.current = null;
                }
            };
        }
    }, [stompClient, startPing]);

    const sendSyncResponse = useCallback(() => {
        if (!playerRef.current || !stompClient) return;

        const currentTime = playerRef.current.getCurrentTime() || 0;
        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            type: isPlaying ? "PLAY" : "PAUSE",
            timestamp: currentTime,
            videoUrl: videoUrl,
            initiator: username,
            sentAt: Date.now(),
            playing: isPlaying
        }));
    }, [stompClient, id, username, isPlaying, videoUrl]);

    const handleVideoControl = useCallback((control) => {
        const now = Date.now();
        const adjustedDelay = latency > 0 ? latency : (now - control.sentAt)/2;
        const adjustedTime = control.timestamp + (adjustedDelay / 1000);

        console.log(`Получено управление: ${control.type}, время: ${adjustedTime}`);

        // Сохраняем последнее управление
        lastControlRef.current = {
            ...control,
            timestamp: adjustedTime,
            receivedAt: now
        };

        switch (control.type) {
            case "UPDATE_URL":
                setVideoUrl(control.videoUrl);
                if (playerRef.current) {
                    playerRef.current.seekTo(0);
                    setIsPlaying(false);
                }
                break;
            case "PLAY":
                if (playerRef.current) {
                    const currentTime = playerRef.current.getCurrentTime();
                    const timeDiff = Math.abs(currentTime - adjustedTime);

                    if (timeDiff > seekToleranceSec) {
                        playerRef.current.seekTo(adjustedTime);
                    }

                    // Добавляем небольшую задержку для выполнения seekTo
                    setTimeout(() => {
                        if (playerRef.current) {
                            playerRef.current.play();
                            setIsPlaying(true);
                        }
                    }, 100);
                }
                break;
            case "PAUSE":
                console.log('Handling PAUSE control, adjustedTime:', adjustedTime);
                if (playerRef.current) {
                    console.log('Calling pause on player');
                    playerRef.current.pause();
                    setIsPlaying(false);
                    setTimeout(() => {
                        if (playerRef.current) {
                            playerRef.current.seekTo(adjustedTime);
                        }
                    }, 50);
                }
                break;
            case "SEEK":
                if (playerRef.current) {
                    playerRef.current.seekTo(adjustedTime);
                }
                break;
            case "SYNC_REQUEST":
                sendSyncResponse();
                break;
            case "FORCE_SYNC":
                if (playerRef.current) {
                    playerRef.current.seekTo(adjustedTime);
                    if (control.playing) {
                        setTimeout(() => {
                            if (playerRef.current) {
                                playerRef.current.play();
                                setIsPlaying(true);
                            }
                        }, 100);
                    } else {
                        playerRef.current.pause();
                        setIsPlaying(false);
                    }
                }
                break;
        }
    }, [latency, seekToleranceSec, sendSyncResponse]);

    const requestSync = useCallback(() => {
        if (!stompClient || !connected) return;

        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            roomId: id,
            type: "SYNC_REQUEST",
            initiator: username,
            sentAt: Date.now()
        }));
    }, [stompClient, connected, id, username]);


    const requestForceSync = useCallback(() => {
        if (!playerRef.current || !stompClient) return;

        const currentTime = playerRef.current.getCurrentTime() || 0;
        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            type: "FORCE_SYNC",
            roomId: id,
            timestamp: currentTime,
            videoUrl: videoUrl,
            initiator: username,
            sentAt: Date.now(),
            playing: isPlaying
        }));

        toast.success("Принудительная синхронизация отправлена");
    }, [stompClient, id, username, videoUrl, isPlaying]);

// При подключении нового пользователя
    useEffect(() => {
        // Старт периодической проверки синхронизации после подключения
        if (connected && stompClient && accessGranted) {
            // Удаляем старый интервал если он существует
            if (syncIntervalRef.current) {
                clearInterval(syncIntervalRef.current);
            }

            // Создаем новый интервал для проверки синхронизации каждые 30 секунд
            syncIntervalRef.current = setInterval(() => {
                // При воспроизведении проверяем расхождение
                if (isPlaying && lastControlRef.current && playerRef.current) {
                    const currentTime = playerRef.current.getCurrentTime();
                    const expectedTime = lastControlRef.current.timestamp +
                        ((Date.now() - lastControlRef.current.sentAt) / 1000);

                    const timeDiff = Math.abs(currentTime - expectedTime);

                    // Если отставание/опережение больше допустимого
                    if (timeDiff > seekToleranceSec) {
                        console.log(`Автокоррекция расхождения времени: ${currentTime} -> ${expectedTime}`);
                        playerRef.current.seekTo(expectedTime);
                    }
                }
            }, 30000); // Проверка каждые 30 секунд

            // Запрашиваем начальную синхронизацию
            requestSync();
        }

        return () => {
            if (syncIntervalRef.current) {
                clearInterval(syncIntervalRef.current);
            }
        };
    }, [connected, stompClient, accessGranted, isPlaying, requestSync]);

    // Функция обработки удаления пользователя
    const handleUserRemoval = useCallback((notification) => {
        console.log("Обработка удаления пользователя:", notification);

        // Отключаем WebSocket соединение
        if (stompClient) {
            try {
                stompClient.disconnect();
                setStompClient(null);
                setConnected(false);
            } catch (error) {
                console.error("Ошибка при отключении WebSocket:", error);
            }
        }

        // Очищаем интервалы
        if (syncIntervalRef.current) {
            clearInterval(syncIntervalRef.current);
            syncIntervalRef.current = null;
        }

        if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
        }

        // Устанавливаем сообщение и открываем модальное окно
        setRemovalMessage(notification);
        setIsRemovedModalOpen(true);

        // Сбрасываем состояние доступа к комнате
        setAccessGranted(false);
    }, [stompClient]);


    const connectToRoom = useCallback(() => {
        if (connected || stompClient || connectionAttemptedRef.current) {
            console.warn("Подключение уже активно или попытка была - пропуск");
            return;
        }

        connectionAttemptedRef.current = true;
        console.log("Инициализация нового подключения...");

        const socket = new SockJS(`${process.env.REACT_APP_BASE_URL}/ws`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const client = Stomp.over(socket);
        client.reconnectDelay = 5000;
        client.heartbeatIncoming = 4000;
        client.heartbeatOutgoing = 4000;

        client.connect(
            { Authorization: `Bearer ${token}` },
            () => {
                console.log("Успешное подключение к WebSocket");
                setConnected(true);

                // Подписка на обновления участников
                const participantSubscription = client.subscribe(
                    `/topic/participants/${id}`,
                    (message) => {
                        try {
                            const updatedParticipants = JSON.parse(message.body);
                            setParticipants(updatedParticipants);
                        } catch (error) {
                            console.error("Ошибка обработки участников:", error);
                        }
                    }
                );

                // Подписка на события видео
                const videoSubscription = client.subscribe(
                    `/topic/video/${id}`,
                    (message) => {
                        const videoControl = JSON.parse(message.body);
                        handleVideoControl(videoControl);
                    }
                );

                // Подписка на персональные сообщения синхронизации
                const syncSubscription = client.subscribe(
                    `/user/queue/video-sync`,
                    (message) => {
                        const state = JSON.parse(message.body);
                        setVideoUrl(state.videoUrl);
                        lastControlRef.current = state;

                        if (playerRef.current) {
                            playerRef.current.seekTo(state.timestamp);
                            if (state.type === "PLAY" || state.playing === true) {
                                setTimeout(() => {
                                    playerRef.current.play();
                                    setIsPlaying(true);
                                }, 100);
                            } else {
                                playerRef.current.pause();
                                setIsPlaying(false);
                            }
                        }
                    }
                );

                // Подписка на персональные уведомления об удалении из комнаты
                const personalRemovalSubscription = client.subscribe(
                    `/user/queue/removed`,
                    (message) => {
                        const notification = message.body;
                        console.log("Получено персональное уведомление об удалении:", notification);
                        handleUserRemoval(notification);
                    }
                );

                // Подписка на уведомления об удалении пользователей из комнаты (топик)
                const roomRemovalSubscription = client.subscribe(
                    `/topic/${id}/user-removed`,
                    (message) => {
                        const removedUsername = message.body;
                        console.log("Пользователь удален из комнаты:", removedUsername);

                        // Если это текущий пользователь - обрабатываем удаление
                        if (removedUsername === username) {
                            handleUserRemoval("Вы были удалены из комнаты владельцем.");
                        }
                    }
                );

                // Подписка на общие уведомления комнаты
                const notificationSubscription = client.subscribe(
                    `/topic/${id}/notifications`,
                    (message) => {
                        const notification = message.body;
                        toast.info(notification);
                    }
                );

                // Подписка на сообщения об ошибках
                const errorSubscription = client.subscribe(
                    `/user/queue/error`,
                    (message) => {
                        const errorMessage = message.body;
                        console.error("Получена ошибка:", errorMessage);
                        toast.error(errorMessage);
                    }
                );

                // Подписка на сообщения об успехе
                const successSubscription = client.subscribe(
                    `/user/queue/success`,
                    (message) => {
                        const successMessage = message.body;
                        console.log("Получено сообщение об успехе:", successMessage);
                        toast.success(successMessage);
                    }
                );


                // Отправка JOIN только один раз
                client.send(
                    "/app/join",
                    {},
                    JSON.stringify({ username, roomId: id, type: "JOIN" })
                );

                // Очистка при отключении
                client.onDisconnect = () => {
                    console.log("WebSocket отключен");
                    participantSubscription.unsubscribe();
                    videoSubscription.unsubscribe();
                    syncSubscription.unsubscribe();
                    personalRemovalSubscription.unsubscribe();
                    roomRemovalSubscription.unsubscribe();
                    notificationSubscription.unsubscribe();
                    errorSubscription.unsubscribe();
                    successSubscription.unsubscribe();
                    setConnected(false);
                    setStompClient(null);
                    connectionAttemptedRef.current = false;
                };

                setStompClient(client);
            },
            (error) => {
                console.error("Ошибка подключения WebSocket:", error);
                connectionAttemptedRef.current = false;
                toast.error("Ошибка подключения к комнате");
            }
        );
    }, [id, token, username, handleVideoControl, navigate, handleUserRemoval]);

    const disconnectFromRoom = useCallback(async (shouldNavigate = false) => {
        if (stompClient) {
            try {
                if (connected) {
                    // Отправляем сообщение о выходе
                    stompClient.send(
                        "/app/leave",
                        {},
                        JSON.stringify({ username, roomId: id, type: "LEAVE" })
                    );

                    // Даем время для отправки сообщения
                    await new Promise(resolve => setTimeout(resolve, 100));
                }

                // Делаем отключение асинхронным
                await new Promise((resolve) => {
                    stompClient.disconnect(() => {
                        console.log("WebSocket соединение завершено.");
                        setConnected(false);
                        setStompClient(null);
                        setParticipants([]);
                        connectionAttemptedRef.current = false;
                        setAccessGranted(false);
                        resolve();
                    });
                });

                // Очистка интервала синхронизации
                if (syncIntervalRef.current) {
                    clearInterval(syncIntervalRef.current);
                    syncIntervalRef.current = null;
                }

                // Перенаправление после успешного отключения
                if (shouldNavigate) {
                    navigate("/");
                }
            } catch (error) {
                console.error("Ошибка при отключении от комнаты:", error);
                connectionAttemptedRef.current = false;

                if (shouldNavigate) {
                    navigate("/");
                }
            }
        } else if (shouldNavigate) {
            navigate("/");
        }
    }, [stompClient, connected, username, id, navigate]);


    useEffect(() => {
        const handleBeforeUnload = () => {
            if (stompClient && connected) {
                // Синхронная отправка при закрытии страницы
                navigator.sendBeacon(
                    `${process.env.REACT_APP_API_URL}/rooms/${id}/leave`,
                    JSON.stringify({ username })
                );
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [stompClient, connected, id, username]);

    useEffect(() => {
        loadRoomDetails();

        return () => {
            disconnectFromRoom();
        };
    }, []);

    const loadRoomDetails = () => {
        axios
            .get(`${process.env.REACT_APP_API_URL}/rooms/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((response) => {
                const roomData = response.data;
                setRoom(roomData);

                if (!roomData.hasPassword) {
                    // Если пароль не требуется, предоставляем доступ
                    setAccessGranted(true);
                    connectToRoom();
                }
            })
            .catch((error) => {
                console.error("Ошибка при загрузке комнаты:", error);
                toast.error("Ошибка загрузки комнаты.");
                navigate("/");
            });
    };

    useEffect(() => {
        if (accessGranted && !connected && !stompClient && !connectionAttemptedRef.current) {
            connectToRoom();
        }
    }, [accessGranted, connected, stompClient, connectToRoom]);


    const handleRoomUpdate = (updatedRoom) => {
        setRoom((prevRoom) => ({
            ...prevRoom,
            ...updatedRoom, // Обновляем только измененные поля
        }));
    };


    const checkPassword = () => {
        axios
            .post(
                `${process.env.REACT_APP_API_URL}/rooms/${id}/check-password`,
                { password },
                { headers: { Authorization: `Bearer ${token}` } }
            )
            .then((response) => {
                if (response.data) {
                    setAccessGranted(true);
                } else {
                    toast.error("Неверный пароль.");
                }
            })
            .catch((error) => {
                console.error("Ошибка при проверке пароля:", error);
                toast.error("Ошибка проверки пароля.");
            });
    };

    useEffect(() => {
        if (accessGranted && !connected) {
            // Загружаем состояние только один раз при получении доступа
            axios.get(`${process.env.REACT_APP_API_URL}/rooms/${id}/video-state`, {
                headers: { Authorization: `Bearer ${token}` },
            })
                .then((response) => {
                    const state = response.data;
                    if (state.videoUrl) {
                        setVideoUrl(state.videoUrl);
                        // Не вызываем playerRef здесь, состояние установится через WebSocket
                    }
                })
                .catch((error) => {
                    console.error("Ошибка получения состояния видео:", error);
                });
        }
    }, [accessGranted, connected, id, token]);

    useEffect(() => {
        const switchRoom = async () => {
            console.log(`Переключение комнаты на ID: ${id}`);

            // Завершаем предыдущее соединение
            await disconnectFromRoom();

            // Сброс состояния
            setAccessGranted(false);
            setPassword("");
            setRoom(null);
            setParticipants([]);

            // Подключаемся к новой комнате
            loadRoomDetails();
        };

        switchRoom();
    }, [id]);

    useEffect(() => {
        if (playerRef.current && isPlaying) {
            playerRef.current.play();
        } else if (playerRef.current && !isPlaying) {
            playerRef.current.pause();
        }
    }, [isPlaying]);


    const handleVideoUrlChange = (e) => {
        setVideoUrl(e.target.value);
    };

    const updateVideoUrlWithSource = useCallback((url) => {
        if (!stompClient) return;

        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            roomId: id,
            videoUrl: url,
            type: "UPDATE_URL",
            timestamp: 0,
            initiator: username,
            sentAt: Date.now(),
            playing: false
        }));

        if (playerRef.current) {
            playerRef.current.seekTo(0);
            playerRef.current.pause();
            setIsPlaying(false);
        }
    }, [stompClient, id, username]);

    const updateVideoUrl = useCallback(() => {
        if (!videoUrl.trim()) {
            toast.error("Пожалуйста, введите URL видео");
            return;
        }

        updateVideoUrlWithSource(videoUrl);
    }, [videoUrl, updateVideoUrlWithSource]);

    const handlePlay = useCallback(() => {
        setIsPlaying(true);
        if (!stompClient) {
            console.error("WebSocket не подключен");
            return;
        }

        const currentTime = playerRef.current?.getCurrentTime() || 0;
        console.log("Отправка события PLAY");
        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            roomId: id,
            type: "PLAY",
            timestamp: currentTime,
            initiator: username,
            sentAt: Date.now(),
            playing: true
        }));
    }, [stompClient, id, username]);

    const handlePause = useCallback(() => {
        console.log('handlePause called in Room component');
        setIsPlaying(false);
        if (!stompClient) {
            console.error("WebSocket не подключен");
            return;
        }

        const currentTime = playerRef.current?.getCurrentTime() || 0;
        console.log("Отправка события PAUSE, currentTime:", currentTime);
        stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
            roomId: id,
            type: "PAUSE",
            timestamp: currentTime,
            initiator: username,
            sentAt: Date.now(),
            playing: false
        }));
    }, [stompClient, id, username]);

    const handleSeek = useCallback((timestamp) => {
        // Ignore very small movements (less than 0.5 seconds)
        if (lastSeekTimeRef.current &&
            Math.abs(lastSeekTimeRef.current - timestamp) < 0.5) {
            return;
        }

        // Update last seek time
        lastSeekTimeRef.current = timestamp;

        // Only send to WebSocket if we're connected and not an auto-generated event
        if (stompClient && connected) {
            stompClient.send(`/app/video/${id}`, {}, JSON.stringify({
                roomId: id,
                timestamp,
                type: "SEEK",
                initiator: username,
                sentAt: Date.now(),
                playing: isPlaying
            }));
        }
    }, [stompClient, connected, id, username, isPlaying]);

    const deleteRoom = () => {
        axios.delete(`${process.env.REACT_APP_API_URL}/rooms/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
        }).then(() => {
            toast.success("Комната успешно удалена!");
            navigate("/");
        }).catch((error) => {
            console.error("Ошибка при удалении комнаты:", error);
            toast.error("Не удалось удалить комнату.");
        });
    };

    const toggleDeleteModal = () => {
        setIsConfirmDeleteOpen((prev) => !prev);
    };

    const copyRoomLink = () => {
        navigator.clipboard.writeText(window.location.href)
            .then(() => toast.success("Ссылка на комнату скопирована!"))
            .catch((err) => toast.error("Ошибка копирования ссылки"));
    };

    const toggleModal = () => {
        setIsModalOpen(!isModalOpen);
    };

    const toggleParticipantsModal = () => {
        setIsParticipantsModalOpen(!isParticipantsModalOpen);
    };

    const toggleSettingsModal = () => {
        setIsSettingsModalOpen(!isSettingsModalOpen);
    };

    const removeParticipant = (participant) => {
        if (stompClient && connected) {
            // Убираем initiator из запроса, так как он теперь берется из WebSocket заголовков
            stompClient.send(`/app/remove-participant/${id}`, {}, JSON.stringify({
                username: participant
            }));

            console.log(`Отправлен запрос на удаление участника: ${participant}`);
            // Убираем toast.success отсюда, так как успех будет приходить от сервера
        } else {
            console.error("Попытка удалить участника без подключения.");
            toast.error("Ошибка подключения. Попробуйте позже.");
        }
    };


    const handleCancel = () => {
        navigate("/");
    };

    const handleVideoError = () => {
        toast.error("Ошибка воспроизведения видео. Проверьте URL или попробуйте снова.");
    };

    if (!room) {
        return <p>Загрузка комнаты...</p>;
    }

    const renderSyncButton = () => {
        // Проверяем, является ли текущий пользователь владельцем комнаты
        if (room && room.owner === username) {
            return (
                <button
                    onClick={requestForceSync}
                    className="group flex items-center justify-start w-8 hover:w-48 h-12 text-neutral-500 hover:text-green-600 dark:hover:text-green-400 rounded-full hover:bg-green-100 dark:hover:bg-green-900 transition-all duration-300 overflow-hidden"
                >
                    <div className='flex items-center justify-center w-full'>
                        <FaSync className="w-5 h-5 mr-1" />
                        <span className="hidden group-hover:block">Синхронизировать</span>
                    </div>
                </button>
            );
        }
        return null;
    };

    if (isRemovedModalOpen) {
        return <RemovedFromRoomModal isOpen={true} message={removalMessage} />;
    }


    const renderVideoPlayer = () => {
        if (!accessGranted) return null;

        return (
            <div className="relative w-full h-full">
                <div className="video-container w-full h-full">
                    <VideoPlayer
                        ref={playerRef}
                        url={videoUrl}
                        playing={isPlaying}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onSeek={handleSeek}
                        onError={handleVideoError}
                    />
                </div>
            </div>
        );
    };


    if (!accessGranted) {
        if (room.hasPassword) {
            return (
                <div className="flex items-center justify-center min-h-screen bg-neutral-200 dark:bg-neutral-800">
                    <div className="bg-white dark:bg-neutral-900 p-8 rounded-xl shadow-lg max-w-md w-full">
                        <div className="flex items-center justify-center mb-6">
                            <img
                                src="/logo.svg"
                                alt="Logo"
                                className="w-32 h-32"
                            />
                        </div>
                        <h2 className="text-3xl font-bold text-neutral-900 dark:text-white text-center mb-6">
                            {room.name || "Защищённая комната"}
                        </h2>
                        <p className="text-neutral-600 dark:text-gray-300 text-center mb-6">
                            Для входа в эту комнату требуется пароль
                        </p>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full mb-4 p-3 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-fuchsia-900 bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                            placeholder="Введите пароль"
                        />
                        <div className="flex mb-4">
                            <button
                                onClick={handleCancel}
                                className="w-full py-3 bg-neutral-200 dark:bg-neutral-600 text-neutral-900 dark:text-neutral-100 font-semibold rounded-lg hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-all duration-200 mr-2"
                            >
                                Отмена
                            </button>
                            <button
                                onClick={checkPassword}
                                className="w-full py-3 bg-blue-600 dark:bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-all duration-200"
                            >
                                Войти
                            </button>
                        </div>
                        <button
                            onClick={copyRoomLink}
                            className="w-full py-2 bg-neutral-200 dark:bg-neutral-600 text-neutral-900 dark:text-neutral-100 font-semibold rounded-lg hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-all duration-200"
                        >
                            Скопировать ссылку на комнату
                        </button>
                    </div>
                </div>
            );
        }
        return null;
    }

    return (
        <div className="flex flex-col min-h-screen">
            <div
                className="bg-neutral-100 dark:bg-neutral-900 text-black dark:text-white px-4 py-2 flex justify-between items-center shadow-md">
                <div className="flex items-start gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{room.name}</h2>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Создатель: {room.owner}</p>
                    </div>
                    <div className="flex flex-col">
                        <h3 className="text-sm font-medium text-neutral-900 dark:text-white">
                            Участники ({participants.length})
                        </h3>
                        <div className="flex -space-x-3">
                            {participants.slice(0, 3).map((participant, index) => (
                                <div key={index} className="relative group">
                                    <Link to={`/profile/${participant}`} className="focus:outline-none">
                                        <img
                                            src={participant.avatar || `https://ui-avatars.com/api/?name=${participant}&background=random&rounded=true`}
                                            alt={`${participant} avatar`}
                                            className="w-7 h-7 rounded-full border-2 border-white dark:border-neutral-900 transition-transform duration-200 group-hover:scale-110"
                                        />
                                    </Link>
                                    <div
                                        className="absolute top-10 left-1/2 transform -translate-x-1/2 w-36 p-3 bg-white dark:bg-neutral-800 text-center rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-20 before:content-[''] before:absolute before:-top-1 before:left-1/2 before:transform before:-translate-x-1/2 before:w-3 before:h-3 before:bg-white before:dark:bg-neutral-800 before:border-l before:border-t before:border-neutral-200 before:dark:border-neutral-700 before:rotate-45"
                                    >
                    <span className="text-sm font-medium text-neutral-900 dark:text-white block mb-2">
                        {participant}
                    </span>
                                        {room.owner === username && (
                                            <button
                                                className="w-full px-2 py-1 text-xs text-white bg-red-500 hover:bg-red-600 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-300"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    removeParticipant(participant);
                                                }}
                                            >
                                                Удалить
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {participants.length > 3 && (
                                <button
                                    className="flex items-center justify-center w-7 h-7 rounded-full border-2 border-white dark:border-neutral-900 bg-gray-200 dark:bg-neutral-700 text-sm text-neutral-800 dark:text-white ml-2 hover:bg-gray-300 dark:hover:bg-neutral-600 transition-colors duration-200"
                                    onClick={toggleParticipantsModal}
                                >
                                    <i className="fas fa-ellipsis-h"></i>
                                </button>
                            )}
                        </div>
                    </div>

                    {isParticipantsModalOpen && (
                        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 backdrop-blur-sm">
                            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-2xl w-80 max-w-full border border-neutral-200 dark:border-neutral-700 animate-in fade-in-0 zoom-in-95 duration-200">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                                        Все участники
                                    </h3>
                                    <button
                                        className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors duration-200"
                                        onClick={toggleParticipantsModal}
                                    >
                                        <i className="fas fa-times text-lg"></i>
                                    </button>
                                </div>
                                <div className="flex flex-col gap-3 mt-2 max-h-64 overflow-y-auto">
                                    {participants.map((participant, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-750 transition-colors duration-200"
                                        >
                                            <Link to={`/profile/${participant}`} className="focus:outline-none focus:ring-2 focus:ring-blue-300 rounded-full">
                                                <img
                                                    src={`https://ui-avatars.com/api/?name=${participant}&background=random&rounded=true`}
                                                    alt={`${participant} avatar`}
                                                    className="w-10 h-10 rounded-full hover:scale-105 transition-transform duration-200"
                                                />
                                            </Link>
                                            <span className="text-sm font-medium text-neutral-900 dark:text-white flex-1">
                            {participant}
                        </span>
                                            {room.owner === username && (
                                                <button
                                                    className="px-3 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-300"
                                                    onClick={() => removeParticipant(participant)}
                                                >
                                                    Удалить
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    className="mt-6 w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-300"
                                    onClick={toggleParticipantsModal}
                                >
                                    Закрыть
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex items-center space-x-3">
                    <PingCounter latency={latency}/>
                    {renderSyncButton()}
                    {room.owner === username && (
                        <button
                            onClick={toggleSettingsModal}
                            className="group flex items-center justify-start w-12 hover:w-40 h-12 text-neutral-500 hover:text-fuchsia-600 dark:hover:text-fuchsia-400 rounded-full hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900 transition-all duration-300 overflow-hidden"
                        >
                            <i className="fas fa-cog text-xl ml-4"></i>
                            <span
                                className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm">
                                Настройки
                            </span>
                        </button>
                    )}
                    <button
                        onClick={toggleModal}
                        className="group flex items-center justify-start w-12 hover:w-40 h-12 text-neutral-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900 transition-all duration-300 overflow-hidden"
                    >
                        <i className="fas fa-edit text-xl ml-4"></i>
                        <span
                            className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm">
                            Обновить URL
                        </span>
                    </button>
                    <button
                        onClick={copyRoomLink}
                        className="group flex items-center justify-start w-12 hover:w-40 h-12 text-neutral-500 hover:text-green-600 dark:hover:text-green-400 rounded-full hover:bg-green-100 dark:hover:bg-green-900 transition-all duration-300 overflow-hidden"
                    >
                        <i className="fas fa-link text-xl ml-4"></i>
                        <span
                            className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm">
                            Копировать ссылку
                        </span>
                    </button>
                    {room.owner === username && (
                        <button
                            onClick={toggleDeleteModal}
                            className="group flex items-center justify-start w-12 hover:w-40 h-12 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 rounded-full hover:bg-red-100 dark:hover:bg-red-900 transition-all duration-300 overflow-hidden"
                        >
                            <i className="fas fa-trash-alt text-xl ml-4"></i>
                            <span
                                className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm">
                                Удалить комнату
                            </span>
                        </button>
                    )}
                    <button
                        onClick={() => disconnectFromRoom(true)}
                        className="group flex items-center justify-start w-12 hover:w-40 h-12 text-red-500 hover:text-red-500 dark:hover:text-red-300 rounded-full hover:bg-red-200 dark:hover:bg-red-700 transition-all duration-300 overflow-hidden"
                    >
                        <i className="fas fa-sign-out-alt text-xl ml-4"></i>
                        <span
                            className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm">
                            Выйти
                        </span>
                    </button>
                </div>
            </div>

            <div className="flex flex-grow">
                <div className="flex-1 bg-white dark:bg-black">
                    {videoUrl ? (
                        renderVideoPlayer()
                    ) : (
                        <div
                            className="flex flex-col items-center justify-center h-full bg-neutral-200 dark:bg-neutral-800 text-center p-6">
                            <motion.div
                                initial={{opacity: 0, y: -20}}
                                animate={{opacity: 1, y: 0}}
                                transition={{duration: 0.5}}
                                className="text-center"
                            >
                                <div className="relative inline-block mb-4">
                                    <i className="fas fa-video text-5xl text-neutral-600 dark:text-neutral-300"></i>
                                    <div
                                        className="absolute -bottom-1 -right-2 w-3 h-3 bg-green-500 rounded-full animate-ping"></div>
                                    <div
                                        className="absolute -bottom-1 -right-2 w-3 h-3 bg-green-500 rounded-full"></div>
                                </div>
                                <h3 className="text-2xl font-bold text-neutral-700 dark:text-neutral-200 mb-3">
                                    Видео не найдено
                                </h3>
                                <p className="text-neutral-600 dark:text-neutral-400 mb-6">
                                    Укажите URL видео, чтобы начать просмотр.
                                </p>
                            </motion.div>

                            <motion.div
                                initial={{opacity: 0, scale: 0.8}}
                                animate={{opacity: 1, scale: 1}}
                                transition={{delay: 0.3, duration: 0.5}}
                                className="w-full max-w-sm"
                            >
                                <button
                                    onClick={toggleModal}
                                    className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-500 transition-colors focus:outline-none focus:ring-4 focus:ring-blue-300"
                                >
                                    Обновить URL
                                </button>

                                <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
                                    Не знаете, какой URL указать? <Link to="/help"
                                                                        className="text-blue-600 hover:underline focus:underline dark:text-blue-400">
                                    Посмотреть примеры
                                </Link>.
                                </p>
                            </motion.div>
                        </div>
                    )}

                    <AnimatePresence>
                        {isModalOpen && (
                            <motion.div
                                className="fixed inset-0 bg-black/50 flex justify-center items-center z-50"
                                initial={{opacity: 0}}
                                animate={{opacity: 1}}
                                exit={{opacity: 0}}
                            >
                                <motion.div
                                    className="bg-white dark:bg-neutral-900 text-black dark:text-white p-6 rounded-2xl shadow-2xl max-w-md w-full"
                                    initial={{scale: 0.8}}
                                    animate={{scale: 1}}
                                    exit={{scale: 0.8}}
                                >
                                    <h3 className="text-2xl font-bold mb-6 text-center">Обновить URL видео</h3>
                                    <input
                                        type="text"
                                        value={videoUrl}
                                        onChange={handleVideoUrlChange}
                                        placeholder="Введите URL видео"
                                        className="w-full mb-6 p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 bg-neutral-100 dark:bg-neutral-800"
                                    />
                                    <div className="flex flex-col gap-4">
                                        <button
                                            onClick={() => {
                                                updateVideoUrl();
                                                toggleModal();
                                            }}
                                            className="w-full bg-blue-600 dark:bg-blue-500 text-white py-3 rounded-lg font-medium hover:bg-blue-700 dark:hover:bg-blue-400 transition-colors duration-300"
                                        >
                                            Обновить
                                        </button>
                                        <button
                                            onClick={toggleModal}
                                            className="w-full text-red-600 dark:text-red-400 py-3 rounded-lg font-medium hover:bg-red-600/10 hover:text-red-600 dark:hover:bg-red-500/10 transition-colors duration-300"
                                        >
                                            Закрыть
                                        </button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                <div className="w-auto max-w-xl">
                    <Chat stompClient={stompClient} roomId={id} username={username} participants={participants}/>
                </div>
            </div>
            <AnimatePresence>
                {isSettingsModalOpen && (
                    <SettingsModal
                        isOpen={isSettingsModalOpen}
                        onClose={toggleSettingsModal}
                        roomId={id}
                        token={token}
                        onRoomUpdate={handleRoomUpdate}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isConfirmDeleteOpen && (
                    <motion.div
                        className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-xl max-w-md w-full"
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.8 }}
                        >
                            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                                Вы уверены, что хотите удалить эту комнату?
                            </h2>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
                                Это действие необратимо. Если вы удалите комнату, все связанные данные будут потеряны.
                            </p>
                            <div className="flex items-center gap-4 justify-end">
                                <button
                                    onClick={toggleDeleteModal}
                                    className="px-4 py-3 bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-full hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors"
                                >
                                    Отмена
                                </button>
                                <button
                                    onClick={deleteRoom}
                                    className="px-4 py-3 bg-red-600 text-white rounded-full hover:bg-red-500 transition-colors"
                                >
                                    Удалить
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );

};

export default Room;
