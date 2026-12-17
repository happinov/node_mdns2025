#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

Napi::Value
DNSServiceProcessResult(const Napi::CallbackInfo & info) {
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
    // The callbacks are invoked synchronously from DNSServiceProcessResult()
    // with 'this' as receiver.
    ref->SetThis(info.This());
    DNSServiceErrorType error = DNSServiceProcessResult(ref->GetServiceRef());
    ref->SetThis(NULL);
    if (error != kDNSServiceErr_NoError) {
        return throwMdnsError(env, error);
    }
    // If a callback threw, its exception is still pending and propagates.
    return env.Undefined();
}

} // end of namespace node_mdns
