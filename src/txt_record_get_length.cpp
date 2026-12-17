#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

Napi::Value
TXTRecordGetLength(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 1)) {
        return throwArgumentCountMismatchException(info, 1);
    }
    if ( ! TxtRecordRef::HasInstance(env, info[0])) {
        return throwTypeError(env, "argument 1 must be a buffer (txtRecord)");
    }
    TxtRecordRef * ref = TxtRecordRef::FromValue(info[0]);
    uint16_t result = ::TXTRecordGetLength( & ref->GetTxtRecordRef());
    return Napi::Number::New(env, result);
}

} // end of namespace node_mdns
