import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import Settings from "../Settings";
import { motion, AnimatePresence } from "framer-motion";
import SocialIcon from "../SocialIcon";
import ConfirmDeleteAccount from "../ConfirmDeleteAccount";
import {Cog, HelpCircle, Lock, User} from 'lucide-react';
import AccountHelp from "./AccountHelp";
import {useAuth} from "../../context/AuthContext";
import SecuritySettings from "../SecuritySettings";

const Profile = () => {
    const [user, setUser] = useState(null);
    const [avatar, setAvatar] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [newLink, setNewLink] = useState({ name: "", url: "" });
    const [links, setLinks] = useState([]);
    const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);
    const [currentPage, setCurrentPage] = useState("profile");
    const [isLinkSectionOpen, setIsLinkSectionOpen] = useState(false);
    const navigate = useNavigate();
    const token = localStorage.getItem("token");
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [passwordError, setPasswordError] = useState(false);
    const [userId, setUserId] = useState(null);
    const { logout } = useAuth();

    const handleConfirmDelete = () => {
        if (!deletePassword) {
            setPasswordError(true);
            return;
        }

        axios
            .post(
                `${process.env.REACT_APP_API_URL}/users/${userId}/verify-password`,
                { password: deletePassword },
                { headers: { Authorization: `Bearer ${token}` } }
            )
            .then(() => {
                handleDeleteAccount();
            })
            .catch(() => {
                toast.error("Пароль неверен. Удаление невозможно.");
            });
    };

    const handleDeleteAccount = () => {
        if (!userId) {
            toast.error("Пользователь не найден");
            return;
        }

        axios
            .delete(`${process.env.REACT_APP_API_URL}/users/${userId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })
            .then(() => {
                toast.success("Аккаунт успешно удалён!");
                localStorage.removeItem("token");
                localStorage.removeItem("username");
                window.location.href = "/";
            })
            .catch(() => {
                toast.error("Не удалось удалить аккаунт. Попробуйте позже.");
            })
            .finally(() => {
                setIsConfirmingDelete(false);
            });
    };

    const fetchProfile = () => {
        axios
            .get(`${process.env.REACT_APP_API_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((response) => {
                setUser(response.data);
                setAvatarPreview(response.data.avatarUrl || "");
                setLinks(response.data.socialLinks || []);
            })
            .catch((error) => {
                console.error("Ошибка при получении информации о пользователе:", error);
                toast.error("Не удалось загрузить данные профиля");
            });
    };

    const fetchLinks = () => {
        if (!user) return;
        axios
            .get(`${process.env.REACT_APP_API_URL}/users/${user.id}/social-links`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then((response) => {
                setLinks(response.data);
            })
            .catch((error) => {
                console.error("Ошибка при получении ссылок:", error);
                toast.error("Не удалось загрузить ссылки");
            });
    };

    useEffect(() => {
        fetchProfile();
    }, [token]);

    useEffect(() => {
        fetchLinks();
    }, [user]);

    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        setAvatar(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const uploadAvatar = () => {
        if (!avatar) {
            toast.error("Выберите файл для загрузки");
            return;
        }

        const formData = new FormData();
        formData.append("file", avatar);

        axios
            .post(`${process.env.REACT_APP_API_URL}/users/${user.id}/upload-avatar`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })
            .then((response) => {
                toast.success("Аватар успешно загружен!");
                setAvatarPreview(response.data);
                setAvatar(null);
            })
            .catch((error) => {
                console.error("Ошибка при загрузке аватара:", error);
                toast.error("Не удалось загрузить аватар");
            });
    };

    const deleteAvatar = () => {
        axios
            .delete(`${process.env.REACT_APP_API_URL}/users/${user.id}/avatar`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                toast.success("Аватар успешно удалён!");
                setAvatarPreview("");
            })
            .catch((error) => {
                console.error("Ошибка при удалении аватара:", error);
                toast.error("Не удалось удалить аватар");
            });
    };

    const handleAddLink = () => {
        if (!newLink.name || !newLink.url) {
            toast.error("Название и URL не могут быть пустыми");
            return;
        }

        const urlPattern = /^(http|https):\/\/[^ "]+$/;
        if (!urlPattern.test(newLink.url)) {
            toast.error("Введите корректный URL");
            return;
        }

        axios
            .post(`${process.env.REACT_APP_API_URL}/users/${user.id}/social-links`, newLink, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                toast.success("Ссылка добавлена!");
                fetchProfile();
                setNewLink({ name: "", url: "" });
            })
            .catch((error) => {
                console.error("Ошибка при добавлении ссылки:", error);
                toast.error("Не удалось добавить ссылку");
            });
    };

    const handleDeleteLink = (linkId) => {
        axios
            .delete(`${process.env.REACT_APP_API_URL}/users/${user.id}/social-links/${linkId}`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            .then(() => {
                toast.success("Ссылка удалена");
                fetchProfile();
            })
            .catch((error) => {
                console.error("Ошибка при удалении ссылки:", error);
                toast.error("Не удалось удалить ссылку");
            });
    };

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-neutral-100 to-purple-100 dark:from-neutral-900 dark:to-neutral-950">
                <div className="animate-pulse flex space-x-4">
                    <div className="w-12 h-12 rounded-full bg-neutral-300 dark:bg-neutral-600"></div>
                    <div className="space-y-3">
                        <div className="h-4 w-36 bg-neutral-300 dark:bg-neutral-600 rounded"></div>
                        <div className="h-3 w-24 bg-neutral-200 dark:bg-neutral-700 rounded"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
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

            {/* Верхняя навигация */}
            <div className="container p-4 mx-auto flex justify-between items-center mb-6">
                <Link
                    to="/"
                    className="flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors"
                >
                    <i className="fas fa-chevron-left text-xl mr-2"></i>
                    <span className="font-medium">Назад</span>
                </Link>
                <button
                    onClick={() => setIsLogoutModalVisible(true)}
                    className="bg-white dark:bg-neutral-800 text-red-500 dark:text-red-400 px-4 py-2 rounded-full flex items-center font-medium shadow-md hover:shadow-lg transition-all"
                >
                    <i className="fas fa-sign-out-alt mr-2"></i>
                    <span>Выйти</span>
                </button>
            </div>

            <div className="container p-4 mx-auto">
                {/* Карточка профиля */}
                <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md rounded-2xl shadow-xl overflow-hidden mb-8">
                    <div className="h-32 bg-gradient-to-r from-indigo-500 to-purple-600 relative">
                        {/* Декоративные элементы */}
                        <div className="absolute inset-0 overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-full opacity-20">
                                <div className="absolute top-0 left-0 w-20 h-20 rounded-full bg-white/30 -translate-x-1/2 -translate-y-1/2"></div>
                                <div className="absolute top-10 right-10 w-16 h-16 rounded-full bg-white/20"></div>
                                <div className="absolute bottom-5 left-1/4 w-12 h-12 rounded-full bg-white/20"></div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row px-6 py-4 relative">
                        {/* Аватар */}
                        <div className="flex-shrink-0 -mt-16 mb-4 md:mb-0 relative">
                            <div className="w-32 h-32 rounded-full border-4 border-white dark:border-neutral-800 bg-white dark:bg-neutral-700 overflow-hidden shadow-lg mx-auto md:mx-0">
                                {avatarPreview ? (
                                    <img
                                        src={avatarPreview}
                                        alt="Аватар"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-400 to-purple-500 text-white text-4xl font-bold">
                                        {user.username[0].toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <div className="absolute bottom-0 right-0 md:-right-2 bg-white dark:bg-neutral-800 rounded-full p-1 shadow-md">
                                <label
                                    htmlFor="avatarUpload"
                                    className="w-8 h-8 bg-indigo-500 text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-indigo-600 transition-colors"
                                >
                                    <i className="fas fa-camera"></i>
                                    <input
                                        type="file"
                                        id="avatarUpload"
                                        hidden
                                        onChange={handleAvatarChange}
                                    />
                                </label>
                            </div>
                        </div>

                        {/* Информация пользователя */}
                        <div className="md:ml-6 flex-1">
                            <div className="flex flex-col md:flex-row md:items-center justify-between">
                                <div>
                                    <h1 className="text-2xl font-bold">{user.username}</h1>
                                    <p className="text-neutral-500 dark:text-neutral-400">{user.email}</p>
                                </div>

                                {/* Загрузка аватара - видно только если выбран файл */}
                                {avatar && (
                                    <div className="flex mt-4 md:mt-0 space-x-2">
                                        <button
                                            onClick={uploadAvatar}
                                            className="px-4 py-2 bg-indigo-500 text-white rounded-full hover:bg-indigo-600 transition-colors flex items-center"
                                        >
                                            <i className="fas fa-cloud-upload-alt mr-2"></i>
                                            Загрузить
                                        </button>
                                        <button
                                            onClick={() => setAvatar(null)}
                                            className="px-4 py-2 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-full hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors"
                                        >
                                            Отмена
                                        </button>
                                    </div>
                                )}

                                {/* Удаление аватара - видно только если есть аватар */}
                                {avatarPreview && !avatar && (
                                    <button
                                        onClick={deleteAvatar}
                                        className="mt-4 md:mt-0 px-4 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors flex items-center"
                                    >
                                        <i className="fas fa-trash-alt mr-2"></i>
                                        Удалить фото
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Основное содержимое */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Левая колонка (навигация) */}
                    <div className="lg:col-span-1">
                        <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md rounded-2xl shadow-lg p-4">
                            <nav>
                                <ul className="space-y-1">
                                    <li>
                                        <button
                                            onClick={() => setCurrentPage("profile")}
                                            className={`w-full p-3 rounded-xl flex items-center transition-all ${
                                                currentPage === "profile"
                                                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                                                    : "hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                            }`}
                                        >
                                            <User className={`text-xl ${currentPage === "profile" ? "mr-3" : "mr-4"}`}/>
                                            <span className="font-medium">Профиль</span>
                                        </button>
                                    </li>
                                    <li>
                                        <button
                                            onClick={() => setCurrentPage("security")}
                                            className={`w-full p-3 rounded-xl flex items-center transition-all ${
                                                currentPage === "security"
                                                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                                                    : "hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                            }`}
                                        >
                                            <Lock className={`text-xl ${currentPage === "security" ? "mr-3" : "mr-4"}`}/>
                                            <span className="font-medium">Безопасность</span>
                                        </button>
                                    </li>
                                    <li>
                                        <button
                                            onClick={() => setCurrentPage("settings")}
                                            className={`w-full p-3 rounded-xl flex items-center transition-all ${
                                                currentPage === "settings"
                                                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                                                    : "hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                            }`}
                                        >
                                            <Cog className={`text-xl ${currentPage === "settings" ? "mr-3" : "mr-4"}`}/>
                                            <span className="font-medium">Настройки</span>
                                        </button>
                                    </li>
                                    <li>
                                        <button
                                            onClick={() => setCurrentPage("help")}
                                            className={`w-full p-3 rounded-xl flex items-center transition-all ${
                                                currentPage === "help"
                                                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                                                    : "hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                            }`}
                                        >
                                            <HelpCircle className={`text-xl ${currentPage === "help" ? "mr-3" : "mr-4"}`}/>
                                            <span className="font-medium">Помощь</span>
                                        </button>
                                    </li>
                                    <li>

                                    </li>
                                </ul>
                            </nav>
                        </div>
                    </div>

                    {/* Правая колонка (содержимое) */}
                    <div className="lg:col-span-2">
                        <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md rounded-2xl shadow-lg p-6">
                            {currentPage === "profile" ? (
                                <div className="space-y-8">
                                    {/* Социальные ссылки */}
                                    <section>
                                        <div className="flex justify-between items-center mb-6">
                                            <h2 className="text-xl font-bold">Социальные ссылки</h2>
                                            <button
                                                onClick={() => setIsLinkSectionOpen(!isLinkSectionOpen)}
                                                className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 p-2 rounded-full hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors"
                                            >
                                                <i className={`fas fa-${isLinkSectionOpen ? 'minus' : 'plus'}`}></i>
                                            </button>
                                        </div>

                                        {/* Существующие ссылки */}
                                        <div className="space-y-3 mb-6">
                                            {links.length > 0 ? (
                                                links.map((link) => (
                                                    <div
                                                        key={link.id}
                                                        className="flex items-center p-3 bg-neutral-50 dark:bg-neutral-700/50 rounded-xl hover:shadow-md transition-all"
                                                    >
                                                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 mr-3">
                                                            <SocialIcon service={link.name} className="w-5 h-5" />
                                                        </div>
                                                        <a
                                                            href={link.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex-1 text-base truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                                                        >
                                                            {link.name}
                                                        </a>
                                                        <button
                                                            onClick={() => handleDeleteLink(link.id)}
                                                            className="p-2 text-neutral-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                                                        >
                                                            <i className="fas fa-times"></i>
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center py-6 text-neutral-500 dark:text-neutral-400">
                                                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700 mb-4">
                                                        <i className="fas fa-link text-2xl text-neutral-400 dark:text-neutral-500"></i>
                                                    </div>
                                                    <p>У вас пока нет добавленных ссылок</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Форма добавления новой ссылки */}
                                        <AnimatePresence>
                                            {isLinkSectionOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: "auto" }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="bg-neutral-50 dark:bg-neutral-700/50 p-4 rounded-xl space-y-4">
                                                        <h3 className="font-medium text-center mb-2">Добавить новую ссылку</h3>
                                                        <div className="flex flex-col sm:flex-row gap-3">
                                                            <input
                                                                type="text"
                                                                placeholder="Название (GitHub, VK, Instagram...)"
                                                                value={newLink.name}
                                                                onChange={(e) => setNewLink({...newLink, name: e.target.value})}
                                                                className="flex-1 p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                            />
                                                            <input
                                                                type="url"
                                                                placeholder="https://example.com"
                                                                value={newLink.url}
                                                                onChange={(e) => setNewLink({...newLink, url: e.target.value})}
                                                                className="flex-1 p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                            />
                                                        </div>
                                                        <button
                                                            onClick={handleAddLink}
                                                            className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity font-medium"
                                                        >
                                                            Добавить ссылку
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </section>
                                </div>
                            ) : currentPage === "settings" ? (
                                <Settings setIsConfirmingDelete={setIsConfirmingDelete} />
                            ) : currentPage === "help" ? (
                                <AccountHelp />) : (
                                    currentPage === "security" && <SecuritySettings />
                            )
                            }
                        </div>
                    </div>
                </div>
            </div>

            {/* Модальное окно для выхода */}
            {isLogoutModalVisible && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
                    >
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                <i className="fas fa-sign-out-alt text-2xl text-red-500 dark:text-red-400"></i>
                            </div>
                            <h3 className="text-2xl font-bold mb-2">Выход из аккаунта</h3>
                            <p className="text-neutral-500 dark:text-neutral-400 mb-6">
                                Вы уверены, что хотите выйти? Вам придется заново войти в систему.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 justify-center">
                                <button
                                    onClick={logout}
                                    className="flex-1 px-6 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors font-medium"
                                >
                                    Выйти
                                </button>
                                <button
                                    onClick={() => setIsLogoutModalVisible(false)}
                                    className="flex-1 px-6 py-3 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors font-medium"
                                >
                                    Отмена
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}

            <ConfirmDeleteAccount
                isConfirmingDelete={isConfirmingDelete}
                setIsConfirmingDelete={setIsConfirmingDelete}
                deletePassword={deletePassword}
                setDeletePassword={setDeletePassword}
                passwordError={passwordError}
                setPasswordError={setPasswordError}
                handleConfirmDelete={handleConfirmDelete}
            />
        </div>
    );
};

export default Profile;