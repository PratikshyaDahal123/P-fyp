import { createSlice } from '@reduxjs/toolkit';

const token = localStorage.getItem('nutritrack_token');
const user  = localStorage.getItem('nutritrack_user');

const initialState = {
  token: token || null,
  user:  user ? JSON.parse(user) : null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, { payload }) => {
      state.token = payload.token;
      state.user  = payload.user;
      localStorage.setItem('nutritrack_token', payload.token);
      localStorage.setItem('nutritrack_user',  JSON.stringify(payload.user));
    },
    updateUser: (state, { payload }) => {
      state.user = payload;
      localStorage.setItem('nutritrack_user', JSON.stringify(payload));
    },
    logout: (state) => {
      state.token = null;
      state.user  = null;
      localStorage.removeItem('nutritrack_token');
      localStorage.removeItem('nutritrack_user');
    },
  },
});

export const { setCredentials, updateUser, logout } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectCurrentUser  = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectIsLoggedIn   = (state) => !!state.auth.token;
export const selectIsAdmin      = (state) => state.auth.user?.role === 'admin';
export const selectIsDietitian  = (state) => state.auth.user?.role === 'dietitian';

// Aliases for convenience
export const selectUser = selectCurrentUser;
export const selectToken = selectCurrentToken;
