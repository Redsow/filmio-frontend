import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const SecuritySettings = () => {
    const [emailVerificationCode, setEmailVerificationCode] = useState('');
    const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Get auth context
    const {
        currentUser,
        sendEmailVerification,
        verifyEmailCode,
        emailVerificationPending,
        enable2FA,
        disable2FA,
        refreshUser
    } = useAuth();

    // Initialize 2FA state from currentUser
    const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);
    const [isChanging2FAStatus, setIsChanging2FAStatus] = useState(false);

    // Sync the local state with currentUser whenever it changes
    useEffect(() => {
        if (currentUser) {
            console.log("Current user 2FA status:", currentUser.twoFactorEnabled);
            setIsTwoFactorEnabled(currentUser.twoFactorEnabled);
        }
    }, [currentUser]);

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

    // Функция для отправки email для верификации
    const handleSendVerificationEmail = async () => {
        setIsLoading(true);
        try {
            await sendEmailVerification(currentUser.email);
            showToast("Письмо с кодом подтверждения отправлено на ваш email", "success");
            setIsVerifyingEmail(true);
        } catch (error) {
            showToast("Не удалось отправить письмо с кодом", "error");
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyEmail = async () => {
        setIsLoading(true);
        try {
            const success = await verifyEmailCode(emailVerificationCode);
            if (success) {
                showToast("Email успешно подтвержден!", "success");
                setIsVerifyingEmail(false);
                setEmailVerificationCode('');

                // Force a refresh of user data with the new token
                await refreshUser();
            } else {
                showToast("Неверный код подтверждения. Пожалуйста, попробуйте снова.", "error");
            }
        } catch (error) {
            console.error("Ошибка подтверждения email:", error);
            showToast("Ошибка подтверждения. Попробуйте еще раз.", "error");
        } finally {
            setIsLoading(false);
        }
    };

    // Функция для включения/выключения 2FA
    const handleToggle2FA = async () => {
        setIsChanging2FAStatus(true);
        try {
            if (isTwoFactorEnabled) {
                await disable2FA();
                showToast("Двухфакторная аутентификация отключена", "success");
            } else {
                await enable2FA();
                showToast("Двухфакторная аутентификация включена", "success");
            }
            // Refresh user data to get updated 2FA status
            await refreshUser();
        } catch (error) {
            console.error("2FA toggle error:", error);
            showToast(
                `Не удалось ${isTwoFactorEnabled ? 'отключить' : 'включить'} двухфакторную аутентификацию`,
                "error"
            );
        } finally {
            setIsChanging2FAStatus(false);
        }
    };

    return (
        <div className="overflow-y-auto">
            <h2 className="text-xl font-bold mb-6 text-neutral-800 dark:text-white">Безопасность</h2>

            {/* Секция подтверждения email */}
            <div className="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-6">
                <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                    <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                        <i className="fas fa-envelope"></i>
                    </div>
                    Подтверждение Email
                </h3>

                {currentUser && currentUser.emailVerified ? (
                    <div className="flex items-center mb-2">
                        <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-500 dark:text-green-400 mr-2">
                            <i className="fas fa-check text-xs"></i>
                        </div>
                        <span className="text-green-500 dark:text-green-400 text-sm">Email подтвержден</span>
                    </div>
                ) : isVerifyingEmail ? (
                    <motion.div
                        initial={{opacity: 0, y: -20}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: -20}}
                        transition={{duration: 0.3}}
                        className="space-y-4"
                    >
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            Введите код подтверждения, отправленный на ваш email
                        </p>
                        <input
                            type="text"
                            placeholder="Код подтверждения"
                            value={emailVerificationCode}
                            onChange={(e) => setEmailVerificationCode(e.target.value)}
                            className="block w-full px-5 py-3 bg-neutral-50 dark:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleVerifyEmail}
                                className={`py-3 px-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium ${
                                    isLoading && 'opacity-50 cursor-not-allowed'
                                }`}
                                disabled={isLoading}
                            >
                                {isLoading ? 'Проверка...' : 'Подтвердить'}
                            </button>
                            <button
                                onClick={() => setIsVerifyingEmail(false)}
                                className="py-3 px-6 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors font-medium"
                            >
                                Отмена
                            </button>
                        </div>
                    </motion.div>
                ) : (
                    <div>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
                            Ваш email не подтвержден. Подтвердите ваш email для дополнительной безопасности.
                        </p>
                        <button
                            onClick={handleSendVerificationEmail}
                            className={`py-3 px-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium ${
                                isLoading && 'opacity-50 cursor-not-allowed'
                            }`}
                            disabled={isLoading || emailVerificationPending}
                        >
                            {isLoading ? 'Отправка...' : emailVerificationPending ? 'Код отправлен' : 'Подтвердить Email'}
                        </button>
                    </div>
                )}
            </div>

            {/* Секция 2FA */}
            <div className="mb-6 border-b border-neutral-200 dark:border-neutral-700 pb-6">
                <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-white flex items-center gap-2">
                    <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                        <i className="fas fa-shield-alt"></i>
                    </div>
                    Двухфакторная аутентификация (2FA)
                </h3>
                <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between bg-neutral-50 dark:bg-neutral-700/30 p-4 rounded-xl">
                        <div>
                            <p className="font-medium text-neutral-800 dark:text-white">
                                {isTwoFactorEnabled ? 'Включена' : 'Отключена'}
                            </p>
                            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                                {isTwoFactorEnabled
                                    ? 'При входе в систему вам будет необходимо вводить код, полученный на ваш email'
                                    : 'Включите двухфакторную аутентификацию для повышения безопасности'}
                            </p>
                        </div>
                        <div className="relative inline-block w-12 h-6 ml-2">
                            <input
                                type="checkbox"
                                id="toggle-2fa"
                                className="sr-only"
                                checked={isTwoFactorEnabled}
                                onChange={handleToggle2FA}
                                disabled={isChanging2FAStatus || !currentUser?.emailVerified}
                            />
                            <label
                                htmlFor="toggle-2fa"
                                className={`absolute cursor-pointer rounded-full w-full h-full transition-colors ${
                                    isTwoFactorEnabled ? 'bg-indigo-500' : 'bg-neutral-300 dark:bg-neutral-600'
                                } ${(isChanging2FAStatus || !currentUser?.emailVerified) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <span
                                    className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                                        isTwoFactorEnabled ? 'transform translate-x-6' : ''
                                    }`}
                                ></span>
                            </label>
                        </div>
                    </div>
                    {isChanging2FAStatus && (
                        <div className="flex items-center justify-center p-2">
                            <div className="w-5 h-5 border-t-2 border-indigo-500 rounded-full animate-spin"></div>
                            <span className="ml-2 text-sm text-neutral-500 dark:text-neutral-400">
                                {isTwoFactorEnabled ? 'Отключение' : 'Включение'} 2FA...
                            </span>
                        </div>
                    )}
                    {!currentUser?.emailVerified && (
                        <div className="text-amber-500 dark:text-amber-400 text-sm p-2">
                            <i className="fas fa-exclamation-triangle mr-2"></i>
                            Для включения 2FA необходимо сначала подтвердить email
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SecuritySettings;