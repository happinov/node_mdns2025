const PROTOCOLS = ['tcp', 'udp'];
const PREFIXED_PROTOCOLS = ['_tcp', '_udp'];

class ServiceType {
  // Accepts a string, an array, an object, or the name, protocol and subtypes
  // as separate arguments.
  constructor(...args) {
    this.name = '';
    this.protocol = '';
    this.subtypes = [];

    if (args.length === 1 && Array.isArray(args[0])) {
      args = args[0];
    }

    if (args.length === 0) {
      return; // uninitialized ServiceType ... fine with me
    }

    if (args.length > 1) {
      this.fromArray(args);
      return;
    }

    const [type] = args;
    if (typeof type === 'string') {
      this.fromString(type);
    } else if (Array.isArray(type)) {
      this.fromArray(type);
    } else if (typeof type === 'object') {
      this.fromJSON(type);
    } else {
      throw new Error('argument must be a string, array or object');
    }
  }

  isWildcard() {
    return this.toString() === ServiceType.wildcard;
  }

  toString() {
    const trailingDot = this.fullyQualified ? '.' : '';
    const primaryType = addUnderscore(this.name) + '.' + addUnderscore(this.protocol) + trailingDot;
    return [primaryType, ...this.subtypes.map(addUnderscore)].join(',');
  }

  // Parses strings like '_http._tcp' or '_http._tcp.,_subtype1,_subtype2'.
  fromString(string) {
    const isWildcard = string === ServiceType.wildcard;
    const [primaryType, ...subtypes] = string.split(',');
    const tokens = primaryType.split('.');

    let name = tokens.shift();
    if (isWildcard) {
      name += '.' + tokens.shift(); // the wildcard name has two parts
    }
    const protocol = tokens.shift();

    checkProtocol(protocol, PREFIXED_PROTOCOLS);
    if (!isWildcard) {
      checkFormat(name);
    }
    subtypes.forEach(checkFormat);

    const hasTrailingDot = tokens.length === 1 && tokens[0] === '';
    if (hasTrailingDot) {
      this.fullyQualified = true;
    } else if (tokens.length > 0) {
      throw new Error(`trailing tokens '${tokens.join('.')}' in service type string '${string}'`);
    }

    this.name = name.slice(1);
    this.protocol = protocol.slice(1);
    this.subtypes = subtypes.map((subtype) => subtype.slice(1));
  }

  toArray() {
    return [this.name, this.protocol, ...this.subtypes];
  }

  fromArray(array) {
    const [name, protocol, ...subtypes] = array;
    Object.assign(this, normalizeType(name, protocol, subtypes));
  }

  fromJSON(obj) {
    if (!('name' in obj)) {
      throw new Error('required property name is missing');
    }
    if (!('protocol' in obj)) {
      throw new Error('required property protocol is missing');
    }

    const subtypes = 'subtypes' in obj ? obj.subtypes : [];
    Object.assign(this, normalizeType(obj.name, obj.protocol, subtypes));

    if ('fullyQualified' in obj) {
      this.fullyQualified = obj.fullyQualified;
    }
  }

  matches(other) {
    return this.name === other.name && this.protocol === other.protocol;
    // XXX handle subtypes
  }
}

ServiceType.wildcard = '_services._dns-sd._udp.';

function makeServiceType(...args) {
  if (args.length === 1 && args[0] instanceof ServiceType) {
    return args[0];
  }
  return new ServiceType(args);
}

// Returns a function creating service types for the given protocol, e.g. mdns.tcp().
function protocolHelper(protocol) {
  return function(...args) {
    if (isProtocol(args[1])) {
      throw new Error(`duplicate protocol '${args[1]}' in arguments`);
    }
    args.splice(1, 0, protocol); // insert the protocol after the name
    return makeServiceType(...args);
  };
}

function isProtocol(str) {
  return PROTOCOLS.includes(str) || PREFIXED_PROTOCOLS.includes(str);
}

function addUnderscore(str) {
  return '_' + str;
}

function removeUnderscore(str) {
  return str[0] === '_' ? str.slice(1) : str;
}

// Removes the optional leading underscores and validates the result.
function normalizeType(name, protocol, subtypes) {
  const type = {
    name: removeUnderscore(name),
    protocol: removeUnderscore(protocol),
    subtypes: subtypes.map(removeUnderscore),
  };
  checkLengthAndCharset(type.name);
  checkProtocol(type.protocol, PROTOCOLS);
  type.subtypes.forEach(checkLengthAndCharset);
  return type;
}

function checkLengthAndCharset(str) {
  if (str.length === 0) {
    throw new Error(`type ${str} must not be empty`);
  }
  if (str.length > 15) {
    throw new Error(`type ${str} has more than 15 characters`);
  }
  if (str.match(/[^-a-zA-Z0-9]/)) {
    throw new Error(`type ${str} may only contain alphanumeric characters and hyphens`);
  }
}

// Checks a type with its leading underscore. Underscores in the rest of the type
// are not legal but some services found in the wild use them.
function checkFormat(str) {
  if (str.length === 0) {
    throw new Error('type string must not be empty');
  }
  if (str.length > 16) { // 16 is correct because we have a leading underscore
    throw new Error(`type ${removeUnderscore(str)} has more than 15 characters`);
  }
  if (!/^_[-_a-zA-Z0-9]+$/.test(str)) {
    throw new Error(`type ${str} must start with an underscore ` +
      'followed by alphanumeric characters, hyphens and underscores only');
  }
}

function checkProtocol(protocol, validProtocols) {
  if (!validProtocols.includes(protocol)) {
    throw new Error(`protocol must be either '_tcp' or '_udp' but is '${protocol}'`);
  }
}

exports.ServiceType = ServiceType;
exports.makeServiceType = makeServiceType;
exports.protocolHelper = protocolHelper;
