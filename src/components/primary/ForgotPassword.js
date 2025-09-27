import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);

    const { forgotPassword } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage("");

        const result = await forgotPassword(email);

        setMessage(result.message);
        setIsSuccess(result.success);
        setIsSubmitting(false);
    };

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
                    Восстановление пароля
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
                    </motion.div>
                )}

                <motion.form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400">
                            Email адрес
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1 block w-full px-4 py-3 border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-full focus:outline-none focus:ring focus:ring-blue-500 dark:focus:ring-blue-400 transition-all duration-300 ease-in-out"
                            placeholder="Введите ваш email"
                            required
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
                                Отправка...
                            </div>
                        ) : (
                            'Отправить ссылку'
                        )}
                    </motion.button>
                </motion.form>

                <motion.p
                    className="text-center text-gray-600 dark:text-gray-400"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                >
                    Вспомнили пароль?{" "}
                    <Link
                        to="/login"
                        className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 transition-all duration-300"
                    >
                        Войти
                    </Link>
                </motion.p>
            </motion.div>
        </motion.div>
    );
};

export default ForgotPassword;