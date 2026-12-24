#include "mdns.hpp"

#include <limits>

#include "mdns_utils.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

Napi::Value
TXTRecordSetValue(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 3)) {
        return throwArgumentCountMismatchException(info, 3);
    }
    if ( ! TxtRecordRef::HasInstance(env, info[0])) {
        return throwTypeError(env, "argument 1 must be a TXTRecordRef object");
    }
    TxtRecordRef * ref = TxtRecordRef::FromValue(info[0]);

    if ( ! info[1].IsString()) {
        return throwTypeError(env, "argument 1 must be a string (key)");
    }
    std::string key = ToUtf8(info[1]);

    std::string string_value;
    const void * value = NULL;
    size_t value_length = 0;
    if (isNullOrUndefined(info[2])) {
        // no value
    } else if (info[2].IsString()) {
        string_value = ToUtf8(info[2]);
        value = string_value.data();
        value_length = string_value.size();
    } else if (info[2].IsBuffer()) {
        Napi::Buffer<char> buffer = info[2].As<Napi::Buffer<char> >();
        value = buffer.Data();
        value_length = buffer.Length();
    } else {
        return throwTypeError(env, "argument 1 must be null, undefined, a buffer or a string (value)");
    }

    // The length is passed as an uint8_t: do not let it silently wrap around.
    if (value_length > std::numeric_limits<uint8_t>::max()) {
        return throwMdnsError(env, kDNSServiceErr_Invalid);
    }

    DNSServiceErrorType code = TXTRecordSetValue( & ref->GetTxtRecordRef(),
            key.c_str(), static_cast<uint8_t>(value_length), value);

    if (code != kDNSServiceErr_NoError) {
        return throwMdnsError(env, code);
    }
    return env.Undefined();
}

} // end of namespace node_mdns
