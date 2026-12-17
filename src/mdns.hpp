#ifndef NODE_MDNS_INCLUDED
#define NODE_MDNS_INCLUDED

#include "mdns_settings.hpp"

#ifdef WIN32
# pragma warning( push )
# pragma warning( disable: 4251 )
#endif

#include <napi.h>

#ifdef WIN32
# pragma warning( pop )
#endif

#include <dns_sd.h>

namespace node_mdns {

// Per-environment data (one instance per Node.js environment, worker or
// Electron context), so that the addon is context-aware.
struct AddonData {
    Napi::FunctionReference serviceRefConstructor;
    Napi::FunctionReference txtRecordRefConstructor;
    Napi::FunctionReference socketWatcherConstructor;
};

} // end of namespace node_mdns

#endif // NODE_MDNS_INCLUDED
