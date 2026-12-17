#include "mdns.hpp"

#include "mdns_utils.hpp"
#include "dns_service_ref.hpp"
#include "txt_record_ref.hpp"
#include "socket_watcher.hpp"

// Same semantics as NODE_DEFINE_CONSTANT: read-only, enumerable number.
#define MDNS_DEFINE_CONSTANT(target, constant)                              \
    (target).DefineProperty(Napi::PropertyDescriptor::Value(#constant,     \
        Napi::Number::New(env, static_cast<double>(constant)),             \
        napi_enumerable))

namespace node_mdns {

// === dns_sd ===========================================
Napi::Value DNSServiceRegister(const Napi::CallbackInfo & info);
Napi::Value DNSServiceUpdateRecord(const Napi::CallbackInfo & info);
Napi::Value DNSServiceRefSockFD(const Napi::CallbackInfo & info);
Napi::Value DNSServiceProcessResult(const Napi::CallbackInfo & info);
Napi::Value DNSServiceBrowse(const Napi::CallbackInfo & info);
Napi::Value DNSServiceRefDeallocate(const Napi::CallbackInfo & info);
Napi::Value DNSServiceResolve(const Napi::CallbackInfo & info);
Napi::Value DNSServiceEnumerateDomains(const Napi::CallbackInfo & info);
#ifdef HAVE_DNSSERVICEGETADDRINFO
Napi::Value DNSServiceGetAddrInfo(const Napi::CallbackInfo & info);
#endif
Napi::Value TXTRecordCreate(const Napi::CallbackInfo & info);
Napi::Value TXTRecordDeallocate(const Napi::CallbackInfo & info);
Napi::Value TXTRecordSetValue(const Napi::CallbackInfo & info);
Napi::Value TXTRecordGetLength(const Napi::CallbackInfo & info);

// === posix ============================================
#ifdef NODE_MDNS_HAVE_INTERFACE_NAME_CONVERSION
Napi::Value if_nametoindex(const Napi::CallbackInfo & info);
Napi::Value if_indextoname(const Napi::CallbackInfo & info);
#endif

// === additions ========================================
Napi::Value txtRecordBufferToObject(const Napi::CallbackInfo & info);
Napi::Value exportConstants(const Napi::CallbackInfo & info);
Napi::Value buildException(const Napi::CallbackInfo & info);

// === locals ===========================================

void addConstants(Napi::Env env, Napi::Object target);

static
void
defineFunction(Napi::Env env, Napi::Object target, const char * name,
        Napi::Function::Callback f)
{
    target.Set(name, Napi::Function::New(env, f, name));
}

Napi::Object
init(Napi::Env env, Napi::Object target) {
    AddonData * data = new AddonData();
    env.SetInstanceData(data);

    target.Set("DNSServiceRef", ServiceRef::Initialize(env, data));
    target.Set("TXTRecordRef", TxtRecordRef::Initialize(env, data));
    target.Set("SocketWatcher", SocketWatcher::Initialize(env, data));

    defineFunction(env, target, "DNSServiceRegister", DNSServiceRegister);
    defineFunction(env, target, "DNSServiceUpdateRecord", DNSServiceUpdateRecord);
    defineFunction(env, target, "DNSServiceRefSockFD", DNSServiceRefSockFD);
    defineFunction(env, target, "DNSServiceProcessResult", DNSServiceProcessResult);
    defineFunction(env, target, "DNSServiceBrowse", DNSServiceBrowse);
    defineFunction(env, target, "DNSServiceRefDeallocate", DNSServiceRefDeallocate);
    defineFunction(env, target, "DNSServiceResolve", DNSServiceResolve);
    defineFunction(env, target, "DNSServiceEnumerateDomains",
            DNSServiceEnumerateDomains);
#ifdef HAVE_DNSSERVICEGETADDRINFO
    defineFunction(env, target, "DNSServiceGetAddrInfo", DNSServiceGetAddrInfo);
#endif
    defineFunction(env, target, "TXTRecordCreate", TXTRecordCreate);
    defineFunction(env, target, "TXTRecordDeallocate", TXTRecordDeallocate);
    defineFunction(env, target, "TXTRecordSetValue", TXTRecordSetValue);
    defineFunction(env, target, "TXTRecordGetLength", TXTRecordGetLength);

#ifdef NODE_MDNS_HAVE_INTERFACE_NAME_CONVERSION
    defineFunction(env, target, "if_nametoindex", if_nametoindex);
    defineFunction(env, target, "if_indextoname", if_indextoname);
#endif

    defineFunction(env, target, "txtRecordBufferToObject", txtRecordBufferToObject);
    defineFunction(env, target, "buildException", buildException);
    defineFunction(env, target, "exportConstants", exportConstants);

    addConstants(env, target);
    return target;
}

Napi::Value
buildException(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 1)) {
        return throwArgumentCountMismatchException(info, 1);
    }
    if ( ! IsInt32(info[0])) {
        return throwTypeError(env, "argument 1 must be an integer "
                "(DNSServiceErrorType)");
    }

    DNSServiceErrorType error = ToInt32(info[0]);
    return buildException(env, error);
}

void
addConstants(Napi::Env env, Napi::Object target) {
    // DNS Classes
    MDNS_DEFINE_CONSTANT(target, kDNSServiceClass_IN);

    // DNS Error Codes
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoError);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Unknown);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoSuchName);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoMemory);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadParam);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadReference);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadState);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadFlags);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Unsupported);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NotInitialized);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_AlreadyRegistered);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NameConflict);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Invalid);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Firewall);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Incompatible);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadInterfaceIndex);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Refused);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoSuchRecord);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoAuth);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoSuchKey);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NATTraversal);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_DoubleNAT);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadTime);
#if defined(kDNSServiceErr_BadSig) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadSig);
#endif
#if defined(kDNSServiceErr_BadKey) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_BadKey);
#endif
#if defined(kDNSServiceErr_Transient) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Transient);
#endif
#if defined(kDNSServiceErr_ServiceNotRunning) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_ServiceNotRunning);
#endif
#if defined(kDNSServiceErr_NATPortMappingUnsupported) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NATPortMappingUnsupported);
#endif
#if defined(kDNSServiceErr_NATPortMappingDisabled) || _DNS_SD_H+0 >= 1610100
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NATPortMappingDisabled);
#endif
#if defined(kDNSServiceErr_NoRouter) || _DNS_SD_H+0 >= 1710400
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_NoRouter);
#endif
#if defined(kDNSServiceErr_PollingMode) || _DNS_SD_H+0 >= 1710400
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_PollingMode);
#endif
#if defined(kDNSServiceErr_Timeout) || _DNS_SD_H+0 >= 3200500
    MDNS_DEFINE_CONSTANT(target, kDNSServiceErr_Timeout);
#endif

    // Interface Index
#ifdef kDNSServiceInterfaceIndexAny
    MDNS_DEFINE_CONSTANT(target, kDNSServiceInterfaceIndexAny);
#endif
#ifdef kDNSServiceInterfaceIndexLocalOnly
    MDNS_DEFINE_CONSTANT(target, kDNSServiceInterfaceIndexLocalOnly);
#endif
#ifdef kDNSServiceInterfaceIndexP2P
    MDNS_DEFINE_CONSTANT(target, kDNSServiceInterfaceIndexP2P);
#endif
#ifdef kDNSServiceInterfaceIndexUnicast
    MDNS_DEFINE_CONSTANT(target, kDNSServiceInterfaceIndexUnicast);
#endif

    // DNS Service Types
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_A);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NS);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MD);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MF);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_CNAME);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SOA);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MB);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MG);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NULL);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_WKS);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_PTR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_HINFO);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MINFO);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MX);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_TXT);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_RP);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_AFSDB);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_X25);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_ISDN);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_RT);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NSAP);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NSAP_PTR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SIG);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_KEY);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_PX);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_GPOS);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_AAAA);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_LOC);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NXT);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_EID);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NIMLOC);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SRV);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_ATMA);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NAPTR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_KX);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_CERT);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_A6);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_DNAME);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SINK);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_OPT);
#ifdef kDNSServiceType_APL
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_APL);
#endif
#ifdef kDNSServiceType_DS
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_DS);
#endif
#ifdef kDNSServiceType_SSHFP
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SSHFP);
#endif
#ifdef kDNSServiceType_IPSECKEY
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_IPSECKEY);
#endif
#ifdef kDNSServiceType_RRSIG
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_RRSIG);
#endif
#ifdef kDNSServiceType_NSEC
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NSEC);
#endif
#ifdef kDNSServiceType_DNSKEY
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_DNSKEY);
#endif
#ifdef kDNSServiceType_DHCID
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_DHCID);
#endif
#ifdef kDNSServiceType_NSEC3
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NSEC3);
#endif
#ifdef kDNSServiceType_NSEC3PARAM
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_NSEC3PARAM);
#endif
#ifdef kDNSServiceType_HIP
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_HIP);
#endif
#ifdef kDNSServiceType_SPF
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_SPF);
#endif
#ifdef kDNSServiceType_UINFO
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_UINFO);
#endif
#ifdef kDNSServiceType_UID
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_UID);
#endif
#ifdef kDNSServiceType_GID
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_GID);
#endif
#ifdef kDNSServiceType_UNSPEC
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_UNSPEC);
#endif
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_TKEY);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_TSIG);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_IXFR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_AXFR);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MAILB);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_MAILA);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceType_ANY);

    // General Flags
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsMoreComing);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsAdd);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsDefault);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsNoAutoRename);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsShared);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsUnique);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsBrowseDomains);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsRegistrationDomains);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsLongLivedQuery);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsAllowRemoteQuery);
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsForceMulticast);
#ifdef kDNSServiceFlagsForce
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsForce);
#endif
#ifdef kDNSServiceFlagsReturnIntermediates
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsReturnIntermediates);
#endif
#ifdef kDNSServiceFlagsNonBrowsable
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsNonBrowsable);
#endif
#ifdef kDNSServiceFlagsShareConnection
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsShareConnection);
#endif
#ifdef kDNSServiceFlagsSuppressUnusable
    MDNS_DEFINE_CONSTANT(target, kDNSServiceFlagsSuppressUnusable);
#endif
}

Napi::Value
exportConstants(const Napi::CallbackInfo & info) {
    Napi::Env env = info.Env();
    if (argumentCountMismatch(info, 1)) {
        return throwArgumentCountMismatchException(info, 1);
    }
    if ( ! info[0].IsObject()) {
        return throwTypeError(env, "argument 1 must be an object.");
    }

    addConstants(env, info[0].As<Napi::Object>());
    return env.Undefined();
}

} // end of namespace node_mdns

static Napi::Object InitModule(Napi::Env env, Napi::Object exports) {
    return node_mdns::init(env, exports);
}

NODE_API_MODULE(dns_sd_bindings, InitModule)
