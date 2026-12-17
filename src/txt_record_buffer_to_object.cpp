#include "mdns.hpp"

#include <vector>

#include "mdns_utils.hpp"
#include "txt_record_ref.hpp"

namespace node_mdns {

Napi::Value
txtRecordBufferToObject(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 1)) {
      return throwArgumentCountMismatchException(info, 1);
    }
    if ( ! info[0].IsBuffer()) {
      return throwTypeError(env, "argument 1 must be a buffer (txtRecord)");
    }
    Napi::Buffer<char> buffer = info[0].As<Napi::Buffer<char> >();

    Napi::Object result = Napi::Object::New(env);
    std::vector<char> key(16);
    uint16_t buffer_length = static_cast<uint16_t>(buffer.Length());
    const void * data = buffer.Data();
    uint16_t item_count = TXTRecordGetCount(buffer_length, data);
    DNSServiceErrorType error;
    const void * value_ptr;
    uint8_t value_length;
    for (uint16_t i = 0; i < item_count; ++i) {
        while (kDNSServiceErr_NoMemory == (error =
                    TXTRecordGetItemAtIndex(buffer_length, data, i,
                        static_cast<uint16_t>(key.size()),
                        &*key.begin(), & value_length, & value_ptr)))
        {
            key.resize(key.size() * 2);
        }
        if (error != kDNSServiceErr_NoError) {
          return throwMdnsError(env, error);
        }
        if (value_ptr) {
            result.Set(&*key.begin(), Napi::String::New(env,
                        static_cast<const char*>(value_ptr), value_length));
        } else {
            result.Set(&*key.begin(), env.Undefined());
        }
    }
    return result;
}

} // end of namespace node_mdns
