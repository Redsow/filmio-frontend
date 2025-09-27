import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import TwoFactorForm from '../TwoFactorForm';

const Login = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    const {
        login,
        logout,
        isAuthenticated,
        loading,
        error,
        requiresTwoFactor,
        usernameFor2FA,
        clearError
    } = useAuth();

    useEffect(() => {
        if (isAuthenticated && !loading) {
            navigate("/");
        }
    }, [isAuthenticated, loading, navigate]);

    useEffect(() => {
        if (error) {
            setErrorMessage(error);
        }
    }, [error]);

    useEffect(() => {
        clearError();
        setErrorMessage("");
    }, [requiresTwoFactor]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        clearError();
        setErrorMessage("");

        try {
            const result = await login(username, password);

            if (result?.requiresTwoFactor) {
                return;
            }

            if (result && !result.success) {
                setErrorMessage(result.message || "Ошибка при входе");
            }
        } catch (err) {
            setErrorMessage("Произошла непредвиденная ошибка при входе");
            console.error("Login error:", err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleLogout = () => {
        logout();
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
                {requiresTwoFactor ? (
                    <TwoFactorForm username={usernameFor2FA} />
                ) : (
                    isAuthenticated ? (
                        <motion.div
                            className="text-center"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-white">
                                Вы уже вошли в систему
                            </h2>
                            <motion.button
                                onClick={handleLogout}
                                className="mt-4 py-2 px-4 text-white bg-red-600 rounded-full hover:bg-red-700 focus:outline-none focus:ring focus:ring-red-300 dark:focus:ring-red-500"
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                Выйти
                            </motion.button>
                        </motion.div>
                    ) : (
                        <>
                            <motion.h2
                                className="text-3xl font-bold text-center text-neutral-900 dark:text-white"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                            >
                                Вход в аккаунт
                            </motion.h2>
                            {errorMessage && (
                                <motion.p
                                    className="text-red-600 dark:text-red-400 text-center"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.3 }}
                                >
                                    {errorMessage}
                                </motion.p>
                            )}
                            <motion.form
                                onSubmit={handleLogin}
                                className="space-y-6"
                                initial={{opacity: 0}}
                                animate={{opacity: 1}}
                                transition={{delay: 0.4}}
                            >
                                <div>
                                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                        Имя пользователя
                                    </label>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-fuchsia-500 dark:focus:ring-fuchsia-400 transition-all duration-300 ease-in-out"
                                        placeholder="Введите имя пользователя"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                                        Пароль
                                    </label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-fuchsia-500 dark:focus:ring-fuchsia-400 transition-all duration-300 ease-in-out"
                                        placeholder="Введите пароль"
                                        required
                                    />
                                </div>
                                <motion.button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`w-full py-3 mt-4 text-white ${
                                        isSubmitting ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                                    } rounded-full focus:outline-none focus:ring focus:ring-blue-300 dark:focus:ring-blue-500`}
                                    whileHover={isSubmitting ? {} : {scale: 1.05}}
                                    whileTap={isSubmitting ? {} : {scale: 0.95}}
                                >
                                    {isSubmitting ? (
                                        <div className="flex items-center justify-center">
                                            <div
                                                className="w-5 h-5 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
                                            Вход...
                                        </div>
                                    ) : (
                                        'Войти'
                                    )}
                                </motion.button>
                                <motion.p
                                    className="text-center text-gray-600 dark:text-gray-400"
                                    initial={{opacity: 0}}
                                    animate={{opacity: 1}}
                                    transition={{delay: 0.5}}
                                >
                                    <Link
                                        to="/forgot-password"
                                        className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 transition-all duration-300"
                                    >
                                        Забыли пароль?
                                    </Link>
                                </motion.p>
                            </motion.form>
                            <motion.p
                                className="text-center text-gray-600 dark:text-gray-400"
                                initial={{opacity: 0}}
                                animate={{opacity: 1}}
                                transition={{delay: 0.6}}
                            >
                                Еще нет аккаунта?{" "}
                                <Link
                                    to="/register"
                                    className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 transition-all duration-300"
                                >
                                    Зарегистрироваться
                                </Link>
                            </motion.p>
                        </>
                    )
                )}
            </motion.div>
        </motion.div>
    );
};

export default Login;