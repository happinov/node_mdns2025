#ifndef NODE_MDNS_SERVICE_REF_INCLUDED
#define NODE_MDNS_SERVICE_REF_INCLUDED

#include <vector>

namespace node_mdns {

class ServiceRef : public Napi::ObjectWrap<ServiceRef> {
    public:
        explicit ServiceRef(const Napi::CallbackInfo & info);
        ~ServiceRef();

        static Napi::Function Initialize(Napi::Env env, AddonData * data);

        static bool HasInstance(Napi::Env env, const Napi::Value & value);
        static ServiceRef * FromValue(const Napi::Value & value);

        bool IsInitialized() const;

        void SetCallback(const Napi::Function & callback);
        bool HasCallback() const;

        DNSServiceRef & GetServiceRef();
        void SetServiceRef(DNSServiceRef ref);

        Napi::Value GetContext();
        void SetContext(const Napi::Value & context);

        // The receiver of the callbacks. Only valid during a call to
        // DNSServiceProcessResult(), which is where the callbacks are invoked.
        void SetThis(napi_value This);

        // Invoke the JS callback. Must be called from inside a HandleScope.
        void InvokeCallback(const std::vector<napi_value> & args);

        bool SetSocketFlags();

    private:
        Napi::Value GetFd(const Napi::CallbackInfo & info);
        Napi::Value GetInitialized(const Napi::CallbackInfo & info);

        DNSServiceRef ref_;
        Napi::FunctionReference callback_;
        napi_value this_;
        // Holds the context value in an object, since references to
        // primitive values are not supported by older Node-API versions.
        Napi::ObjectReference context_holder_;
};

} // end of namespace node_mdns
#endif // NODE_MDNS_SERVICE_REF_INCLUDED
