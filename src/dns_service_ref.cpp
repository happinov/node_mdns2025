#include "mdns.hpp"

#include "dns_service_ref.hpp"
#include "mdns_utils.hpp"

namespace node_mdns {

ServiceRef::ServiceRef(const Napi::CallbackInfo & info)
    : Napi::ObjectWrap<ServiceRef>(info), ref_(NULL), this_(NULL)
{
    if (argumentCountMismatch(info, 0)) {
        throwArgumentCountMismatchException(info, 0);
    }
}

ServiceRef::~ServiceRef() {
    // First, dispose the serice ref. This cancels all asynchronous operations.
    if (ref_) {
        DNSServiceRefDeallocate(ref_);
        ref_ = NULL;
    }
    // The js objects are released by the reference destructors.
}

Napi::Function
ServiceRef::Initialize(Napi::Env env, AddonData * data) {
    Napi::Function constructor = DefineClass(env, "DNSServiceRef", {
        InstanceAccessor<&ServiceRef::GetFd>("fd"),
        InstanceAccessor<&ServiceRef::GetInitialized>("initialized"),
    });
    data->serviceRefConstructor = Napi::Persistent(constructor);
    return constructor;
}

bool
ServiceRef::HasInstance(Napi::Env env, const Napi::Value & value) {
    if ( ! value.IsObject()) return false;
    AddonData * data = env.GetInstanceData<AddonData>();
    bool result = false;
    napi_instanceof(env, value, data->serviceRefConstructor.Value(), & result);
    return result;
}

ServiceRef *
ServiceRef::FromValue(const Napi::Value & value) {
    return Unwrap(value.As<Napi::Object>());
}

bool
ServiceRef::IsInitialized() const { return ref_ != NULL; }

void
ServiceRef::SetCallback(const Napi::Function & callback) {
    callback_ = Napi::Persistent(callback);
}

bool
ServiceRef::HasCallback() const { return ! callback_.IsEmpty(); }

DNSServiceRef &
ServiceRef::GetServiceRef() { return ref_; }

void
ServiceRef::SetServiceRef(DNSServiceRef ref) { ref_ = ref; }

Napi::Value
ServiceRef::GetContext() {
    if (context_holder_.IsEmpty()) {
        return Env().Undefined();
    }
    return context_holder_.Value().Get("value");
}

void
ServiceRef::SetContext(const Napi::Value & context) {
    Napi::Object holder = Napi::Object::New(Env());
    holder.Set("value", context);
    context_holder_ = Napi::Persistent(holder);
}

void
ServiceRef::SetThis(napi_value This) { this_ = This; }

void
ServiceRef::InvokeCallback(const std::vector<napi_value> & args) {
    Napi::Env env = Env();
    // Do not call into JS while an exception thrown by an earlier callback
    // is pending. It will be rethrown by DNSServiceProcessResult().
    if (callback_.IsEmpty() || env.IsExceptionPending()) return;
    napi_value recv = this_ ? this_ : static_cast<napi_value>(env.Undefined());
    callback_.Call(recv, args);
}

bool
ServiceRef::SetSocketFlags() {
    return true;
#if 0 // XXX I think IOWatcher does the right thing. TODO: check!
  int fd = DNSServiceRefSockFD(ref_);
  if (fd == -1) return false;
  return fcntl(fd, F_SETFD, FD_CLOEXEC) != -1 &&
    fcntl(fd, F_SETFL, O_NONBLOCK) != -1;
#endif
}

Napi::Value
ServiceRef::GetFd(const Napi::CallbackInfo & info) {
    int fd = -1;
    if (ref_) {
        fd = DNSServiceRefSockFD(ref_);
        if (fd == -1) {
            return throwError(info.Env(), "DNSServiceRefSockFD() failed");
        }
    }
    return Napi::Number::New(info.Env(), fd);
}

Napi::Value
ServiceRef::GetInitialized(const Napi::CallbackInfo & info) {
    return Napi::Boolean::New(info.Env(), IsInitialized());
}

} // end of namespace node_mdns
