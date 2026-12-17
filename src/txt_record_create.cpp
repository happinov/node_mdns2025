#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

Napi::Value
TXTRecordCreate(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 2)) {
        return throwArgumentCountMismatchException(info, 2);
    }
    if ( ! TxtRecordRef::HasInstance(env, info[0])) {
        return throwTypeError(env, "argument 1 must be a TXTRecordRef object");
    }

    void * buffer = NULL;
    uint16_t buffer_length = 0;
    if ( ! isNullOrUndefined(info[1])) {
        if ( ! info[1].IsBuffer()) {
            return throwTypeError(env, "argument 1 must be a buffer");
        }
        Napi::Buffer<char> buffer_object = info[1].As<Napi::Buffer<char> >();
        buffer = buffer_object.Data();
        buffer_length = static_cast<uint16_t>(buffer_object.Length());
    }

    TxtRecordRef * ref = TxtRecordRef::FromValue(info[0]);
    ref->Create(buffer_length, buffer);
    return env.Undefined();
}

} // end of namespace node_mdns
