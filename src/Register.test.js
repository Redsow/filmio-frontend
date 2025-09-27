// Копируем функцию validateForm для тестирования
const validateForm = (username, email, password, confirmPassword, setError) => {
    if (username.length < 3) {
        setError("Никнейм должен содержать не менее 3-х символов.");
        return false;
    }
    if (!email.includes("@")) {
        setError("Некорректный формат почты.");
        return false;
    }
    if (password.length < 6) {
        setError("Пароль должен содержать не менее 6 символов.");
        return false;
    }
    if (password !== confirmPassword) {
        setError("Пароли не совпадают.");
        return false;
    }
    setError("");
    return true;
};

describe('validateForm', () => {
    let mockSetError;

    beforeEach(() => {
        mockSetError = jest.fn();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('Username validation', () => {
        it('should return false and set error when username is less than 3 characters', () => {
            const result = validateForm('ab', 'test@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Никнейм должен содержать не менее 3-х символов.');
        });

        it('should pass username validation when username is 3 characters or more', () => {
            const result = validateForm('abc', 'test@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });
    });

    describe('Email validation', () => {
        it('should return false and set error when email does not contain @', () => {
            const result = validateForm('username', 'invalid-email', 'password123', 'password123', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Некорректный формат почты.');
        });

        it('should pass email validation when email contains @', () => {
            const result = validateForm('username', 'test@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });

        it('should accept minimal valid email format', () => {
            const result = validateForm('username', 'a@b', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });
    });

    describe('Password validation', () => {
        it('should return false and set error when password is less than 6 characters', () => {
            const result = validateForm('username', 'test@example.com', '12345', '12345', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Пароль должен содержать не менее 6 символов.');
        });

        it('should pass password validation when password is 6 characters or more', () => {
            const result = validateForm('username', 'test@example.com', '123456', '123456', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });
    });

    describe('Password confirmation validation', () => {
        it('should return false and set error when passwords do not match', () => {
            const result = validateForm('username', 'test@example.com', 'password123', 'different123', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Пароли не совпадают.');
        });

        it('should pass validation when passwords match', () => {
            const result = validateForm('username', 'test@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });
    });

    describe('Edge cases', () => {
        it('should handle empty strings', () => {
            const result = validateForm('', '', '', '', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Никнейм должен содержать не менее 3-х символов.');
        });

        it('should handle special characters in username', () => {
            const result = validateForm('user@#$', 'test@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });

        it('should handle multiple @ symbols in email', () => {
            const result = validateForm('username', 'test@@example.com', 'password123', 'password123', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });

        it('should validate in order - username first', () => {
            const result = validateForm('ab', 'invalid-email', '12345', 'different', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Никнейм должен содержать не менее 3-х символов.');
            expect(mockSetError).toHaveBeenCalledTimes(1);
        });

        it('should validate in order - email second', () => {
            const result = validateForm('username', 'invalid-email', '12345', 'different', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Некорректный формат почты.');
            expect(mockSetError).toHaveBeenCalledTimes(1);
        });

        it('should validate in order - password third', () => {
            const result = validateForm('username', 'test@example.com', '12345', 'different', mockSetError);

            expect(result).toBe(false);
            expect(mockSetError).toHaveBeenCalledWith('Пароль должен содержать не менее 6 символов.');
            expect(mockSetError).toHaveBeenCalledTimes(1);
        });
    });

    describe('Successful validation', () => {
        it('should return true and clear error when all validations pass', () => {
            const result = validateForm('validuser', 'valid@email.com', 'validpassword', 'validpassword', mockSetError);

            expect(result).toBe(true);
            expect(mockSetError).toHaveBeenCalledWith('');
        });
    });
});