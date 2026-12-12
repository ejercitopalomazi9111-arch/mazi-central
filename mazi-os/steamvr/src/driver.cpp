// MAZI · Driver de SteamVR del Puente: VRChat en VR de verdad sin visor de PC.
//   · Un visor virtual: su postura es la de tu cabeza (el giroscopio del teléfono) y su imagen sale en una ventana que
//     la página de la PC comparte al teléfono, un ojo en cada mitad.
//   · Dos controles de Index: su postura es la de tus manos (la cámara de atrás del teléfono), los dedos se doblan como
//     los tuyos (esqueleto de SteamVR) y las palancas y botones son los del control de PlayStation.
// Los datos llegan por UDP de MAZI HUB (127.0.0.1:47779, ver paquete.h). Basado en las muestras de controladores de
// OpenVR (Valve, BSD-3): simplehmd y handskeletonsimulation.
#include <openvr_driver.h>

#include <atomic>
#include <chrono>
#include <cstring>
#include <memory>
#include <mutex>
#include <string>
#include <thread>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment( lib, "ws2_32.lib" )
typedef SOCKET Sock;
#define SIN_SOCKET INVALID_SOCKET
#define cerrar closesocket
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
typedef int Sock;
#define SIN_SOCKET ( -1 )
#define cerrar close
#endif

#include "mano_simulada.h"
#include "paquete.h"
#include "postura.h"

#if defined( _WIN32 )
#define EXPORTAR extern "C" __declspec( dllexport )
#else
#define EXPORTAR extern "C" __attribute__( ( visibility( "default" ) ) )
#endif

using namespace mazi;
static const char *kSeccion = "driver_mazi";

static void Bitacora( const std::string &t )
{
	if ( vr::VRDriverLog() ) vr::VRDriverLog()->Log( ( "[mazi] " + t + "\n" ).c_str() );
}

// ── lo último que llegó del teléfono ──
static std::mutex g_mx;
static Paquete g_paq{};
static std::atomic< bool > g_hay{ false };
static std::atomic< int64_t > g_hora{ 0 };
static int64_t AhoraMs()
{
	return std::chrono::duration_cast< std::chrono::milliseconds >( std::chrono::steady_clock::now().time_since_epoch() ).count();
}
static Paquete Ultimo()
{
	std::lock_guard< std::mutex > l( g_mx );
	return g_paq;
}

static vr::DriverPose_t PosturaBase()
{
	vr::DriverPose_t p{};
	p.qWorldFromDriverRotation.w = 1;
	p.qDriverFromHeadRotation.w = 1;
	p.qRotation.w = 1;
	p.poseIsValid = true;
	p.deviceIsConnected = true;
	p.result = vr::TrackingResult_Running_OK;
	return p;
}

// ─────────────────────────────── el visor ───────────────────────────────
struct Pantalla
{
	int x = 0, y = 0, ancho = 1280, alto = 720, renderAncho = 640, renderAlto = 720;
	float tanV = 1.0f, hz = 60.f;
};

class Display : public vr::IVRDisplayComponent
{
public:
	explicit Display( const Pantalla &p ) : p_( p ) {}
	void GetWindowBounds( int32_t *x, int32_t *y, uint32_t *w, uint32_t *h ) override { *x = p_.x; *y = p_.y; *w = p_.ancho; *h = p_.alto; }
	bool IsDisplayOnDesktop() override { return true; }
	bool IsDisplayRealDisplay() override { return false; }
	void GetRecommendedRenderTargetSize( uint32_t *w, uint32_t *h ) override { *w = p_.renderAncho; *h = p_.renderAlto; }
	void GetEyeOutputViewport( vr::EVREye ojo, uint32_t *x, uint32_t *y, uint32_t *w, uint32_t *h ) override
	{
		*y = 0; *w = p_.ancho / 2; *h = p_.alto; *x = ojo == vr::Eye_Left ? 0 : p_.ancho / 2;
	}
	void GetProjectionRaw( vr::EVREye, float *izq, float *der, float *arr, float *aba ) override
	{
		// cada ojo es media ventana: el campo horizontal sale del vertical por la proporción del ojo
		const float tanH = p_.tanV * ( p_.ancho / 2.f ) / float( p_.alto );
		*izq = -tanH; *der = tanH; *arr = -p_.tanV; *aba = p_.tanV;
	}
	vr::DistortionCoordinates_t ComputeDistortion( vr::EVREye, float u, float v ) override
	{
		// sin distorsión: la lente la corrige el teléfono
		vr::DistortionCoordinates_t c{};
		c.rfRed[ 0 ] = c.rfGreen[ 0 ] = c.rfBlue[ 0 ] = u;
		c.rfRed[ 1 ] = c.rfGreen[ 1 ] = c.rfBlue[ 1 ] = v;
		return c;
	}
	bool ComputeInverseDistortion( vr::HmdVector2_t *, vr::EVREye, uint32_t, float, float ) override { return false; }

private:
	Pantalla p_;
};

class Visor : public vr::ITrackedDeviceServerDriver
{
public:
	explicit Visor( const Pantalla &p ) : display_( std::make_unique< Display >( p ) ), hz_( p.hz ) {}
	vr::EVRInitError Activate( uint32_t id ) override
	{
		id_ = id;
		auto c = vr::VRProperties()->TrackedDeviceToPropertyContainer( id );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ModelNumber_String, "Puente VR" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ManufacturerName_String, "Grupo Mazi" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_TrackingSystemName_String, "mazi" );
		vr::VRProperties()->SetFloatProperty( c, vr::Prop_UserIpdMeters_Float, vr::VRSettings()->GetFloat( vr::k_pch_SteamVR_Section, vr::k_pch_SteamVR_IPD_Float ) );
		vr::VRProperties()->SetFloatProperty( c, vr::Prop_DisplayFrequency_Float, hz_ );
		vr::VRProperties()->SetFloatProperty( c, vr::Prop_UserHeadToEyeDepthMeters_Float, 0.f );
		vr::VRProperties()->SetFloatProperty( c, vr::Prop_SecondsFromVsyncToPhotons_Float, 0.011f );
		vr::VRProperties()->SetBoolProperty( c, vr::Prop_IsOnDesktop_Bool, false );
		vr::VRProperties()->SetBoolProperty( c, vr::Prop_DisplayDebugMode_Bool, true );
		return vr::VRInitError_None;
	}
	void Deactivate() override { id_ = vr::k_unTrackedDeviceIndexInvalid; }
	void EnterStandby() override {}
	void *GetComponent( const char *nombre ) override
	{
		return std::strcmp( nombre, vr::IVRDisplayComponent_Version ) == 0 ? display_.get() : nullptr;
	}
	void DebugRequest( const char *, char *r, uint32_t n ) override { if ( n ) r[ 0 ] = 0; }
	vr::DriverPose_t GetPose() override
	{
		vr::DriverPose_t p = PosturaBase();
		if ( !g_hay ) { p.vecPosition[ 1 ] = 1.6; return p; }   // sin teléfono: de pie, mirando al frente
		const Paquete k = Ultimo();
		p.vecPosition[ 0 ] = k.cabeza[ 0 ]; p.vecPosition[ 1 ] = k.cabeza[ 1 ]; p.vecPosition[ 2 ] = k.cabeza[ 2 ];
		p.qRotation.x = k.cabeza[ 3 ]; p.qRotation.y = k.cabeza[ 4 ]; p.qRotation.z = k.cabeza[ 5 ]; p.qRotation.w = k.cabeza[ 6 ];
		return p;
	}
	void Cuadro()
	{
		if ( id_ != vr::k_unTrackedDeviceIndexInvalid ) vr::VRServerDriverHost()->TrackedDevicePoseUpdated( id_, GetPose(), sizeof( vr::DriverPose_t ) );
	}

private:
	std::unique_ptr< Display > display_;
	float hz_;
	uint32_t id_ = vr::k_unTrackedDeviceIndexInvalid;
};

// ─────────────────────────────── los controles ───────────────────────────────
enum Comp {
	C_SIS_CLIC, C_SIS_TOQUE, C_A_CLIC, C_A_TOQUE, C_B_CLIC, C_B_TOQUE, C_GAT_CLIC, C_GAT_TOQUE, C_GAT_VALOR,
	C_PAD_X, C_PAD_Y, C_PAD_TOQUE, C_PAD_FUERZA, C_AGA_TOQUE, C_AGA_FUERZA, C_AGA_VALOR,
	C_PAL_X, C_PAL_Y, C_PAL_CLIC, C_PAL_TOQUE, C_DEDO_INDICE, C_DEDO_MEDIO, C_DEDO_ANULAR, C_DEDO_MENIQUE, C_ESQUELETO, C_VIBRA, C_TOTAL
};

class Control : public vr::ITrackedDeviceServerDriver
{
public:
	explicit Control( bool derecha ) : derecha_( derecha )
	{
		rol_ = derecha ? vr::TrackedControllerRole_RightHand : vr::TrackedControllerRole_LeftHand;
		// la mano de muestra, abierta: de ella salen los cuatro puntos para acomodar el control
		vr::VRBoneTransform_t h[ 31 ];
		MyHandSimulation().ComputeSkeletonTransforms( rol_, { 0, 0, 0, 0, 0 }, { 0, 0, 0, 0, 0 }, h );
		muestra_ = muestraDe( h );
	}
	const char *Serie() const { return derecha_ ? "MAZI-MANO-DER" : "MAZI-MANO-IZQ"; }
	vr::EVRInitError Activate( uint32_t id ) override
	{
		id_ = id;
		auto c = vr::VRProperties()->TrackedDeviceToPropertyContainer( id );
		auto *I = vr::VRDriverInput();
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ModelNumber_String, "Knuckles Right" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ManufacturerName_String, "Valve" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_TrackingSystemName_String, "mazi" );
		vr::VRProperties()->SetInt32Property( c, vr::Prop_ControllerRoleHint_Int32, rol_ );
		vr::VRProperties()->SetInt32Property( c, vr::Prop_DeviceClass_Int32, vr::TrackedDeviceClass_Controller );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ControllerType_String, "knuckles" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_InputProfilePath_String, "{indexcontroller}/input/index_controller_profile.json" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_RenderModelName_String,
			derecha_ ? "{indexcontroller}valve_controller_knu_1_0_right" : "{indexcontroller}valve_controller_knu_1_0_left" );
		vr::VRProperties()->SetStringProperty( c, vr::Prop_ModelNumber_String, derecha_ ? "Knuckles Right" : "Knuckles Left" );
		auto B = [&]( const char *ruta, Comp k ) { I->CreateBooleanComponent( c, ruta, &h_[ k ] ); };
		auto S1 = [&]( const char *ruta, Comp k ) { I->CreateScalarComponent( c, ruta, &h_[ k ], vr::VRScalarType_Absolute, vr::VRScalarUnits_NormalizedOneSided ); };
		auto S2 = [&]( const char *ruta, Comp k ) { I->CreateScalarComponent( c, ruta, &h_[ k ], vr::VRScalarType_Absolute, vr::VRScalarUnits_NormalizedTwoSided ); };
		B( "/input/system/click", C_SIS_CLIC ); B( "/input/system/touch", C_SIS_TOQUE );
		B( "/input/a/click", C_A_CLIC ); B( "/input/a/touch", C_A_TOQUE ); B( "/input/b/click", C_B_CLIC ); B( "/input/b/touch", C_B_TOQUE );
		B( "/input/trigger/click", C_GAT_CLIC ); B( "/input/trigger/touch", C_GAT_TOQUE ); S1( "/input/trigger/value", C_GAT_VALOR );
		S2( "/input/trackpad/x", C_PAD_X ); S2( "/input/trackpad/y", C_PAD_Y ); B( "/input/trackpad/touch", C_PAD_TOQUE ); S1( "/input/trackpad/force", C_PAD_FUERZA );
		B( "/input/grip/touch", C_AGA_TOQUE ); S1( "/input/grip/force", C_AGA_FUERZA ); S1( "/input/grip/value", C_AGA_VALOR );
		S2( "/input/thumbstick/x", C_PAL_X ); S2( "/input/thumbstick/y", C_PAL_Y ); B( "/input/thumbstick/click", C_PAL_CLIC ); B( "/input/thumbstick/touch", C_PAL_TOQUE );
		S1( "/input/finger/index", C_DEDO_INDICE ); S1( "/input/finger/middle", C_DEDO_MEDIO ); S1( "/input/finger/ring", C_DEDO_ANULAR ); S1( "/input/finger/pinky", C_DEDO_MENIQUE );
		I->CreateSkeletonComponent( c, derecha_ ? "/input/skeleton/right" : "/input/skeleton/left", derecha_ ? "/skeleton/hand/right" : "/skeleton/hand/left",
			"/pose/raw", vr::VRSkeletalTracking_Full, nullptr, 0, &h_[ C_ESQUELETO ] );
		I->CreateHapticComponent( c, "/output/haptic", &h_[ C_VIBRA ] );
		return vr::VRInitError_None;
	}
	void Deactivate() override { id_ = vr::k_unTrackedDeviceIndexInvalid; }
	void EnterStandby() override {}
	void *GetComponent( const char * ) override { return nullptr; }
	void DebugRequest( const char *, char *r, uint32_t n ) override { if ( n ) r[ 0 ] = 0; }
	vr::DriverPose_t GetPose() override { return pose_; }

	void Cuadro( const Paquete &k, bool fresco )
	{
		if ( id_ == vr::k_unTrackedDeviceIndexInvalid ) return;
		const Mano &m = k.manos[ derecha_ ? 1 : 0 ];
		vr::DriverPose_t p = PosturaBase();
		if ( !fresco || !m.valida )
		{
			// sin teléfono: la mano se queda donde estaba (o a un lado, abajo, si nunca llegó nada)
			if ( !tuvo_ ) { p.vecPosition[ 0 ] = derecha_ ? .2 : -.2; p.vecPosition[ 1 ] = 1.0; p.vecPosition[ 2 ] = -.2; pose_ = p; }
			pose_.result = vr::TrackingResult_Running_OK;
			vr::VRServerDriverHost()->TrackedDevicePoseUpdated( id_, pose_, sizeof( pose_ ) );
			return;
		}
		auto P = [&]( int i ) { return V3{ m.puntos[ i * 3 ], m.puntos[ i * 3 + 1 ], m.puntos[ i * 3 + 2 ] }; };
		const Postura r = resolver( muestra_, P( 0 ), P( 1 ), P( 2 ), P( 3 ) );
		p.vecPosition[ 0 ] = r.pos.x; p.vecPosition[ 1 ] = r.pos.y; p.vecPosition[ 2 ] = r.pos.z;
		p.qRotation.w = r.rot.w; p.qRotation.x = r.rot.x; p.qRotation.y = r.rot.y; p.qRotation.z = r.rot.z;
		pose_ = p; tuvo_ = true;
		vr::VRServerDriverHost()->TrackedDevicePoseUpdated( id_, pose_, sizeof( pose_ ) );

		auto *I = vr::VRDriverInput();
		const uint32_t b = m.botones;
		auto Bo = [&]( Comp c, bool v ) { I->UpdateBooleanComponent( h_[ c ], v, 0 ); };
		auto Sc = [&]( Comp c, float v ) { I->UpdateScalarComponent( h_[ c ], v, 0 ); };
		Bo( C_SIS_CLIC, b & B_SISTEMA ); Bo( C_SIS_TOQUE, b & B_SISTEMA );
		Bo( C_A_CLIC, b & B_A ); Bo( C_A_TOQUE, b & ( B_A | B_A_TOQUE ) );
		Bo( C_B_CLIC, b & B_B ); Bo( C_B_TOQUE, b & ( B_B | B_B_TOQUE ) );
		Sc( C_GAT_VALOR, m.gatillo ); Bo( C_GAT_CLIC, ( b & B_GATILLO ) || m.gatillo > .9f ); Bo( C_GAT_TOQUE, ( b & B_GATILLO_TOQUE ) || m.gatillo > .05f );
		Sc( C_AGA_VALOR, m.agarre ); Sc( C_AGA_FUERZA, m.agarre > .85f ? ( m.agarre - .85f ) / .15f : 0.f ); Bo( C_AGA_TOQUE, ( b & B_AGARRE_TOQUE ) || m.agarre > .1f );
		Sc( C_PAL_X, m.palanca[ 0 ] ); Sc( C_PAL_Y, m.palanca[ 1 ] ); Bo( C_PAL_CLIC, b & B_PALANCA );
		Bo( C_PAL_TOQUE, ( b & ( B_PALANCA | B_PALANCA_TOQUE ) ) || std::fabs( m.palanca[ 0 ] ) > .05f || std::fabs( m.palanca[ 1 ] ) > .05f );
		Sc( C_PAD_X, 0 ); Sc( C_PAD_Y, 0 ); Bo( C_PAD_TOQUE, false ); Sc( C_PAD_FUERZA, 0 );
		Sc( C_DEDO_INDICE, m.dedos[ 1 ] ); Sc( C_DEDO_MEDIO, m.dedos[ 2 ] ); Sc( C_DEDO_ANULAR, m.dedos[ 3 ] ); Sc( C_DEDO_MENIQUE, m.dedos[ 4 ] );
		vr::VRBoneTransform_t h[ 31 ];
		MyHandSimulation().ComputeSkeletonTransforms( rol_, { m.dedos[ 0 ], m.dedos[ 1 ], m.dedos[ 2 ], m.dedos[ 3 ], m.dedos[ 4 ] }, { 0, 0, 0, 0, 0 }, h );
		I->UpdateSkeletonComponent( h_[ C_ESQUELETO ], vr::VRSkeletalMotionRange_WithController, h, 31 );
		I->UpdateSkeletonComponent( h_[ C_ESQUELETO ], vr::VRSkeletalMotionRange_WithoutController, h, 31 );
	}

private:
	bool derecha_;
	vr::ETrackedControllerRole rol_;
	Muestra muestra_{};
	uint32_t id_ = vr::k_unTrackedDeviceIndexInvalid;
	vr::VRInputComponentHandle_t h_[ C_TOTAL ]{};
	vr::DriverPose_t pose_ = PosturaBase();
	bool tuvo_ = false;
};

// ─────────────────────────────── el proveedor ───────────────────────────────
class Proveedor : public vr::IServerTrackedDeviceProvider
{
public:
	vr::EVRInitError Init( vr::IVRDriverContext *ctx ) override
	{
		VR_INIT_SERVER_DRIVER_CONTEXT( ctx );
		Pantalla p;
		auto *S = vr::VRSettings();
		vr::EVRSettingsError e;
		auto ent = [&]( const char *k, int def ) { int v = S->GetInt32( kSeccion, k, &e ); return e == vr::VRSettingsError_None && v > 0 ? v : def; };
		auto flo = [&]( const char *k, float def ) { float v = S->GetFloat( kSeccion, k, &e ); return e == vr::VRSettingsError_None && v > 0 ? v : def; };
		p.x = S->GetInt32( kSeccion, "window_x", &e );
		p.y = S->GetInt32( kSeccion, "window_y", &e );
		p.ancho = ent( "window_width", 1280 ); p.alto = ent( "window_height", 720 );
		p.renderAncho = ent( "render_width", 640 ); p.renderAlto = ent( "render_height", 720 );
		p.tanV = flo( "tan_vertical", 1.0f ); p.hz = flo( "frecuencia", 60.f );
		puerto_ = ent( "puerto", kPuerto );
		visor_ = std::make_unique< Visor >( p );
		izq_ = std::make_unique< Control >( false );
		der_ = std::make_unique< Control >( true );
		vr::VRServerDriverHost()->TrackedDeviceAdded( "MAZI-VISOR", vr::TrackedDeviceClass_HMD, visor_.get() );
		vr::VRServerDriverHost()->TrackedDeviceAdded( izq_->Serie(), vr::TrackedDeviceClass_Controller, izq_.get() );
		vr::VRServerDriverHost()->TrackedDeviceAdded( der_->Serie(), vr::TrackedDeviceClass_Controller, der_.get() );
		vivo_ = true;
		oido_ = std::thread( &Proveedor::Oir, this );
		Bitacora( "listo: visor " + std::to_string( p.ancho ) + "x" + std::to_string( p.alto ) + ", escuchando 127.0.0.1:" + std::to_string( puerto_ ) );
		return vr::VRInitError_None;
	}
	void Cleanup() override
	{
		vivo_ = false;
		if ( oido_.joinable() ) oido_.join();
		VR_CLEANUP_SERVER_DRIVER_CONTEXT();
	}
	const char *const *GetInterfaceVersions() override { return vr::k_InterfaceVersions; }
	void RunFrame() override
	{
		vr::VREvent_t ev;
		while ( vr::VRServerDriverHost()->PollNextEvent( &ev, sizeof( ev ) ) ) {}
		const bool fresco = g_hay && AhoraMs() - g_hora < 1500;
		const Paquete k = Ultimo();
		visor_->Cuadro();
		izq_->Cuadro( k, fresco );
		der_->Cuadro( k, fresco );
	}
	bool ShouldBlockStandbyMode() override { return false; }
	void EnterStandby() override {}
	void LeaveStandby() override {}

private:
	void Oir()
	{
#ifdef _WIN32
		WSADATA w; WSAStartup( MAKEWORD( 2, 2 ), &w );
#endif
		Sock s = socket( AF_INET, SOCK_DGRAM, 0 );
		if ( s == SIN_SOCKET ) { Bitacora( "no pude abrir el socket" ); return; }
		sockaddr_in a{};
		a.sin_family = AF_INET; a.sin_port = htons( uint16_t( puerto_ ) );
		inet_pton( AF_INET, "127.0.0.1", &a.sin_addr );
		if ( bind( s, ( sockaddr * )&a, sizeof( a ) ) != 0 ) { Bitacora( "el puerto ya está ocupado" ); cerrar( s ); return; }
#ifdef _WIN32
		DWORD espera = 250; setsockopt( s, SOL_SOCKET, SO_RCVTIMEO, ( const char * )&espera, sizeof( espera ) );
#else
		timeval espera{ 0, 250000 }; setsockopt( s, SOL_SOCKET, SO_RCVTIMEO, &espera, sizeof( espera ) );
#endif
		char buf[ 512 ];
		while ( vivo_ )
		{
			const int n = ( int )recv( s, buf, sizeof( buf ), 0 );
			if ( n != ( int )sizeof( Paquete ) ) continue;
			Paquete k;
			std::memcpy( &k, buf, sizeof( k ) );
			if ( k.magia != kMagia ) continue;
			{
				std::lock_guard< std::mutex > l( g_mx );
				g_paq = k;
			}
			g_hay = true;
			g_hora = AhoraMs();
		}
		cerrar( s );
	}

	std::unique_ptr< Visor > visor_;
	std::unique_ptr< Control > izq_, der_;
	std::thread oido_;
	std::atomic< bool > vivo_{ false };
	int puerto_ = kPuerto;
};

static Proveedor g_proveedor;

EXPORTAR void *HmdDriverFactory( const char *nombre, int *error )
{
	if ( std::strcmp( vr::IServerTrackedDeviceProvider_Version, nombre ) == 0 ) return &g_proveedor;
	if ( error ) *error = vr::VRInitError_Init_InterfaceNotFound;
	return nullptr;
}
