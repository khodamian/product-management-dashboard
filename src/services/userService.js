
import { mockUsers } from '../mock/users';
import { mockRoles } from '../mock/roles';
import { compareValues } from '../utils/filtering/compareValues';

// --------------------------------------------------
// Response & Error Helpers
// --------------------------------------------------

const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

const createUserError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined,);

    error.code = code;

    return error;
};

// --------------------------------------------------
// General Helpers
// --------------------------------------------------

const normalizeText = (value) => typeof value === 'string' ? value.trim() : '';

const normalizeSearchText = (value) => normalizeText(value).toLowerCase();

const getNextId = (items) => Math.max(0, ...items.map((item) => item.id)) + 1;

const validatePayload = (payload) => {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createUserError('ساختار اطلاعات ارسالی معتبر نیست.', 'INVALID_PAYLOAD',);
    }
};

const validateId = (id, entity = 'USER') => {
    if (id === undefined || id === null || id === '') {
        throw createUserError('شناسه واردشده معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    const normalizedId = Number(id);

    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
        throw createUserError('شناسه واردشده معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId);

    const actorExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!actorExists) {
        throw createUserError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'USER_NOT_FOUND',);
    }

    return normalizedActorId;
};

const validateUserExists = (userId) => {
    const normalizedUserId = validateId(userId);

    const user = mockUsers.find((item) => item.id === normalizedUserId,);

    if (!user) {
        throw createUserError('کاربر موردنظر پیدا نشد.', 'USER_NOT_FOUND',);
    }

    return user;
};

const updateAuditFields = (entity, actorId, now) => {
    entity.updatedBy = actorId;
    entity.updatedAt = now;
};

// --------------------------------------------------
// Safe User Output
// --------------------------------------------------

const getSafeUser = (user) => {
    if (!user) return null;

    const safeUser = { ...user };

    delete safeUser.passwordHash;

    return safeUser;
};

// --------------------------------------------------
// Role Helpers
// --------------------------------------------------

const normalizeRoleIds = (roleIds = []) => {
    if (!Array.isArray(roleIds)) {
        throw createUserError('ساختار نقش‌های انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_IDS',);
    }

    const normalizedRoleIds = roleIds.map(Number);

    if (normalizedRoleIds.some((roleId) => !Number.isInteger(roleId) || roleId <= 0,)) {
        throw createUserError(
            'شناسه یکی از نقش‌های انتخاب‌شده معتبر نیست.',
            'INVALID_ROLE_ID',
        );
    }

    return [...new Set(normalizedRoleIds)];
};

const validateRoleIds = (roleIds) => {
    const invalidRoleId = roleIds.find(
        (roleId) => !mockRoles.some((role) => role.id === roleId,),
    );

    if (invalidRoleId !== undefined) {
        throw createUserError(
            `نقش با شناسه ${invalidRoleId} وجود ندارد.`,
            'ROLE_NOT_FOUND',
        );
    }
};

const validateActiveUserForRoleAssignment = (isActive, addedRoleIds,) => {
    if (!isActive && addedRoleIds.length > 0) {
        throw createUserError(
            'امکان اختصاص نقش به کاربر غیرفعال وجود ندارد.',
            'INACTIVE_USER_ROLE_ASSIGNMENT',
        );
    }
};

const areRoleIdsEqual = (firstIds, secondIds) =>
    firstIds.length === secondIds.length &&
    firstIds.every((id) => secondIds.includes(id));

// --------------------------------------------------
// User Validation Helpers
// --------------------------------------------------

const validateUniqueFields = (data, excludedUserId = null,) => {
    const username = normalizeSearchText(data.username);
    const email = normalizeSearchText(data.email);

    const duplicateUsername = mockUsers.some(
        (user) =>
            user.id !== excludedUserId &&
            normalizeSearchText(user.username) === username,
    );

    if (duplicateUsername) {
        throw createUserError('این نام کاربری قبلاً ثبت شده است.', 'DUPLICATE_USERNAME',);
    }

    if (email) {
        const duplicateEmail = mockUsers.some(
            (user) =>
                user.id !== excludedUserId &&
                normalizeSearchText(user.email) === email,
        );

        if (duplicateEmail) {
            throw createUserError('این ایمیل قبلاً ثبت شده است.', 'DUPLICATE_EMAIL',);
        }
    }
};

// --------------------------------------------------
// Email Normalization
// --------------------------------------------------

const normalizeEmail = (email) => {
    if (typeof email !== 'string') {
        throw createUserError('ساختار ایمیل معتبر نیست.', 'INVALID_EMAIL',);
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
        return '';
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
        throw createUserError('ساختار ایمیل معتبر نیست.', 'INVALID_EMAIL',);
    }

    return normalizedEmail;
};

// --------------------------------------------------
// Iranian Phone Number Normalization
// --------------------------------------------------

const normalizePhoneNumber = (phoneNumber) => {
    if (typeof phoneNumber !== 'string') {
        throw createUserError('ساختار شماره تلفن معتبر نیست.', 'INVALID_PHONE_NUMBER',);
    }

    let normalizedPhone = phoneNumber
        .trim()
        .replace(/[۰-۹]/g, (digit) =>
            '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit),
        )
        .replace(/[٠-٩]/g, (digit) =>
            '٠١٢٣٤٥٦٧٨٩'.indexOf(digit),
        )
        .replace(/[\s()-]/g, '');

    if (!normalizedPhone) {
        return '';
    }

    if (normalizedPhone.startsWith('+989')) {
        normalizedPhone = `0${normalizedPhone.slice(3)}`;
    } else if (normalizedPhone.startsWith('00989')) {
        normalizedPhone = `0${normalizedPhone.slice(4)}`;
    } else if (/^9\d{9}$/.test(normalizedPhone)) {
        normalizedPhone = `0${normalizedPhone}`;
    }

    if (!/^09\d{9}$/.test(normalizedPhone)) {
        throw createUserError(
            'شماره تلفن همراه باید معتبر و متعلق به ایران باشد.',
            'INVALID_PHONE_NUMBER',
        );
    }

    return normalizedPhone;
};

// --------------------------------------------------
// User-Role Synchronization
// --------------------------------------------------

const syncUserRoles = (user, newRoleIds, actorId, now,) => {
    const oldRoleIds = [...user.roleIds];

    const removedRoleIds = oldRoleIds.filter((roleId) => !newRoleIds.includes(roleId),);

    const addedRoleIds = newRoleIds.filter((roleId) => !oldRoleIds.includes(roleId),);

    removedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (role && role.userIds.includes(user.id)) {
            role.userIds = role.userIds.filter((id) => id !== user.id,);

            updateAuditFields(role, actorId, now);
        }
    });

    addedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (role && !role.userIds.includes(user.id)) {
            role.userIds.push(user.id);

            updateAuditFields(role, actorId, now);
        }
    });

    user.roleIds = [...newRoleIds];
};

// --------------------------------------------------
// Get Users
// --------------------------------------------------

export const getUsers = async ({
    search = '',
    filterBy = '',
    filterOperator = 'contains',
    filterValue = '',
    page = 1,
    pageSize = 10,
    sortBy = 'id',
    sortOrder = 'asc',
} = {}) => {
    // Validate search
    if (typeof search !== 'string') {
        throw createUserError('عبارت جست‌وجو معتبر نیست.', 'INVALID_SEARCH',);
    }

    // Validate filter parameters
    if (
        typeof filterBy !== 'string' ||
        typeof filterValue !== 'string' ||
        typeof filterOperator !== 'string'
    ) {
        throw createUserError('اطلاعات فیلتر معتبر نیست.', 'INVALID_FILTER',);
    }

    const normalizedSearch = normalizeSearchText(search);
    const normalizedFilterBy = normalizeText(filterBy);
    const normalizedFilterValue = normalizeSearchText(filterValue);

    let users = [...mockUsers];

    // Search
    if (normalizedSearch) {
        users = users.filter((user) => {
            const searchableFields = [
                user.firstName,
                user.lastName,
                user.username,
                user.email,
                user.phoneNumber,
            ];

            return searchableFields.some((field) =>
                String(field ?? '').toLowerCase().includes(normalizedSearch),
            );
        });
    }

    // Filter
    if (normalizedFilterBy) {
        const allowedFilterFields = [
            'firstName',
            'lastName',
            'username',
            'email',
            'phoneNumber',
            'isActive',
            'role',
        ];

        if (!allowedFilterFields.includes(normalizedFilterBy)) {
            throw createUserError(
                'فیلد انتخاب‌شده برای فیلتر معتبر نیست.',
                'INVALID_FILTER_FIELD',
            );
        }

        if (normalizedFilterValue) {
            const allowedOperators = ['contains', 'equals'];

            if (!allowedOperators.includes(filterOperator)) {
                throw createUserError(
                    'عملگر انتخاب‌شده برای فیلتر معتبر نیست.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            // Filter by account status
            if (normalizedFilterBy === 'isActive') {
                if (filterOperator !== 'equals') {
                    throw createUserError(
                        'برای فیلتر وضعیت حساب فقط عملگر برابر با مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                let activeStatus;

                if (['فعال', 'active', 'true',].includes(normalizedFilterValue)) {
                    activeStatus = true;
                } else if (['غیرفعال', 'inactive', 'false',].includes(normalizedFilterValue)) {
                    activeStatus = false;
                } else {
                    throw createUserError(
                        'مقدار واردشده برای وضعیت حساب معتبر نیست.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                users = users.filter((user) => user.isActive === activeStatus,);
            }

            // Filter by role name
            else if (normalizedFilterBy === 'role') {
                const matchingRoleIds = mockRoles
                    .filter((role) => compareValues(role.name, normalizedFilterValue, filterOperator,),)
                    .map((role) => role.id);

                users = users.filter((user) =>
                    user.roleIds.some((roleId) => matchingRoleIds.includes(roleId),
                    ),
                );
            }

            // Filter by user fields
            else {
                users = users.filter((user) =>
                    compareValues(user[normalizedFilterBy], normalizedFilterValue, filterOperator,),
                );
            }
        }
    }

    // Sorting
    const allowedSortFields = [
        'id',
        'firstName',
        'lastName',
        'username',
        'email',
        'createdAt',
        'isActive',
    ];

    if (typeof sortBy !== 'string' || !allowedSortFields.includes(sortBy)) {
        throw createUserError(
            'فیلد انتخاب‌شده برای مرتب‌سازی معتبر نیست.',
            'INVALID_SORT_FIELD',
        );
    }

    if (!['asc', 'desc'].includes(sortOrder)) {
        throw createUserError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
    }

    users.sort((a, b) => {
        const valueA = a[sortBy];
        const valueB = b[sortBy];

        const isEmptyA = valueA === null || valueA === undefined;

        const isEmptyB = valueB === null || valueB === undefined;

        if (isEmptyA && isEmptyB) return 0;
        if (isEmptyA) return 1;
        if (isEmptyB) return -1;

        const comparison =
            typeof valueA === 'string' && typeof valueB === 'string'
                ? valueA.localeCompare(valueB)
                : valueA - valueB;

        return sortOrder === 'asc' ? comparison : -comparison;
    });

    // Pagination
    const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

    const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

    const total = users.length;

    const totalPages = Math.ceil(total / normalizedPageSize,);

    const startIndex = (normalizedPage - 1) * normalizedPageSize;

    const paginatedUsers = users.slice(startIndex, startIndex + normalizedPageSize,);

    return createResponse(
        paginatedUsers.map(getSafeUser),
        'فهرست کاربران دریافت شد.',
        {
            total,
            page: normalizedPage,
            pageSize: normalizedPageSize,
            totalPages,
        },
    );
};

// --------------------------------------------------
// Get User By ID
// --------------------------------------------------

export const getUserById = async (userId) => {
    const user = validateUserExists(userId);

    return createResponse(
        getSafeUser(user),
        'اطلاعات کاربر دریافت شد.',
    );
};

// --------------------------------------------------
// Create User
// --------------------------------------------------

export const createUser = async (payload = {}) => {
    validatePayload(payload);

    const {
        firstName,
        lastName,
        username,
        initialPassword,
        email = '',
        phoneNumber = '',
        profileImage = null,
        roleIds = [],
        isActive = true,
        actorId,
    } = payload;

    // Validate required fields
    if (
        typeof firstName !== 'string' ||
        !firstName.trim() ||
        typeof lastName !== 'string' ||
        !lastName.trim() ||
        typeof username !== 'string' ||
        !username.trim() ||
        typeof initialPassword !== 'string' ||
        !initialPassword.trim()
    ) {
        throw createUserError(
            'نام، نام خانوادگی، نام کاربری و رمز عبور اولیه الزامی هستند.',
            'REQUIRED_FIELDS',
        );
    }

    // Validate account status
    if (typeof isActive !== 'boolean') {
        throw createUserError('وضعیت حساب کاربری معتبر نیست.', 'INVALID_USER_STATUS',);
    }

    // Normalize user information
    const normalizedUsername = normalizeSearchText(username);

    const normalizedEmail = normalizeEmail(email);

    const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);

    // Validate unique fields
    validateUniqueFields({ username: normalizedUsername, email: normalizedEmail, });

    // Validate roles
    const normalizedRoleIds = normalizeRoleIds(roleIds);

    validateRoleIds(normalizedRoleIds);

    validateActiveUserForRoleAssignment(isActive, normalizedRoleIds,);

    // Validate actor before mutation
    const createdBy = validateActorId(actorId);

    const now = new Date().toISOString();

    // Create user
    const newUser = {
        id: getNextId(mockUsers),

        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: normalizedUsername,

        // Mock environment only
        passwordHash: `mock-hash-${initialPassword}`,

        email: normalizedEmail,
        phoneNumber: normalizedPhoneNumber,
        profileImage,

        roleIds: [],

        isActive,
        mustChangePassword: true,

        createdAt: now,
        updatedAt: now,

        createdBy,
        updatedBy: createdBy,
    };

    // Add user
    mockUsers.push(newUser);

    // Synchronize user-role relationships
    syncUserRoles(newUser, normalizedRoleIds, createdBy, now,);

    return createResponse(
        getSafeUser(newUser),
        'کاربر جدید با موفقیت ایجاد شد.',
    );
};

// --------------------------------------------------
// Update User
// --------------------------------------------------

export const updateUser = async (userId, payload = {}) => {
    validatePayload(payload);

    const user = validateUserExists(userId);

    const {
        firstName,
        lastName,
        username,
        email,
        phoneNumber,
        profileImage,
        roleIds,
        isActive,
        mustChangePassword,
        actorId,
    } = payload;

    const updates = {};

    // Validate first name
    if (firstName !== undefined) {
        if (typeof firstName !== 'string' || !firstName.trim()) {
            throw createUserError('نام کاربر نمی‌تواند خالی باشد.', 'INVALID_FIRST_NAME',);
        }

        updates.firstName = firstName.trim();
    }

    // Validate last name
    if (lastName !== undefined) {
        if (typeof lastName !== 'string' || !lastName.trim()) {
            throw createUserError('نام خانوادگی نمی‌تواند خالی باشد.', 'INVALID_LAST_NAME',);
        }

        updates.lastName = lastName.trim();
    }

    // Validate username
    if (username !== undefined) {
        if (typeof username !== 'string' || !username.trim()) {
            throw createUserError('نام کاربری نمی‌تواند خالی باشد.', 'INVALID_USERNAME',);
        }

        updates.username = normalizeSearchText(username);
    }

    // Validate email
    if (email !== undefined) {
        updates.email = normalizeEmail(email);
    }

    // Validate phone number
    if (phoneNumber !== undefined) {
        updates.phoneNumber =
            normalizePhoneNumber(phoneNumber);
    }

    // Update profile image
    if (profileImage !== undefined) {
        updates.profileImage = profileImage;
    }

    // Validate account status
    if (isActive !== undefined) {
        if (typeof isActive !== 'boolean') {
            throw createUserError('وضعیت حساب کاربری معتبر نیست.', 'INVALID_USER_STATUS',);
        }

        updates.isActive = isActive;
    }

    // Validate password change status
    if (mustChangePassword !== undefined) {
        if (typeof mustChangePassword !== 'boolean') {
            throw createUserError(
                'وضعیت تغییر رمز عبور معتبر نیست.',
                'INVALID_PASSWORD_CHANGE_STATUS',
            );
        }

        updates.mustChangePassword = mustChangePassword;
    }

    // Validate new roles
    let normalizedRoleIds;

    if (roleIds !== undefined) {
        normalizedRoleIds = normalizeRoleIds(roleIds);

        validateRoleIds(normalizedRoleIds);
    }

    // Validate unique username and email
    validateUniqueFields(
        {
            username: updates.username ?? user.username,
            email: updates.email ?? user.email,
        },
        user.id,
    );

    // Check role changes
    const rolesChanged =
        normalizedRoleIds !== undefined &&
        !areRoleIdsEqual(user.roleIds, normalizedRoleIds);

    // Check user field changes
    const userFieldsChanged = Object.keys(updates).some(
        (key) => updates[key] !== user[key],
    );

    const hasChanges = userFieldsChanged || rolesChanged;

    // Apply changes only when actual changes exist
    if (hasChanges) {
        const effectiveIsActive = updates.isActive ?? user.isActive;

        // Validate newly assigned roles
        if (rolesChanged) {
            const addedRoleIds = normalizedRoleIds.filter((roleId) => !user.roleIds.includes(roleId),);

            validateActiveUserForRoleAssignment(effectiveIsActive, addedRoleIds,);
        }

        // Validate actor before mutation
        const updatedBy = validateActorId(actorId);

        const now = new Date().toISOString();

        // Synchronize role relationships
        if (rolesChanged) {
            syncUserRoles(user, normalizedRoleIds, updatedBy, now,);
        }

        // Apply user changes
        Object.assign(user, updates);

        // Update audit fields
        updateAuditFields(user, updatedBy, now);
    }

    return createResponse(
        getSafeUser(user),
        'اطلاعات کاربر با موفقیت ویرایش شد.',
    );
};

// --------------------------------------------------
// Update User Status
// --------------------------------------------------

export const updateUserStatus = async (userId, isActive, actorId,) => {
    if (typeof isActive !== 'boolean') {
        throw createUserError('وضعیت حساب کاربری معتبر نیست.', 'INVALID_USER_STATUS',);
    }

    return updateUser(userId, { isActive, actorId, });
};

// --------------------------------------------------
// Delete User
// --------------------------------------------------

export const deleteUser = async (userId, actorId) => {
    const normalizedUserId = validateId(userId);

    const userIndex = mockUsers.findIndex((item) => item.id === normalizedUserId,);

    if (userIndex === -1) {
        throw createUserError('کاربر موردنظر پیدا نشد.', 'USER_NOT_FOUND',);
    }

    // Validate actor before mutation
    const deletedBy = validateActorId(actorId);

    const deletedUser = mockUsers[userIndex];

    const now = new Date().toISOString();

    // Remove user-role relationships
    const oldRoleIds = [...deletedUser.roleIds];

    oldRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (role && role.userIds.includes(deletedUser.id)) {
            role.userIds = role.userIds.filter((id) => id !== deletedUser.id,);

            updateAuditFields(role, deletedBy, now);
        }
    });

    // Delete user after relationship synchronization
    mockUsers.splice(userIndex, 1);

    return createResponse(
        { id: deletedUser.id },
        'کاربر با موفقیت حذف شد.',
    );
};
