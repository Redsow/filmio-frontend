import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import { motion, AnimatePresence } from "framer-motion";
import Linkify from "react-linkify";
import { Tooltip } from 'react-tooltip';
import { Link } from "react-router-dom";
import {
    ArrowDown,
    ArrowUp,
    ChevronLeft,
    ChevronRight,
    Reply,
    Trash,
    X,
    Smile
} from "lucide-react";
import { FaComments } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";

const EMOJI_OPTIONS = ["👍", "❤️", "😂", "😮", "😢", "🎉", "🔥", "👏", "🤬", "🤮"];

const Chat = ({ roomId, username }) => {
    const { currentUser } = useAuth();
    const [chatMessages, setChatMessages] = useState([]);
    const [chatMessage, setChatMessage] = useState("");
    const [replyTo, setReplyTo] = useState(null);
    const [isTyping, setIsTyping] = useState(false);
    const [newMessagesCount, setNewMessagesCount] = useState(0);
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        messageId: null,
    });
    const [emojiPicker, setEmojiPicker] = useState({
        visible: false,
        messageId: null,
        x: 0,
        y: 0,
    });
    const [deleteModal, setDeleteModal] = useState({
        visible: false,
        messageId: null,
    });
    const messagesEndRef = useRef(null);
    const chatContainerRef = useRef(null);
    const client = useRef(null);
    const [showScrollButton, setShowScrollButton] = useState(false);
    const textareaRef = useRef(null);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [touchTimer, setTouchTimer] = useState(null);
    const [isTouchDevice, setIsTouchDevice] = useState(false);

    useEffect(() => {
        setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    }, []);

    const toggleCollapse = () => {
        setIsCollapsed((prev) => {
            if (!prev) {
                setNewMessagesCount(0); // Reset counter when opening
                scrollToBottom(); // Scroll to bottom
            }
            return !prev;
        });
    };

    const getGroupedReactions = (reactions = []) => {
        if (!reactions || reactions.length === 0) return [];

        const groups = {};
        reactions.forEach(reaction => {
            if (!groups[reaction.emoji]) {
                groups[reaction.emoji] = { emoji: reaction.emoji, count: 0, users: [] };
            }
            groups[reaction.emoji].count++;
            groups[reaction.emoji].users.push(reaction.username);
        });

        return Object.values(groups);
    };

    const hasReacted = (reactions = [], emoji) => {
        return reactions?.some(r => r.username === username && r.emoji === emoji);
    };

    const fetchMessages = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/chat/${roomId}`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
            });

            const messages = Array.isArray(response.data) ? response.data : (response.data.messages || []);

            messages.forEach(msg => {
                if (!msg.reactions) msg.reactions = [];
            });

            setChatMessages(
                messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
            );

        } catch (error) {
            console.error("Error fetching messages:", error);
        }
    };

    useEffect(() => {
        client.current = new Client({
            webSocketFactory: () => new SockJS(`${process.env.REACT_APP_BASE_URL}/ws`),
            onConnect: () => {
                console.log("Connected to WebSocket");

                client.current.subscribe(`/topic/${roomId}`, (message) => {
                    try {
                        const newMessage = JSON.parse(message.body);
                        console.log("Received message via WebSocket:", newMessage);

                        setChatMessages((prev) => {
                            if (prev.some((msg) => msg.id === newMessage.id)) {
                                return prev;
                            }

                            const updatedMessages = [...prev, newMessage].sort(
                                (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
                            );

                            if (isCollapsed) {
                                setNewMessagesCount((prevCount) => prevCount + 0.5);
                            }

                            return updatedMessages;
                        });
                    } catch (error) {
                        console.error("Error processing WebSocket message:", error);
                    }
                });

                client.current.subscribe(`/topic/${roomId}/typing`, (message) => {
                    setIsTyping(JSON.parse(message.body).isTyping);
                });

                client.current.subscribe(`/topic/${roomId}/notifications`, (message) => {
                    setChatMessages((prev) => [
                        ...prev,
                        {
                            id: `notification-${Date.now()}`,
                            username: "filmio", // Устанавливаем имя системного пользователя
                            avatarUrl: "https://filmioapp.ru/logo2.svg", // Предустановленный аватар
                            encryptedContent: message.body, // Содержание сообщения остается как есть
                            timestamp: new Date().toISOString(),
                            isSystem: true,
                        },
                    ]);
                });

                client.current.subscribe(`/topic/${roomId}/deletions`, (message) => {
                    try {
                        const deletionEvent = JSON.parse(message.body);
                        console.log("Received deletion event:", deletionEvent);

                        if (deletionEvent.type === "DELETE_MESSAGE" && deletionEvent.messageId) {
                            setChatMessages((prev) =>
                                prev.filter((msg) => msg.id !== deletionEvent.messageId)
                            );

                            if (replyTo && replyTo.id === deletionEvent.messageId) {
                                setReplyTo(null);
                            }

                            if (deleteModal.messageId === deletionEvent.messageId) {
                                setDeleteModal({ visible: false, messageId: null });
                            }
                        }
                    } catch (error) {
                        console.error("Error processing WebSocket deletion event:", error);
                    }
                });

                client.current.subscribe(`/topic/${roomId}/reactions`, (message) => {
                    try {
                        const reactionEvent = JSON.parse(message.body);
                        console.log("Received reaction event:", reactionEvent);

                        setChatMessages((prev) => {
                            return prev.map((msg) => {
                                if (msg.id === reactionEvent.messageId) {
                                    let updatedReactions = msg.reactions ? [...msg.reactions] : [];

                                    const existingReactionIndex = updatedReactions.findIndex(r =>
                                        r.username === reactionEvent.username &&
                                        r.emoji === reactionEvent.emoji
                                    );

                                    if (reactionEvent.type === "ADD_REACTION") {
                                        if (existingReactionIndex === -1) {
                                            updatedReactions.push({
                                                id: reactionEvent.reactionId,
                                                username: reactionEvent.username,
                                                emoji: reactionEvent.emoji
                                            });
                                        }
                                    } else if (reactionEvent.type === "REMOVE_REACTION") {
                                        if (existingReactionIndex !== -1) {
                                            updatedReactions.splice(existingReactionIndex, 1);
                                        }
                                    }

                                    return { ...msg, reactions: updatedReactions };
                                }
                                return msg;
                            });
                        });
                    } catch (error) {
                        console.error("Error processing WebSocket reaction event:", error);
                    }
                });
            },
            onStompError: (frame) => console.error("WebSocket error:", frame.headers["message"]),
            reconnectDelay: 5000, // Attempt to reconnect after 5 seconds
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
        });

        client.current.activate();
        return () => {
            if (client.current && client.current.connected) {
                client.current.deactivate();
            }
            // Добавь очистку таймера
            if (touchTimer) {
                clearTimeout(touchTimer);
            }
        };
    }, [roomId, isCollapsed, replyTo, deleteModal.messageId, touchTimer]);

    const sendMessage = async () => {
        if (!chatMessage.trim()) return;
        try {
            await axios.post(
                `${process.env.REACT_APP_API_URL}/chat/${roomId}`,
                {
                    username,
                    avatarUrl: currentUser?.avatarUrl,
                    encryptedContent: chatMessage,
                    parentMessage: replyTo ? { id: replyTo.id } : null,
                },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            setChatMessage("");
            setReplyTo(null);
            const textarea = textareaRef.current;
            if (textarea) {
                textarea.style.height = "auto";
            }
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    const handleMessageChange = (e) => {
        setChatMessage(e.target.value);

        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = "auto";
            const scrollHeight = textarea.scrollHeight;
            const maxHeight = 150;
            textarea.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
        }
    };

    const handleContextMenu = (e, messageId) => {
        e.preventDefault();
        const menuWidth = 208;
        const menuHeight = 150;

        const x = e.clientX;
        const y = e.clientY;

        const adjustedX = x + menuWidth > window.innerWidth
            ? window.innerWidth - menuWidth
            : x;

        const adjustedY = y + menuHeight > window.innerHeight
            ? window.innerHeight - menuHeight
            : y;

        setContextMenu({
            visible: true,
            x: adjustedX,
            y: adjustedY,
            messageId
        });

        setEmojiPicker({ visible: false, messageId: null, x: 0, y: 0 });
    };

    const handleReply = (messageId) => {
        const message = chatMessages.find((msg) => msg.id === messageId);
        setReplyTo(message);
        setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
    };

    const confirmDelete = (messageId) => {
        setDeleteModal({ visible: true, messageId });
        setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
    };

    const handleDelete = async () => {
        try {
            await axios.delete(`${process.env.REACT_APP_API_URL}/chat/${deleteModal.messageId}`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
            });
        } catch (error) {
            console.error("Error deleting message:", error);
            setChatMessages((prev) => prev.filter((msg) => msg.id !== deleteModal.messageId));
        }
        setDeleteModal({ visible: false, messageId: null });
    };

    const showEmojiPicker = (messageId) => {
        const message = document.getElementById(`message-${messageId}`);
        if (!message) return;

        const rect = message.getBoundingClientRect();
        const chatRect = chatContainerRef.current.getBoundingClientRect();


        let x = rect.right - chatRect.left - 250;
        let y = rect.bottom - chatRect.top + 10;

        const pickerWidth = 250;
        const pickerHeight = 80;

        if (x < 10) x = 10;
        if (x + pickerWidth > chatRect.width - 10) x = chatRect.width - pickerWidth - 10;
        if (y + pickerHeight > chatRect.height) y = rect.top - chatRect.top - pickerHeight - 10;

        setEmojiPicker({ visible: true, messageId, x, y });
        setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
    };

    const addReaction = async (messageId, emoji) => {
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_API_URL}/chat/${messageId}/reactions`,
                null,
                {
                    params: {
                        username: username,
                        emoji: emoji
                    },
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );

            // Принудительно обновляем состояние если нужно
            if (response.data.type === "REMOVE_REACTION") {
                setChatMessages(prev => prev.map(msg => {
                    if (msg.id === messageId) {
                        return {
                            ...msg,
                            reactions: msg.reactions.filter(r =>
                                !(r.username === username && r.emoji === emoji)
                            )
                        };
                    }
                    return msg;
                }));
            }

            setEmojiPicker({ visible: false, messageId: null, x: 0, y: 0 });
        } catch (error) {
            console.error("Error adding reaction:", error);
        }
    };

    const formatDate = (date) => {
        const options = {
            hour: "2-digit",
            minute: "2-digit",
        };
        return new Date(date).toLocaleTimeString([], options);
    };

    const isNewDay = (current, previous) => {
        return (
            !previous ||
            new Date(current).toDateString() !== new Date(previous).toDateString()
        );
    };

    useEffect(() => {
        fetchMessages();
    }, [roomId]);

    useEffect(() => {
        const chatContainer = chatContainerRef.current;

        const handleScroll = () => {
            if (chatContainer) {
                const { scrollTop, scrollHeight, clientHeight } = chatContainer;
                const isAtBottom = Math.abs(scrollTop + clientHeight - scrollHeight) < 20;
                setShowScrollButton(!isAtBottom);
            }
        };

        if (chatContainer) {
            chatContainer.addEventListener("scroll", handleScroll);
            handleScroll(); // Set initial state
            return () => chatContainer.removeEventListener("scroll", handleScroll);
        }
    }, []);

    const scrollToBottom = () => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
        setNewMessagesCount(0);
    };

    useEffect(() => {
        if (!isCollapsed) {
            scrollToBottom();
        }
    }, [chatMessages, isCollapsed]);

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                emojiPicker.visible &&
                chatContainerRef.current &&
                !event.target.closest('.emoji-picker')
            ) {
                setEmojiPicker({ visible: false, messageId: null, x: 0, y: 0 });
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [emojiPicker.visible]);

    const handleTouchStart = (e, messageId) => {
        if (!isTouchDevice) return;

        const timer = setTimeout(() => {
            const touch = e.touches[0];
            const rect = chatContainerRef.current.getBoundingClientRect();

            const menuWidth = 208;
            const menuHeight = 150;

            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            const adjustedX = x + menuWidth > rect.width
                ? rect.width - menuWidth
                : x;

            const adjustedY = y + menuHeight > rect.height
                ? rect.height - menuHeight
                : y;

            setContextMenu({
                visible: true,
                x: adjustedX,
                y: adjustedY,
                messageId
            });

            setEmojiPicker({ visible: false, messageId: null, x: 0, y: 0 });

            // Добавляем вибрацию если поддерживается
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
        }, 500); // 500ms для долгого нажатия

        setTouchTimer(timer);
    };

    const handleTouchEnd = () => {
        if (touchTimer) {
            clearTimeout(touchTimer);
            setTouchTimer(null);
        }
    };

    const getAvatarUrl = (msg) => {
        if (msg.username) {
            return msg.avatarUrl;
        } else {
            return `https://ui-avatars.com/api/?name=${msg.username}&background=random&rounded=true`;
        }
    };

    const escapeHtml = (unsafe) => {
        return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    return (
        <div
            ref={chatContainerRef}
            className={`flex flex-col h-[calc(100vh-65px)] ${
                isCollapsed ? "w-20 fixed right-0 bottom-0" : "w-[400px]"
            } bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-white relative transition-all duration-300`}
            onClick={() => {
                setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
            }}
        >
            <div className="flex items-center justify-between p-2 bg-neutral-200 dark:bg-neutral-900">
                <div
                    className={`flex items-center transition-all duration-300 ${
                        isCollapsed ? "justify-center" : "gap-2"
                    }`}
                >
                    <h2
                        className={`text-lg font-bold ${
                            isCollapsed ? "hidden" : "block"
                        } transition-opacity duration-300`}
                    >
                        Чат
                    </h2>
                    {isCollapsed && <h2 className="text-lg font-bold">Чат</h2>}
                </div>
                <button
                    onClick={toggleCollapse}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-white dark:bg-neutral-800 text-indigo-500 hover:text-purple-500 shadow-lg hover:shadow-xl transition-transform transform hover:scale-110 duration-300"
                    aria-label="Toggle Collapse"
                >
                    {isCollapsed ? (
                        <ChevronLeft className="w-5 h-5" />
                    ) : (
                        <ChevronRight className="w-5 h-5" />
                    )}
                </button>
            </div>
            {!isCollapsed ? (
                <div className="flex-1 overflow-y-auto p-4 bg-neutral-100 dark:bg-neutral-700 rounded-t-lg rounded-b-lg shadow-inner relative">
                    {chatMessages.length > 0 ? (
                        chatMessages.map((msg, index) => {
                            const isSameSenderAsPrevious =
                                index > 0 && chatMessages[index - 1]?.username === msg.username;

                            return (
                                <React.Fragment key={msg.id}>
                                    {isNewDay(msg.timestamp, chatMessages[index - 1]?.timestamp) && (
                                        <div
                                            className="text-center text-neutral-500 dark:text-neutral-400 text-xs my-2">
                                            {new Date(msg.timestamp).toLocaleDateString()}
                                        </div>
                                    )}

                                    <motion.div
                                        initial={{opacity: 0, y: 20}}
                                        animate={{opacity: 1, y: 0}}
                                        exit={{opacity: 0, y: -20}}
                                        className={`mb-2 flex items-start ${
                                            msg.username === username ? "justify-end" : "justify-start"
                                        }`}
                                        onContextMenu={(e) => handleContextMenu(e, msg.id)}
                                        onTouchStart={(e) => handleTouchStart(e, msg.id)}
                                        onTouchEnd={handleTouchEnd}
                                        onTouchCancel={handleTouchEnd}
                                        id={`message-${msg.id}`}
                                    >
                                        {!isSameSenderAsPrevious && msg.username !== username && (
                                            <motion.img
                                                initial={{scale: 0}}
                                                animate={{scale: 1}}
                                                exit={{scale: 0}}
                                                src={
                                                    getAvatarUrl(msg) ||
                                                    `https://ui-avatars.com/api/?name=${msg.username}&background=random&rounded=true`
                                                }
                                                alt={`${msg.username} avatar`}
                                                className="w-8 h-8 mr-2 rounded-full border-2 border-neutral-300 dark:border-neutral-600 shadow-lg"
                                                title={msg.username}
                                            />
                                        )}

                                        <div
                                            className={`flex flex-col ${
                                                isSameSenderAsPrevious && msg.username !== username
                                                    ? "ml-10"
                                                    : ""
                                            } max-w-[75%] relative`}
                                        >
                                            {!isSameSenderAsPrevious && msg.username !== username && (
                                                <Link
                                                    to={`/profile/${msg.username}`}
                                                    className="text-xs font-semibold"
                                                >
                                                    {msg.username}
                                                </Link>
                                            )}
                                            <div className="flex items-start w-full">
                                                {msg.username === username && (
                                                    <button
                                                        onClick={() => showEmojiPicker(msg.id)}
                                                        className="flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-neutral-800 shadow-sm border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors opacity-70 hover:opacity-100 mr-2 self-end mb-1 flex-shrink-0"
                                                    >
                                                        <Smile
                                                            className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-100"/>
                                                    </button>
                                                )}

                                                <div
                                                    className={`relative p-1.5 rounded-xl shadow-md text-sm flex-grow ${
                                                        msg.username === username
                                                            ? "bg-gradient-to-br from-purple-500 to-indigo-500 text-white rounded-tr-none"
                                                            : "bg-white text-neutral-800 rounded-tl-none dark:bg-neutral-600 dark:text-neutral-200"
                                                    }`}
                                                >
                                                    {msg.parentMessage && (
                                                        <blockquote
                                                            className="mb-2 pl-3 border-l-4 border-purple-400 dark:text-white text-xs">
                                                            Ответ на: {msg.parentMessage.encryptedContent}
                                                        </blockquote>
                                                    )}
                                                    <div className="flex justify-between items-center">
                                                        <Linkify>
                                                            <p className="break-words whitespace-pre-wrap">
                                                                {msg.encryptedContent.split(" ").map((word, index) =>
                                                                    word.startsWith("http") || word.startsWith("www.") ? (
                                                                        <a
                                                                            key={index}
                                                                            href={word}
                                                                            className={`${
                                                                                msg.username === username
                                                                                    ? "text-white/90 hover:text-white underline underline-offset-2 decoration-white/40"
                                                                                    : "text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
                                                                            } transition-colors duration-200 underline underline-offset-2 decoration-current/30`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                        >
                                                                            {word}
                                                                        </a>
                                                                    ) : (
                                                                        word + " "
                                                                    )
                                                                )}
                                                            </p>
                                                        </Linkify>

                                                        <span
                                                            className={`flex text-xs justify-end mt-auto ml-4 ${
                                                                msg.username === username
                                                                    ? "text-neutral-200" // Color for sender
                                                                    : "text-neutral-400" // Color for receiver
                                                            }`}
                                                        >
                                                            {formatDate(msg.timestamp)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {msg.username !== username && (
                                                    <button
                                                        onClick={() => showEmojiPicker(msg.id)}
                                                        className="flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-neutral-800 shadow-sm border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors opacity-70 hover:opacity-100 ml-2 self-end mb-1 flex-shrink-0"
                                                    >
                                                        <Smile
                                                            className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-100"/>
                                                    </button>
                                                )}
                                            </div>

                                            {msg.reactions?.length > 0 && (
                                                <div className="flex flex-wrap gap-[3px] mt-1.5 ml-1 w-full">
                                                    {getGroupedReactions(msg.reactions).map((group, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() => addReaction(msg.id, group.emoji)}
                                                            className={`relative flex items-center rounded-full px-2 py-0.5 transition-all
                                                            ${hasReacted(msg.reactions, group.emoji)
                                                                ? "bg-violet-100 dark:bg-violet-900/30 border border-violet-200/80 dark:border-violet-800"
                                                                : "bg-neutral-100/80 dark:bg-neutral-800 border border-transparent hover:border-neutral-300/50"
                                                            } group active:translate-y-[1px] dark:hover:border-neutral-600`}
                                                            aria-label={`Reaction: ${group.emoji}`}
                                                            data-tooltip-id="reaction-tooltip"
                                                            data-tooltip-html={group.users.map(user =>
                                                                `<span class="text-sm">${escapeHtml(user)}</span>`
                                                            ).join('<br/>')}
                                                        >
                                                            <span
                                                                className="text-[15px] leading-4 transition-transform group-active:scale-90">
                                                                {group.emoji}
                                                            </span>

                                                            <span className={`ml-1 text-[13px] ${
                                                                hasReacted(msg.reactions, group.emoji)
                                                                    ? "text-violet-600 dark:text-violet-400 font-medium"
                                                                    : "text-neutral-600 dark:text-neutral-300"
                                                            }`}>
                                                                {group.count}
                                                            </span>

                                                            <div
                                                                className="absolute inset-0 rounded-full bg-current opacity-0 transition-opacity group-hover:opacity-10 dark:group-hover:opacity-15 pointer-events-none"/>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            <Tooltip
                                                id="reaction-tooltip"
                                                className="!bg-neutral-100 dark:!bg-neutral-800 !text-neutral-800 dark:!text-neutral-100 !py-2.5 !px-3 !rounded-lg !border !border-neutral-200 dark:!border-neutral-700 !text-sm"
                                                delayShow={500}
                                                place="top"
                                                offset={5}
                                                opacity={1}
                                                noArrow
                                            />
                                        </div>
                                    </motion.div>
                                </React.Fragment>
                            );
                        })
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <img src="/logo.svg" alt="Logo" className="w-24 h-24 mx-auto mb-4"/>
                                <p className="text-center text-gray-500 dark:text-gray-400">
                                    Пока нет сообщений
                                </p>
                            </div>
                        </div>
                    )}
                    {showScrollButton && (
                        <button
                            onClick={scrollToBottom}
                            className="absolute bottom-20 right-4 text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-300 transition-colors"
                        >
                            <ArrowDown className="w-6 h-6" />
                        </button>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            ) : (
                <div className="flex flex-col h-full items-center justify-center">
                    {isCollapsed && newMessagesCount > 0 && (
                        <div className="absolute top-1/2 left-2/3 transform -translate-x-1/2 -translate-y-1/2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                            {newMessagesCount}
                        </div>
                    )}
                    <FaComments
                        className="text-gray-400 w-12 h-12 cursor-pointer"
                        onClick={toggleCollapse}
                    />
                </div>
            )}

            {/* Context Menu */}
            <AnimatePresence>
                {contextMenu.visible && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="fixed bg-neutral-200 dark:bg-neutral-800 rounded-lg shadow-lg p-2 text-white w-52 z-50"
                        style={{
                            top: Math.min(contextMenu.y, window.innerHeight - 200),
                            left: Math.min(contextMenu.x, window.innerWidth - 208)
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex flex-col gap-1">
                            <button
                                className="flex w-full text-left px-3 py-2 text-gray-800 dark:text-neutral-200 hover:bg-neutral-300/50 hover:rounded-lg dark:hover:bg-neutral-700 transition-colors"
                                onClick={() => handleReply(contextMenu.messageId)}
                            >
                                <Reply className="mr-2 w-5 h-5" /> Ответить
                            </button>
                            <button
                                className="flex w-full text-left px-3 py-2 text-gray-800 dark:text-neutral-200 hover:bg-neutral-300/50 hover:rounded-lg dark:hover:bg-neutral-700 transition-colors"
                                onClick={() => showEmojiPicker(contextMenu.messageId)}
                            >
                                <Smile className="mr-2 w-5 h-5" /> Реакция
                            </button>
                            {chatMessages.find((msg) => msg.id === contextMenu.messageId)?.username === username && (
                                <button
                                    className="flex w-full text-left px-3 py-2 text-red-500 hover:bg-red-600/10 hover:rounded-lg transition-colors"
                                    onClick={() => confirmDelete(contextMenu.messageId)}
                                >
                                    <Trash className="mr-2 w-5 h-5" /> Удалить
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Emoji Picker */}
            <AnimatePresence>
                {emojiPicker.visible && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="absolute bg-white dark:bg-neutral-800 rounded-lg shadow-lg p-2 z-50 emoji-picker"
                        style={{ top: emojiPicker.y, left: emojiPicker.x, width: "250px" }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex flex-wrap gap-2 justify-around">
                            {EMOJI_OPTIONS.map((emoji) => (
                                <button
                                    key={emoji}
                                    onClick={() => addReaction(emojiPicker.messageId, emoji)}
                                    className={`text-xl p-2 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full w-10 h-10 flex items-center justify-center transition-transform hover:scale-110 ${
                                        hasReacted(
                                            chatMessages.find(m => m.id === emojiPicker.messageId)?.reactions,
                                            emoji
                                        )
                                            ? "bg-neutral-200 dark:bg-neutral-600"
                                            : ""
                                    }`}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {deleteModal.visible && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50"
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white p-6 rounded-2xl shadow-lg max-w-[350px] w-full"
                        >
                            <h3 className="text-2xl font-semibold mb-4">Удалить сообщение?</h3>
                            <p className="text-sm mb-6">
                                Вы уверены, что хотите удалить это сообщение? Это действие необратимо.
                            </p>
                            <div className="flex justify-end items-center space-x-4">
                                <button
                                    className="bg-gray-300 hover:bg-neutral-400 text-neutral-800  py-2 px-6 rounded-md text-sm transition-all duration-200 ease-in-out"
                                    onClick={() => setDeleteModal({ visible: false, messageId: null })}
                                >
                                    Отмена
                                </button>
                                <button
                                    className="bg-red-600 hover:bg-red-700 text-white py-2 px-6 rounded-md text-sm transition-all duration-200 ease-in-out"
                                    onClick={handleDelete}
                                >
                                    Удалить
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {replyTo && (
                <motion.div
                    initial={{opacity: 0, y: -10}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -10}}
                    className="flex w-full max-w-lg items-center bg-white dark:bg-neutral-700 border-l-4 border-purple-500 px-4 py-3 rounded-md shadow-lg"
                >
                    <div className="flex-1 overflow-hidden">
                    <span className="block text-sm font-semibold text-neutral-800 dark:text-neutral-100 truncate">
                        Ответ на:
                    </span>
                        <span className="block text-sm text-neutral-600 dark:text-neutral-300 truncate">
                        {replyTo.encryptedContent}
                    </span>
                    </div>
                    <button
                        onClick={() => setReplyTo(null)}
                        className="ml-3 flex items-center justify-center w-8 h-8 bg-gray-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 rounded-full hover:bg-neutral-300 dark:hover:bg-neutral-600 hover:text-neutral-800 dark:hover:text-neutral-100 transition duration-200"
                        aria-label="Удалить ответ"
                    >
                        <X className="w-4 h-4"/>
                    </button>
                </motion.div>
            )}

            {!isCollapsed && (
                <div className="bg-neutral-200 dark:bg-neutral-900 p-2 shadow-inner flex items-end space-x-2">
                <textarea
                    ref={textareaRef}
                    className="flex-grow bg-neutral-100 dark:bg-neutral-700 text-neutral-800 dark:text-white p-2 rounded-xl shadow focus:outline-none resize-none overflow-y-auto"
                    placeholder="Введите сообщение"
                    value={chatMessage}
                    onChange={handleMessageChange}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    style={{maxHeight: "150px"}}
                ></textarea>
                    <button
                        className="relative bg-gradient-to-r from-blue-500 to-indigo-500 text-white w-10 h-10 rounded-full shadow-lg transition-transform duration-300 hover:scale-110 focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-indigo-600 active:scale-95"
                        onClick={sendMessage}
                    >
                        <ArrowUp className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"/>
                    </button>
                </div>
            )}
        </div>
    );
};

export default Chat;