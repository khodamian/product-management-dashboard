import { mockUsers } from '../mock/users';

// ثابت‌ها
const SESSION_KEY = 'product-dashboard-user-id';

// ایجاد پاسخ استاندارد سرویس
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// ایجاد خطای استاندارد سرویس
const createAuthenticationError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined);

    error.code = code;

    return error;
};

// حذف اطلاعات حساس کاربر از خروجی
const getSafeUser = (user) => {
    if (!user) {
        return null;
    }

    const safeUser = { ...user };

    delete safeUser.passwordHash;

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
        throw createAuthenticationError('نام کاربری و رمز عبور الزامی هستند.', 'INVALID_CREDENTIALS',);
    }

    const normalizedUsername = username.trim().toLowerCase();

    const user = mockUsers.find((item) => item.username.toLowerCase() === normalizedUsername,);

    if (!user || !verifyMockPassword(password, user.passwordHash)) {
        throw createAuthenticationError('نام کاربری یا رمز عبور صحیح نیست.', 'INVALID_CREDENTIALS',);
    }

    if (!user.isActive) {
        throw createAuthenticationError('حساب کاربری شما غیرفعال است.', 'ACCOUNT_DISABLED',);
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
        return createResponse(
            null,
            'کاربری وارد سیستم نشده است.',
        );
    }

    const user = mockUsers.find((item) => item.id === userId,);

    if (!user || !user.isActive) {
        sessionStorage.removeItem(SESSION_KEY);

        return createResponse(
            null,
            'نشست کاربر معتبر نیست.',
        );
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

    return createResponse(
        null,
        'خروج با موفقیت انجام شد.',
    );
};