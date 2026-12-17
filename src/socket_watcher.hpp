#ifndef NODE_MDNS_SOCKET_WATCHER_INCLUDED
#define NODE_MDNS_SOCKET_WATCHER_INCLUDED

#include <uv.h>

namespace node_mdns {

class SocketWatcher : public Napi::ObjectWrap<SocketWatcher> {
    public:
        explicit SocketWatcher(const Napi::CallbackInfo & info);
        ~SocketWatcher();

        static Napi::Function Initialize(Napi::Env env, AddonData * data);

    private:
        uv_poll_t * poll_;
        int fd_;
        int events_;
        bool referenced_;
        napi_async_context async_context_;

        Napi::Value Set(const Napi::CallbackInfo & info);
        Napi::Value Start(const Napi::CallbackInfo & info);
        Napi::Value Stop(const Napi::CallbackInfo & info);

        void Start();
        void Stop();
        static void Callback(uv_poll_t * w, int status, int events);
        static void OnClose(uv_handle_t * handle);
};

} // end of namespace node_mdns

#endif // NODE_MDNS_SOCKET_WATCHER_INCLUDED
