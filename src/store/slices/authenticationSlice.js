
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import {
    login as loginService,
    getCurrentUser as getCurrentUserService,
    logout as logoutService,
} from '../../services/authenticationService';

// Error Helper
const getErrorPayload = (error) => ({
    message: error.message || 'An unexpected authentication error occurred.',
    code: error.code || 'AUTHENTICATION_ERROR',
});

// Async Thunks

// Login
export const loginUser = createAsyncThunk(
    'authentication/login',
    async (credentials, { rejectWithValue }) => {
        try {
            const response = await loginService(credentials);
            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorPayload(error));
        }
    }
);

// Initialize Authentication
export const initializeAuth = createAsyncThunk(
    'authentication/initialize',
    async (_, { rejectWithValue }) => {
        try {
            const response = await getCurrentUserService();
            return response.data;
        } catch (error) {
            return rejectWithValue(getErrorPayload(error));
        }
    }
);

// Logout
export const logoutUser = createAsyncThunk(
    'authentication/logout',
    async (_, { rejectWithValue }) => {
        try {
            await logoutService();
            return null;
        } catch (error) {
            return rejectWithValue(getErrorPayload(error));
        }
    }
);

// Initial State
const initialState = {
    user: null,
    loading: false,
    error: null,
    initialized: false,
};

// Authentication Slice
const authenticationSlice = createSlice({
    name: 'authentication',
    initialState,

    reducers: {
        clearAuthError: (state) => {
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder

            // Login
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.user = action.payload;
                state.initialized = true;
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || {
                    message: action.error.message,
                    code: action.error.code,
                }; //خطاهای پیش‌بینی‌نشده
            })

            // Initialize Authentication
            .addCase(initializeAuth.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(initializeAuth.fulfilled, (state, action) => {
                state.loading = false;
                state.user = action.payload;
                state.initialized = true;
                state.error = null;
            })
            .addCase(initializeAuth.rejected, (state, action) => {
                state.loading = false;
                state.user = null;
                state.initialized = true;
                state.error = action.payload || {
                    message: action.error.message,
                    code: action.error.code,
                };
            })

            // Logout
            .addCase(logoutUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(logoutUser.fulfilled, (state) => {
                state.loading = false;
                state.user = null;
                state.initialized = true;
                state.error = null;
            })
            .addCase(logoutUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || {
                    message: action.error.message,
                    code: action.error.code,
                };
            });
    },
});

export const { clearAuthError } = authenticationSlice.actions;

export default authenticationSlice.reducer;
