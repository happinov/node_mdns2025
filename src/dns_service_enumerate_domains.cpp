#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

static
void
DNSSD_API
OnEnumeration(DNSServiceRef sdRef, DNSServiceFlags flags, uint32_t interfaceIndex,
        DNSServiceErrorType errorCode, const char * replyDomain, void * context)
{
    ServiceRef * serviceRef = static_cast<ServiceRef*>(context);
    Napi::Env env = serviceRef->Env();
    Napi::HandleScope scope(env);

    serviceRef->InvokeCallback({
        serviceRef->Value(),
        Napi::Number::New(env, flags),
        Napi::Number::New(env, interfaceIndex),
        Napi::Number::New(env, errorCode),
        stringOrUndefined(env, replyDomain),
        serviceRef->GetContext()
    });
}

Napi::Value
DNSServiceEnumerateDomains(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 5)) {
        return throwArgumentCountMismatchException(info, 5);
    }

    if ( ! ServiceRef::HasInstance(env, info[0])) {
      return throwTypeError(env, "argument 1 must be a DNSServiceRef (sdRef)");
    }
    ServiceRef * serviceRef = ServiceRef::FromValue(info[0]);
    if (serviceRef->IsInitialized()) {
      return throwError(env, "DNSServiceRef is already initialized");
    }

    if ( ! IsInt32(info[1])) {
      return throwError(env, "argument 2 must be an integer (DNSServiceFlags)");
    }
    DNSServiceFlags flags = ToInt32(info[1]);

    if ( ! IsUint32(info[2]) && ! IsInt32(info[2])) {
      return throwTypeError(env, "argument 3 must be an integer (interfaceIndex)");
    }
    uint32_t interfaceIndex = ToUint32(info[2]);

    if ( ! info[3].IsFunction()) {
      return throwTypeError(env, "argument 4 must be a function (callBack)");
    }
    serviceRef->SetCallback(info[3].As<Napi::Function>());

    serviceRef->SetContext(info[4]);

    DNSServiceErrorType error = DNSServiceEnumerateDomains( & serviceRef->GetServiceRef(),
            flags, interfaceIndex, OnEnumeration, serviceRef);

    if (error != kDNSServiceErr_NoError) {
      return throwMdnsError(env, error);
    }
    if ( ! serviceRef->SetSocketFlags()) {
      return throwError(env, "Failed to set socket flags (O_NONBLOCK, FD_CLOEXEC)");
    }
    return env.Undefined();
}

} // end of namespace node_mdns
