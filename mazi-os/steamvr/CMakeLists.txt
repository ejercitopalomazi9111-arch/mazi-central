# El driver de SteamVR del Puente (driver_mazi.dll). Lo arma el flujo de MAZI HUB en una Windows de GitHub y va
# dentro del instalador de la barra.  cmake -B build -A x64 && cmake --build build --config Release
cmake_minimum_required(VERSION 3.16)
project(driver_mazi CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
add_library(driver_mazi SHARED src/driver.cpp src/mano_simulada.cpp)
target_include_directories(driver_mazi PRIVATE vendor/openvr src)
if(MSVC)
  target_compile_options(driver_mazi PRIVATE /utf-8 /W3)
  set_property(TARGET driver_mazi PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded")   # sin depender del runtime de VC instalado
  target_link_libraries(driver_mazi PRIVATE ws2_32)
endif()
set_target_properties(driver_mazi PROPERTIES PREFIX "")
add_custom_command(TARGET driver_mazi POST_BUILD
  COMMAND ${CMAKE_COMMAND} -E make_directory ${CMAKE_SOURCE_DIR}/mazi/bin/win64
  COMMAND ${CMAKE_COMMAND} -E copy $<TARGET_FILE:driver_mazi> ${CMAKE_SOURCE_DIR}/mazi/bin/win64/)
