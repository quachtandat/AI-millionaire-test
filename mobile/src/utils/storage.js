import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@ai-millionaire/token';
let sessionToken = null;

export const storage = {
  async getToken() {
    return (await AsyncStorage.getItem(TOKEN_KEY)) || sessionToken;
  },
  async setToken(token, persist = true) {
    sessionToken = token;
    if (persist) await AsyncStorage.setItem(TOKEN_KEY, token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  },
  async clearToken() {
    sessionToken = null;
    await AsyncStorage.removeItem(TOKEN_KEY);
  },
};
