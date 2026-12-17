#ifndef NODE_MDNS_UTILS_INCLUDED
#define NODE_MDNS_UTILS_INCLUDED

#include <sstream>
#include <string>
#include <errno.h>
#include <fcntl.h>
#include <stdint.h>

namespace node_mdns {

const char * errorString(DNSServiceErrorType error);
Napi::Value buildException(Napi::Env env, DNSServiceErrorType error_code);

inline
Napi::Value
throwError(Napi::Env env, const char * message) {
    Napi::Error::New(env, message).ThrowAsJavaScriptException();
    return env.Undefined();
}

inline
Napi::Value
throwTypeError(Napi::Env env, const char * message) {
    Napi::TypeError::New(env, message).ThrowAsJavaScriptException();
    return env.Undefined();
}

inline
Napi::Value
throwMdnsError(Napi::Env env, DNSServiceErrorType error_code) {
    // An exception thrown by a JS callback takes precedence.
    if ( ! env.IsExceptionPending()) {
        napi_throw(env, buildException(env, error_code));
    }
    return env.Undefined();
}

inline
bool
argumentCountMismatch(const Napi::CallbackInfo & info, size_t expectedCount) {
    return info.Length() != expectedCount;
}

inline
Napi::Value
throwArgumentCountMismatchException(const Napi::CallbackInfo & info, size_t expectedCount) {
    std::ostringstream msg;
    msg << "argument count mismatch: expected " << expectedCount
        << ", but got " <<  info.Length() << " arguments.";
    return throwError(info.Env(), msg.str().c_str());
}

inline
Napi::Value
stringOrUndefined(Napi::Env env, const char * str) {
    if (str) {
        return Napi::String::New(env, str);
    } else {
        return env.Undefined();
    }
}

inline
bool
isNullOrUndefined(const Napi::Value & v) {
    return v.IsNull() || v.IsUndefined();
}

// Equivalents of v8::Value::IsInt32() / IsUint32()
inline
bool
IsInt32(const Napi::Value & v) {
    if ( ! v.IsNumber()) return false;
    double d = v.As<Napi::Number>().DoubleValue();
    return d >= INT32_MIN && d <= INT32_MAX && d == static_cast<double>(static_cast<int32_t>(d));
}

inline
bool
IsUint32(const Napi::Value & v) {
    if ( ! v.IsNumber()) return false;
    double d = v.As<Napi::Number>().DoubleValue();
    return d >= 0 && d <= UINT32_MAX && d == static_cast<double>(static_cast<uint32_t>(d));
}

inline
int32_t
ToInt32(const Napi::Value & v) {
    return v.As<Napi::Number>().Int32Value();
}

inline
uint32_t
ToUint32(const Napi::Value & v) {
    return v.As<Napi::Number>().Uint32Value();
}

inline
std::string
ToUtf8(const Napi::Value & v) {
    return v.As<Napi::String>().Utf8Value();
}

} // end of namespace node_mdns

#endif // NODE_MDNS_UTILS_INCLUDED
