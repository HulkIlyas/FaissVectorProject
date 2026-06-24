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

    public FaissModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return "FaissModule";
    }

    // Native binding methods
    public native void addVector(float[] vector);
    public native int searchNearest(float[] query);

    @ReactMethod
    public void populateVector(ReadableArray array, Promise promise) {
        float[] vector = new float[array.size()];
        for (int i = 0; i < array.size(); i++) {
            vector[i] = (float) array.getDouble(i);
        }
        addVector(vector);
        promise.resolve(true);
    }

    @ReactMethod
    public void queryVector(ReadableArray array, Promise promise) {
        float[] query = new float[array.size()];
        for (int i = 0; i < array.size(); i++) {
            query[i] = (float) array.getDouble(i);
        }
        int index = searchNearest(query);
        promise.resolve(index);
    }
}