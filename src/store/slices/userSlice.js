const initialState = {
    users: [],
    selectedUser: null,

    search: '',

    filter: {
        field: '',
        value: '',
    },

    pagination: {
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 0,
    },

    sorting: {
        sortBy: 'id',
        sortOrder: 'asc',
    },

    loading: false,
    error: null,
};