// Type definitions for mdns2025
// Project: https://github.com/happinov/node_mdns2025

/// <reference types="node" />

import { EventEmitter } from 'events';

// ---------------------------------------------------------------------------
// Service types
// ---------------------------------------------------------------------------

export interface ServiceTypeJSON {
    name: string;
    protocol: 'tcp' | 'udp' | '_tcp' | '_udp' | string;
    subtypes?: string[];
    fullyQualified?: boolean;
}

/**
 * Anything `makeServiceType()` accepts: a `ServiceType`, a string such as
 * `'_http._tcp'` or `'_http._tcp,_printer'`, an array such as
 * `['http', 'tcp', 'printer']`, or a `{ name, protocol, subtypes }` object.
 */
export type ServiceTypeLike = ServiceType | string | string[] | ServiceTypeJSON;

export class ServiceType {
    /** `'_services._dns-sd._udp.'` */
    static wildcard: string;

    constructor();
    constructor(type: string | string[] | ServiceTypeJSON);
    constructor(name: string, protocol: string, ...subtypes: string[]);

    name: string;
    protocol: string;
    subtypes: string[];
    fullyQualified?: boolean;

    isWildcard(): boolean;
    toString(): string;
    fromString(string: string): void;
    toArray(): string[];
    fromArray(array: string[]): void;
    fromJSON(obj: ServiceTypeJSON): void;
    matches(other: ServiceType): boolean;
}

export function makeServiceType(type: ServiceTypeLike): ServiceType;
export function makeServiceType(name: string, protocol: string, ...subtypes: string[]): ServiceType;

/** Builds a TCP service type, e.g. `tcp('http')` or `tcp('http', 'printer')`. */
export function tcp(name: string, ...subtypes: string[]): ServiceType;
export function tcp(type: string[] | ServiceTypeJSON): ServiceType;
/** Builds a UDP service type, e.g. `udp('osc')`. */
export function udp(name: string, ...subtypes: string[]): ServiceType;
export function udp(type: string[] | ServiceTypeJSON): ServiceType;

// ---------------------------------------------------------------------------
// Errors, TXT records, services
// ---------------------------------------------------------------------------

/** Errors raised by the dns_sd layer carry the DNSServiceErrorType code. */
export interface DNSServiceError extends Error {
    errorCode: number;
}

export type TXTRecordValue = string | number | boolean | Buffer | null | undefined;
export type TXTRecordObject = Record<string, TXTRecordValue>;

/** Network interface: name (`'en0'`), IP address, or interface index. */
export type NetworkInterface = string | number;

/** A service found by a `Browser`. Fields after `flags` are filled in by the resolver sequence. */
export interface Service {
    interfaceIndex: number;
    type: ServiceType;
    replyDomain: string;
    flags: number;
    name?: string;
    networkInterface?: string;
    fullname?: string;
    host?: string;
    port?: number;
    rawTxtRecord?: Buffer;
    txtRecord?: Record<string, string | Buffer | undefined>;
    addresses?: string[];
}

export class MDNSService extends EventEmitter {
    constructor();
    serviceRef: dns_sd.DNSServiceRef | null;
    watcher: dns_sd.SocketWatcher;
    start(): void;
    stop(): void;
}

// ---------------------------------------------------------------------------
// Advertisement
// ---------------------------------------------------------------------------

export interface AdvertisementOptions {
    name?: string;
    domain?: string;
    host?: string;
    txtRecord?: TXTRecordObject | dns_sd.TXTRecordRef | Buffer;
    flags?: number;
    networkInterface?: NetworkInterface;
    /** @deprecated use `networkInterface` */
    interfaceIndex?: NetworkInterface;
    context?: any;
}

export interface RegisteredService {
    name: string;
    type: ServiceType;
    domain: string;
    flags: number;
}

export type AdvertisementCallback = (
    this: Advertisement,
    error: DNSServiceError | undefined,
    service: RegisteredService,
    context?: any
) => void;

export class Advertisement extends MDNSService {
    constructor(serviceType: ServiceTypeLike, port: number, options?: AdvertisementOptions, callback?: AdvertisementCallback);
    constructor(serviceType: ServiceTypeLike, port: number, callback: AdvertisementCallback);

    static create(serviceType: ServiceTypeLike, port: number, options?: AdvertisementOptions, callback?: AdvertisementCallback): Advertisement;
    static create(serviceType: ServiceTypeLike, port: number, callback: AdvertisementCallback): Advertisement;

    updateTXTRecord(txtRecord: TXTRecordObject | dns_sd.TXTRecordRef | Buffer | null): void;

    on(event: 'error', listener: (error: Error) => void): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this;
    once(event: 'error', listener: (error: Error) => void): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this;
}

export function createAdvertisement(serviceType: ServiceTypeLike, port: number, options?: AdvertisementOptions, callback?: AdvertisementCallback): Advertisement;
export function createAdvertisement(serviceType: ServiceTypeLike, port: number, callback: AdvertisementCallback): Advertisement;

// ---------------------------------------------------------------------------
// Browser and resolver sequence
// ---------------------------------------------------------------------------

export type ResolverStep = (service: Service, next: (error?: Error) => void) => void;

export interface BrowserOptions {
    domain?: string;
    flags?: number;
    networkInterface?: NetworkInterface;
    /** @deprecated use `networkInterface` */
    interfaceIndex?: NetworkInterface;
    context?: any;
    resolverSequence?: ResolverStep[];
    /** Set to `false` to skip mapping interface indexes to names. Default `true`. */
    lookupInterfaceNames?: boolean;
}

export class Browser extends MDNSService {
    constructor(serviceType: ServiceTypeLike, options?: BrowserOptions);
    static create(serviceType: ServiceTypeLike, options?: BrowserOptions): Browser;
    static defaultResolverSequence: ResolverStep[];

    on(event: 'serviceUp' | 'serviceDown' | 'serviceChanged', listener: (service: Service, context?: any) => void): this;
    on(event: 'error', listener: (error: Error, service?: Service) => void): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this;
    once(event: 'serviceUp' | 'serviceDown' | 'serviceChanged', listener: (service: Service, context?: any) => void): this;
    once(event: 'error', listener: (error: Error, service?: Service) => void): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this;
}

export function createBrowser(serviceType: ServiceTypeLike, options?: BrowserOptions): Browser;
/** Browses for service types (wildcard browse); the resolver sequence defaults to empty. */
export function browseThemAll(options?: BrowserOptions): Browser;

export function resolve(service: Service, callback: (error: Error | undefined, service: Service) => void): void;
export function resolve(service: Service, sequence: ResolverStep[], callback: (error: Error | undefined, service: Service) => void): void;

/** Resolver sequence tasks, for building a custom `resolverSequence`. */
export namespace rst {
    function DNSServiceResolve(options?: { flags?: number; unwrapTxtRecord?: boolean }): ResolverStep;
    function DNSServiceGetAddrInfo(options?: { families?: Array<4 | 6> }): ResolverStep;
    function getaddrinfo(options?: { families?: Array<4 | 6> }): ResolverStep;
    function makeAddressesUnique(): ResolverStep;
    function filterAddresses(filter: (address: string, index: number, array: string[]) => boolean): ResolverStep;
    function logService(): ResolverStep;
}

/** The loopback interface: `kDNSServiceInterfaceIndexLocalOnly` where supported, otherwise its name. */
export function loopbackInterface(): NetworkInterface;

/** `true` when running on Avahi's Bonjour compatibility layer. */
export const isAvahi: boolean;

// ---------------------------------------------------------------------------
// Low-level bindings (dns_sd.h)
// ---------------------------------------------------------------------------

export namespace dns_sd {
    class DNSServiceRef {
        constructor();
        readonly fd: number;
        readonly initialized: boolean;
    }

    class TXTRecordRef {
        constructor();
        buffer?: Buffer;
    }

    class SocketWatcher {
        constructor();
        host?: any;
        callback?: () => void;
        set(fd: number, readable: boolean, writable: boolean): void;
        start(): void;
        stop(): void;
    }

    type Context = any;

    function DNSServiceRegister(
        sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
        name: string | null, regtype: string, domain: string | null,
        host: string | null, port: number,
        txtRecord: TXTRecordRef | Buffer | null,
        callback: ((sdRef: DNSServiceRef, flags: number, errorCode: number,
            name: string, serviceType: string, domain: string, context: Context) => void) | null,
        context: Context
    ): void;

    function DNSServiceUpdateRecord(
        sdRef: DNSServiceRef, recordRef: null, flags: number,
        txtRecord: TXTRecordRef | Buffer | null, ttl: number
    ): void;

    function DNSServiceBrowse(
        sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
        regtype: string, domain: string | null,
        callback: (sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
            errorCode: number, serviceName: string, serviceType: string,
            replyDomain: string, context: Context) => void,
        context: Context
    ): void;

    function DNSServiceResolve(
        sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
        name: string, regtype: string, domain: string,
        callback: (sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
            errorCode: number, fullname: string, hosttarget: string,
            port: number, txtRecord: Buffer, context: Context) => void,
        context: Context
    ): void;

    function DNSServiceEnumerateDomains(
        sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
        callback: (sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
            errorCode: number, replyDomain: string, context: Context) => void,
        context: Context
    ): void;

    /** Not available on every platform. */
    const DNSServiceGetAddrInfo: undefined | ((
        sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
        protocol: number, hostname: string,
        callback: (sdRef: DNSServiceRef, flags: number, interfaceIndex: number,
            errorCode: number, hostname: string, address: string,
            ttl: number, context: Context) => void,
        context: Context
    ) => void);

    function DNSServiceRefSockFD(sdRef: DNSServiceRef): number;
    function DNSServiceProcessResult(sdRef: DNSServiceRef): void;
    function DNSServiceRefDeallocate(sdRef: DNSServiceRef): void;

    function TXTRecordCreate(txtRecord: TXTRecordRef, buffer?: Buffer | null): void;
    function TXTRecordDeallocate(txtRecord: TXTRecordRef): void;
    function TXTRecordSetValue(txtRecord: TXTRecordRef, key: string, value?: string | Buffer | null): void;
    function TXTRecordGetLength(txtRecord: TXTRecordRef): number;

    /** Not available on every platform. */
    const if_nametoindex: undefined | ((name: string) => number);
    /** Not available on every platform. */
    const if_indextoname: undefined | ((index: number) => string);

    function txtRecordBufferToObject(buffer: Buffer): Record<string, string | Buffer | undefined>;
    function buildException(errorCode: number): DNSServiceError | undefined;
    function exportConstants(target: object): void;

    const kDNSServiceClass_IN: number;
    const kDNSServiceErr_NoError: number;
    const kDNSServiceErr_Unknown: number;
    const kDNSServiceErr_NoSuchName: number;
    const kDNSServiceErr_NoMemory: number;
    const kDNSServiceErr_BadParam: number;
    const kDNSServiceErr_BadReference: number;
    const kDNSServiceErr_BadState: number;
    const kDNSServiceErr_BadFlags: number;
    const kDNSServiceErr_Unsupported: number;
    const kDNSServiceErr_NotInitialized: number;
    const kDNSServiceErr_AlreadyRegistered: number;
    const kDNSServiceErr_NameConflict: number;
    const kDNSServiceErr_Invalid: number;
    const kDNSServiceErr_Firewall: number;
    const kDNSServiceErr_Incompatible: number;
    const kDNSServiceErr_BadInterfaceIndex: number;
    const kDNSServiceErr_Refused: number;
    const kDNSServiceErr_NoSuchRecord: number;
    const kDNSServiceErr_NoAuth: number;
    const kDNSServiceErr_NoSuchKey: number;
    const kDNSServiceErr_NATTraversal: number;
    const kDNSServiceErr_DoubleNAT: number;
    const kDNSServiceErr_BadTime: number;
    const kDNSServiceErr_BadSig: number;
    const kDNSServiceErr_BadKey: number;
    const kDNSServiceErr_Transient: number;
    const kDNSServiceErr_ServiceNotRunning: number;
    const kDNSServiceErr_NATPortMappingUnsupported: number;
    const kDNSServiceErr_NATPortMappingDisabled: number;
    const kDNSServiceErr_NoRouter: number;
    const kDNSServiceErr_PollingMode: number;
    const kDNSServiceErr_Timeout: number;
    const kDNSServiceInterfaceIndexAny: number;
    const kDNSServiceInterfaceIndexLocalOnly: number;
    const kDNSServiceInterfaceIndexP2P: number;
    const kDNSServiceInterfaceIndexUnicast: number;
    const kDNSServiceType_A: number;
    const kDNSServiceType_NS: number;
    const kDNSServiceType_MD: number;
    const kDNSServiceType_MF: number;
    const kDNSServiceType_CNAME: number;
    const kDNSServiceType_SOA: number;
    const kDNSServiceType_MB: number;
    const kDNSServiceType_MG: number;
    const kDNSServiceType_MR: number;
    const kDNSServiceType_NULL: number;
    const kDNSServiceType_WKS: number;
    const kDNSServiceType_PTR: number;
    const kDNSServiceType_HINFO: number;
    const kDNSServiceType_MINFO: number;
    const kDNSServiceType_MX: number;
    const kDNSServiceType_TXT: number;
    const kDNSServiceType_RP: number;
    const kDNSServiceType_AFSDB: number;
    const kDNSServiceType_X25: number;
    const kDNSServiceType_ISDN: number;
    const kDNSServiceType_RT: number;
    const kDNSServiceType_NSAP: number;
    const kDNSServiceType_NSAP_PTR: number;
    const kDNSServiceType_SIG: number;
    const kDNSServiceType_KEY: number;
    const kDNSServiceType_PX: number;
    const kDNSServiceType_GPOS: number;
    const kDNSServiceType_AAAA: number;
    const kDNSServiceType_LOC: number;
    const kDNSServiceType_NXT: number;
    const kDNSServiceType_EID: number;
    const kDNSServiceType_NIMLOC: number;
    const kDNSServiceType_SRV: number;
    const kDNSServiceType_ATMA: number;
    const kDNSServiceType_NAPTR: number;
    const kDNSServiceType_KX: number;
    const kDNSServiceType_CERT: number;
    const kDNSServiceType_A6: number;
    const kDNSServiceType_DNAME: number;
    const kDNSServiceType_SINK: number;
    const kDNSServiceType_OPT: number;
    const kDNSServiceType_APL: number;
    const kDNSServiceType_DS: number;
    const kDNSServiceType_SSHFP: number;
    const kDNSServiceType_IPSECKEY: number;
    const kDNSServiceType_RRSIG: number;
    const kDNSServiceType_NSEC: number;
    const kDNSServiceType_DNSKEY: number;
    const kDNSServiceType_DHCID: number;
    const kDNSServiceType_NSEC3: number;
    const kDNSServiceType_NSEC3PARAM: number;
    const kDNSServiceType_HIP: number;
    const kDNSServiceType_SPF: number;
    const kDNSServiceType_UINFO: number;
    const kDNSServiceType_UID: number;
    const kDNSServiceType_GID: number;
    const kDNSServiceType_UNSPEC: number;
    const kDNSServiceType_TKEY: number;
    const kDNSServiceType_TSIG: number;
    const kDNSServiceType_IXFR: number;
    const kDNSServiceType_AXFR: number;
    const kDNSServiceType_MAILB: number;
    const kDNSServiceType_MAILA: number;
    const kDNSServiceType_ANY: number;
    const kDNSServiceFlagsMoreComing: number;
    const kDNSServiceFlagsAdd: number;
    const kDNSServiceFlagsDefault: number;
    const kDNSServiceFlagsNoAutoRename: number;
    const kDNSServiceFlagsShared: number;
    const kDNSServiceFlagsUnique: number;
    const kDNSServiceFlagsBrowseDomains: number;
    const kDNSServiceFlagsRegistrationDomains: number;
    const kDNSServiceFlagsLongLivedQuery: number;
    const kDNSServiceFlagsAllowRemoteQuery: number;
    const kDNSServiceFlagsForceMulticast: number;
    const kDNSServiceFlagsForce: number;
    const kDNSServiceFlagsReturnIntermediates: number;
    const kDNSServiceFlagsNonBrowsable: number;
    const kDNSServiceFlagsShareConnection: number;
    const kDNSServiceFlagsSuppressUnusable: number;
}

// ---------------------------------------------------------------------------
// dns_sd constants, also exported at the top level. Some are only present
// when the platform's dns_sd.h defines them.
// ---------------------------------------------------------------------------

export const 
    kDNSServiceClass_IN: number,
    kDNSServiceErr_NoError: number,
    kDNSServiceErr_Unknown: number,
    kDNSServiceErr_NoSuchName: number,
    kDNSServiceErr_NoMemory: number,
    kDNSServiceErr_BadParam: number,
    kDNSServiceErr_BadReference: number,
    kDNSServiceErr_BadState: number,
    kDNSServiceErr_BadFlags: number,
    kDNSServiceErr_Unsupported: number,
    kDNSServiceErr_NotInitialized: number,
    kDNSServiceErr_AlreadyRegistered: number,
    kDNSServiceErr_NameConflict: number,
    kDNSServiceErr_Invalid: number,
    kDNSServiceErr_Firewall: number,
    kDNSServiceErr_Incompatible: number,
    kDNSServiceErr_BadInterfaceIndex: number,
    kDNSServiceErr_Refused: number,
    kDNSServiceErr_NoSuchRecord: number,
    kDNSServiceErr_NoAuth: number,
    kDNSServiceErr_NoSuchKey: number,
    kDNSServiceErr_NATTraversal: number,
    kDNSServiceErr_DoubleNAT: number,
    kDNSServiceErr_BadTime: number,
    kDNSServiceErr_BadSig: number,
    kDNSServiceErr_BadKey: number,
    kDNSServiceErr_Transient: number,
    kDNSServiceErr_ServiceNotRunning: number,
    kDNSServiceErr_NATPortMappingUnsupported: number,
    kDNSServiceErr_NATPortMappingDisabled: number,
    kDNSServiceErr_NoRouter: number,
    kDNSServiceErr_PollingMode: number,
    kDNSServiceErr_Timeout: number,
    kDNSServiceInterfaceIndexAny: number,
    kDNSServiceInterfaceIndexLocalOnly: number,
    kDNSServiceInterfaceIndexP2P: number,
    kDNSServiceInterfaceIndexUnicast: number,
    kDNSServiceType_A: number,
    kDNSServiceType_NS: number,
    kDNSServiceType_MD: number,
    kDNSServiceType_MF: number,
    kDNSServiceType_CNAME: number,
    kDNSServiceType_SOA: number,
    kDNSServiceType_MB: number,
    kDNSServiceType_MG: number,
    kDNSServiceType_MR: number,
    kDNSServiceType_NULL: number,
    kDNSServiceType_WKS: number,
    kDNSServiceType_PTR: number,
    kDNSServiceType_HINFO: number,
    kDNSServiceType_MINFO: number,
    kDNSServiceType_MX: number,
    kDNSServiceType_TXT: number,
    kDNSServiceType_RP: number,
    kDNSServiceType_AFSDB: number,
    kDNSServiceType_X25: number,
    kDNSServiceType_ISDN: number,
    kDNSServiceType_RT: number,
    kDNSServiceType_NSAP: number,
    kDNSServiceType_NSAP_PTR: number,
    kDNSServiceType_SIG: number,
    kDNSServiceType_KEY: number,
    kDNSServiceType_PX: number,
    kDNSServiceType_GPOS: number,
    kDNSServiceType_AAAA: number,
    kDNSServiceType_LOC: number,
    kDNSServiceType_NXT: number,
    kDNSServiceType_EID: number,
    kDNSServiceType_NIMLOC: number,
    kDNSServiceType_SRV: number,
    kDNSServiceType_ATMA: number,
    kDNSServiceType_NAPTR: number,
    kDNSServiceType_KX: number,
    kDNSServiceType_CERT: number,
    kDNSServiceType_A6: number,
    kDNSServiceType_DNAME: number,
    kDNSServiceType_SINK: number,
    kDNSServiceType_OPT: number,
    kDNSServiceType_APL: number,
    kDNSServiceType_DS: number,
    kDNSServiceType_SSHFP: number,
    kDNSServiceType_IPSECKEY: number,
    kDNSServiceType_RRSIG: number,
    kDNSServiceType_NSEC: number,
    kDNSServiceType_DNSKEY: number,
    kDNSServiceType_DHCID: number,
    kDNSServiceType_NSEC3: number,
    kDNSServiceType_NSEC3PARAM: number,
    kDNSServiceType_HIP: number,
    kDNSServiceType_SPF: number,
    kDNSServiceType_UINFO: number,
    kDNSServiceType_UID: number,
    kDNSServiceType_GID: number,
    kDNSServiceType_UNSPEC: number,
    kDNSServiceType_TKEY: number,
    kDNSServiceType_TSIG: number,
    kDNSServiceType_IXFR: number,
    kDNSServiceType_AXFR: number,
    kDNSServiceType_MAILB: number,
    kDNSServiceType_MAILA: number,
    kDNSServiceType_ANY: number,
    kDNSServiceFlagsMoreComing: number,
    kDNSServiceFlagsAdd: number,
    kDNSServiceFlagsDefault: number,
    kDNSServiceFlagsNoAutoRename: number,
    kDNSServiceFlagsShared: number,
    kDNSServiceFlagsUnique: number,
    kDNSServiceFlagsBrowseDomains: number,
    kDNSServiceFlagsRegistrationDomains: number,
    kDNSServiceFlagsLongLivedQuery: number,
    kDNSServiceFlagsAllowRemoteQuery: number,
    kDNSServiceFlagsForceMulticast: number,
    kDNSServiceFlagsForce: number,
    kDNSServiceFlagsReturnIntermediates: number,
    kDNSServiceFlagsNonBrowsable: number,
    kDNSServiceFlagsShareConnection: number,
    kDNSServiceFlagsSuppressUnusable: number;
