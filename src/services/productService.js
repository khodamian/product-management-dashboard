
import { mockProducts } from '../mock/products';
import { mockProductImages } from '../mock/productImages';
import { mockCategories } from '../mock/categories';
import { mockUsers } from '../mock/users';
import { compareValues } from '../utils/filtering/compareValues';

// Create a standardized service response
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// Create a standardized product error
const createProductError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined);
    error.code = code;

    return error;
};

// Normalize text values
const normalizeText = (value) => value.trim().toLowerCase();

// Validate and normalize an entity ID
const validateId = (id, entity = 'PRODUCT') => {
    const normalizedId = Number(id);

    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw createProductError(
            'شناسه واردشده معتبر نیست.',
            `INVALID_${entity}_ID`,
        );
    }

    return normalizedId;
};

// Generate the next available ID
const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

// Validate the structure of an input payload
const validatePayload = (payload, message, code) => {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createProductError(message, code);
    }
};

// Find a product by ID
const findProductById = (productId) => mockProducts.find((product) => product.id === productId);

// Find a product image by ID
const findProductImageById = (imageId) => mockProductImages.find((image) => image.id === imageId);

// Get all images belonging to a product
const getProductImages = (productId) => mockProductImages.filter((image) => image.productId === productId);

// Get the primary image URL of a product
const getPrimaryProductImage = (productId) => {
    const primaryImage = mockProductImages.find(
        (image) => image.productId === productId && image.isPrimary === true,
    );

    return primaryImage?.imageUrl ?? null;
};

// Add the primary image URL to product data
const getProductWithPrimaryImage = (product) => ({
    ...product,
    primaryImage: getPrimaryProductImage(product.id),
});

// Add all images and the primary image URL to product data
const getProductWithImages = (product) => ({
    ...getProductWithPrimaryImage(product),
    images: getProductImages(product.id),
});

// Validate that a product exists
const validateProductExists = (productId) => {
    const product = findProductById(productId);

    if (!product) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    return product;
};

// Validate the user performing the operation
const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'USER');

    const userExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!userExists) {
        throw createProductError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'USER_NOT_FOUND',);
    }

    return normalizedActorId;
};

// Update product audit information
const updateProductAudit = (product, actorId) => {
    product.updatedBy = actorId;
    product.updatedAt = new Date().toISOString();
};

// Validate a category ID
const validateCategoryId = (categoryId) => {
    const normalizedCategoryId = validateId(categoryId, 'CATEGORY');

    const categoryExists = mockCategories.some((category) => category.id === normalizedCategoryId,);

    if (!categoryExists) {
        throw createProductError('دسته‌بندی انتخاب‌شده وجود ندارد.', 'CATEGORY_NOT_FOUND',);
    }

    return normalizedCategoryId;
};

// Validate a product name and prevent duplicates
const validateProductName = (name, excludedProductId = null) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw createProductError('نام محصول الزامی است.', 'INVALID_PRODUCT_NAME',);
    }

    const normalizedName = normalizeText(name);

    const duplicateProduct = mockProducts.find(
        (product) =>
            product.id !== excludedProductId &&
            normalizeText(product.name) === normalizedName,
    );

    if (duplicateProduct) {
        throw createProductError('محصولی با این نام قبلاً ثبت شده است.', 'DUPLICATE_PRODUCT_NAME',);
    }

    return name.trim();
};

// Validate a product code and prevent duplicates
const validateProductCode = (code, excludedProductId = null) => {
    if (typeof code !== 'string' || !code.trim()) {
        throw createProductError('کد محصول الزامی است.', 'INVALID_PRODUCT_CODE',);
    }

    const normalizedCode = normalizeText(code);

    const duplicateProduct = mockProducts.find(
        (product) => product.id !== excludedProductId && normalizeText(product.code) === normalizedCode,
    );

    if (duplicateProduct) {
        throw createProductError('محصولی با این کد قبلاً ثبت شده است.', 'DUPLICATE_PRODUCT_CODE',);
    }

    return code.trim();
};

// Validate a product description
const validateProductDescription = (description) => {
    if (typeof description !== 'string') {
        throw createProductError(
            'توضیحات محصول باید یک متن معتبر باشد.',
            'INVALID_PRODUCT_DESCRIPTION',
        );
    }

    return description.trim();
};

// Validate a product price
const validateProductPrice = (price) => {
    const normalizedPrice = Number(price);

    if (!Number.isInteger(normalizedPrice) || normalizedPrice <= 0) {
        throw createProductError(
            'قیمت محصول باید عددی معتبر و بزرگ‌تر از صفر باشد.',
            'INVALID_PRODUCT_PRICE',
        );
    }

    return normalizedPrice;
};

// Validate product stock quantity
const validateStockQuantity = (stockQuantity) => {
    const normalizedStockQuantity = Number(stockQuantity);

    if (!Number.isInteger(normalizedStockQuantity) || normalizedStockQuantity < 0) {
        throw createProductError(
            'موجودی محصول باید عدد صحیح و بزرگ‌تر یا مساوی صفر باشد.',
            'INVALID_STOCK_QUANTITY',
        );
    }

    return normalizedStockQuantity;
};

// Validate a product image URL
const validateImageUrl = (imageUrl) => {
    if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
        throw createProductError('تصویر محصول معتبر نیست.', 'INVALID_PRODUCT_IMAGE_URL',);
    }

    return imageUrl.trim();
};

// Set the primary image for a product
const setPrimaryImage = (imageId, productId) => {
    mockProductImages.forEach((image) => {
        if (image.productId === productId) {
            image.isPrimary = image.id === imageId;
        }
    });
};

// Promote the first remaining image to primary
const promoteFirstImage = (productId) => {
    const images = getProductImages(productId);

    if (images.length === 0) {
        return;
    }

    setPrimaryImage(images[0].id, productId);
};

// Get the products list
export const getProducts = async ({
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
        // Validate the search value
        if (typeof search !== 'string') {
            throw createProductError('عبارت جست‌وجو باید رشته باشد.', 'INVALID_SEARCH',);
        }

        // Validate the filter field
        const allowedFilterFields = [
            'id',
            'name',
            'code',
            'description',
            'category',
            'price',
            'stockQuantity',
            'inStock',
            'createdAt',
            'updatedAt',
        ];

        if (
            typeof filterBy !== 'string' ||
            (filterBy && !allowedFilterFields.includes(filterBy))
        ) {
            throw createProductError('فیلد انتخاب‌شده برای فیلتر معتبر نیست.', 'INVALID_FILTER_FIELD',);
        }

        // Add the primary image URL to each product
        let products = mockProducts.map(getProductWithPrimaryImage);

        // Apply general search
        const normalizedSearch = normalizeText(search);

        if (normalizedSearch) {
            products = products.filter((product) =>
                [product.name, product.code, product.description,].some(
                    (value) => String(value ?? '').toLowerCase().includes(normalizedSearch),
                ),
            );
        }

        // Apply the selected filter
        if (filterBy) {
            const allowedOperators = ['contains', 'equals', 'greaterThan', 'lessThan',];

            if (!allowedOperators.includes(filterOperator)) {
                throw createProductError('عملگر فیلتر معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (filterValue === '' || filterValue === null || filterValue === undefined) {
                throw createProductError('مقدار فیلتر الزامی است.', 'INVALID_FILTER_VALUE',);
            }

            // Filter by product ID
            if (filterBy === 'id') {
                if (filterOperator !== 'equals') {
                    throw createProductError(
                        'برای شناسه فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedId = Number(filterValue);

                if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
                    throw createProductError(
                        'شناسه فیلتر باید یک عدد صحیح مثبت باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product.id, normalizedId, filterOperator,),
                );
            }

            // Filter by price or stock quantity
            else if (['price', 'stockQuantity'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای فیلتر عددی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = Number(filterValue);

                if (!Number.isFinite(normalizedValue) || normalizedValue < 0) {
                    throw createProductError(
                        'مقدار فیلتر باید یک عدد معتبر و غیرمنفی باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product[filterBy], normalizedValue, filterOperator,),
                );
            }

            // Filter by stock availability
            else if (filterBy === 'inStock') {
                if (filterOperator !== 'equals') {
                    throw createProductError(
                        'برای وضعیت موجودی فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = String(filterValue).trim().toLowerCase();

                let inStockValue;

                if (['true', 'active', 'موجود'].includes(normalizedValue,)) {
                    inStockValue = true;
                } else if (['false', 'inactive', 'ناموجود'].includes(normalizedValue,)) {
                    inStockValue = false;
                } else {
                    throw createProductError('مقدار وضعیت موجودی معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                products = products.filter((product) =>
                    compareValues(product.stockQuantity > 0, inStockValue, filterOperator,),
                );
            }

            // Filter by category name
            else if (filterBy === 'category') {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای دسته‌بندی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const matchingCategoryIds = mockCategories
                    .filter((category) => compareValues(category.name, filterValue, filterOperator,),)
                    .map((category) => category.id);

                products = products.filter((product) => matchingCategoryIds.includes(product.categoryId),);
            }

            // Filter by creation or update date
            else if (['createdAt', 'updatedAt'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای تاریخ معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedTimestamp = Date.parse(filterValue);

                if (Number.isNaN(normalizedTimestamp)) {
                    throw createProductError('مقدار تاریخ فیلتر معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                products = products.filter((product) => {
                    const actualTimestamp = Date.parse(product[filterBy],);

                    return (
                        !Number.isNaN(actualTimestamp) &&
                        compareValues(actualTimestamp, normalizedTimestamp, filterOperator,)
                    );
                });
            }

            // Filter by text fields
            else {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای فیلتر متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product[filterBy], filterValue, filterOperator,),);
            }
        }

        // Validate the sorting field
        const allowedSortFields = ['id', 'name', 'code', 'price', 'stockQuantity', 'createdAt', 'updatedAt',];

        if (!allowedSortFields.includes(sortBy)) {
            throw createProductError('فیلد مرتب‌سازی معتبر نیست.', 'INVALID_SORT_FIELD',);
        }

        // Validate the sorting order
        if (!['asc', 'desc'].includes(sortOrder)) {
            throw createProductError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
        }

        // Sort products
        products.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            const isEmptyA = valueA === null || valueA === undefined;

            const isEmptyB = valueB === null || valueB === undefined;

            if (isEmptyA && isEmptyB) return 0;
            if (isEmptyA) return 1;
            if (isEmptyB) return -1;

            const comparison = valueA < valueB ? -1 : valueA > valueB ? 1 : 0;

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // Apply pagination
        const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

        const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

        const total = products.length;
        const totalPages = Math.ceil(total / normalizedPageSize);

        const startIndex = (normalizedPage - 1) * normalizedPageSize;

        products = products.slice(startIndex, startIndex + normalizedPageSize,);

        return createResponse(
            products,
            'فهرست محصولات با موفقیت دریافت شد.',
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

        throw createProductError('دریافت فهرست محصولات با خطا مواجه شد.', 'GET_PRODUCTS_FAILED', error,);
    }
};

// Get a product by ID
export const getProductById = async (productId) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول دریافت شد.',
    );
};

// Get products by category ID
export const getProductsByCategoryId = async (categoryId, options = {},) => {
    const normalizedCategoryId = validateCategoryId(categoryId);

    const category = mockCategories.find((item) => item.id === normalizedCategoryId,);

    return getProducts({
        ...options,
        filterBy: 'category',
        filterOperator: 'equals',
        filterValue: category.name,
    });
};

// Create a product
export const createProduct = async (payload = {}, actorId) => {
    validatePayload(payload, 'اطلاعات محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);

    // Validate input fields
    const name = validateProductName(payload.name);
    const code = validateProductCode(payload.code);

    const description =
        payload.description === undefined
            ? ''
            : validateProductDescription(payload.description);

    const categoryId = validateCategoryId(payload.categoryId);
    const price = validateProductPrice(payload.price);
    const stockQuantity = validateStockQuantity(payload.stockQuantity,);

    const createdBy = validateActorId(actorId);

    const timestamp = new Date().toISOString();

    const newProduct = {
        id: getNextId(mockProducts),
        name,
        code,
        description,
        categoryId,
        price,
        stockQuantity,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdBy,
        updatedBy: createdBy,
    };

    mockProducts.push(newProduct);

    return createResponse(
        getProductWithImages(newProduct),
        'محصول با موفقیت ایجاد شد.',
    );
};

// Update a product
export const updateProduct = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    validatePayload(payload, 'اطلاعات ویرایش محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);

    // Validate the provided fields
    const validatedData = {};

    if (payload.name !== undefined) {
        validatedData.name = validateProductName(payload.name, normalizedProductId,);
    }

    if (payload.code !== undefined) {
        validatedData.code = validateProductCode(payload.code, normalizedProductId,);
    }

    if (payload.description !== undefined) {
        validatedData.description = validateProductDescription(payload.description,);
    }

    if (payload.categoryId !== undefined) {
        validatedData.categoryId = validateCategoryId(payload.categoryId,);
    }

    if (payload.price !== undefined) {
        validatedData.price = validateProductPrice(payload.price);
    }

    if (payload.stockQuantity !== undefined) {
        validatedData.stockQuantity = validateStockQuantity(payload.stockQuantity,);
    }

    // Check whether any actual changes exist
    const hasChanges = Object.keys(validatedData).some((key) => validatedData[key] !== product[key],);

    if (!hasChanges) {
        return createResponse(
            getProductWithImages(product),
            'تغییری در اطلاعات محصول ایجاد نشد.',
        );
    }

    const updatedBy = validateActorId(actorId);

    Object.assign(product, validatedData);

    updateProductAudit(product, updatedBy);

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول با موفقیت ویرایش شد.',
    );
};

// Delete a product and its associated images
export const deleteProduct = async (productId) => {
    const normalizedProductId = validateId(productId);

    validateProductExists(normalizedProductId);

    const productIndex = mockProducts.findIndex((item) => item.id === normalizedProductId,);

    const [deletedProduct] = mockProducts.splice(productIndex, 1);

    // Remove all images associated with the product
    for (let i = mockProductImages.length - 1; i >= 0; i--) {
        if (mockProductImages[i].productId === normalizedProductId) {
            mockProductImages.splice(i, 1);
        }
    }

    return createResponse(
        deletedProduct,
        'محصول و تصاویر مرتبط با آن با موفقیت حذف شدند.',
    );
};

// Add an image to a product
export const addProductImage = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    validatePayload(payload, 'اطلاعات تصویر معتبر نیست.', 'INVALID_PRODUCT_IMAGE_PAYLOAD',);

    const productImages = getProductImages(normalizedProductId);

    if (productImages.length >= 5) {
        throw createProductError(
            'هر محصول حداکثر می‌تواند ۵ تصویر داشته باشد.',
            'PRODUCT_IMAGE_LIMIT_EXCEEDED',
        );
    }

    const imageUrl = validateImageUrl(payload.imageUrl);

    // Prevent duplicate images for the same product
    const duplicateImage = productImages.some((image) => image.imageUrl === imageUrl,);

    if (duplicateImage) {
        throw createProductError(
            'این تصویر قبلاً برای محصول ثبت شده است.',
            'DUPLICATE_PRODUCT_IMAGE',
        );
    }

    const updatedBy = validateActorId(actorId);

    // Make the first image the primary image automatically
    const isPrimary = productImages.length === 0;

    const newImage = {
        id: getNextId(mockProductImages),
        productId: normalizedProductId,
        imageUrl,
        isPrimary,
    };

    mockProductImages.push(newImage);

    updateProductAudit(product, updatedBy);

    return createResponse(
        newImage,
        'تصویر محصول با موفقیت اضافه شد.',
    );
};

// Delete a product image
export const deleteProductImage = async (imageId, actorId) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const image = findProductImageById(normalizedImageId);

    if (!image) {
        throw createProductError('تصویر موردنظر پیدا نشد.', 'PRODUCT_IMAGE_NOT_FOUND',);
    }

    const product = validateProductExists(image.productId);

    const updatedBy = validateActorId(actorId);

    const imageIndex = mockProductImages.findIndex((item) => item.id === normalizedImageId,);

    const wasPrimary = image.isPrimary;
    const productId = image.productId;

    const [deletedImage] = mockProductImages.splice(imageIndex, 1);

    // Promote the first remaining image if the primary image was deleted
    if (wasPrimary) {
        promoteFirstImage(productId);
    }

    updateProductAudit(product, updatedBy);

    return createResponse(
        deletedImage,
        'تصویر محصول با موفقیت حذف شد.',
    );
};

// Set the primary image of a product
export const setPrimaryProductImage = async (imageId, actorId,) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const image = findProductImageById(normalizedImageId);

    if (!image) {
        throw createProductError('تصویر موردنظر پیدا نشد.', 'PRODUCT_IMAGE_NOT_FOUND',);
    }

    const product = validateProductExists(image.productId);

    // Return early if the image is already primary
    if (image.isPrimary) {
        return createResponse(
            image,
            'این تصویر در حال حاضر تصویر اصلی محصول است.',
        );
    }

    const updatedBy = validateActorId(actorId);

    setPrimaryImage(image.id, image.productId);

    updateProductAudit(product, updatedBy);

    return createResponse(
        image,
        'تصویر اصلی محصول با موفقیت تغییر کرد.',
    );
};
