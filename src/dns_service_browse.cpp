#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

static
void
DNSSD_API
OnServiceChanged(DNSServiceRef sdRef, DNSServiceFlags flags,
        uint32_t interfaceIndex, DNSServiceErrorType errorCode,
        const char * serviceName, const char * serviceType,
        const char * replyDomain, void * context)
{
    ServiceRef * serviceRef = static_cast<ServiceRef*>(context);
    Napi::Env env = serviceRef->Env();
    Napi::HandleScope scope(env);

    serviceRef->InvokeCallback({
        serviceRef->Value(),
        Napi::Number::New(env, flags),
        Napi::Number::New(env, interfaceIndex),
        Napi::Number::New(env, errorCode),
        stringOrUndefined(env, serviceName),
        stringOrUndefined(env, serviceType),
        stringOrUndefined(env, replyDomain),
        serviceRef->GetContext()
    });
}

Napi::Value
DNSServiceBrowse(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 7)) {
        return throwArgumentCountMismatchException(info, 7);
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

    if ( ! info[3].IsString()) {
        return throwTypeError(env, "argument 4 must be a string (service type)");
    }
    std::string serviceType = ToUtf8(info[3]);

    bool has_domain = false;
    std::string domain;
    if ( ! isNullOrUndefined(info[4])) {
        if ( ! info[4].IsString()) {
            return throwTypeError(env, "argument 5 must be a string (domain)");
        }
        has_domain = true;
        domain = ToUtf8(info[4]);
    }

    if ( ! info[5].IsFunction()) {
        return throwTypeError(env, "argument 6 must be a function (callBack)");
    }
    serviceRef->SetCallback(info[5].As<Napi::Function>());

    if ( ! isNullOrUndefined(info[6])) {
        serviceRef->SetContext(info[6]);
    }

    DNSServiceErrorType error = DNSServiceBrowse( & serviceRef->GetServiceRef(),
            flags, interfaceIndex, serviceType.c_str(),
            has_domain ? domain.c_str() : NULL,
            OnServiceChanged, serviceRef);

    if (error != kDNSServiceErr_NoError) {
        return throwMdnsError(env, error);
    }

    if ( ! serviceRef->SetSocketFlags()) {
        return throwError(env, "Failed to set socket flags (O_NONBLOCK, FD_CLOEXEC)");
    }
    return env.Undefined();
}

} // end of namespace node_mdns
