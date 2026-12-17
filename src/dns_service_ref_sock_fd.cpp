#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

Napi::Value
DNSServiceRefSockFD(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 1)) {
        return throwArgumentCountMismatchException(info, 1);
    }
    if ( ! ServiceRef::HasInstance(env, info[0])) {
      return throwTypeError(env, "argument 1 must be a DNSServiceRef object");
    }

    ServiceRef * ref = ServiceRef::FromValue(info[0]);
    if ( ! ref->IsInitialized()) {
      return throwError(env, "DNSServiceRef is not initialized");
    }
    int fd = DNSServiceRefSockFD( ref->GetServiceRef());
    if (fd == -1) {
      return throwError(env, "failed to get socket file descriptor");
    }
    return Napi::Number::New(env, fd);
}

} // end of namespace node_mdns
