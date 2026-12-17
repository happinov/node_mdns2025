#include "mdns.hpp"

#include <string.h>

#ifndef WIN32 // XXX
#include <arpa/inet.h>
#endif

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

static
void
DNSSD_API
OnResolve(DNSServiceRef sdRef, DNSServiceFlags flags,
        uint32_t interfaceIndex, DNSServiceErrorType errorCode,
        const char * fullname, const char * hosttarget, uint16_t port,
        uint16_t txtLen, const unsigned char * txtRecord, void * context)
{
    ServiceRef * serviceRef = static_cast<ServiceRef*>(context);
    Napi::Env env = serviceRef->Env();
    Napi::HandleScope scope(env);

    Napi::Buffer<char> buffer = Napi::Buffer<char>::Copy(env,
            reinterpret_cast<const char *>(txtRecord), txtLen);

    serviceRef->InvokeCallback({
        serviceRef->Value(),
        Napi::Number::New(env, flags),
        Napi::Number::New(env, interfaceIndex),
        Napi::Number::New(env, errorCode),
        stringOrUndefined(env, fullname),
        stringOrUndefined(env, hosttarget),
        Napi::Number::New(env, ntohs(port)),
        buffer,
        serviceRef->GetContext()
    });
}

Napi::Value
DNSServiceResolve(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 8)) {
        return throwArgumentCountMismatchException(info, 8);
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
        return throwTypeError(env, "argument 4 must be a string (name)");
    }
    std::string name = ToUtf8(info[3]);

    if ( ! info[4].IsString()) {
        return throwTypeError(env, "argument 5 must be a string (service type)");
    }
    std::string serviceType = ToUtf8(info[4]);

    if ( ! info[5].IsString()) {
        return throwTypeError(env, "argument 6 must be a string (domain)");
    }
    std::string domain = ToUtf8(info[5]);

    if ( ! info[6].IsFunction()) {
        return throwTypeError(env, "argument 7 must be a function (callBack)");
    }
    serviceRef->SetCallback(info[6].As<Napi::Function>());

    if ( ! isNullOrUndefined(info[7])) {
        serviceRef->SetContext(info[7]);
    }

    DNSServiceErrorType error = DNSServiceResolve( & serviceRef->GetServiceRef(),
            flags, interfaceIndex, name.c_str(), serviceType.c_str(),
            domain.c_str(), OnResolve, serviceRef);

    if (error != kDNSServiceErr_NoError) {
        return throwMdnsError(env, error);
    }
    if ( ! serviceRef->SetSocketFlags()) {
        return throwError(env, "Failed to set socket flags (O_NONBLOCK, FD_CLOEXEC)");
    }
    return env.Undefined();
}

} // end of namespace node_mdns
