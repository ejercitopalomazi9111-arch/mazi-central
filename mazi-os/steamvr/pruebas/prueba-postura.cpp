// Prueba sin SteamVR: la postura del control que sale de cuatro puntos de la mano.
//   g++ -std=c++17 -Ivendor/openvr -Isrc pruebas/prueba-postura.cpp src/mano_simulada.cpp -o /tmp/pp && /tmp/pp
#include <cstdio>
#include <cstdlib>
#include <random>
#include "mano_simulada.h"
#include "paquete.h"
#include "postura.h"

using namespace mazi;
static int fallas = 0, total = 0;
static void ok( bool c, const char *que ) { total++; if ( !c ) { fallas++; std::printf( "  FALLA %s\n", que ); } }
static double dist( V3 a, V3 b ) { V3 d = a - b; return std::sqrt( punto( d, d ) ); }

int main()
{
	std::mt19937 rng( 7 );
	std::uniform_real_distribution< double > U( -1, 1 );
	for ( int mano = 0; mano < 2; mano++ )
	{
		const auto rol = mano ? vr::TrackedControllerRole_RightHand : vr::TrackedControllerRole_LeftHand;
		vr::VRBoneTransform_t h[ 31 ];
		MyHandSimulation().ComputeSkeletonTransforms( rol, { 0, 0, 0, 0, 0 }, { 0, 0, 0, 0, 0 }, h );
		const Muestra m = muestraDe( h );
		std::printf( "%s: muñeca (%.3f %.3f %.3f) medio (%.3f %.3f %.3f) índice (%.3f %.3f %.3f) meñique (%.3f %.3f %.3f)\n", mano ? "derecha" : "izquierda",
			m.muneca.x, m.muneca.y, m.muneca.z, m.medio.x, m.medio.y, m.medio.z, m.indice.x, m.indice.y, m.indice.z, m.menique.x, m.menique.y, m.menique.z );
		// una mano de verdad mide eso: palma de 6 a 11 cm, nudillos separados 4 a 7 cm
		ok( dist( m.muneca, m.medio ) > .06 && dist( m.muneca, m.medio ) < .13, "largo de la palma" );
		ok( dist( m.indice, m.menique ) > .03 && dist( m.indice, m.menique ) < .08, "ancho de nudillos" );
		for ( int k = 0; k < 200; k++ )
		{
			Q r = { U( rng ), U( rng ), U( rng ), U( rng ) };
			double n = std::sqrt( r.w * r.w + r.x * r.x + r.y * r.y + r.z * r.z );
			r = { r.w / n, r.x / n, r.y / n, r.z / n };
			const V3 t = { U( rng ), 1 + U( rng ) * .5, U( rng ) };
			auto T = [&]( V3 p ) { return rot( r, p ) + t; };
			const Postura p = resolver( m, T( m.muneca ), T( m.indice ), T( m.medio ), T( m.menique ) );
			ok( dist( p.pos, t ) < 1e-6, "la posición vuelve" );
			const V3 e = { .3, -.2, .7 };
			ok( dist( rot( p.rot, e ), rot( r, e ) ) < 1e-6, "el giro vuelve" );
		}
	}
	// izquierda y derecha son espejo en x: los mismos cuatro puntos con x volteada
	vr::VRBoneTransform_t hi[ 31 ], hd[ 31 ];
	MyHandSimulation().ComputeSkeletonTransforms( vr::TrackedControllerRole_LeftHand, { 0, 0, 0, 0, 0 }, { 0, 0, 0, 0, 0 }, hi );
	MyHandSimulation().ComputeSkeletonTransforms( vr::TrackedControllerRole_RightHand, { 0, 0, 0, 0, 0 }, { 0, 0, 0, 0, 0 }, hd );
	const Muestra mi = muestraDe( hi ), md = muestraDe( hd );
	auto espejo = []( V3 v ) { return V3{ -v.x, v.y, v.z }; };
	ok( dist( espejo( mi.medio ), md.medio ) < 1e-4 && dist( espejo( mi.indice ), md.indice ) < 1e-4 && dist( espejo( mi.menique ), md.menique ) < 1e-4, "izquierda = espejo de derecha" );
	ok( sizeof( Paquete ) == 220, "paquete de 220 bytes" );
	std::printf( "%d de %d bien\n", total - fallas, total );
	return fallas ? 1 : 0;
}
