import React, { useState, useEffect } from "react";
import {useSearchParams, useNavigate, useLocation, useParams} from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

const ResetPassword = () => {
    const navigate = useNavigate();
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);
    const [isValidToken, setIsValidToken] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const { resetPassword, validateResetToken } = useAuth();
    const { token: pathToken } = useParams();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const queryToken = queryParams.get('token');

    // Используйте токен из пути или из query-параметра
    const token = pathToken || queryToken;

    useEffect(() => {
        const checkToken = async () => {
            if (!token) {
                setMessage("Отсутствует токен сброса пароля");
                setIsLoading(false);
                return;
            }

            const isValid = await validateResetToken(token);
            setIsValidToken(isValid);

            if (!isValid) {
                setMessage("Недействительный или истекший токен сброса пароля");
            }

            setIsLoading(false);
        };

        checkToken();
    }, [token, validateResetToken]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            setMessage("Пароли не совпадают");
            setIsSuccess(false);
            return;
        }

        if (newPassword.length < 6) {
            setMessage("Пароль должен содержать минимум 6 символов");
            setIsSuccess(false);
            return;
        }

        setIsSubmitting(true);
        setMessage("");

        const result = await resetPassword(token, newPassword);

        setMessage(result.message);
        setIsSuccess(result.success);
        setIsSubmitting(false);

        if (result.success) {
            setTimeout(() => navigate('/login'), 3000);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!isValidToken) {
        return (
            <motion.div
                className="flex items-center justify-center min-h-[80vh]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
            >
                <motion.div
                    className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-neutral-800 rounded-lg shadow-lg text-center"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 120 }}
                >
                    <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">
                        Ошибка
                    </h2>
                    <p className="text-neutral-700 dark:text-neutral-300">
                        {message}
                    </p>
                    <motion.button
                        onClick={() => navigate('/forgot-password')}
                        className="w-full py-3 text-white bg-blue-600 hover:bg-blue-700 rounded-full focus:outline-none focus:ring focus:ring-blue-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        Запросить новую ссылку
                    </motion.button>
                </motion.div>
            </motion.div>
        );
    }

    return (
        <motion.div
            className="flex items-center justify-center min-h-[80vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            <motion.div
                className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-neutral-800 rounded-lg shadow-lg"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 120 }}
            >
                <motion.h2
                    className="text-3xl font-bold text-center text-neutral-900 dark:text-white"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    Новый пароль
                </motion.h2>

                {message && (
                    <motion.div
                        className={`p-4 rounded-lg ${
                            isSuccess
                                ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                                : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                        }`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        {message}
                        {isSuccess && (
                            <p className="mt-2 text-sm">
                                Вы будете автоматически перенаправлены на страницу входа через 3 секунды...
                            </p>
                        )}
                    </motion.div>
                )}

                {!isSuccess && (
                    <motion.form
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                    >
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                Новый пароль
                            </label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-blue-500 dark:focus:ring-blue-400 transition-all duration-300 ease-in-out"
                                placeholder="Введите новый пароль"
                                required
                                minLength={6}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                Подтвердите пароль
                            </label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-blue-500 dark:focus:ring-blue-400 transition-all duration-300 ease-in-out"
                                placeholder="Подтвердите новый пароль"
                                required
                                minLength={6}
                            />
                        </div>

                        <motion.button
                            type="submit"
                            disabled={isSubmitting}
                            className={`w-full py-3 mt-4 text-white ${
                                isSubmitting ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                            } rounded-full focus:outline-none focus:ring focus:ring-blue-300 dark:focus:ring-blue-500`}
                            whileHover={isSubmitting ? {} : { scale: 1.05 }}
                            whileTap={isSubmitting ? {} : { scale: 0.95 }}
                        >
                            {isSubmitting ? (
                                <div className="flex items-center justify-center">
                                    <div className="w-5 h-5 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
                                    Сохранение...
                                </div>
                            ) : (
                                'Сохранить пароль'
                            )}
                        </motion.button>
                    </motion.form>
                )}
            </motion.div>
        </motion.div>
    );
};

export default ResetPassword;