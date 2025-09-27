import React from 'react';
import {
    HelpCircle, ShieldAlert, LockKeyhole,
    MailCheck, KeyRound, ArrowRightCircle,
    ChevronDown, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const HelpSection = () => {
    const [activeIndex, setActiveIndex] = React.useState(null);
    const [selectedCategory, setSelectedCategory] = React.useState('account');

    const faqItems = {
        account: [
            {
                question: "Как изменить email?",
                answer: "Перейдите в настройки профиля → раздел 'Безопасность' → 'Изменить email'",
                icon: <MailCheck className="w-5 h-5 mr-3 text-indigo-600 dark:text-indigo-400" />
            },
            {
                question: "Как восстановить доступ к аккаунту?",
                answer: "Используйте функцию восстановления пароля на странице входа",
                icon: <LockKeyhole className="w-5 h-5 mr-3 text-indigo-600 dark:text-indigo-400" />
            }
        ],
        security: [
            {
                question: "Как включить двухфакторную аутентификацию?",
                answer: "В настройках безопасности активируйте 2FA через приложение-аутентификатор",
                icon: <ShieldAlert className="w-5 h-5 mr-3 text-indigo-600 dark:text-indigo-400" />
            },
            {
                question: "Как сменить пароль?",
                answer: "Настройки профиля → 'Безопасность' → 'Изменить пароль'",
                icon: <KeyRound className="w-5 h-5 mr-3 text-indigo-600 dark:text-indigo-400" />
            }
        ]
    };

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="bg-indigo-50/50 dark:bg-neutral-800 p-6 rounded-xl shadow-md"
                >
                    <div className="flex items-center mb-4">
                        <ShieldAlert className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mr-3" />
                        <h3 className="text-xl font-semibold text-neutral-800 dark:text-neutral-200">
                            Советы по безопасности
                        </h3>
                    </div>
                    <ul className="space-y-3 text-neutral-600 dark:text-neutral-300">
                        <li className="flex items-center">
                            <ArrowRightCircle className="w-4 h-4 mr-2 text-indigo-600 dark:text-indigo-400" />
                            Регулярно обновляйте пароль
                        </li>
                        <li className="flex items-center">
                            <ArrowRightCircle className="w-4 h-4 mr-2 text-indigo-600 dark:text-indigo-400" />
                            Используйте двухфакторную аутентификацию
                        </li>
                    </ul>
                </motion.div>

                <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="bg-indigo-50/50 dark:bg-neutral-800 p-6 rounded-xl shadow-md"
                >
                    <div className="flex items-center mb-4">
                        <HelpCircle className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mr-3" />
                        <h3 className="text-xl font-semibold text-neutral-800 dark:text-neutral-200">
                            Быстрые решения
                        </h3>
                    </div>
                    <ul className="space-y-3 text-neutral-600 dark:text-neutral-300">
                        <li className="flex items-center">
                            <ArrowRightCircle className="w-4 h-4 mr-2 text-indigo-600 dark:text-indigo-400" />
                            Восстановление пароля
                        </li>
                        <li className="flex items-center">
                            <ArrowRightCircle className="w-4 h-4 mr-2 text-indigo-600 dark:text-indigo-400" />
                            Смена email
                        </li>
                    </ul>
                </motion.div>
            </div>

            {/* Навигация по категориям */}
            <div className="flex gap-4 mb-6">
                {Object.keys(faqItems).map(category => (
                    <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-4 py-2 rounded-full flex items-center ${
                            selectedCategory === category
                                ? 'bg-indigo-600 text-white'
                                : 'bg-indigo-100 dark:bg-neutral-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-200 dark:hover:bg-neutral-600'
                        }`}
                    >
                        {category === 'account' ? 'Аккаунт' : 'Безопасность'}
                    </button>
                ))}
            </div>

            <div className="space-y-4">
                {faqItems[selectedCategory].map((item, index) => (
                    <div
                        key={index}
                        className="bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md rounded-xl shadow-lg overflow-hidden"
                    >
                        <button
                            onClick={() => setActiveIndex(activeIndex === index ? null : index)}
                            className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-indigo-50/50 dark:hover:bg-neutral-700 transition-colors"
                        >
                            <div className="flex items-center">
                                {item.icon}
                                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                  {item.question}
                </span>
                            </div>
                            {activeIndex === index ? (
                                <ChevronUp className="text-indigo-600 dark:text-indigo-400" />
                            ) : (
                                <ChevronDown className="text-indigo-600 dark:text-indigo-400" />
                            )}
                        </button>

                        <AnimatePresence>
                            {activeIndex === index && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <div className="px-6 py-4 bg-indigo-50/30 dark:bg-neutral-700/50 border-t border-indigo-100 dark:border-neutral-700">
                                        <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                                            {item.answer}
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                ))}
            </div>
        </div>
    );
};

const AccountHelp = () => {
    return (
        <div className="min-h-[500px]">
            <HelpSection />
        </div>
    );
};

export default AccountHelp;