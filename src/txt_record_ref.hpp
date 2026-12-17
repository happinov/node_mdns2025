#ifndef NODE_MDNS_TXT_RECORD_REF_INCLUDED
#define NODE_MDNS_TXT_RECORD_REF_INCLUDED

#include "mdns_utils.hpp"

namespace node_mdns {

class TxtRecordRef : public Napi::ObjectWrap<TxtRecordRef> {
    public:
        explicit TxtRecordRef(const Napi::CallbackInfo & info);
        ~TxtRecordRef();

        static Napi::Function Initialize(Napi::Env env, AddonData * data);

        static bool HasInstance(Napi::Env env, const Napi::Value & value);
        static TxtRecordRef * FromValue(const Napi::Value & value);

        TXTRecordRef & GetTxtRecordRef() { return ref_; }

        void Create(uint16_t bufferLength, void * buffer);
        void Deallocate();

    private:
        TXTRecordRef ref_;
        bool created_;
};

} // end of namespace node_mdns
#endif // NODE_MDNS_TXT_RECORD_REF_INCLUDED
