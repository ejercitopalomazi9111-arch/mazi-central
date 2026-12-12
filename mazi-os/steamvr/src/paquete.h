// MAZI · El paquete que manda MAZI HUB al driver (UDP a 127.0.0.1:47779), 60 veces por segundo.
// El teléfono arma los números (cabeza, manos, dedos, palancas) y la barra sólo los empaqueta: aquí no se calcula nada
// del teléfono. Todo en little-endian, floats de 32 bits. 220 bytes. Si cambia, cambia también `mazi-os/hub/src-tauri/src/steamvr.rs`.
#pragma once
#include <cstdint>

namespace mazi {

constexpr uint32_t kMagia = 0x31565A4D;   // "MZV1"
constexpr uint16_t kPuerto = 47779;

// botones de cada mano (bits)
enum : uint32_t {
	B_A = 1u << 0, B_A_TOQUE = 1u << 1, B_B = 1u << 2, B_B_TOQUE = 1u << 3, B_SISTEMA = 1u << 4,
	B_PALANCA = 1u << 5, B_PALANCA_TOQUE = 1u << 6, B_GATILLO = 1u << 7, B_GATILLO_TOQUE = 1u << 8, B_AGARRE_TOQUE = 1u << 9,
};

#pragma pack( push, 1 )
struct Mano
{
	uint32_t valida;      // 1 = el teléfono la ve (o la puso en reposo); 0 = ni la toques
	float puntos[ 12 ];   // muñeca, nudillo del índice, del medio y del meñique, en metros y en el mundo de SteamVR
	float dedos[ 5 ];     // qué tan cerrado está cada dedo, 0..1: pulgar, índice, medio, anular, meñique
	float gatillo;        // 0..1
	float agarre;         // 0..1
	float palanca[ 2 ];   // -1..1 (x a la derecha, y hacia adelante)
	uint32_t botones;
};
struct Paquete
{
	uint32_t magia;
	uint32_t numero;
	float cabeza[ 7 ];    // x, y, z, qx, qy, qz, qw
	Mano manos[ 2 ];      // 0 izquierda, 1 derecha
};
#pragma pack( pop )

static_assert( sizeof( Mano ) == 92, "la mano mide 92" );
static_assert( sizeof( Paquete ) == 220, "el paquete mide 220" );

}  // namespace mazi
