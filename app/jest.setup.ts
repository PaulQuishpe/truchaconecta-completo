// En las pruebas no hay teléfono: se usa la versión en memoria que trae AsyncStorage.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
