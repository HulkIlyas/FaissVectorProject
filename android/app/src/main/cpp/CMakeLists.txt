cmake_minimum_required(VERSION 3.10.2)
project(NativeFaiss)

# Enforce standard optimization flags utilized by facebookresearch/faiss
set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} -O3 -Wall -std=c++17")

add_library(
    native-faiss
    SHARED
    native-faiss.cpp
)

target_include_directories(
    native-faiss
    PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}/faiss
)

find_library(log-lib log)
target_link_libraries(native-faiss ${log-lib})