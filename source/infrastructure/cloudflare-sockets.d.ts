declare module 'cloudflare:sockets' {
  type Bytes = Uint8Array<ArrayBuffer>;

  type SecureSocket = {
    close: () => Promise<void>;
    readable: ReadableStream<Bytes>;
    writable: WritableStream<Bytes>;
  };

  type SocketAddress = { hostname: string; port: number };

  type SocketOptions = { secureTransport: 'on' };

  export function connect(address: SocketAddress, options: SocketOptions): SecureSocket;
}
