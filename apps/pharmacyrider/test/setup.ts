jest.mock('react-native-maps', () => jest.requireActual('./maps-mock'));

jest.mock('expo-secure-store', () => {
  const memory = new Map<string, string>();
  return {
    getItemAsync: (key: string) => Promise.resolve(memory.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      memory.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      memory.delete(key);
      return Promise.resolve();
    },
  };
});
