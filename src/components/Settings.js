import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import { motion } from 'framer-motion';
import ThemeSwitcher from "./ThemeSwitcher";

const Settings = ({ setIsConfirmingDelete }) => {
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const token = localStorage.getItem("token");
    const [userId, setUserId] = useState(null);

    const showToast = (message, type) => {
        toast.custom(
            <motion.div
                className={`p-4 rounded-md ${type === "success" ? "bg-green-500" : type === "error" ? "bg-red-500" : "bg-gray-700"} text-white`}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
            >
                {message}
            </motion.div>,
            {
                duration: 4000,
                position: "top-right",
                style: { zIndex: 9999 }
            }
        );
    };

    const validatePassword = (password) => {
        const regex = /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/;
        return regex.test(password);
    };

    useEffect(() => {
        if (token) {
            axios
                .get(`${process.env.REACT_APP_API_URL}/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                })
                .then((response) => {
                    setUserId(response.data.id);
                })
                .catch(() => {
                    showToast("Ошибка при получении данных пользователя", "error");
                });
        }
    }, [token]);

    const handleChangePassword = () => {
        if (!newPassword || !confirmPassword || !currentPassword) {
            showToast("Все поля должны быть заполнены", "error");
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast("Пароли не совпадают", "error");
            return;
        }

        if (!validatePassword(newPassword)) {
            showToast("Пароль должен содержать минимум 8 символов, одну заглавную букву и одну цифру", "error");
            return;
        }

        if (!userId) {
            showToast("Пользователь не найден", "error");
            return;
        }

        setIsLoading(true);

        axios
            .put(
                `${process.env.REACT_APP_API_URL}/users/${userId}/change-password`,
                { currentPassword, newPassword },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            )
            .then(() => {
                showToast("Пароль успешно изменен!", "success");
                setNewPassword('');
                setConfirmPassword('');
                setCurrentPassword('');
                setIsChangingPassword(false);
            })
            .catch((error) => {
                const errorMessage =
                    typeof error.response?.data === "string"
                        ? error.response.data
                        : error.response?.data?.message || "Не удалось изменить пароль";

                showToast(errorMessage, "error");
            })
            .finally(() => {
                setIsLoading(false);
            });
    };

    return (
        <div className="overflow-y-auto">
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: 'var(--toastBackground, #fff)',
                        color: 'var(--toastColor, #333)',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        borderRadius: '1rem'
                    },
                    success: {
                        style: {
                            background: 'rgba(34, 197, 94, 0.9)',
                            color: '#fff'
                        }
                    },
                    error: {
                        style: {
                            background: 'rgba(239, 68, 68, 0.9)',
                            color: '#fff'
                        }
                    }
                }}
            />

            <h2 className="text-xl font-bold mb-6 text-neutral-800 dark:text-white">Настройки</h2>

            {/* Секция смены темы */}
            <div className="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-6">
                <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                    <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                        <i className="fas fa-palette"></i>
                    </div>
                    Сменить тему
                </h3>
                <ThemeSwitcher/>
            </div>

            {/* Секция смены пароля */}
            {!isChangingPassword ? (
                <div className="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-6">
                    <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <i className="fas fa-lock"></i>
                        </div>
                        Сменить пароль
                    </h3>
                    <button
                        onClick={() => setIsChangingPassword(true)}
                        className="py-3 px-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
                    >
                        Изменить пароль
                    </button>
                </div>
            ) : (
                <motion.div
                    initial={{opacity: 0, y: -20}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -20}}
                    transition={{duration: 0.3}}
                    className="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-6"
                >
                    <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <i className="fas fa-key"></i>
                        </div>
                        Изменение пароля
                    </h3>
                    <div className="space-y-4">
                        <input
                            type="password"
                            placeholder="Текущий пароль"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="block w-full px-5 py-3 bg-neutral-50 dark:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        <input
                            type="password"
                            placeholder="Новый пароль"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="block w-full px-5 py-3 bg-neutral-50 dark:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        <input
                            type="password"
                            placeholder="Подтвердите новый пароль"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="block w-full px-5 py-3 bg-neutral-50 dark:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>
                    <div className="flex items-center mt-6 gap-4">
                        <button
                            onClick={handleChangePassword}
                            className={`py-3 px-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium ${
                                isLoading && 'opacity-50 cursor-not-allowed'
                            }`}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Загрузка...' : 'Сохранить'}
                        </button>
                        <button
                            onClick={() => setIsChangingPassword(false)}
                            className="py-3 px-6 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors font-medium"
                        >
                            Отмена
                        </button>
                    </div>
                </motion.div>
            )}

            {/* Удаление аккаунта (Danger Zone) */}
            <div className="mb-2">
                <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                    <div className="w-8 h-8 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center text-red-500 dark:text-red-400">
                        <i className="fas fa-exclamation-triangle"></i>
                    </div>
                    Удаление аккаунта
                </h3>
                <div className="bg-neutral-50 dark:bg-neutral-700/30 rounded-xl border border-neutral-200 dark:border-neutral-700 p-6">
                    <div className="flex items-center mb-4">
                        <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-500 dark:text-red-400">
                            <i className="fas fa-exclamation-circle text-xl animate-pulse"></i>
                        </div>
                        <h3 className="ml-4 text-xl font-bold text-neutral-800 dark:text-white">
                            Внимание!
                        </h3>
                    </div>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed mb-6">
                        Удаление аккаунта приведёт к безвозвратной потере всех ваших данных. Убедитесь, что вы действительно
                        хотите это сделать.
                    </p>
                    <button
                        onClick={() => {
                            setIsConfirmingDelete(true);
                        }}
                        className="w-full max-w-xs py-3 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Удаление...' : 'Удалить аккаунт'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;