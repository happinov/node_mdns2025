#include "mdns.hpp"

#ifndef WIN32 // XXX
#include <netinet/in.h>
#include <arpa/inet.h>
#include <sys/socket.h> // AF_INET and AF_INET6 on freebsd
#endif

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"

namespace node_mdns {

#ifdef HAVE_DNSSERVICEGETADDRINFO

static
void
DNSSD_API
OnAddressInfo(DNSServiceRef sdRef, DNSServiceFlags flags,
        uint32_t interfaceIndex, DNSServiceErrorType errorCode,
        const char * hostname, const struct sockaddr * address,
        uint32_t ttl, void * context)
{
    if ( ! context) return;

    ServiceRef * serviceRef = static_cast<ServiceRef*>(context);
    Napi::Env env = serviceRef->Env();
    Napi::HandleScope scope(env);

    Napi::String ip_address = Napi::String::New(env, "");
    char ip[INET6_ADDRSTRLEN];
    const struct sockaddr_in *a4;
    const struct sockaddr_in6 *a6;
    if (address) {
        switch (address->sa_family) {
            case AF_INET6:
                a6 = reinterpret_cast<const struct sockaddr_in6*>(address);
                inet_ntop(AF_INET6, &(a6->sin6_addr), ip, INET6_ADDRSTRLEN);
                ip_address = Napi::String::New(env, ip);
                break;
            case AF_INET:
                a4 = reinterpret_cast<const struct sockaddr_in*>(address);
                inet_ntop(AF_INET, &(a4->sin_addr), ip, INET6_ADDRSTRLEN);
                ip_address = Napi::String::New(env, ip);
                break;
            default:
                break;
        }
    }

    serviceRef->InvokeCallback({
        serviceRef->Value(),
        Napi::Number::New(env, flags),
        Napi::Number::New(env, interfaceIndex),
        Napi::Number::New(env, errorCode),
        stringOrUndefined(env, hostname),
        ip_address,
        Napi::Number::New(env, ttl),
        serviceRef->GetContext()
    });
}

Napi::Value
DNSServiceGetAddrInfo(const Napi::CallbackInfo & info) {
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

    if ( ! IsInt32(info[3])) {
        return throwTypeError(env, "argument 4 must be an integer (DNSServiceProtocol)");
    }
    uint32_t protocol = ToInt32(info[3]);

    if ( ! info[4].IsString()) {
        return throwTypeError(env, "argument 5 must be a string (hostname)");
    }
    std::string hostname = ToUtf8(info[4]);

    if ( ! info[5].IsFunction()) {
        return throwTypeError(env, "argument 6 must be a function (callBack)");
    }
    serviceRef->SetCallback(info[5].As<Napi::Function>());

    if ( ! isNullOrUndefined(info[6])) {
        serviceRef->SetContext(info[6]);
    }

    DNSServiceErrorType error = DNSServiceGetAddrInfo( & serviceRef->GetServiceRef(),
            flags, interfaceIndex, protocol, hostname.c_str(), OnAddressInfo,
            serviceRef);

    if (error != kDNSServiceErr_NoError) {
        return throwMdnsError(env, error);
    }
    if ( ! serviceRef->SetSocketFlags()) {
        return throwError(env, "Failed to set socket flags (O_NONBLOCK, FD_CLOEXEC)");
    }
    return env.Undefined();
}

#endif // HAVE_DNSSERVICEGETADDRINFO

} // end of namespace node_mdns
