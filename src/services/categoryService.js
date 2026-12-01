
import { mockCategories } from '../mock/categories';
import { mockProducts } from '../mock/products';
import { mockUsers } from '../mock/users';

// Create Response
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// Create Error
const createCategoryError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined);
    error.code = code;

    return error;
};

// Normalize Text
const normalizeText = (value) => value.trim().toLowerCase();

// Validate ID
const validateId = (id, entity = 'CATEGORY') => {
    const normalizedId = Number(id);

    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
        throw createCategoryError(`شناسه ${entity} نامعتبر است.`, `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

// Get Next ID
const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

// Find Category By ID
const findCategoryById = (categoryId) =>
    mockCategories.find((category) => category.id === categoryId);

// Validate Category Exists
const validateCategoryExists = (categoryId) => {
    const category = findCategoryById(categoryId);

    if (!category) {
        throw createCategoryError('دسته‌بندی موردنظر یافت نشد.', 'CATEGORY_NOT_FOUND',);
    }

    return category;
};

// Validate Actor ID
const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'USER');

    const userExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!userExists) {
        throw createCategoryError(
            'کاربر ثبت‌کننده یا ویرایش‌کننده یافت نشد.',
            'USER_NOT_FOUND',
        );
    }

    return normalizedActorId;
};

// Update Category Audit
const updateCategoryAudit = (category, actorId) => {
    category.updatedBy = actorId;
    category.updatedAt = new Date().toISOString();
};

// Get Category Product Count
const getCategoryProductCount = (categoryId) =>
    mockProducts.filter((product) => product.categoryId === categoryId,).length;

// Get Category With Product Count
const getCategoryWithProductCount = (category) => ({
    ...category,
    productCount: getCategoryProductCount(category.id),
});

// Validate Category Name
const validateCategoryName = (name, excludeCategoryId = null) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw createCategoryError('نام دسته‌بندی الزامی است.', 'INVALID_CATEGORY_NAME',);
    }

    const normalizedName = normalizeText(name);

    const duplicateCategory = mockCategories.find(
        (category) =>
            category.id !== excludeCategoryId &&
            normalizeText(category.name) === normalizedName,
    );

    if (duplicateCategory) {
        throw createCategoryError('این نام دسته‌بندی قبلاً ثبت شده است.', 'DUPLICATE_CATEGORY_NAME',);
    }

    return name.trim();
};

// Validate Category Description
const validateCategoryDescription = (description) => {
    if (typeof description !== 'string') {
        throw createCategoryError(
            'توضیحات دسته‌بندی باید از نوع رشته باشد.',
            'INVALID_CATEGORY_DESCRIPTION',
        );
    }

    return description.trim();
};

// Validate Payload
const validatePayload = (payload) => {
    if (
        payload === null ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createCategoryError(
            'اطلاعات ارسالی دسته‌بندی نامعتبر است.',
            'INVALID_CATEGORY_PAYLOAD',
        );
    }
};

// Get Categories
export const getCategories = async ({
    search = '',
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
} = {}) => {

    if (typeof search !== 'string') {
        throw createCategoryError('عبارت جست‌وجو باید از نوع رشته باشد.', 'INVALID_SEARCH',);
    }

    let categories = mockCategories.map(getCategoryWithProductCount,);

    // Search
    if (search.trim()) {
        const normalizedSearch = normalizeText(search);

        categories = categories.filter(
            (category) =>
                normalizeText(category.name).includes(normalizedSearch) ||
                normalizeText(category.description).includes(normalizedSearch),
        );
    }

    // Sort
    // Sort
    const allowedSortFields = [
        'id',
        'name',
        'productCount',
        'createdAt',
        'updatedAt',
    ];

    if (allowedSortFields.includes(sortBy)) {
        categories.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            // Keep empty values at the end in both sort directions
            const isEmptyA = valueA === null || valueA === undefined;
            const isEmptyB = valueB === null || valueB === undefined;

            if (isEmptyA && isEmptyB) return 0;
            if (isEmptyA) return 1;
            if (isEmptyB) return -1;

            let comparison = 0;

            if (typeof valueA === 'string' && typeof valueB === 'string') {
                comparison = valueA.localeCompare(valueB);
            } else {
                comparison = valueA - valueB;
            }

            return sortOrder === 'asc' ? comparison : -comparison;
        });
    }

    // Pagination
    const normalizedPage = Math.max(1, Math.floor(Number(page) || 1));
    const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

    const total = categories.length;
    const totalPages = Math.ceil(total / normalizedPageSize);

    const startIndex = (normalizedPage - 1) * normalizedPageSize;

    categories = categories.slice(startIndex, startIndex + normalizedPageSize,);

    return createResponse(
        categories,
        '',
        {
            total,
            page: normalizedPage,
            pageSize: normalizedPageSize,
            totalPages,
        },
    );
};

// Get Category By ID
export const getCategoryById = async (categoryId) => {
    const normalizedCategoryId = validateId(categoryId);

    const category = validateCategoryExists(normalizedCategoryId);

    return createResponse(
        getCategoryWithProductCount(category),
    );
};

// Create Category
export const createCategory = async (payload = {}, actorId) => {
    validatePayload(payload);

    const name = validateCategoryName(payload.name);

    const description = validateCategoryDescription(
        payload.description === undefined ? '' : payload.description,
    );

    const createdBy = validateActorId(actorId);

    const timestamp = new Date().toISOString();

    const newCategory = {
        id: getNextId(mockCategories),
        name,
        description,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdBy,
        updatedBy: createdBy,
    };

    mockCategories.push(newCategory);

    return createResponse(
        getCategoryWithProductCount(newCategory),
        'دسته‌بندی با موفقیت ایجاد شد.',
    );
};

// Update Category
export const updateCategory = async (categoryId, payload = {}, actorId,) => {
    const normalizedCategoryId = validateId(categoryId);

    const category = validateCategoryExists(normalizedCategoryId);

    validatePayload(payload);

    const validatedData = {};

    if (payload.name !== undefined) {
        validatedData.name = validateCategoryName(payload.name, normalizedCategoryId,);
    }

    if (payload.description !== undefined) {
        validatedData.description = validateCategoryDescription(payload.description,);
    }

    // Check Actual Changes
    const hasChanges = Object.keys(validatedData).some(
        (key) => validatedData[key] !== category[key],
    );

    if (!hasChanges) {
        return createResponse(
            getCategoryWithProductCount(category),
            'تغییری در اطلاعات دسته‌بندی ایجاد نشد.',
        );
    }

    const updatedBy = validateActorId(actorId);

    Object.assign(category, validatedData);

    updateCategoryAudit(category, updatedBy);

    return createResponse(
        getCategoryWithProductCount(category),
        'دسته‌بندی با موفقیت ویرایش شد.',
    );
};

// Delete Category
export const deleteCategory = async (categoryId) => {
    const normalizedCategoryId = validateId(categoryId);

    validateCategoryExists(normalizedCategoryId);

    const productCount = getCategoryProductCount(normalizedCategoryId);

    if (productCount > 0) {
        throw createCategoryError(
            'امکان حذف دسته‌بندی دارای محصول وجود ندارد.',
            'CATEGORY_HAS_PRODUCTS',
        );
    }

    const categoryIndex = mockCategories.findIndex((item) => item.id === normalizedCategoryId,);

    const [deletedCategory] = mockCategories.splice(categoryIndex, 1,);

    return createResponse(
        getCategoryWithProductCount(deletedCategory),
        'دسته‌بندی با موفقیت حذف شد.',
    );
};
