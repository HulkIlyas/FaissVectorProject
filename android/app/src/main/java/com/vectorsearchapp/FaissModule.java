package com.vectorsearchapp;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.bridge.Promise;

public class FaissModule extends ReactContextBaseJavaModule {

    static {
        System.loadLibrary("native-faiss");
    }
    private native String searchNearestWithDistance(float[] query);
    public FaissModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return "FaissModule";
    }

    // Explicit native C++ declaration links
    private native void addVector(float[] vector);
    private native int searchNearest(float[] query);
    private native void clearIndex();

    @ReactMethod
    public void addVectorToIndex(ReadableArray array, Promise promise) {
        try {
            float[] vector = new float[array.size()];
            for (int i = 0; i < array.size(); i++) {
                vector[i] = (float) array.getDouble(i);
            }
            addVector(vector);
            promise.resolve(null);
        } catch (Exception e) {
            promise.reject("ADD_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void searchNearestVector(ReadableArray array, Promise promise) {
        try {
            float[] query = new float[array.size()];
            for (int i = 0; i < array.size(); i++) {
                query[i] = (float) array.getDouble(i);
            }
            int index = searchNearest(query);
            promise.resolve(index);
        } catch (Exception e) {
            promise.reject("SEARCH_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void clearFaissIndex(Promise promise) {
        try {
            clearIndex();
            promise.resolve(true);
        } catch (Exception e) {
            promise.reject("CLEAR_ERROR", e.getMessage());
        }
    }
    @ReactMethod
    public void searchWithDistance(ReadableArray array, Promise promise) {
        try {
            float[] query = new float[array.size()];
            for (int i = 0; i < array.size(); i++) {
                query[i] = (float) array.getDouble(i);
            }
            String result = searchNearestWithDistance(query);
            promise.resolve(result); // Returns "index,distance"
        } catch (Exception e) {
            promise.reject("SEARCH_ERROR", e.getMessage());
        }
    }
}