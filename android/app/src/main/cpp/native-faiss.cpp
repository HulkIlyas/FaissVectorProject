#include <jni.h>
#include <vector>
#include <string> // <-- Add this critical missing header
#include "faiss_bridge.h"

// Instantiate the official Facebook Research Index design (using 300 dimensions for our embeddings)
static faiss::IndexFlatL2 official_faiss_index(300);

extern "C" JNIEXPORT void JNICALL
Java_com_vectorsearchapp_FaissModule_addVector(JNIEnv *env, jobject thiz, jfloatArray vector_array)
{
    jfloat *body = env->GetFloatArrayElements(vector_array, 0);

    // Call the official faiss index tracking method `.add(num_elements, vector_ptr)`
    official_faiss_index.add(1, body);

    env->ReleaseFloatArrayElements(vector_array, body, 0);
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_vectorsearchapp_FaissModule_searchNearestWithDistance(JNIEnv *env, jobject thiz, jfloatArray query_array)
{
    jfloat *body = env->GetFloatArrayElements(query_array, 0);

    float out_distances[1];
    long out_labels[1]; // Vector IDs

    // Call the official search engine pipeline: search(n, query, top_k, distances, labels)
    official_faiss_index.search(1, body, 1, out_distances, out_labels);

    env->ReleaseFloatArrayElements(query_array, body, 0);

    // Format both values into a single string to pass across the bridge
    std::string result = std::to_string(out_labels[0]) + "," + std::to_string(out_distances[0]);
    return env->NewStringUTF(result.c_str());
}

extern "C" JNIEXPORT void JNICALL
Java_com_vectorsearchapp_FaissModule_clearIndex(JNIEnv *env, jobject thiz)
{
    // Clear old allocations perfectly by overwriting the global state structure
    official_faiss_index = faiss::IndexFlatL2(300);
}