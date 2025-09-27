import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const TwoFactorForm = ({ username }) => {
    const [codeValues, setCodeValues] = useState(['', '', '', '', '', '']);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [verificationError, setVerificationError] = useState('');
    const { verifyTwoFactorCode, error, clearError } = useAuth();

    // Создаем массив из 6 ссылок для каждого инпута
    const inputRefs = useRef([...Array(6)].map(() => React.createRef()));

    useEffect(() => {
        // Очищаем ошибки при монтировании компонента
        clearError();
        // Фокус на первом поле при загрузке
        inputRefs.current[0].current.focus();
    }, []);

    useEffect(() => {
        if (error) {
            setVerificationError(error);
        }
    }, [error]);

    // Собираем полный код из массива значений
    const getFullCode = () => codeValues.join('');

    const handleInputChange = (index, value) => {
        // Принимаем только цифры
        if (!/^\d*$/.test(value)) return;

        // Обновляем значение в массиве
        const newCodeValues = [...codeValues];
        newCodeValues[index] = value;
        setCodeValues(newCodeValues);

        // Если ввели цифру и есть следующее поле, перемещаем на него фокус
        if (value && index < 5) {
            inputRefs.current[index + 1].current.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        // При удалении (Backspace) с пустым полем переходим к предыдущему
        if (e.key === 'Backspace' && !codeValues[index] && index > 0) {
            inputRefs.current[index - 1].current.focus();
        }
        // При нажатии стрелки влево переходим к предыдущему полю
        else if (e.key === 'ArrowLeft' && index > 0) {
            inputRefs.current[index - 1].current.focus();
        }
        // При нажатии стрелки вправо переходим к следующему полю
        else if (e.key === 'ArrowRight' && index < 5) {
            inputRefs.current[index + 1].current.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').substring(0, 6);

        if (!pastedData) return;

        const newCodeValues = [...codeValues];

        // Заполняем массив значениями из вставленного текста
        for (let i = 0; i < pastedData.length; i++) {
            if (i < 6) newCodeValues[i] = pastedData[i];
        }

        setCodeValues(newCodeValues);

        // Фокусируемся на последнем заполненном или первом незаполненном поле
        const focusIndex = Math.min(pastedData.length, 5);
        inputRefs.current[focusIndex].current.focus();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const fullCode = getFullCode();

        if (fullCode.length !== 6) return;

        setIsSubmitting(true);
        setVerificationError('');
        clearError(); // Очищаем предыдущие ошибки

        try {
            const result = await verifyTwoFactorCode(username, fullCode);
            if (!result) {
                setVerificationError('Неверный код подтверждения');
            }
        } catch (err) {
            setVerificationError('Произошла ошибка при проверке кода');
            console.error('Error in 2FA verification:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => {
        // Clear the 2FA state in the parent component
        clearError();
        window.location.href = '/login';
    };

    // Все поля заполнены
    const isCodeComplete = getFullCode().length === 6;

    return (
        <>
            <motion.h2
                className="text-3xl font-bold text-center text-neutral-900 dark:text-white"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
            >
                Двухфакторная аутентификация
            </motion.h2>

            <motion.p
                className="text-center text-neutral-600 dark:text-neutral-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
            >
                Введите код подтверждения, который вы получили на почту
            </motion.p>

            {(verificationError) && (
                <motion.p
                    className="text-red-600 dark:text-red-400 text-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    {verificationError}
                </motion.p>
            )}

            <motion.form
                onSubmit={handleSubmit}
                className="space-y-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                onPaste={handlePaste}
            >
                <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-400 mb-3">
                        Код подтверждения
                    </label>
                    <div className="flex justify-center gap-2 sm:gap-3">
                        {codeValues.map((value, index) => (
                            <input
                                key={index}
                                ref={inputRefs.current[index]}
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={1}
                                value={value}
                                onChange={(e) => handleInputChange(index, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                className="w-10 h-12 sm:w-12 sm:h-14 text-center text-lg font-semibold border border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 text-neutral-900 dark:text-white rounded-lg focus:outline-none focus:ring focus:ring-fuchsia-500 dark:focus:ring-fuchsia-400 transition-all duration-300 ease-in-out"
                                required
                            />
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-4">
                    <motion.button
                        type="submit"
                        disabled={isSubmitting || !isCodeComplete}
                        className={`w-full py-3 text-white ${
                            isSubmitting || !isCodeComplete
                                ? 'bg-blue-400 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-700'
                        } rounded-full focus:outline-none focus:ring focus:ring-blue-300 dark:focus:ring-blue-500`}
                        whileHover={isSubmitting || !isCodeComplete ? {} : { scale: 1.05 }}
                        whileTap={isSubmitting || !isCodeComplete ? {} : { scale: 0.95 }}
                    >
                        {isSubmitting ? (
                            <div className="flex items-center justify-center">
                                <div className="w-5 h-5 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
                                Проверка...
                            </div>
                        ) : (
                            'Подтвердить'
                        )}
                    </motion.button>

                    <button
                        type="button"
                        onClick={handleCancel}
                        className="text-sm text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 text-center"
                    >
                        Вернуться к форме входа
                    </button>
                </div>
            </motion.form>
        </>
    );
};

export default TwoFactorForm;