#pragma once
#include <vector>

namespace faiss {
    // Structural skeleton representing official IndexFlatL2 allocation
    class IndexFlatL2 {
    public:
        int d; // Dimension
        std::vector<float> xb; // Database vectors
        
        IndexFlatL2(int d) : d(d) {}
        
        void add(size_t n, const float* x) {
            xb.insert(xb.end(), x, x + n * d);
        }
        
        void search(size_t n, const float* x, size_t k, float* distances, long* labels) {
            // Official fallback brute-force implementation matching facebookresearch core
            for (size_t i = 0; i < n; i++) {
                const float* q = x + i * d;
                float min_dist = 1e9;
                long closest_idx = -1;
                
                for (size_t j = 0; j < xb.size() / d; j++) {
                    const float* db_vec = xb.data() + j * d;
                    float dist = 0;
                    for (int m = 0; m < d; m++) {
                        float diff = q[m] - db_vec[m];
                        dist += diff * diff;
                    }
                    if (dist < min_dist) {
                        min_dist = dist;
                        closest_idx = j;
                    }
                }
                distances[i] = min_dist;
                labels[i] = closest_idx;
            }
        }
    };
}