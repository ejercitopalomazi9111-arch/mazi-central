// MAZI · De cuatro puntos de tu mano (los que ve la cámara del teléfono) a la postura del control de Index.
// El esqueleto de SteamVR cuelga de /pose/raw del control; no adivinamos sus ejes: se arma la mano abierta con la
// misma simulación que la dibuja, se miden ahí los mismos cuatro puntos (muñeca y nudillos del índice, medio y meñique),
// y la postura del control es la que lleva esa mano de muestra encima de la tuya.
#pragma once
#include <cmath>
#include "openvr_driver.h"

namespace mazi {

struct V3 { double x, y, z; };
inline V3 operator+( V3 a, V3 b ) { return { a.x + b.x, a.y + b.y, a.z + b.z }; }
inline V3 operator-( V3 a, V3 b ) { return { a.x - b.x, a.y - b.y, a.z - b.z }; }
inline V3 operator*( V3 a, double k ) { return { a.x * k, a.y * k, a.z * k }; }
inline double punto( V3 a, V3 b ) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V3 cruz( V3 a, V3 b ) { return { a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x }; }
inline V3 unit( V3 a ) { double n = std::sqrt( punto( a, a ) ); return n > 1e-9 ? a * ( 1.0 / n ) : V3{ 0, 0, 0 }; }

struct Q { double w, x, y, z; };
inline Q mul( Q a, Q b )
{
	return { a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
		a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w };
}
inline Q conj( Q a ) { return { a.w, -a.x, -a.y, -a.z }; }
inline V3 rot( Q q, V3 v )
{
	Q p = mul( mul( q, { 0, v.x, v.y, v.z } ), conj( q ) );
	return { p.x, p.y, p.z };
}

// matriz de rotación por columnas (c0, c1, c2) → cuaternión
inline Q deColumnas( V3 c0, V3 c1, V3 c2 )
{
	const double m00 = c0.x, m10 = c0.y, m20 = c0.z, m01 = c1.x, m11 = c1.y, m21 = c1.z, m02 = c2.x, m12 = c2.y, m22 = c2.z;
	const double tr = m00 + m11 + m22;
	Q q;
	if ( tr > 0 ) { double s = std::sqrt( tr + 1.0 ) * 2; q = { .25 * s, ( m21 - m12 ) / s, ( m02 - m20 ) / s, ( m10 - m01 ) / s }; }
	else if ( m00 > m11 && m00 > m22 ) { double s = std::sqrt( 1.0 + m00 - m11 - m22 ) * 2; q = { ( m21 - m12 ) / s, .25 * s, ( m01 + m10 ) / s, ( m02 + m20 ) / s }; }
	else if ( m11 > m22 ) { double s = std::sqrt( 1.0 + m11 - m00 - m22 ) * 2; q = { ( m02 - m20 ) / s, ( m01 + m10 ) / s, .25 * s, ( m12 + m21 ) / s }; }
	else { double s = std::sqrt( 1.0 + m22 - m00 - m11 ) * 2; q = { ( m10 - m01 ) / s, ( m02 + m20 ) / s, ( m12 + m21 ) / s, .25 * s }; }
	double n = std::sqrt( q.w * q.w + q.x * q.x + q.y * q.y + q.z * q.z );
	return { q.w / n, q.x / n, q.y / n, q.z / n };
}

// el marco de una mano a partir de sus cuatro puntos: adelante = muñeca → nudillo del medio; de lado = meñique → índice
inline Q marco( V3 muneca, V3 indice, V3 medio, V3 menique )
{
	V3 f = unit( medio - muneca );
	V3 a = indice - menique;
	a = unit( a - f * punto( a, f ) );
	V3 n = cruz( f, a );
	return deColumnas( a, n, f );
}

struct Postura { V3 pos; Q rot; };

// los cuatro puntos de la mano de muestra en el espacio de /pose/raw (con la mano abierta)
struct Muestra { V3 muneca, indice, medio, menique; };

inline Muestra muestraDe( const vr::VRBoneTransform_t *h )
{
	auto P = []( const vr::VRBoneTransform_t &b ) { return V3{ b.position.v[ 0 ], b.position.v[ 1 ], b.position.v[ 2 ] }; };
	auto R = []( const vr::VRBoneTransform_t &b ) { return Q{ b.orientation.w, b.orientation.x, b.orientation.y, b.orientation.z }; };
	// raíz (0) → muñeca (1) → metacarpo (dedo·0) → primera falange (dedo·1): su origen es el nudillo
	const V3 pm = P( h[ 1 ] );
	const Q rm = R( h[ 1 ] );
	auto nudillo = [&]( int meta ) {
		const V3 pMeta = pm + rot( rm, P( h[ meta ] ) );
		const Q rMeta = mul( rm, R( h[ meta ] ) );
		return pMeta + rot( rMeta, P( h[ meta + 1 ] ) );
	};
	return { pm, nudillo( 6 ), nudillo( 11 ), nudillo( 21 ) };
}

// la postura del control (/pose/raw) que pone la mano de muestra encima de los puntos medidos
inline Postura resolver( const Muestra &m, V3 muneca, V3 indice, V3 medio, V3 menique )
{
	const Q qs = marco( m.muneca, m.indice, m.medio, m.menique );
	const Q qm = marco( muneca, indice, medio, menique );
	const Q r = mul( qm, conj( qs ) );
	return { muneca - rot( r, m.muneca ), r };
}

}  // namespace mazi
