#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

Napi::Value
DNSServiceUpdateRecord(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 5)) {
      return throwArgumentCountMismatchException(info, 5);
    }

    if ( ! ServiceRef::HasInstance(env, info[0])) {
      return throwTypeError(env, "argument 1 must be a DNSServiceRef (sdRef)");
    }
    ServiceRef * serviceRef = ServiceRef::FromValue(info[0]);

    if ( ! info[1].IsNull()) {
      return throwError(env, "argument 2 must be zero. Custom records are not supported yet.");
    }

    if ( ! IsInt32(info[2])) {
      return throwError(env, "argument 3 must be an integer (DNSServiceFlags)");
    }
    DNSServiceFlags flags = ToInt32(info[2]);

    uint16_t txtLen(0);
    const void * txtRecord(NULL);
    if ( ! isNullOrUndefined(info[3])) {
        if (info[3].IsBuffer()) {
            Napi::Buffer<char> buffer = info[3].As<Napi::Buffer<char> >();
            txtRecord = buffer.Data();
            txtLen = static_cast<uint16_t>(buffer.Length());
        } else if (TxtRecordRef::HasInstance(env, info[3])) {
            TxtRecordRef * ref = TxtRecordRef::FromValue(info[3]);
            txtLen = TXTRecordGetLength( & ref->GetTxtRecordRef());
            txtRecord = TXTRecordGetBytesPtr( & ref->GetTxtRecordRef());
        } else {
          return throwTypeError(env, "argument 4 must be a buffer or a dns_sd.TXTRecordRef");
        }
    }

    if ( ! IsInt32(info[4])) {
      return throwError(env, "argument 5 must be an integer (ttl)");
    }
    int ttl = ToInt32(info[4]);

    DNSServiceErrorType error = DNSServiceUpdateRecord(
            serviceRef->GetServiceRef(),
            NULL,
            flags,
            txtLen,
            txtRecord,
            ttl
        );
    if (error != kDNSServiceErr_NoError) {
      return throwMdnsError(env, error);
    }
    return env.Undefined();
}

} // end of namespace node_mdns
