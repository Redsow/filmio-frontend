import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
    const [usernameFor2FA, setUsernameFor2FA] = useState('');
    const [emailVerificationPending, setEmailVerificationPending] = useState(false);

    const isTokenExpired = (token) => {
        if (!token) return true;
        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            const expiration = payload.exp * 1000;
            return Date.now() > expiration;
        } catch (e) {
            console.error("Invalid token:", e);
            return true;
        }
    };

    const fetchCurrentUser = async () => {
        const token = localStorage.getItem('token');

        if (!token || isTokenExpired(token)) {
            localStorage.removeItem('token');
            setIsAuthenticated(false);
            setCurrentUser(null);
            setLoading(false);
            return;
        }

        try {
            console.log('Fetching current user with token:', token);
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Cache-Control': 'no-cache'
                }
            });

            console.log('Current user data:', response.data);
            setCurrentUser(response.data);
            setIsAuthenticated(true);
            setError(null);
        } catch (err) {
            console.error('Error fetching current user:', err);

            if (err.response) {
                if (err.response.status === 401 || err.response.status === 403) {
                    console.log('Authentication error during user fetch');
                    setError('Session expired. Please login again.');
                    localStorage.removeItem('token');
                    setIsAuthenticated(false);
                    setCurrentUser(null);
                } else {
                    setError(`Server error: ${err.response.data?.message || err.response.statusText}`);
                }
            } else if (err.request) {
                setError('Cannot connect to server. Check your internet connection.');
            } else {
                setError(`Unknown error: ${err.message}`);
            }
        } finally {
            setLoading(false);
        }
    };


    // Fix for the login method in AuthContext.js
    const login = async (username, password) => {
        setLoading(true);
        setError(null);

        try {
            const response = await axios.post(`${process.env.REACT_APP_API_URL}/auth/login`, {
                username,
                password
            });

            if (response.data?.requires2FA) {
                setRequiresTwoFactor(true);
                setUsernameFor2FA(username);
                setLoading(false);
                return { requiresTwoFactor: true };
            }

            const token = response.data.token || response.data.jwt;
            const responseUsername = response.data.username || username;

            if (isTokenExpired(token)) {
                setError('Полученный токен уже истек. Обратитесь к администратору.');
                setLoading(false);
                return { success: false, message: 'Токен уже истек. Обратитесь к администратору.' };
            }

            localStorage.setItem('token', token);
            localStorage.setItem('username', responseUsername);

            await fetchCurrentUser();

            return { success: true };
        } catch (err) {
            console.error('Login error:', err);

            let errorMessage = 'Не удалось войти в систему';

            if (err.response) {
                if (err.response.status === 401) {
                    errorMessage = 'Неправильные логин или пароль';
                } else if (err.response.status === 403) {
                    errorMessage = 'Доступ запрещен. Проверьте свои учетные данные или права доступа.';
                } else {
                    errorMessage = err.response.data?.message || 'Ошибка сервера при входе';
                }
                console.log('Server response:', err.response.data);
            } else if (err.request) {
                errorMessage = 'Не удалось соединиться с сервером. Проверьте подключение к интернету.';
            }

            setError(errorMessage);
            setLoading(false);
            return { success: false, message: errorMessage };
        }
    };


    const verifyTwoFactorCode = async (username, code) => {
        setLoading(true);
        setError(null);

        try {
            const response = await axios.post(`${process.env.REACT_APP_API_URL}/auth/verify-code`, {
                username,
                code
            });

            if (response.data?.token) {
                const token = response.data.token;

                localStorage.setItem('token', token);
                localStorage.setItem('username', username);

                await fetchCurrentUser();

                setRequiresTwoFactor(false);
                return true;
            } else {
                setError('Не получен токен от сервера');
                return false;
            }
        } catch (err) {
            console.error('2FA verification error:', err);
            let errorMessage = 'Неверный код подтверждения';

            if (err.response?.data?.message) {
                errorMessage = err.response.data.message;
            } else if (err.request) {
                errorMessage = 'Не удалось соединиться с сервером. Проверьте подключение к интернету.';
            }

            setError(errorMessage);
            return false;
        } finally {
            setLoading(false);
        }
    };


    const sendEmailVerification = async (email) => {
        try {
            await axios.post(`${process.env.REACT_APP_API_URL}/auth/resend-verification`, { email });
            setEmailVerificationPending(true);
        } catch (error) {
            setError('Failed to send verification email');
        }
    };



    const verifyEmailCode = async (code) => {
        setLoading(true);
        setError(null);

        try {
            const response = await axios.post(
                `${process.env.REACT_APP_API_URL}/auth/verify-email`,
                { username: currentUser?.username, code }
            );

            // Check if response contains a token/jwt
            if (response.data?.token || response.data?.jwt) {
                const newToken = response.data.token || response.data.jwt;
                localStorage.setItem('token', newToken);

                // Update axios default headers
                axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
            }

            await fetchCurrentUser();
            return true;
        } catch (error) {
            console.error('Email verification error:', error);
            setError(error.response?.data?.message || 'Ошибка подтверждения email');
            return false;
        } finally {
            setLoading(false);
        }
    };


    const enable2FA = async () => {
        try {
            await axios.post(`${process.env.REACT_APP_API_URL}/auth/enable-2fa`, {}, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            await fetchCurrentUser();
        } catch (error) {
            setError('Failed to enable 2FA');
        }
    };

    const disable2FA = async () => {
        try {
            await axios.post(`${process.env.REACT_APP_API_URL}/auth/disable-2fa`, {}, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            await fetchCurrentUser();
        } catch (error) {
            setError('Failed to disable 2FA');
        }
    };

    const register = async (username, email, password) => {
        setError(null);

        try {
            const response = await axios.post(`${process.env.REACT_APP_API_URL}/auth/register`, {
                username,
                email,
                password
            });

            return {
                success: true,
                message: 'Регистрация прошла успешно! Теперь вы можете войти в систему.'
            };
        } catch (err) {
            console.error('Registration error:', err);

            let errorMessage = 'Не удалось зарегистрироваться';

            if (err.response) {
                if (err.response.status === 400) {
                    if (err.response.data?.message?.includes('Username')) {
                        errorMessage = 'Это имя пользователя уже занято';
                    } else if (err.response.data?.message?.includes('Email')) {
                        errorMessage = 'Этот email уже используется';
                    } else {
                        errorMessage = err.response.data?.message || 'Неверные данные регистрации';
                    }
                } else {
                    errorMessage = err.response.data?.message || 'Ошибка сервера при регистрации';
                }
            } else if (err.request) {
                errorMessage = 'Не удалось соединиться с сервером. Проверьте подключение к интернету.';
            }

            setError(errorMessage);
            return { success: false, message: errorMessage };
        }
    };

    const forgotPassword = async (email) => {
        setError(null);
        try {
            await axios.post(`${process.env.REACT_APP_API_URL}/auth/forgot-password`, { email });
            return { success: true, message: 'Если аккаунт с таким email существует, ссылка для сброса пароля была отправлена на вашу почту.' };
        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Ошибка при отправке запроса';
            setError(errorMessage);
            return { success: false, message: errorMessage };
        }
    };

    const resetPassword = async (token, newPassword) => {
        setError(null);
        try {
            await axios.post(`${process.env.REACT_APP_API_URL}/auth/reset-password`, {
                token,
                newPassword
            });
            return { success: true, message: 'Пароль успешно изменен. Теперь вы можете войти с новым паролем.' };
        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Ошибка при сбросе пароля';
            setError(errorMessage);
            return { success: false, message: errorMessage };
        }
    };

    const validateResetToken = async (token) => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/auth/validate-reset-token?token=${token}`);
            return response.data.valid;
        } catch (err) {
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        setCurrentUser(null);
        setIsAuthenticated(false);
        setError(null);
        window.location.href = '/login';
    };

    useEffect(() => {
        fetchCurrentUser();
    }, []);

    // Replace the useEffect for axios interceptors in AuthContext.js
    useEffect(() => {
        // Request interceptor - adds token to all requests
        const requestInterceptor = axios.interceptors.request.use(
            config => {
                const token = localStorage.getItem('token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            error => Promise.reject(error)
        );

        const responseInterceptor = axios.interceptors.response.use(
            response => response,
            error => {
                const isAuthError = error.response?.status === 401 || error.response?.status === 403;
                const isVerificationFlow = error.config?.url?.includes('/auth/verify-email') ||
                    error.config?.url?.includes('/auth/resend-verification');

                if (isAuthError && !isVerificationFlow) {
                    console.log('Logging out due to auth error');
                    logout();
                }

                return Promise.reject(error);
            }
        );

        return () => {
            axios.interceptors.request.eject(requestInterceptor);
            axios.interceptors.response.eject(responseInterceptor);
        };
    }, []);


    const value = {
        currentUser,
        loading,
        error,
        isAuthenticated,
        login,
        logout,
        register,
        refreshUser: fetchCurrentUser,
        clearError: () => setError(null),
        requiresTwoFactor,
        usernameFor2FA,
        emailVerificationPending,
        verifyTwoFactorCode,
        sendEmailVerification,
        verifyEmailCode,
        enable2FA,
        disable2FA,
        forgotPassword,
        resetPassword,
        validateResetToken
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;