import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FaDoorOpen } from "react-icons/fa";

const RemovedFromRoomModal = ({ isOpen, message }) => {
    const navigate = useNavigate();
    const [countdown, setCountdown] = useState(5);

    // Обратный отсчет
    useEffect(() => {
        let countdownTimer;
        if (isOpen && countdown > 0) {
            countdownTimer = setTimeout(() => {
                setCountdown(prev => prev - 1);
            }, 1000);
        } else if (countdown === 0) {
            navigate("/");
        }
        return () => {
            if (countdownTimer) clearTimeout(countdownTimer);
        };
    }, [isOpen, countdown, navigate]);

    // Сброс счетчика при открытии модалки
    useEffect(() => {
        if (isOpen) {
            setCountdown(5);
        }
    }, [isOpen]);

    // Анимации для модального окна
    const modalVariants = {
        hidden: {
            opacity: 0,
            scale: 0.9,
            y: 30,
        },
        visible: {
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
                duration: 0.4,
                ease: [0.4, 0, 0.2, 1],
            },
        },
        exit: {
            opacity: 0,
            scale: 0.95,
            y: -10,
            transition: {
                duration: 0.2,
                ease: [0.4, 0, 1, 1],
            },
        },
    };

    // Анимации для фона
    const backdropVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { duration: 0.3 }
        },
        exit: {
            opacity: 0,
            transition: { duration: 0.2 }
        },
    };

    // Анимации для иконки
    const iconVariants = {
        hidden: {
            scale: 0,
            rotate: -180,
            opacity: 0
        },
        visible: {
            scale: 1,
            rotate: 0,
            opacity: 1,
            transition: {
                delay: 0.2,
                duration: 0.6,
                type: "spring",
                stiffness: 200,
                damping: 15
            }
        },
    };

    // Анимации для счетчика
    const countdownVariants = {
        initial: { scale: 1 },
        animate: {
            scale: [1, 1.05, 1],
            transition: {
                duration: 0.5,
                ease: "easeInOut",
            },
        },
    };

    // Анимации для появления элементов
    const fadeInVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: (delay = 0) => ({
            opacity: 1,
            y: 0,
            transition: {
                delay: 0.3 + delay,
                duration: 0.4,
                ease: "easeOut"
            }
        })
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Затемненный фон с blur эффектом */}
            <motion.div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                variants={backdropVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
            />

            {/* Модальное окно */}
            <motion.div
                className="relative z-10 w-full max-w-md bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden"
                variants={modalVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
            >
                {/* Декоративная полоска сверху */}
                <div className="h-1 bg-gradient-to-r from-red-500 to-orange-500"></div>

                <div className="p-8">
                    <div className="flex flex-col items-center text-center">
                        {/* Иконка */}
                        <motion.div
                            className="flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-red-100 dark:bg-red-500/10"
                            variants={iconVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            <FaDoorOpen className="w-8 h-8 text-red-500 dark:text-red-400" />
                        </motion.div>

                        {/* Заголовок */}
                        <motion.h3
                            className="mb-3 text-2xl font-bold text-neutral-900 dark:text-white"
                            variants={fadeInVariants}
                            initial="hidden"
                            animate="visible"
                            custom={0}
                        >
                            Вы были удалены
                        </motion.h3>

                        {/* Сообщение */}
                        <motion.p
                            className="mb-6 text-neutral-600 dark:text-neutral-300 leading-relaxed"
                            variants={fadeInVariants}
                            initial="hidden"
                            animate="visible"
                            custom={0.1}
                        >
                            {message || "Владелец комнаты исключил вас из списка участников."}
                        </motion.p>

                        {/* Разделитель */}
                        <motion.div
                            className="w-full h-px bg-neutral-200 dark:bg-neutral-700 mb-6"
                            variants={fadeInVariants}
                            initial="hidden"
                            animate="visible"
                            custom={0.2}
                        />

                        {/* Обратный отсчет */}
                        <motion.div
                            className="flex items-center gap-2 mb-6 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg"
                            variants={fadeInVariants}
                            initial="hidden"
                            animate="visible"
                            custom={0.3}
                        >
                            <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                            <motion.span
                                className="text-sm font-medium text-neutral-700 dark:text-neutral-300"
                                variants={countdownVariants}
                                initial="initial"
                                animate="animate"
                                key={countdown}
                            >
                                Перенаправление через {countdown} сек.
                            </motion.span>
                        </motion.div>

                        {/* Кнопки */}
                        <motion.div
                            className="flex gap-3 w-full"
                            variants={fadeInVariants}
                            initial="hidden"
                            animate="visible"
                            custom={0.4}
                        >
                            <button
                                onClick={() => navigate("/")}
                                className="flex-1 px-6 py-3 text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 rounded-xl font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-900"
                            >
                                На главную
                            </button>
                            <button
                                onClick={() => window.location.reload()}
                                className="px-4 py-3 text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 rounded-xl font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-900"
                                title="Перезагрузить страницу"
                            >
                                ↻
                            </button>
                        </motion.div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default RemovedFromRoomModal;