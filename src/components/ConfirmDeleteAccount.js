import React from "react";
import {motion} from "framer-motion";

const ConfirmDeleteAccount = ({isConfirmingDelete, setIsConfirmingDelete, handleConfirmDelete, deletePassword, setDeletePassword, passwordError, setPasswordError}) => {
    return (
        isConfirmingDelete && (
        <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.3}}
        >
            <motion.div
                initial={{scale: 0.9, opacity: 0}}
                animate={{scale: 1, opacity: 1}}
                className="bg-white dark:bg-neutral-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden m-4"
            >
                <div className="p-6">
                    <div className="flex items-center mb-6">
                        <div
                            className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-500 dark:text-red-400">
                            <i className="fas fa-lock text-xl"></i>
                        </div>
                        <h3 className="ml-4 text-lg font-semibold text-neutral-800 dark:text-white">
                            Подтверждение удаления
                        </h3>
                    </div>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-5">
                        Для подтверждения удаления введите свой пароль.
                    </p>
                    <input
                        type="password"
                        placeholder="Введите пароль"
                        value={deletePassword}
                        onChange={(e) => {
                            setDeletePassword(e.target.value);
                            setPasswordError(false);
                        }}
                        className={`w-full px-5 py-3 bg-neutral-50 dark:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200 rounded-xl border ${
                            passwordError
                                ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                                : 'border-neutral-200 dark:border-neutral-700'
                        } focus:outline-none focus:ring-2 focus:ring-red-500 transition-all`}
                    />
                    {passwordError && (
                        <p className="text-xs text-red-500 mt-2">Неверный пароль. Попробуйте ещё раз.</p>
                    )}
                    <div className="flex justify-end items-center gap-4 mt-6">
                        <button
                            onClick={() => setIsConfirmingDelete(false)}
                            className="py-3 px-6 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors font-medium"
                        >
                            Отмена
                        </button>
                        <button
                            onClick={handleConfirmDelete}
                            className="py-3 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
                        >
                            Удалить
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
        )
    )
}

export default ConfirmDeleteAccount