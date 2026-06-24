import {NativeModules} from 'react-native';

const {FaissModule} = NativeModules;

export const addVectorToIndex = (vector: number[]): Promise<void> => {
  return FaissModule.addVectorToIndex(vector);
};

export const clearFaissIndex = (): Promise<boolean> => {
  return FaissModule.clearFaissIndex();
};

// Replaces the old separate search and distance functions with a high-performance variant
export const searchNearestVector = async (
  vector: number[],
): Promise<{index: number; distance: number}> => {
  const resultString: string = await FaissModule.searchWithDistance(vector);
  const [indexStr, distanceStr] = resultString.split(',');

  return {
    index: parseInt(indexStr, 10),
    distance: parseFloat(distanceStr),
  };
};
