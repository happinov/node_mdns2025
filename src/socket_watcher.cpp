#include "mdns.hpp"

#include <string.h>

#include "mdns_utils.hpp"
#include "socket_watcher.hpp"

namespace node_mdns {

static const napi_property_attributes kMethodAttributes =
    static_cast<napi_property_attributes>(napi_writable | napi_configurable);

SocketWatcher::SocketWatcher(const Napi::CallbackInfo & info) :
    Napi::ObjectWrap<SocketWatcher>(info),
    poll_(NULL), fd_(0), events_(0), referenced_(false), async_context_(NULL)
{
    napi_async_init(info.Env(), NULL,
            Napi::String::New(info.Env(), "SocketWatcher"), & async_context_);
}

SocketWatcher::~SocketWatcher() {
    if (poll_ != NULL) {
        poll_->data = NULL;
        uv_close(reinterpret_cast<uv_handle_t*>(poll_), OnClose);
        poll_ = NULL;
    }
    if (async_context_ != NULL) {
        napi_async_destroy(Env(), async_context_);
        async_context_ = NULL;
    }
}

void
SocketWatcher::OnClose(uv_handle_t * handle) {
    delete reinterpret_cast<uv_poll_t*>(handle);
}

Napi::Function
SocketWatcher::Initialize(Napi::Env env, AddonData * data) {
    Napi::Function constructor = DefineClass(env, "SocketWatcher", {
        // writable and configurable, like methods created by NAN / V8
        // templates (they may be overridden, e.g. in tests).
        InstanceMethod<&SocketWatcher::Set>("set", kMethodAttributes),
        InstanceMethod<&SocketWatcher::Start>("start", kMethodAttributes),
        InstanceMethod<&SocketWatcher::Stop>("stop", kMethodAttributes),
    });
    data->socketWatcherConstructor = Napi::Persistent(constructor);
    return constructor;
}

Napi::Value
SocketWatcher::Start(const Napi::CallbackInfo & info) {
    Start();
    return info.Env().Undefined();
}

void
SocketWatcher::Start() {
    if (poll_ == NULL) {
        uv_loop_t * loop = NULL;
        if (napi_get_uv_event_loop(Env(), & loop) != napi_ok || loop == NULL) {
            throwError(Env(), "failed to get the event loop");
            return;
        }
        uv_poll_t * poll = new uv_poll_t;
        memset(poll, 0, sizeof(uv_poll_t));
        int r = uv_poll_init_socket(loop, poll, fd_);
        if (r != 0) {
            delete poll;
            throwError(Env(), (std::string("failed to watch socket: ") +
                        uv_strerror(r)).c_str());
            return;
        }
        poll->data = this;
        poll_ = poll;
    }

    // Keep the JS object alive while the socket is being watched.
    if ( ! referenced_) {
        Ref();
        referenced_ = true;
    }

    if ( ! uv_is_active(reinterpret_cast<uv_handle_t*>(poll_))) {
        uv_poll_start(poll_, events_, & SocketWatcher::Callback);
    }
}

void
SocketWatcher::Callback(uv_poll_t * w, int status, int revents) {
    SocketWatcher * watcher = static_cast<SocketWatcher*>(w->data);
    if ( ! watcher) return;

    Napi::Env env = watcher->Env();
    Napi::HandleScope scope(env);

    Napi::Object self = watcher->Value();
    Napi::Value callback_v = self.Get("callback");
    if ( ! callback_v.IsFunction()) {
        watcher->Stop();
        return;
    }

    napi_value argv[2];
    argv[0] = Napi::Boolean::New(env, (revents & UV_READABLE) != 0);
    argv[1] = Napi::Boolean::New(env, (revents & UV_WRITABLE) != 0);

    napi_value result;
    napi_status s = napi_make_callback(env, watcher->async_context_, self,
            callback_v, 2, argv, & result);
    if (s != napi_ok && env.IsExceptionPending()) {
        // Same as an exception thrown from any other event loop callback.
        napi_value error;
        napi_get_and_clear_last_exception(env, & error);
        napi_fatal_exception(env, error);
    }
}

Napi::Value
SocketWatcher::Stop(const Napi::CallbackInfo & info) {
    Stop();
    return info.Env().Undefined();
}

void
SocketWatcher::Stop() {
    if (poll_ != NULL) {
        uv_poll_stop(poll_);
    }
    if (referenced_) {
        Unref();
        referenced_ = false;
    }
}

Napi::Value
SocketWatcher::Set(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if ( ! IsInt32(info[0])) {
        return throwTypeError(env, "First arg should be a file descriptor.");
    }
    int fd = ToInt32(info[0]);
    if ( ! info[1].IsBoolean()) {
        return throwTypeError(env, "Second arg should be a boolean (readable).");
    }
    int events = 0;

    if (info[1].As<Napi::Boolean>().Value()) events |= UV_READABLE;

    if ( ! info[2].IsBoolean()) {
        return throwTypeError(env, "Third arg should be a boolean (writable).");
    }

    if (info[2].As<Napi::Boolean>().Value()) events |= UV_WRITABLE;

    if (poll_ != NULL) {
        return throwError(env, "SocketWatcher is already started");
    }

    fd_ = fd;
    events_ = events;
    return env.Undefined();
}

} // end of namespace node_mdns
