#include "mdns.hpp"

#include <limits>

#ifndef WIN32 // XXX
#include <arpa/inet.h>
#endif

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

static
void
DNSSD_API
OnServiceRegistered(DNSServiceRef sdRef, DNSServiceFlags flags,
        DNSServiceErrorType errorCode, const char * name,
        const char * serviceType, const char * domain, void * context)
{
    if ( ! context) return;

    ServiceRef * serviceRef = static_cast<ServiceRef*>(context);
    if ( ! serviceRef->HasCallback()) return;

    Napi::Env env = serviceRef->Env();
    Napi::HandleScope scope(env);

    serviceRef->InvokeCallback({
        serviceRef->Value(),
        Napi::Number::New(env, flags),
        Napi::Number::New(env, errorCode),
        stringOrUndefined(env, name),
        stringOrUndefined(env, serviceType),
        stringOrUndefined(env, domain),
        serviceRef->GetContext()
    });
}

Napi::Value
DNSServiceRegister(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 11)) {
      return throwArgumentCountMismatchException(info, 11);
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

    bool has_name = false;
    std::string name;
    if ( ! isNullOrUndefined(info[3])) {
        if ( ! info[3].IsString()) {
          return throwTypeError(env, "argument 4 must be a string (name)");
        }
        has_name = true;
        name = ToUtf8(info[3]);
    }

    if ( ! info[4].IsString()) {
      return throwTypeError(env, "argument 5 must be a string (service type)");
    }
    std::string serviceType = ToUtf8(info[4]);

    bool has_domain = false;
    std::string domain;
    if ( ! isNullOrUndefined(info[5])) {
        if ( ! info[5].IsString()) {
          return throwTypeError(env, "argument 6 must be a string (domain)");
        }
        has_domain = true;
        domain = ToUtf8(info[5]);
    }

    bool has_host = false;
    std::string host;
    if ( ! isNullOrUndefined(info[6])) {
        if ( ! info[6].IsString()) {
          return throwTypeError(env, "argument 7 must be a string (host)");
        }
        has_host = true;
        host = ToUtf8(info[6]);
    }

    if ( ! IsInt32(info[7])) {
      return throwTypeError(env, "argument 8 must be an integer (port)");
    }
    int raw_port = ToInt32(info[7]);
    if (raw_port > std::numeric_limits<uint16_t>::max() || raw_port < 0) {
      return throwError(env, "argument 8: port number is out of bounds.");
    }
    uint16_t port = static_cast<uint16_t>(raw_port);

    uint16_t txtLen(0);
    const void * txtRecord(NULL);
    if ( ! isNullOrUndefined(info[8])) {
        if (info[8].IsBuffer()) {
            Napi::Buffer<char> buffer = info[8].As<Napi::Buffer<char> >();
            txtRecord = buffer.Data();
            txtLen = static_cast<uint16_t>(buffer.Length());
        } else if (TxtRecordRef::HasInstance(env, info[8])) {
            TxtRecordRef * ref = TxtRecordRef::FromValue(info[8]);
            txtLen = TXTRecordGetLength( & ref->GetTxtRecordRef());
            txtRecord = TXTRecordGetBytesPtr( & ref->GetTxtRecordRef());
        } else {
          return throwTypeError(env, "argument 9 must be a buffer or a dns_sd.TXTRecordRef");
        }
    }

    bool has_callback = false;
    if ( ! isNullOrUndefined(info[9])) {
        if ( ! info[9].IsFunction()) {
          return throwTypeError(env, "argument 10 must be a function (callBack)");
        }
        serviceRef->SetCallback(info[9].As<Napi::Function>());
        has_callback = true;
    }

    if ( ! isNullOrUndefined(info[10])) {
        serviceRef->SetContext(info[10]);
    }

    // eleven arguments ... srsly?
    DNSServiceErrorType error = DNSServiceRegister(
            & serviceRef->GetServiceRef(),
            flags,
            interfaceIndex,
            has_name ? name.c_str() : NULL,
            serviceType.c_str(),
            has_domain ? domain.c_str() : NULL,
            has_host ? host.c_str() : NULL,
            htons(port),
            txtLen,
            txtRecord,
            has_callback ? OnServiceRegistered : NULL,
            serviceRef);
    if (error != kDNSServiceErr_NoError) {
      return throwMdnsError(env, error);
    }
    if ( ! serviceRef->SetSocketFlags()) {
      return throwError(env, "Failed to set socket flags (O_NONBLOCK, FD_CLOEXEC)");
    }
    return env.Undefined();
}

} // end of namespace node_mdns
