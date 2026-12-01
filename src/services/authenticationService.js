
import { mockUsers } from '../mock/users';

const SESSION_KEY = 'product-dashboard-user-id';

// ایجاد خروجی استاندارد سرویس
const createResponse = (data, message = '') => ({
    success: true,
    data,
    message,
    meta: null,
});

// ایجاد خطای استاندارد احراز هویت
const createAuthError = (message, code) => {
    const error = new Error(message);
    error.code = code;

    return error;
};

// حذف اطلاعات حساس کاربر از خروجی
const getSafeUser = (user) => {
    if (!user) return null;

    const { passwordHash, ...safeUser } = user;

    return safeUser;
};

// بررسی رمز عبور آزمایشی
const verifyMockPassword = (password, passwordHash) => {
    return passwordHash === `mock-hash-${password}`;
};

// دریافت شناسه کاربر از نشست فعلی
const getSessionUserId = () => {
    const userId = sessionStorage.getItem(SESSION_KEY);

    return userId ? Number(userId) : null;
};

// ورود کاربر
export const login = async ({ username, password }) => {
    if (!username || !password) {
        throw createAuthError(
            'نام کاربری و رمز عبور الزامی هستند.',
            'INVALID_CREDENTIALS',
        );
    }

    const normalizedUsername = username.trim().toLowerCase();

    const user = mockUsers.find(
        (item) => item.username.toLowerCase() === normalizedUsername,
    );

    if (!user || !verifyMockPassword(password, user.passwordHash)) {
        throw createAuthError(
            'نام کاربری یا رمز عبور صحیح نیست.',
            'INVALID_CREDENTIALS',
        );
    }

    if (!user.isActive) {
        throw createAuthError(
            'حساب کاربری شما غیرفعال است.',
            'ACCOUNT_DISABLED',
        );
    }

    sessionStorage.setItem(SESSION_KEY, String(user.id));

    return createResponse(
        getSafeUser(user),
        'ورود با موفقیت انجام شد.',
    );
};

// دریافت اطلاعات کاربر واردشده
export const getCurrentUser = async () => {
    const userId = getSessionUserId();

    if (!userId) {
        return createResponse(null, 'کاربری وارد سیستم نشده است.');
    }

    const user = mockUsers.find((item) => item.id === userId);

    if (!user || !user.isActive) {
        sessionStorage.removeItem(SESSION_KEY);

        return createResponse(null, 'نشست کاربر معتبر نیست.');
    }

    return createResponse(
        getSafeUser(user),
        'اطلاعات کاربر دریافت شد.',
    );
};

// بررسی وضعیت ورود کاربر
export const isAuthenticated = async () => {
    const result = await getCurrentUser();

    return Boolean(result.data);
};

// خروج کاربر
export const logout = async () => {
    sessionStorage.removeItem(SESSION_KEY);

    return createResponse(null, 'خروج با موفقیت انجام شد.');
};
