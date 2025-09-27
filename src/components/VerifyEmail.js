import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const username = searchParams.get("username") || "";
    const [verificationCode, setVerificationCode] = useState("");
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState(""); // success or error
    const navigate = useNavigate();

    const { verifyEmail, loading, isAuthenticated } = useAuth();

    useEffect(() => {
        if (!username) {
            setMessage("Имя пользователя не указано");
            setMessageType("error");
        }
    }, [username]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!verificationCode) {
            setMessage("Введите код подтверждения");
            setMessageType("error");
            return;
        }

        const result = await verifyEmail(username, verificationCode);

        if (result.success) {
            setMessage("Email успешно подтвержден! Перенаправление...");
            setMessageType("success");

            // Перенаправление на страницу профиля через 2 секунды
            setTimeout(() => {
                if (isAuthenticated) {
                    navigate("/profile");
                } else {
                    navigate("/login");
                }
            }, 2000);
        } else {
            setMessage(result.message);
            setMessageType("error");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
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
                    Подтверждение Email
                </motion.h2>

                <motion.p
                    className="text-center text-neutral-600 dark:text-neutral-400"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    Введите код, отправленный на вашу почту
                </motion.p>

                {message && (
                    <motion.div
                        className={`text-center p-3 rounded ${
                            messageType === "success"
                                ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                        }`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        {message}
                    </motion.div>
                )}

                <motion.form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    {!username ? (
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                Имя пользователя
                            </label>
                            <input
                                type="text"
                                disabled
                                className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-200 dark:bg-neutral-600 text-neutral-900 dark:text-white rounded-full focus:outline-none transition-all duration-300 ease-in-out"
                                placeholder="Имя пользователя не указано"
                            />
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                Имя пользователя
                            </label>
                            <input
                                type="text"
                                value={username}
                                disabled
                                className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-200 dark:bg-neutral-600 text-neutral-900 dark:text-white rounded-full focus:outline-none transition-all duration-300 ease-in-out"
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                            Код подтверждения
                        </label>
                        <input
                            type="text"
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)}
                            className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-fuchsia-500 dark:focus:ring-fuchsia-400 transition-all duration-300 ease-in-out"
                            placeholder="Введите 6-значный код"
                            maxLength="6"
                            required
                        />
                    </div>

                    <motion.button
                        type="submit"
                        className="w-full py-3 mt-4 text-white bg-blue-600 rounded-full hover:bg-blue-700 focus:outline-none focus:ring focus:ring-blue-300 dark:focus:ring-blue-500"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={!username}
                    >
                        Подтвердить
                    </motion.button>
                </motion.form>

                <motion.div
                    className="text-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                >
                    <button
                        type="button"
                        onClick={() => navigate("/login")}
                        className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 transition-all duration-300"
                    >
                        Вернуться к входу
                    </button>
                </motion.div>
            </motion.div>
        </motion.div>
    );
};

export default VerifyEmail;