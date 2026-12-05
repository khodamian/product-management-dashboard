
import { mockCategories } from '../mock/categories';
import { mockProducts } from '../mock/products';
import { mockUsers } from '../mock/users';
import { compareValues } from '../utils/filtering/compareValues';

// ایجاد پاسخ استاندارد سرویس
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// ایجاد خطای استاندارد سرویس
const createCategoryError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined);
    error.code = code;

    return error;
};

// نرمال‌سازی متن
const normalizeText = (value) => value.trim().toLowerCase();

// اعتبارسنجی شناسه
const validateId = (id, entity = 'CATEGORY') => {
    const normalizedId = Number(id);

    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw createCategoryError(`شناسه ${entity} نامعتبر است.`, `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

// دریافت شناسه بعدی
const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

// جست‌وجوی دسته‌بندی بر اساس شناسه
const findCategoryById = (categoryId) =>
    mockCategories.find((category) => category.id === categoryId);

// اعتبارسنجی وجود دسته‌بندی
const validateCategoryExists = (categoryId) => {
    const category = findCategoryById(categoryId);

    if (!category) {
        throw createCategoryError('دسته‌بندی موردنظر یافت نشد.', 'CATEGORY_NOT_FOUND',);
    }

    return category;
};

// اعتبارسنجی کاربر انجام‌دهنده عملیات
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

// به‌روزرسانی اطلاعات Audit
const updateCategoryAudit = (category, actorId) => {
    category.updatedBy = actorId;
    category.updatedAt = new Date().toISOString();
};

// دریافت تعداد محصولات یک دسته‌بندی
const getCategoryProductCount = (categoryId) =>
    mockProducts.filter((product) => product.categoryId === categoryId,).length;

// افزودن تعداد محصولات به اطلاعات دسته‌بندی
const getCategoryWithProductCount = (category) => ({
    ...category,
    productCount: getCategoryProductCount(category.id),
});

// اعتبارسنجی نام دسته‌بندی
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

// اعتبارسنجی توضیحات دسته‌بندی
const validateCategoryDescription = (description) => {
    if (typeof description !== 'string') {
        throw createCategoryError(
            'توضیحات دسته‌بندی باید از نوع رشته باشد.',
            'INVALID_CATEGORY_DESCRIPTION',
        );
    }

    return description.trim();
};

// اعتبارسنجی ساختار اطلاعات ارسالی
const validatePayload = (payload) => {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createCategoryError('اطلاعات ارسالی دسته‌بندی نامعتبر است.', 'INVALID_CATEGORY_PAYLOAD',);
    }
};

// دریافت فهرست دسته‌بندی‌ها
export const getCategories = async ({
    search = '',
    filterBy = '',
    filterOperator = 'contains',
    filterValue = '',
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
} = {}) => {
    try {
        if (typeof search !== 'string') {
            throw createCategoryError('عبارت جست‌وجو باید از نوع رشته باشد.', 'INVALID_SEARCH',);
        }

        const allowedFilterFields = [
            'id',
            'name',
            'description',
            'productCount',
            'createdAt',
            'updatedAt',
        ];

        if (typeof filterBy !== 'string' || (filterBy && !allowedFilterFields.includes(filterBy))) {
            throw createCategoryError('فیلد انتخاب‌شده برای فیلتر معتبر نیست.', 'INVALID_FILTER_FIELD',);
        }

        let categories = mockCategories.map(getCategoryWithProductCount,);

        // جست‌وجو
        const normalizedSearch = normalizeText(search);

        if (normalizedSearch) {
            categories = categories.filter(
                (category) =>
                    normalizeText(category.name).includes(normalizedSearch) ||
                    normalizeText(category.description).includes(normalizedSearch),
            );
        }

        // فیلتر
        if (filterBy) {
            const allowedOperators = [
                'contains',
                'equals',
                'greaterThan',
                'lessThan',
            ];

            if (!allowedOperators.includes(filterOperator)) {
                throw createCategoryError('عملگر فیلتر معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (filterValue === '' || filterValue === null || filterValue === undefined) {
                throw createCategoryError('مقدار فیلتر الزامی است.', 'INVALID_FILTER_VALUE',);
            }

            // فیلتر شناسه
            if (filterBy === 'id') {
                if (filterOperator !== 'equals') {
                    throw createCategoryError(
                        'برای شناسه فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedId = Number(filterValue);

                if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
                    throw createCategoryError(
                        'شناسه فیلتر باید یک عدد صحیح مثبت باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                categories = categories.filter((category) =>
                    compareValues(category.id, normalizedId, filterOperator,),
                );
            }

            // فیلتر تعداد محصولات
            else if (filterBy === 'productCount') {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createCategoryError(
                        'عملگر انتخاب‌شده برای تعداد محصولات معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = Number(filterValue);

                if (!Number.isInteger(normalizedValue) || normalizedValue < 0) {
                    throw createCategoryError(
                        'مقدار فیلتر باید یک عدد صحیح غیرمنفی باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                categories = categories.filter((category) =>
                    compareValues(category.productCount, normalizedValue, filterOperator,),
                );
            }

            // فیلتر تاریخ
            else if (['createdAt', 'updatedAt'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)
                ) {
                    throw createCategoryError(
                        'عملگر انتخاب‌شده برای تاریخ معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedTimestamp = Date.parse(filterValue);

                if (Number.isNaN(normalizedTimestamp)) {
                    throw createCategoryError('مقدار تاریخ فیلتر معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                categories = categories.filter((category) => {
                    const actualTimestamp = Date.parse(category[filterBy],);

                    return (
                        !Number.isNaN(actualTimestamp) &&
                        compareValues(actualTimestamp, normalizedTimestamp, filterOperator,)
                    );
                });
            }

            // فیلتر متنی
            else {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createCategoryError(
                        'عملگر انتخاب‌شده برای فیلتر متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                categories = categories.filter((category) =>
                    compareValues(category[filterBy], filterValue, filterOperator,),
                );
            }
        }

        // مرتب‌سازی
        const allowedSortFields = ['id', 'name', 'productCount', 'createdAt', 'updatedAt',];

        if (!allowedSortFields.includes(sortBy)) {
            throw createCategoryError('فیلد مرتب‌سازی معتبر نیست.', 'INVALID_SORT_FIELD',);
        }

        if (!['asc', 'desc'].includes(sortOrder)) {
            throw createCategoryError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
        }

        categories.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            const isEmptyA = valueA === null || valueA === undefined;

            const isEmptyB = valueB === null || valueB === undefined;

            // مقادیر خالی در هر دو جهت مرتب‌سازی در انتها قرار می‌گیرند
            if (isEmptyA && isEmptyB) return 0;
            if (isEmptyA) return 1;
            if (isEmptyB) return -1;

            const comparison = valueA < valueB ? -1 : valueA > valueB ? 1 : 0;

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // صفحه‌بندی
        const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

        const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

        const total = categories.length;
        const totalPages = Math.ceil(total / normalizedPageSize);

        const startIndex = (normalizedPage - 1) * normalizedPageSize;

        categories = categories.slice(startIndex, startIndex + normalizedPageSize,);

        return createResponse(
            categories,
            'فهرست دسته‌بندی‌ها با موفقیت دریافت شد.',
            {
                total,
                page: normalizedPage,
                pageSize: normalizedPageSize,
                totalPages,
            },
        );
    } catch (error) {
        if (error.code) {
            throw error;
        }

        throw createCategoryError(
            'دریافت فهرست دسته‌بندی‌ها با خطا مواجه شد.',
            'GET_CATEGORIES_FAILED',
            error,
        );
    }
};

// دریافت دسته‌بندی بر اساس شناسه
export const getCategoryById = async (categoryId) => {
    const normalizedCategoryId = validateId(categoryId);

    const category = validateCategoryExists(normalizedCategoryId);

    return createResponse(
        getCategoryWithProductCount(category),
    );
};

// ایجاد دسته‌بندی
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

// ویرایش دسته‌بندی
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

    // بررسی وجود تغییر واقعی
    const hasChanges = Object.keys(validatedData).some((key) => validatedData[key] !== category[key],);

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

// حذف دسته‌بندی
export const deleteCategory = async (categoryId) => {
    const normalizedCategoryId = validateId(categoryId);

    validateCategoryExists(normalizedCategoryId);

    const productCount = getCategoryProductCount(normalizedCategoryId,);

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
