import { NativeModules } from 'react-native';
const { FaissModule } = NativeModules;

export const addVectorToIndex = async (vector) => {
  return await FaissModule.populateVector(vector);
};

export const searchNearestVector = async (queryVector) => {
  return await FaissModule.queryVector(queryVector);
};