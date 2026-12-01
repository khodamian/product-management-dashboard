
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    login,
    getCurrentUser,
    isAuthenticated,
    logout,
} from '../../services/authenticationService';

import { mockUsers } from '../../mock/users';

const SESSION_KEY = 'product-dashboard-user-id';

const originalUsers = structuredClone(mockUsers);

// شبیه‌سازی sessionStorage
const sessionStorageMock = {
    storage: new Map(),

    getItem(key) {
        return this.storage.has(key)
            ? this.storage.get(key)
            : null;
    },

    setItem(key, value) {
        this.storage.set(key, String(value));
    },

    removeItem(key) {
        this.storage.delete(key);
    },

    clear() {
        this.storage.clear();
    },
};

// بازگرداندن اطلاعات اولیه
const restoreMockUsers = () => {
    mockUsers.splice(
        0,
        mockUsers.length,
        ...structuredClone(originalUsers),
    );
};

// دریافت کاربر معتبر
const getActiveUser = () => {
    return mockUsers.find((user) => user.isActive);
};

// دریافت کاربر غیرفعال
const getInactiveUser = () => {
    return mockUsers.find((user) => !user.isActive);
};

// ساخت رمز عبور معتبر برای کاربر
const setUserPassword = (user, password = 'Test@123') => {
    user.passwordHash = `mock-hash-${password}`;

    return password;
};

// آماده‌سازی قبل از هر تست
beforeEach(() => {
    restoreMockUsers();

    sessionStorageMock.clear();

    vi.stubGlobal('sessionStorage', sessionStorageMock);
});

// پاک‌سازی محیط تست
afterEach(() => {
    vi.unstubAllGlobals();
});

describe('login', () => {
    it('should login successfully with valid credentials', async () => {
        const user = getActiveUser();
        const password = setUserPassword(user);

        const result = await login({
            username: user.username,
            password,
        });

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(user.id);
        expect(result.message).toBe('ورود با موفقیت انجام شد.');

        expect(result.data).not.toHaveProperty('passwordHash');

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBe(String(user.id));
    });

    it('should normalize username before login', async () => {
        const user = getActiveUser();
        const password = setUserPassword(user);

        const result = await login({
            username: `  ${user.username.toUpperCase()}  `,
            password,
        });

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(user.id);
    });

    it('should reject missing username', async () => {
        await expect(
            login({
                password: 'Test@123',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_CREDENTIALS',
        });
    });

    it('should reject missing password', async () => {
        const user = getActiveUser();

        await expect(
            login({
                username: user.username,
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_CREDENTIALS',
        });
    });

    it('should reject empty credentials', async () => {
        await expect(
            login({
                username: '',
                password: '',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_CREDENTIALS',
        });
    });

    it('should reject non-existing username', async () => {
        await expect(
            login({
                username: '__unknown_user__',
                password: 'Test@123',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_CREDENTIALS',
        });
    });

    it('should reject incorrect password', async () => {
        const user = getActiveUser();

        setUserPassword(user);

        await expect(
            login({
                username: user.username,
                password: 'WrongPassword',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_CREDENTIALS',
        });
    });

    it('should reject login for inactive user', async () => {
        const user = getInactiveUser();

        if (!user) {
            return;
        }

        const password = setUserPassword(user);

        await expect(
            login({
                username: user.username,
                password,
            }),
        ).rejects.toMatchObject({
            code: 'ACCOUNT_DISABLED',
        });

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });
});

describe('getCurrentUser', () => {
    it('should return null when no user is logged in', async () => {
        const result = await getCurrentUser();

        expect(result.success).toBe(true);
        expect(result.data).toBeNull();
        expect(result.message).toBe('کاربری وارد سیستم نشده است.');
    });

    it('should return current user successfully', async () => {
        const user = getActiveUser();

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await getCurrentUser();

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(user.id);
        expect(result.message).toBe('اطلاعات کاربر دریافت شد.');

        expect(result.data).not.toHaveProperty('passwordHash');
    });

    it('should remove invalid session when user does not exist', async () => {
        sessionStorage.setItem(SESSION_KEY, 999999);

        const result = await getCurrentUser();

        expect(result.success).toBe(true);
        expect(result.data).toBeNull();
        expect(result.message).toBe('نشست کاربر معتبر نیست.');

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });

    it('should remove session when current user is inactive', async () => {
        const user = getInactiveUser();

        if (!user) {
            return;
        }

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await getCurrentUser();

        expect(result.success).toBe(true);
        expect(result.data).toBeNull();
        expect(result.message).toBe('نشست کاربر معتبر نیست.');

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });

    it('should not expose passwordHash in user data', async () => {
        const user = getActiveUser();

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await getCurrentUser();

        expect(result.data).not.toHaveProperty('passwordHash');
    });
});

describe('isAuthenticated', () => {
    it('should return true when an active user is logged in', async () => {
        const user = getActiveUser();

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await isAuthenticated();

        expect(result).toBe(true);
    });

    it('should return false when no user is logged in', async () => {
        const result = await isAuthenticated();

        expect(result).toBe(false);
    });

    it('should return false when session belongs to inactive user', async () => {
        const user = getInactiveUser();

        if (!user) {
            return;
        }

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await isAuthenticated();

        expect(result).toBe(false);

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });

    it('should return false when session belongs to non-existing user', async () => {
        sessionStorage.setItem(SESSION_KEY, 999999);

        const result = await isAuthenticated();

        expect(result).toBe(false);

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });
});

describe('logout', () => {
    it('should logout successfully', async () => {
        const user = getActiveUser();

        sessionStorage.setItem(SESSION_KEY, user.id);

        const result = await logout();

        expect(result.success).toBe(true);
        expect(result.data).toBeNull();
        expect(result.message).toBe('خروج با موفقیت انجام شد.');

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });

    it('should logout successfully when no user is logged in', async () => {
        const result = await logout();

        expect(result.success).toBe(true);
        expect(result.data).toBeNull();

        expect(
            sessionStorage.getItem(SESSION_KEY),
        ).toBeNull();
    });
});
