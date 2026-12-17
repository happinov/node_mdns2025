#include "mdns.hpp"

#include <string.h>

#include "txt_record_ref.hpp"

namespace node_mdns {

TxtRecordRef::TxtRecordRef(const Napi::CallbackInfo & info) :
    Napi::ObjectWrap<TxtRecordRef>(info), created_(false)
{
    memset(& ref_, 0, sizeof(ref_));
}

TxtRecordRef::~TxtRecordRef() {
    Deallocate();
}

void
TxtRecordRef::Create(uint16_t bufferLength, void * buffer) {
    Deallocate();
    TXTRecordCreate( & ref_, bufferLength, buffer);
    created_ = true;
}

void
TxtRecordRef::Deallocate() {
    // Guard against double free (explicit TXTRecordDeallocate() then GC).
    if (created_) {
        TXTRecordDeallocate( & ref_);
        memset(& ref_, 0, sizeof(ref_));
        created_ = false;
    }
}

Napi::Function
TxtRecordRef::Initialize(Napi::Env env, AddonData * data) {
    Napi::Function constructor = DefineClass(env, "TXTRecordRef", {});
    data->txtRecordRefConstructor = Napi::Persistent(constructor);
    return constructor;
}

bool
TxtRecordRef::HasInstance(Napi::Env env, const Napi::Value & value) {
    if ( ! value.IsObject()) return false;
    AddonData * data = env.GetInstanceData<AddonData>();
    bool result = false;
    napi_instanceof(env, value, data->txtRecordRefConstructor.Value(), & result);
    return result;
}

TxtRecordRef *
TxtRecordRef::FromValue(const Napi::Value & value) {
    return Unwrap(value.As<Napi::Object>());
}

} // end of namespace node_mdns
