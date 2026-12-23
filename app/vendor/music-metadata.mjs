import{createRequire}from'module';const require=createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/strtok3/lib/stream/Errors.js
var defaultMessages, EndOfStreamError, AbortError;
var init_Errors = __esm({
  "node_modules/strtok3/lib/stream/Errors.js"() {
    defaultMessages = "End-Of-Stream";
    EndOfStreamError = class extends Error {
      constructor() {
        super(defaultMessages);
        this.name = "EndOfStreamError";
      }
    };
    AbortError = class extends Error {
      constructor(message = "The operation was aborted") {
        super(message);
        this.name = "AbortError";
      }
    };
  }
});

// node_modules/strtok3/lib/AbortSignal.js
function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new AbortError();
  }
}
function followAbort(signal, aborted, abort) {
  const onAbort = () => {
    void abort().catch(() => {
    });
  };
  if (signal?.aborted && !aborted) {
    onAbort();
  }
  signal?.addEventListener("abort", onAbort, { once: true });
  return () => signal?.removeEventListener("abort", onAbort);
}
var init_AbortSignal = __esm({
  "node_modules/strtok3/lib/AbortSignal.js"() {
    init_Errors();
  }
});

// node_modules/strtok3/lib/BufferSizeError.js
function getMaxBufferSize(options) {
  const limit2 = options?.maxBufferSize ?? Number.POSITIVE_INFINITY;
  if (limit2 !== Number.POSITIVE_INFINITY && (!Number.isSafeInteger(limit2) || limit2 <= 0)) {
    throw new RangeError("maxBufferSize must be a positive safe integer or Infinity");
  }
  return limit2;
}
var BufferSizeError;
var init_BufferSizeError = __esm({
  "node_modules/strtok3/lib/BufferSizeError.js"() {
    BufferSizeError = class extends RangeError {
      /**
       * Create an error describing an allocation that exceeds the configured limit.
       * @param requestedSize - Requested buffer size in bytes
       * @param maxBufferSize - Configured maximum buffer size in bytes
       */
      constructor(requestedSize, maxBufferSize) {
        super(`Requested buffer size ${requestedSize} exceeds maxBufferSize ${maxBufferSize}`);
        this.requestedSize = requestedSize;
        this.maxBufferSize = maxBufferSize;
        this.name = "BufferSizeError";
      }
    };
  }
});

// node_modules/strtok3/lib/stream/AbstractStreamReader.js
var AbstractStreamReader;
var init_AbstractStreamReader = __esm({
  "node_modules/strtok3/lib/stream/AbstractStreamReader.js"() {
    init_Errors();
    AbstractStreamReader = class {
      constructor(options) {
        this.endOfStream = false;
        this.interrupted = false;
        this.peekQueue = [];
        this.onCloseCallback = options?.onClose;
      }
      async peek(uint8Array, mayBeLess = false) {
        const bytesRead = await this.read(uint8Array, mayBeLess);
        this.peekQueue.push(uint8Array.subarray(0, bytesRead));
        return bytesRead;
      }
      async read(buffer, mayBeLess = false) {
        if (buffer.length === 0) {
          return 0;
        }
        let bytesRead = this.readFromPeekBuffer(buffer);
        if (!this.endOfStream) {
          bytesRead += await this.readRemainderFromStream(buffer.subarray(bytesRead), mayBeLess);
        }
        if (bytesRead === 0 && !mayBeLess) {
          throw new EndOfStreamError();
        }
        return bytesRead;
      }
      /**
       * Read chunk from stream
       * @param buffer - Target Uint8Array (or Buffer) to store data read from stream in
       * @returns Number of bytes read
       */
      readFromPeekBuffer(buffer) {
        let remaining = buffer.length;
        let bytesRead = 0;
        while (this.peekQueue.length > 0 && remaining > 0) {
          const peekData = this.peekQueue.pop();
          const lenCopy = Math.min(peekData.length, remaining);
          buffer.set(peekData.subarray(0, lenCopy), bytesRead);
          bytesRead += lenCopy;
          remaining -= lenCopy;
          if (lenCopy < peekData.length) {
            this.peekQueue.push(peekData.subarray(lenCopy));
          }
        }
        return bytesRead;
      }
      async readRemainderFromStream(buffer, mayBeLess) {
        let bytesRead = 0;
        while (bytesRead < buffer.length && !this.endOfStream) {
          if (this.interrupted) {
            throw new AbortError();
          }
          const chunkLen = await this.readFromStream(buffer.subarray(bytesRead), mayBeLess);
          if (chunkLen === 0) {
            break;
          }
          bytesRead += chunkLen;
        }
        if (!mayBeLess && bytesRead < buffer.length) {
          throw new EndOfStreamError();
        }
        return bytesRead;
      }
      /** Share resource cleanup, callback completion and failures across close calls. */
      close() {
        this.closePromise ?? (this.closePromise = Promise.resolve().then(async () => {
          await this.closeResource();
          await this.onCloseCallback?.();
        }));
        return this.closePromise;
      }
      /** Backend cleanup completes before the optional close callback. */
      closeResource() {
        return this.abort();
      }
    };
  }
});

// node_modules/strtok3/lib/stream/StreamReader.js
function handlePostEndError() {
  this.removeListener("close", removePostEndErrorHandler);
}
function removePostEndErrorHandler() {
  this.removeListener("error", handlePostEndError);
}
var StreamReader;
var init_StreamReader = __esm({
  "node_modules/strtok3/lib/stream/StreamReader.js"() {
    init_AbstractStreamReader();
    init_Errors();
    StreamReader = class extends AbstractStreamReader {
      constructor(s, options) {
        super(options);
        this.s = s;
        this.pendingRequests = /* @__PURE__ */ new Set();
        this.onEnd = () => {
          this.endOfStream = true;
          this.removeLifecycleListeners();
          this.s.once("error", handlePostEndError);
          this.s.once("close", removePostEndErrorHandler);
          for (const request of this.pendingRequests) {
            this.removeRequest(request);
            request.resolve(0);
          }
        };
        this.onError = (err) => this.reject(err);
        this.onClose = () => {
          this.removeLifecycleListeners();
          if (!this.endOfStream) {
            void this.abort();
          }
        };
        if (!s.read || !s.once) {
          throw new Error("Expected an instance of stream.Readable");
        }
        this.s.once("end", this.onEnd);
        this.s.once("error", this.onError);
        this.s.once("close", this.onClose);
      }
      /**
       * Read chunk from stream
       * @param buffer Target Uint8Array (or Buffer) to store data read from stream in
       * @returns Number of bytes read
       */
      async readFromStream(buffer) {
        const readBuffer2 = this.s.read(buffer.length);
        if (readBuffer2) {
          buffer.set(readBuffer2);
          return readBuffer2.length;
        }
        return new Promise((resolve2, reject) => {
          const request = { buffer, resolve: resolve2, reject, onReadable: () => this.readDeferred(request) };
          this.pendingRequests.add(request);
          this.s.once("readable", request.onReadable);
        });
      }
      /**
       * Process deferred read request
       * @param request Deferred read request
       */
      readDeferred(request) {
        if (this.interrupted || !this.pendingRequests.has(request)) {
          return;
        }
        try {
          const readBuffer2 = this.s.read(request.buffer.length);
          if (!this.pendingRequests.has(request)) {
            return;
          }
          if (readBuffer2) {
            request.buffer.set(readBuffer2);
            this.removeRequest(request);
            request.resolve(readBuffer2.length);
          } else {
            this.s.once("readable", request.onReadable);
          }
        } catch (error) {
          this.reject(error instanceof Error ? error : new Error(String(error)));
        }
      }
      removeRequest(request) {
        this.s.removeListener("readable", request.onReadable);
        this.pendingRequests.delete(request);
      }
      removeLifecycleListeners() {
        this.s.removeListener("end", this.onEnd);
        this.s.removeListener("error", this.onError);
        this.s.removeListener("close", this.onClose);
      }
      reject(err) {
        this.removeLifecycleListeners();
        this.interrupted = true;
        this.peekQueue = [];
        for (const request of this.pendingRequests) {
          this.removeRequest(request);
          request.reject(err);
        }
      }
      async abort() {
        this.reject(new AbortError());
      }
    };
  }
});

// node_modules/strtok3/lib/stream/WebStreamReader.js
var WebStreamReader;
var init_WebStreamReader = __esm({
  "node_modules/strtok3/lib/stream/WebStreamReader.js"() {
    init_AbstractStreamReader();
    WebStreamReader = class extends AbstractStreamReader {
      constructor(reader, options) {
        super(options);
        this.reader = reader;
        this.released = false;
      }
      async abort() {
        if (!this.released) {
          this.reader.releaseLock();
          this.released = true;
        }
      }
    };
  }
});

// node_modules/strtok3/lib/stream/WebStreamByobReader.js
var WebStreamByobReader;
var init_WebStreamByobReader = __esm({
  "node_modules/strtok3/lib/stream/WebStreamByobReader.js"() {
    init_WebStreamReader();
    WebStreamByobReader = class extends WebStreamReader {
      /**
       * Read from stream
       * @param buffer - Target Uint8Array (or Buffer) to store data read from stream in
       * @param mayBeLess - If true, may fill the buffer partially
       * @protected Bytes read
       */
      async readFromStream(buffer, mayBeLess) {
        const result = await this.reader.read(new Uint8Array(buffer.length), {
          min: mayBeLess ? void 0 : buffer.length
        });
        this.endOfStream || (this.endOfStream = result.done);
        if (result.value) {
          buffer.set(result.value);
          return result.value.length;
        }
        return 0;
      }
    };
  }
});

// node_modules/strtok3/lib/stream/WebStreamDefaultReader.js
var WebStreamDefaultReader;
var init_WebStreamDefaultReader = __esm({
  "node_modules/strtok3/lib/stream/WebStreamDefaultReader.js"() {
    init_AbstractStreamReader();
    WebStreamDefaultReader = class extends AbstractStreamReader {
      constructor(reader, options) {
        super(options);
        this.reader = reader;
        this.buffer = null;
      }
      /**
       * Copy chunk to target, and store the remainder in this.buffer
       */
      writeChunk(target, chunk) {
        const written = Math.min(chunk.length, target.length);
        target.set(chunk.subarray(0, written));
        this.buffer = written < chunk.length ? chunk.subarray(written) : null;
        return written;
      }
      /**
       * Read from stream
       * @param buffer - Target Uint8Array (or Buffer) to store data read from stream in
       * @protected Bytes read
       */
      async readFromStream(buffer) {
        let totalBytesRead = 0;
        if (this.buffer) {
          totalBytesRead += this.writeChunk(buffer, this.buffer);
        }
        while (totalBytesRead < buffer.length && !this.endOfStream) {
          const result = await this.reader.read();
          if (result.done) {
            this.endOfStream = true;
            break;
          }
          if (result.value) {
            totalBytesRead += this.writeChunk(buffer.subarray(totalBytesRead), result.value);
          }
        }
        return totalBytesRead;
      }
      abort() {
        this.interrupted = true;
        return this.reader.cancel();
      }
      async closeResource() {
        try {
          await this.abort();
        } finally {
          this.reader.releaseLock();
        }
      }
    };
  }
});

// node_modules/strtok3/lib/stream/WebStreamReaderFactory.js
function makeWebStreamReader(stream, options) {
  try {
    const reader = stream.getReader({ mode: "byob" });
    if (reader instanceof ReadableStreamDefaultReader) {
      return new WebStreamDefaultReader(reader, options);
    }
    return new WebStreamByobReader(reader, options);
  } catch (error) {
    if (error instanceof TypeError) {
      return new WebStreamDefaultReader(stream.getReader(), options);
    }
    throw error;
  }
}
var init_WebStreamReaderFactory = __esm({
  "node_modules/strtok3/lib/stream/WebStreamReaderFactory.js"() {
    init_WebStreamByobReader();
    init_WebStreamDefaultReader();
  }
});

// node_modules/strtok3/lib/stream/index.js
var init_stream = __esm({
  "node_modules/strtok3/lib/stream/index.js"() {
    init_Errors();
    init_StreamReader();
    init_WebStreamByobReader();
    init_WebStreamDefaultReader();
    init_WebStreamReaderFactory();
  }
});

// node_modules/strtok3/lib/validate.js
function validateLength(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`);
  }
}
function validateForward(position, currentPosition) {
  if (position < currentPosition) {
    throw new Error("`options.position` must be equal or greater than `tokenizer.position`");
  }
}
function checkBytesRead(bytesRead, options) {
  if (!options.mayBeLess && bytesRead < options.length) {
    throw new EndOfStreamError();
  }
  return bytesRead;
}
var init_validate = __esm({
  "node_modules/strtok3/lib/validate.js"() {
    init_Errors();
  }
});

// node_modules/strtok3/lib/AbstractTokenizer.js
function decodeToken(token2, uint8Array, bytesRead) {
  if (bytesRead < token2.len) {
    throw new EndOfStreamError();
  }
  return token2.get(uint8Array, 0);
}
var AbstractTokenizer;
var init_AbstractTokenizer = __esm({
  "node_modules/strtok3/lib/AbstractTokenizer.js"() {
    init_AbortSignal();
    init_BufferSizeError();
    init_stream();
    init_validate();
    AbstractTokenizer = class {
      /**
       * Constructor
       * @param options Tokenizer options
       * @protected
       */
      constructor(options) {
        this.numBuffer = new Uint8Array(10);
        this.position = 0;
        this.maxBufferSize = getMaxBufferSize(options);
        throwIfAborted(options?.abortSignal);
        this.onClose = options?.onClose;
        if (options?.abortSignal) {
          this.abortSignal = options.abortSignal;
          this.abortListener = () => {
            void this.abort().catch(() => {
            });
          };
          this.abortSignal.addEventListener("abort", this.abortListener, { once: true });
        }
      }
      removeAbortListener() {
        if (this.abortListener) {
          this.abortSignal?.removeEventListener("abort", this.abortListener);
        }
        this.abortSignal = void 0;
        this.abortListener = void 0;
      }
      /**
       * Read a token from the tokenizer-stream
       * @param token - The token to read
       * @param position - If provided, the desired position in the tokenizer-stream
       * @returns Promise with token data
       */
      async readToken(token2, position = this.position) {
        this.validateTokenRead(token2.len, position);
        const uint8Array = new Uint8Array(token2.len);
        return decodeToken(token2, uint8Array, await this.readBuffer(uint8Array, { position }));
      }
      /**
       * Peek a token from the tokenizer-stream.
       * @param token - Token to peek from the tokenizer-stream.
       * @param position - Offset where to begin reading within the file. If position is null, data will be read from the current file position.
       * @returns Promise with token data
       */
      async peekToken(token2, position = this.position) {
        const peekPosition = position ?? this.position;
        this.validateTokenRead(token2.len, peekPosition, true);
        const uint8Array = new Uint8Array(token2.len);
        return decodeToken(token2, uint8Array, await this.peekBuffer(uint8Array, { position: peekPosition }));
      }
      /**
       * Read a numeric token from the stream
       * @param token - Numeric token
       * @returns Promise with number
       */
      async readNumber(token2) {
        return decodeToken(token2, this.numBuffer, await this.readBuffer(this.numBuffer, { length: token2.len }));
      }
      /**
       * Read a numeric token from the stream
       * @param token - Numeric token
       * @returns Promise with number
       */
      async peekNumber(token2) {
        return decodeToken(token2, this.numBuffer, await this.peekBuffer(this.numBuffer, { length: token2.len }));
      }
      /**
       * Ignore number of bytes, advances the pointer in under tokenizer-stream.
       * @param length - Number of bytes to ignore.  Must be ≥ 0.
       * @return resolves the number of bytes ignored, equals length if this available, otherwise the number of bytes available
       */
      async ignore(length) {
        if (length < 0) {
          throw new RangeError("ignore length must be \u2265 0 bytes");
        }
        this.validateLength(length, "ignore length");
        this.validateLength(this.position + length, "end position");
        if (this.fileInfo.size !== void 0) {
          const bytesLeft = Math.max(0, this.fileInfo.size - this.position);
          if (length > bytesLeft) {
            this.position += bytesLeft;
            return bytesLeft;
          }
        }
        this.position += length;
        return length;
      }
      close() {
        if (!this.closePromise) {
          this.removeAbortListener();
          this.closePromise = Promise.resolve().then(() => this.closeOnce());
        }
        return this.closePromise;
      }
      /** Perform cleanup once, sharing completion and the first error across close calls. */
      async closeOnce() {
        await this.abort();
        await this.onClose?.();
      }
      /**
       * Validate a byte length or position before using it in buffer calculations.
       * @param value - Value that must be a non-negative safe integer
       * @param name - Label used in the validation error
       * @throws RangeError if the value is negative or not a safe integer
       */
      validateLength(value, name) {
        validateLength(value, name);
      }
      /**
       * Validate a requested buffer size against the configured allocation limit.
       * @param length - Requested buffer size in bytes
       * @throws RangeError if the length is negative or not a safe integer
       * @throws BufferSizeError if the length exceeds maxBufferSize
       */
      validateBufferSize(length) {
        this.validateLength(length, "buffer length");
        if (length > this.maxBufferSize) {
          throw new BufferSizeError(length, this.maxBufferSize);
        }
      }
      /**
       * Validate a token request before allocating a buffer or consuming input.
       * @param length - Token length in bytes
       * @param position - Byte offset where the token starts
       * @param peek - Whether to include skipped stream bytes in the lookahead limit
       * @throws RangeError if a length or position is negative or not a safe integer
       * @throws BufferSizeError if the token buffer or stream lookahead exceeds maxBufferSize
       * @throws Error if a stream request starts before the current position
       * @throws EndOfStreamError if the token extends beyond the known input size
       */
      validateTokenRead(length, position, peek = false) {
        this.validateBufferSize(length);
        this.validateLength(position, "position");
        this.validateLength(position + length, "end position");
        if (!this.supportsRandomAccess()) {
          validateForward(position, this.position);
          if (peek) {
            this.validateBufferSize(length + position - this.position);
          }
        }
        if (this.fileInfo.size !== void 0 && length > this.fileInfo.size - position) {
          throw new EndOfStreamError();
        }
      }
      /**
       * Apply defaults and validate buffer read or peek options.
       * @param uint8Array - Target buffer whose length is the default read length
       * @param options - Requested length, position and partial-read behavior
       * @returns Validated options with an explicit length, position and mayBeLess flag
       * @throws RangeError if a length or position is invalid, or the length exceeds the target buffer
       * @throws Error if a stream request starts before the current position
       */
      normalizeOptions(uint8Array, options) {
        const length = options?.length ?? uint8Array.length;
        const position = options?.position ?? this.position;
        this.validateLength(length, "length");
        this.validateLength(position, "position");
        this.validateLength(position + length, "end position");
        if (length > uint8Array.length) {
          throw new RangeError("length must not exceed the target buffer length");
        }
        if (!this.supportsRandomAccess()) {
          validateForward(position, this.position);
        }
        return { length, position, mayBeLess: options?.mayBeLess ?? false };
      }
      abort() {
        this.removeAbortListener();
        return Promise.resolve();
      }
    };
  }
});

// node_modules/strtok3/lib/AbstractRandomAccessTokenizer.js
var AbstractRandomAccessTokenizer;
var init_AbstractRandomAccessTokenizer = __esm({
  "node_modules/strtok3/lib/AbstractRandomAccessTokenizer.js"() {
    init_AbstractTokenizer();
    AbstractRandomAccessTokenizer = class extends AbstractTokenizer {
      /**
       * Read buffer from tokenizer
       * @param uint8Array - Target Uint8Array to fill with data read from the source
       * @param options - Read behaviour options
       * @returns Promise with number of bytes read
       */
      async readBuffer(uint8Array, options) {
        const normOptions = this.normalizeOptions(uint8Array, options);
        const bytesRead = await this.peekBuffer(uint8Array, normOptions);
        this.position = normOptions.position + bytesRead;
        return bytesRead;
      }
      /**
       * Peek (read ahead) buffer from tokenizer
       * @param uint8Array - Target Uint8Array to fill with data peeked from the source
       * @param options - Read behaviour options
       * @returns Promise with number of bytes peeked
       */
      async peekBuffer(uint8Array, options) {
        return this.readAt(uint8Array, this.normalizeOptions(uint8Array, options));
      }
      supportsRandomAccess() {
        return true;
      }
      setPosition(position) {
        this.validateLength(position, "position");
        this.position = position;
      }
    };
  }
});

// node_modules/strtok3/lib/AbortableRandomAccessTokenizer.js
var AbortableRandomAccessTokenizer;
var init_AbortableRandomAccessTokenizer = __esm({
  "node_modules/strtok3/lib/AbortableRandomAccessTokenizer.js"() {
    init_AbstractRandomAccessTokenizer();
    init_stream();
    AbortableRandomAccessTokenizer = class extends AbstractRandomAccessTokenizer {
      constructor() {
        super(...arguments);
        this.aborted = false;
        this.cleanedUp = false;
      }
      /** Call before each physical read, and before using its result. */
      assertNotAborted() {
        if (this.aborted) {
          throw new AbortError();
        }
      }
      async readBuffer(uint8Array, options) {
        this.assertNotAborted();
        return super.readBuffer(uint8Array, options);
      }
      async peekBuffer(uint8Array, options) {
        this.assertNotAborted();
        const bytesRead = await super.peekBuffer(uint8Array, options);
        this.assertNotAborted();
        return bytesRead;
      }
      // The token methods compare with the known size before reading: an aborted tokenizer must not report EOF instead
      async readToken(token2, position) {
        this.assertNotAborted();
        return super.readToken(token2, position);
      }
      async peekToken(token2, position) {
        this.assertNotAborted();
        return super.peekToken(token2, position);
      }
      async ignore(length) {
        this.assertNotAborted();
        return super.ignore(length);
      }
      /** Reject pending and later operations. Resources are kept until `close()`. */
      abort() {
        this.aborted || (this.aborted = !this.cleanedUp);
        return super.abort();
      }
      async closeOnce() {
        this.cleanedUp = true;
        await super.closeOnce();
      }
    };
  }
});

// node_modules/strtok3/lib/BlobTokenizer.js
var BlobTokenizer;
var init_BlobTokenizer = __esm({
  "node_modules/strtok3/lib/BlobTokenizer.js"() {
    init_AbortableRandomAccessTokenizer();
    init_validate();
    BlobTokenizer = class extends AbortableRandomAccessTokenizer {
      /**
       * Construct BlobTokenizer
       * @param blob - Blob to tokenize
       * @param options Tokenizer options
       */
      constructor(blob, options) {
        super(options);
        this.blob = blob;
        this.fileInfo = { ...options?.fileInfo, size: blob.size, mimeType: blob.type };
      }
      async readAt(target, options) {
        const bytes2read = checkBytesRead(Math.max(0, Math.min(this.blob.size - options.position, options.length)), options);
        for (let offset = 0; offset < bytes2read; ) {
          this.assertNotAborted();
          const chunkLength = Math.min(this.maxBufferSize, bytes2read - offset);
          const position = options.position + offset;
          const arrayBuffer = await this.blob.slice(position, position + chunkLength).arrayBuffer();
          target.set(new Uint8Array(arrayBuffer), offset);
          offset += chunkLength;
        }
        return bytes2read;
      }
    };
  }
});

// node_modules/strtok3/lib/BufferTokenizer.js
var BufferTokenizer;
var init_BufferTokenizer = __esm({
  "node_modules/strtok3/lib/BufferTokenizer.js"() {
    init_AbortableRandomAccessTokenizer();
    init_validate();
    BufferTokenizer = class extends AbortableRandomAccessTokenizer {
      /**
       * Construct BufferTokenizer
       * @param uint8Array - Uint8Array to tokenize
       * @param options Tokenizer options
       */
      constructor(uint8Array, options) {
        super(options);
        this.uint8Array = uint8Array;
        this.fileInfo = { ...options?.fileInfo, size: uint8Array.length };
      }
      async readAt(target, options) {
        const bytes2read = checkBytesRead(Math.max(0, Math.min(this.uint8Array.length - options.position, options.length)), options);
        target.set(this.uint8Array.subarray(options.position, options.position + bytes2read));
        return bytes2read;
      }
    };
  }
});

// node_modules/strtok3/lib/ReadStreamTokenizer.js
var ignoreChunkSize, ReadStreamTokenizer;
var init_ReadStreamTokenizer = __esm({
  "node_modules/strtok3/lib/ReadStreamTokenizer.js"() {
    init_AbstractTokenizer();
    init_stream();
    init_validate();
    ignoreChunkSize = 256e3;
    ReadStreamTokenizer = class extends AbstractTokenizer {
      /**
       * Constructor
       * @param streamReader stream-reader to read from
       * @param options Tokenizer options
       */
      constructor(streamReader, options) {
        super(options);
        this.streamReader = streamReader;
        this.fileInfo = options?.fileInfo ?? {};
      }
      /**
       * Read buffer from tokenizer
       * @param uint8Array - Target Uint8Array to fill with data read from the tokenizer-stream
       * @param options - Read behaviour options
       * @returns Promise with number of bytes read
       */
      async readBuffer(uint8Array, options) {
        const normOptions = this.normalizeOptions(uint8Array, options);
        const skipBytes = normOptions.position - this.position;
        if (skipBytes > 0) {
          await this.ignore(skipBytes);
        }
        let bytesRead = 0;
        while (bytesRead < normOptions.length) {
          const chunkLength = Math.min(this.maxBufferSize, normOptions.length - bytesRead);
          const count = await this.streamReader.read(uint8Array.subarray(bytesRead, bytesRead + chunkLength), true);
          bytesRead += count;
          this.position += count;
          if (count < chunkLength) {
            break;
          }
        }
        return checkBytesRead(bytesRead, normOptions);
      }
      /**
       * Peek (read ahead) buffer from tokenizer
       * @param uint8Array - Uint8Array (or Buffer) to write data to
       * @param options - Read behaviour options
       * @returns Promise with number of bytes peeked
       */
      async peekBuffer(uint8Array, options) {
        const normOptions = this.normalizeOptions(uint8Array, options);
        if (normOptions.length === 0) {
          return 0;
        }
        if (this.fileInfo.size !== void 0 && normOptions.position >= this.fileInfo.size) {
          return checkBytesRead(0, normOptions);
        }
        const skipBytes = normOptions.position - this.position;
        const lookaheadSize = normOptions.length + skipBytes;
        this.validateBufferSize(lookaheadSize);
        if (skipBytes > 0) {
          const skipBuffer = new Uint8Array(lookaheadSize);
          const bytesPeeked = await this.peekBuffer(skipBuffer, { mayBeLess: normOptions.mayBeLess });
          uint8Array.set(skipBuffer.subarray(skipBytes, bytesPeeked));
          return Math.max(0, bytesPeeked - skipBytes);
        }
        try {
          const peekBuffer = new Uint8Array(normOptions.length);
          const bytesRead = await this.streamReader.peek(peekBuffer, true);
          uint8Array.set(peekBuffer.subarray(0, bytesRead));
          return checkBytesRead(bytesRead, normOptions);
        } catch (err) {
          if (normOptions.mayBeLess && err instanceof EndOfStreamError) {
            return 0;
          }
          throw err;
        }
      }
      /**
       * @param length Number of bytes to ignore. Must be ≥ 0.
       */
      async ignore(length) {
        if (length < 0) {
          throw new RangeError("ignore length must be \u2265 0 bytes");
        }
        this.validateLength(length, "ignore length");
        this.validateLength(this.position + length, "end position");
        if (length > 0 && this.fileInfo.size !== void 0 && length > this.fileInfo.size - this.position) {
          throw new EndOfStreamError();
        }
        const bufSize = Math.min(ignoreChunkSize, this.maxBufferSize, length);
        const buf = new Uint8Array(bufSize);
        let totBytesRead = 0;
        while (totBytesRead < length) {
          const remaining = length - totBytesRead;
          totBytesRead += await this.readBuffer(buf, { length: Math.min(bufSize, remaining) });
        }
        return totBytesRead;
      }
      abort() {
        this.removeAbortListener();
        return this.streamReader.abort();
      }
      async close() {
        this.removeAbortListener();
        return this.streamReader.close();
      }
      supportsRandomAccess() {
        return false;
      }
    };
  }
});

// node_modules/strtok3/lib/isRandomAccessTokenizer.js
function isRandomAccessTokenizer(tokenizer) {
  return tokenizer.supportsRandomAccess() && "setPosition" in tokenizer && typeof tokenizer.setPosition === "function" && typeof tokenizer.fileInfo.size === "number";
}
var init_isRandomAccessTokenizer = __esm({
  "node_modules/strtok3/lib/isRandomAccessTokenizer.js"() {
  }
});

// node_modules/strtok3/lib/ReadAheadTokenizer.js
function validateOptions(source, options) {
  if (!isRandomAccessTokenizer(source)) {
    throw new TypeError("Read-ahead requires a random-access tokenizer");
  }
  for (const name of ["windowSize", "maxWindows"]) {
    const value = options?.[name];
    if (value !== void 0 && (!Number.isSafeInteger(value) || value <= 0)) {
      throw new RangeError(`${name} must be a positive safe integer`);
    }
  }
  return options;
}
var defaultWindowSize, defaultMaxWindows, ReadAheadTokenizer;
var init_ReadAheadTokenizer = __esm({
  "node_modules/strtok3/lib/ReadAheadTokenizer.js"() {
    init_AbortableRandomAccessTokenizer();
    init_AbortSignal();
    init_isRandomAccessTokenizer();
    init_validate();
    defaultWindowSize = 16 * 1024;
    defaultMaxWindows = 4;
    ReadAheadTokenizer = class extends AbortableRandomAccessTokenizer {
      /**
       * @param source - Tokenizer to read from, which the caller closes after this one;
       * `prefetch()` requires that it supports overlapping peeks at explicit positions
       * @param options - Window and tokenizer options
       */
      constructor(source, options) {
        super(validateOptions(source, options));
        this.source = source;
        this.windows = [];
        this.pending = /* @__PURE__ */ new Set();
        this.closing = false;
        this.fileInfo = source.fileInfo;
        this.signal = options?.abortSignal;
        this.windowSize = Math.min(options?.windowSize ?? defaultWindowSize, this.maxBufferSize);
        this.maxWindows = options?.maxWindows ?? defaultMaxWindows;
      }
      /**
       * Start reading a range ahead of the parser, without waiting for it.
       * Ranges requested together are read in parallel, such as the head and the tail of a file.
       * A read within the range waits for it; a failed prefetch is reported by the read of those bytes.
       * @param position - First byte of the range
       * @param length - Length of the range, at most `maxBufferSize`; the part beyond the size of the source is ignored
       */
      prefetch(position, length) {
        this.validateLength(position, "position");
        this.validateLength(length, "length");
        this.validateLength(position + length, "end position");
        const count = Math.min(length, this.fileInfo.size - position);
        if (count <= 0 || this.closing || this.aborted) {
          return;
        }
        this.validateBufferSize(count);
        if (this.findWindow(position, count) || this.findPending(position, count)) {
          return;
        }
        const bytes = new Uint8Array(count);
        const read2 = { position, length: count, done: Promise.resolve() };
        read2.done = this.source.peekBuffer(bytes, { position, mayBeLess: true }).then((bytesRead) => this.addWindow(position, bytes.subarray(0, bytesRead)), () => {
        }).finally(() => this.pending.delete(read2));
        this.pending.add(read2);
      }
      async readAt(target, options) {
        const { position, length } = options;
        if (length === 0) {
          return 0;
        }
        await this.findPending(position, length)?.done;
        this.assertNotAborted();
        const window = this.findWindow(position, length);
        if (window) {
          const offset = position - window.position;
          target.set(window.bytes.subarray(offset, offset + length));
          return length;
        }
        const available = this.fileInfo.size - position;
        let bytesRead;
        if (length >= this.windowSize || length > available) {
          bytesRead = await this.source.peekBuffer(target, { length, position, mayBeLess: true });
        } else {
          const bytes = new Uint8Array(Math.min(this.windowSize, available));
          const count = await this.source.peekBuffer(bytes, { position, mayBeLess: true });
          this.addWindow(position, bytes.subarray(0, count));
          bytesRead = Math.min(count, length);
          target.set(bytes.subarray(0, bytesRead));
        }
        this.assertNotAborted();
        return checkBytesRead(bytesRead, options);
      }
      /** Explicit cancellation propagates to the borrowed source and affects its other users. */
      async abort() {
        const sourceAborted = this.cleanedUp ? void 0 : this.source.abort();
        await super.abort();
        await sourceAborted;
      }
      /** Release the windows once the pending prefetches are done. Never close the borrowed source. */
      async closeOnce() {
        this.closing = true;
        const unfollow = followAbort(this.signal, this.aborted, () => this.abort());
        await Promise.allSettled([...this.pending].map((read2) => read2.done));
        unfollow();
        this.windows.length = 0;
        await super.closeOnce();
      }
      findWindow(position, length) {
        const index = this.windows.findIndex((window2) => position >= window2.position && position + length <= window2.position + window2.bytes.length);
        if (index === -1) {
          return void 0;
        }
        const [window] = this.windows.splice(index, 1);
        this.windows.push(window);
        return window;
      }
      findPending(position, length) {
        for (const read2 of this.pending) {
          if (position >= read2.position && position + length <= read2.position + read2.length) {
            return read2;
          }
        }
        return void 0;
      }
      addWindow(position, bytes) {
        if (bytes.length === 0 || this.closing) {
          return;
        }
        if (this.windows.length >= this.maxWindows) {
          this.windows.shift();
        }
        this.windows.push({ position, bytes });
      }
    };
  }
});

// node_modules/strtok3/lib/TokenizerBoundaryError.js
var TokenizerBoundaryError;
var init_TokenizerBoundaryError = __esm({
  "node_modules/strtok3/lib/TokenizerBoundaryError.js"() {
    TokenizerBoundaryError = class extends RangeError {
      constructor(position, length, size) {
        super(`Range at position ${position} with length ${length} exceeds tokenizer view size ${size}`);
        this.position = position;
        this.length = length;
        this.size = size;
        this.name = "TokenizerBoundaryError";
      }
    };
  }
});

// node_modules/strtok3/lib/TokenizerView.js
function createTokenizerView(source, length) {
  return isRandomAccessTokenizer(source) ? new RandomAccessTokenizerView(source, length) : new TokenizerView(source, length);
}
var TokenizerView, RandomAccessTokenizerView;
var init_TokenizerView = __esm({
  "node_modules/strtok3/lib/TokenizerView.js"() {
    init_isRandomAccessTokenizer();
    init_stream();
    init_TokenizerBoundaryError();
    init_validate();
    TokenizerView = class _TokenizerView {
      constructor(source, size) {
        this.source = source;
        this.size = size;
        this.closed = false;
        this.closedPosition = 0;
        this.busy = false;
        validateLength(size, "length");
        validateLength(source.position, "source position");
        validateLength(source.position + size, "end position");
        if (source instanceof _TokenizerView) {
          source.translateRange(size, source.position);
        }
        this.start = source.position;
        this.fileInfo = { size };
      }
      get position() {
        return this.closed ? this.closedPosition : this.source.position - this.start;
      }
      get remaining() {
        return this.size - this.position;
      }
      supportsRandomAccess() {
        return false;
      }
      createView(length) {
        this.assertAvailable();
        return createTokenizerView(this, length);
      }
      async readBuffer(buffer, options) {
        return this.bufferOperation("readBuffer", buffer, options);
      }
      async peekBuffer(buffer, options) {
        return this.bufferOperation("peekBuffer", buffer, options);
      }
      async bufferOperation(method, buffer, options) {
        const length = options?.length ?? buffer.length;
        const position = options?.position ?? this.position;
        const absolutePosition = this.translateRange(length, position);
        if (length > buffer.length) {
          throw new RangeError("length must not exceed the target buffer length");
        }
        return this.run(() => this.source[method](buffer, { ...options, length, position: absolutePosition }));
      }
      async readToken(token2, position = this.position) {
        const absolutePosition = this.translateRange(token2.len, position);
        return this.run(() => this.source.readToken(token2, absolutePosition));
      }
      async peekToken(token2, position = this.position) {
        const absolutePosition = this.translateRange(token2.len, position ?? this.position);
        return this.run(() => this.source.peekToken(token2, absolutePosition));
      }
      async readNumber(token2) {
        this.translateRange(token2.len, this.position);
        return this.run(() => this.source.readNumber(token2));
      }
      async peekNumber(token2) {
        this.translateRange(token2.len, this.position);
        return this.run(() => this.source.peekNumber(token2));
      }
      async ignore(length) {
        this.translateRange(length, this.position);
        return this.run(() => this.source.ignore(length));
      }
      async consumeRemainder() {
        const length = this.remaining;
        const end = this.translateRange(length, this.position) + length;
        return this.run(async () => {
          if (length === 0) {
            return 0;
          }
          if (isRandomAccessTokenizer(this.source)) {
            if (await this.source.peekBuffer(new Uint8Array(1), { position: end - 1 }) !== 1) {
              throw new EndOfStreamError();
            }
            this.source.setPosition(end);
          } else {
            const ignored = await this.source.ignore(length);
            if (ignored !== length) {
              throw new EndOfStreamError();
            }
          }
          return length;
        });
      }
      /** Release this view only. Never drain, close or abort the borrowed source. */
      async close() {
        if (this.closed) {
          return;
        }
        if (this.busy) {
          throw new Error("Cannot close a tokenizer view during an active operation");
        }
        this.closedPosition = this.position;
        this.closed = true;
      }
      /** Explicit cancellation propagates to the shared source and affects its other users. */
      async abort() {
        if (this.closed) {
          return;
        }
        try {
          await this.source.abort();
        } finally {
          this.closedPosition = this.position;
          this.closed = true;
        }
      }
      assertAvailable() {
        if (this.closed) {
          throw new Error("Tokenizer view is closed");
        }
        if (this.busy) {
          throw new Error("Tokenizer views require sequential operations");
        }
        if (this.source instanceof _TokenizerView) {
          this.source.assertAvailable();
        }
      }
      /** Check availability and validate the whole request before delegating or allowing a token allocation. */
      translateRange(length, position) {
        this.assertAvailable();
        validateLength(length, "length");
        validateLength(position, "position");
        validateLength(position + length, "end position");
        if (position > this.size || length > this.size - position) {
          throw new TokenizerBoundaryError(position, length, this.size);
        }
        if (!this.supportsRandomAccess()) {
          validateForward(position, this.position);
        }
        return this.start + position;
      }
      async run(operation) {
        this.busy = true;
        try {
          return await operation();
        } finally {
          this.busy = false;
        }
      }
    };
    RandomAccessTokenizerView = class extends TokenizerView {
      supportsRandomAccess() {
        return true;
      }
      setPosition(position) {
        this.source.setPosition(this.translateRange(0, position));
      }
      createView(length) {
        this.assertAvailable();
        return createTokenizerView(this, length);
      }
    };
  }
});

// node_modules/strtok3/lib/TokenWriter.js
var DEFAULT_INITIAL_CAPACITY, MINIMUM_CAPACITY, TokenWriter;
var init_TokenWriter = __esm({
  "node_modules/strtok3/lib/TokenWriter.js"() {
    init_BufferSizeError();
    DEFAULT_INITIAL_CAPACITY = 1024;
    MINIMUM_CAPACITY = 16;
    TokenWriter = class {
      /**
       * Create a token writer.
       * @param initialCapacity - Initial buffer size in bytes. The writer grows as needed.
       * Defaults to 1024, reduced to maxBufferSize when a smaller cap is configured.
       * @param options - Optional output and backing-buffer limit.
       */
      constructor(initialCapacity, options) {
        this.offset = 0;
        this.maxBufferSize = getMaxBufferSize(options);
        const capacity = initialCapacity === void 0 ? Math.min(DEFAULT_INITIAL_CAPACITY, this.maxBufferSize) : initialCapacity;
        this.validateCapacity(capacity, "initialCapacity");
        this.buffer = new Uint8Array(Math.min(this.maxBufferSize, Math.max(MINIMUM_CAPACITY, capacity)));
      }
      /**
       * Number of bytes written so far.
       */
      get length() {
        return this.offset;
      }
      /**
       * Reserve a zero-filled region and advance the write position.
       * @param length - Number of bytes to reserve.
       * @returns Offset of the reserved region.
       */
      reserve(length) {
        this.validateLength(length, "length");
        const start = this.offset;
        this.ensureCapacity(length);
        this.offset += length;
        return start;
      }
      /**
       * Encode a token at the current write position.
       * If encoding throws, the written bytes and length remain unchanged.
       * @param token - Token providing the byte length and encoder.
       * @param value - Value to encode.
       * @returns Number of bytes written, equal to token.len.
       */
      writeToken(token2, value) {
        const length = token2.len;
        this.validateLength(length, "token length");
        this.ensureCapacity(length);
        const start = this.offset;
        try {
          token2.put(this.buffer, start, value);
        } catch (error) {
          this.buffer.fill(0, start, start + length);
          throw error;
        }
        this.offset += length;
        return length;
      }
      /**
       * Append raw bytes.
       * @param value - Bytes to append. The data is copied.
       * @returns Number of bytes written.
       */
      writeBuffer(value) {
        this.validateLength(value.length, "value length");
        const start = this.offset;
        this.ensureCapacity(value.length);
        this.buffer.set(value, start);
        this.offset += value.length;
        return value.length;
      }
      /**
       * Alias for writeBuffer. The data is copied.
       * @param value - Bytes to append.
       * @returns Number of bytes written.
       */
      writeBytes(value) {
        return this.writeBuffer(value);
      }
      /**
       * Append zero bytes.
       * @param length - Number of zero bytes to append.
       * @returns Number of bytes written.
       */
      writeZeros(length) {
        const start = this.reserve(length);
        this.buffer.fill(0, start, start + length);
        return length;
      }
      /**
       * Overwrite a previously reserved or written region with an encoded token.
       * If encoding throws, the original bytes are restored and length is unchanged.
       * @param token - Token providing the byte length and encoder.
       * @param offset - Absolute offset of the region.
       * @param value - Value to encode.
       */
      patchToken(token2, offset, value) {
        this.validateLength(offset, "offset");
        const length = token2.len;
        this.validateLength(length, "token length");
        if (offset + length > this.offset) {
          throw new RangeError(`Invalid patch range: offset=${offset}, length=${length}, written=${this.offset}`);
        }
        const original = this.buffer.slice(offset, offset + length);
        try {
          token2.put(this.buffer, offset, value);
        } catch (error) {
          this.buffer.set(original, offset);
          throw error;
        }
      }
      /**
       * Return a copy of the written bytes.
       */
      toUint8Array() {
        return this.buffer.slice(0, this.offset);
      }
      ensureCapacity(extra) {
        const required = this.offset + extra;
        this.validateCapacity(required, "required capacity");
        if (required <= this.buffer.length) {
          return;
        }
        let capacity = this.buffer.length;
        while (capacity < required) {
          capacity = Math.min(capacity * 2, this.maxBufferSize);
        }
        const next = new Uint8Array(capacity);
        next.set(this.buffer.subarray(0, this.offset));
        this.buffer = next;
      }
      validateCapacity(value, name) {
        this.validateLength(value, name);
        if (value > this.maxBufferSize) {
          throw new BufferSizeError(value, this.maxBufferSize);
        }
      }
      validateLength(value, name) {
        if (!Number.isSafeInteger(value) || value < 0) {
          throw new RangeError(`${name} must be a non-negative safe integer`);
        }
      }
    };
  }
});

// node_modules/strtok3/lib/core.js
function fromStream(stream, options) {
  getMaxBufferSize(options);
  throwIfAborted(options?.abortSignal);
  const streamReader = new StreamReader(stream);
  return new ReadStreamTokenizer(streamReader, options);
}
function fromWebStream(webStream, options) {
  getMaxBufferSize(options);
  throwIfAborted(options?.abortSignal);
  const webStreamReader = makeWebStreamReader(webStream);
  return new ReadStreamTokenizer(webStreamReader, options);
}
function fromBuffer(uint8Array, options) {
  return new BufferTokenizer(uint8Array, options);
}
function fromBlob(blob, options) {
  return new BlobTokenizer(blob, options);
}
var init_core = __esm({
  "node_modules/strtok3/lib/core.js"() {
    init_AbortSignal();
    init_BlobTokenizer();
    init_BufferSizeError();
    init_BufferTokenizer();
    init_ReadStreamTokenizer();
    init_stream();
    init_AbstractRandomAccessTokenizer();
    init_AbstractTokenizer();
    init_BufferSizeError();
    init_isRandomAccessTokenizer();
    init_ReadAheadTokenizer();
    init_stream();
    init_TokenizerBoundaryError();
    init_TokenizerView();
    init_TokenWriter();
  }
});

// node_modules/strtok3/lib/NotRegularFileError.js
var NotRegularFileError;
var init_NotRegularFileError = __esm({
  "node_modules/strtok3/lib/NotRegularFileError.js"() {
    NotRegularFileError = class extends Error {
      constructor(path2) {
        super(`Not a regular file: ${path2}`);
        this.path = path2;
        this.name = "NotRegularFileError";
      }
    };
  }
});

// node_modules/strtok3/lib/FileTokenizer.js
import { constants } from "node:fs";
import fs, {} from "node:fs/promises";
var FileTokenizer;
var init_FileTokenizer = __esm({
  "node_modules/strtok3/lib/FileTokenizer.js"() {
    init_AbortableRandomAccessTokenizer();
    init_AbortSignal();
    init_BufferSizeError();
    init_NotRegularFileError();
    init_validate();
    FileTokenizer = class _FileTokenizer extends AbortableRandomAccessTokenizer {
      /**
       * Create tokenizer from provided file path
       * @param sourceFilePath File path
       * @param options Tokenizer options
       */
      static async fromFile(sourceFilePath, options) {
        getMaxBufferSize(options);
        throwIfAborted(options?.abortSignal);
        const flags = options?.regularFileOnly ? constants.O_RDONLY | constants.O_NONBLOCK : "r";
        const fileHandle = await fs.open(sourceFilePath, flags);
        try {
          const stat = await fileHandle.stat();
          if (options?.regularFileOnly && !stat.isFile()) {
            throw new NotRegularFileError(sourceFilePath);
          }
          return new _FileTokenizer(fileHandle, {
            ...options,
            fileInfo: { ...options?.fileInfo, path: sourceFilePath, size: stat.size }
          });
        } catch (error) {
          await fileHandle.close();
          throw error;
        }
      }
      constructor(fileHandle, options) {
        super(options);
        this.fileHandle = fileHandle;
        this.pendingReads = /* @__PURE__ */ new Set();
        this.fileInfo = options.fileInfo;
        this.signal = options.abortSignal;
      }
      /**
       * Read buffer from file
       * @param uint8Array - Uint8Array to write result to
       * @param options - Read behaviour options
       * @returns Promise number of bytes read
       */
      async readBuffer(uint8Array, options) {
        this.assertNotAborted();
        const normOptions = this.normalizeOptions(uint8Array, options);
        this.position = normOptions.position;
        return this.readBufferAt(uint8Array, normOptions, true);
      }
      readAt(target, options) {
        return this.readBufferAt(target, options, false);
      }
      /**
       * Fill requests across short file reads; only a zero-byte read establishes EOF.
       * Keep this policy below token decoding and independent of the size recorded at open.
       * mayBeLess tolerates EOF, not fragmentation; peeks never commit cursor progress.
       */
      async readBufferAt(uint8Array, options, advancePosition) {
        let bytesRead = 0;
        while (bytesRead < options.length) {
          this.assertNotAborted();
          const read2 = this.fileHandle.read(uint8Array, bytesRead, options.length - bytesRead, options.position + bytesRead);
          this.pendingReads.add(read2);
          const res = await read2.finally(() => this.pendingReads.delete(read2));
          this.assertNotAborted();
          bytesRead += res.bytesRead;
          if (advancePosition) {
            this.position += res.bytesRead;
          }
          if (res.bytesRead === 0) {
            break;
          }
        }
        return checkBytesRead(bytesRead, options);
      }
      async closeOnce() {
        if (this.pendingReads.size > 0) {
          const unfollow = followAbort(this.signal, this.aborted, () => this.abort());
          await Promise.allSettled(this.pendingReads);
          unfollow();
        }
        await this.fileHandle.close();
        await super.closeOnce();
      }
    };
  }
});

// node_modules/strtok3/lib/index.js
import { stat as fsStat } from "node:fs/promises";
async function waitForPendingOpen(stream) {
  if (stream.pending !== true || stream.destroyed || stream.errored !== null) {
    return;
  }
  await new Promise((resolve2) => {
    const settle = () => {
      stream.removeListener("open", settle);
      stream.removeListener("error", settle);
      stream.removeListener("close", settle);
      resolve2();
    };
    stream.once("open", settle);
    stream.once("error", settle);
    stream.once("close", settle);
  });
}
async function fromStream2(stream, options) {
  const rst = fromStream(stream, options);
  try {
    if (stream.path) {
      const stat = await fsStat(stream.path);
      rst.fileInfo.path = stream.path;
      rst.fileInfo.size = stat.size;
    }
    return rst;
  } catch (error) {
    await waitForPendingOpen(stream);
    await rst.close();
    throw error;
  }
}
var fromFile;
var init_lib = __esm({
  "node_modules/strtok3/lib/index.js"() {
    init_core();
    init_FileTokenizer();
    init_core();
    init_FileTokenizer();
    init_NotRegularFileError();
    fromFile = FileTokenizer.fromFile;
  }
});

// node_modules/music-metadata/lib/ParseError.js
var makeParseError, CouldNotDetermineFileTypeError, UnsupportedFileTypeError, UnexpectedFileContentError, FieldDecodingError, InternalParserError, makeUnexpectedFileContentError;
var init_ParseError = __esm({
  "node_modules/music-metadata/lib/ParseError.js"() {
    makeParseError = (name) => {
      return class ParseError extends Error {
        name;
        constructor(message) {
          super(message);
          this.name = name;
        }
      };
    };
    CouldNotDetermineFileTypeError = class extends makeParseError("CouldNotDetermineFileTypeError") {
    };
    UnsupportedFileTypeError = class extends makeParseError("UnsupportedFileTypeError") {
    };
    UnexpectedFileContentError = class extends makeParseError("UnexpectedFileContentError") {
      fileType;
      constructor(fileType, message) {
        super(message);
        this.fileType = fileType;
      }
      // Override toString to include file type information.
      toString() {
        return `${this.name} (FileType: ${this.fileType}): ${this.message}`;
      }
    };
    FieldDecodingError = class extends makeParseError("FieldDecodingError") {
    };
    InternalParserError = class extends makeParseError("InternalParserError") {
    };
    makeUnexpectedFileContentError = (fileType) => {
      return class extends UnexpectedFileContentError {
        constructor(message) {
          super(fileType, message);
        }
      };
    };
  }
});

// node_modules/music-metadata/lib/common/Allocation.js
function getMaxMemoryAllocation(options) {
  const limit2 = options.maxMemoryAllocation ?? defaultMaxMemoryAllocation;
  if (!Number.isSafeInteger(limit2) || limit2 <= 0) {
    throw new RangeError("maxMemoryAllocation must be a positive safe integer");
  }
  return limit2;
}
function getMaxMetadataEntries(options) {
  const limit2 = options.maxMetadataEntries ?? defaultMaxMetadataEntries;
  if (!Number.isSafeInteger(limit2) || limit2 <= 0) {
    throw new RangeError("maxMetadataEntries must be a positive safe integer");
  }
  return limit2;
}
function getMaxTotalEntries(options) {
  return Math.max(getMaxMetadataEntries(options), defaultMaxMetadataEntries);
}
function countMetadataEntries(value) {
  if (Array.isArray(value)) {
    return Math.max(1, value.length);
  }
  let count = 0;
  if (value && typeof value === "object" && !ArrayBuffer.isView(value)) {
    const embedded = value instanceof Map;
    for (const item2 of embedded ? value.values() : Object.values(value)) {
      count += embedded || item2 instanceof Map ? countMetadataEntries(item2) : Array.isArray(item2) ? item2.length : 0;
    }
  }
  return Math.max(1, count);
}
function getMaxWarnings(options) {
  const limit2 = options.maxWarnings ?? defaultMaxWarnings;
  if (!Number.isSafeInteger(limit2) || limit2 <= 0) {
    throw new RangeError("maxWarnings must be a positive safe integer");
  }
  return limit2;
}
function getMaxChapterCount(options) {
  const limit2 = options.maxChapterCount ?? defaultMaxChapterCount;
  if (!Number.isSafeInteger(limit2) || limit2 <= 0) {
    throw new RangeError("maxChapterCount must be a positive safe integer");
  }
  return limit2;
}
function getTokenizerOptions(options, fileInfo) {
  return { maxBufferSize: getMaxMemoryAllocation(options), fileInfo };
}
function validateAllocation(length, options, makeError = allocationError) {
  if (!Number.isSafeInteger(length) || length < 0) {
    throw makeError(`Invalid allocation size: ${length}`);
  }
  const limit2 = getMaxMemoryAllocation(options);
  if (length > limit2) {
    throw makeError(`Metadata size ${length} exceeds allocation limit ${limit2} (buffering limit)`);
  }
}
function validateAvailableBytes(tokenizer, length, position) {
  if (tokenizer.fileInfo.size !== void 0 && length > tokenizer.fileInfo.size - position) {
    throw new EndOfStreamError();
  }
}
async function readBuffer(tokenizer, length, options, position = tokenizer.position, makeError = allocationError) {
  validateAllocation(length, options, makeError);
  validateAvailableBytes(tokenizer, length, position);
  if (!isRandomAccessTokenizer(tokenizer) && length > readChunkSize) {
    const chunks = [];
    for (let remaining = length; remaining > 0; ) {
      const chunk = new Uint8Array(Math.min(remaining, readChunkSize));
      const bytesRead = await tokenizer.readBuffer(chunk, { position });
      if (bytesRead !== chunk.length) {
        throw new EndOfStreamError();
      }
      chunks.push(chunk);
      remaining -= chunk.length;
      position += chunk.length;
    }
    const buffer2 = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      buffer2.set(chunk, offset);
      offset += chunk.length;
    }
    return buffer2;
  }
  const buffer = new Uint8Array(length);
  if (await tokenizer.readBuffer(buffer, { position }) !== length) {
    throw new EndOfStreamError();
  }
  return buffer;
}
async function readToken(tokenizer, token2, options, position = tokenizer.position, makeError = allocationError) {
  validateAllocation(token2.len, options, makeError);
  validateAvailableBytes(tokenizer, token2.len, position);
  if (token2.len <= readChunkSize) {
    return tokenizer.readToken(token2, position);
  }
  return token2.get(await readBuffer(tokenizer, token2.len, options, position, makeError), 0);
}
var defaultMaxMemoryAllocation, defaultMaxMetadataEntries, defaultMaxChapterCount, defaultMaxWarnings, readChunkSize, allocationError;
var init_Allocation = __esm({
  "node_modules/music-metadata/lib/common/Allocation.js"() {
    init_lib();
    init_ParseError();
    defaultMaxMemoryAllocation = 64 * 1024 * 1024;
    defaultMaxMetadataEntries = 1e5;
    defaultMaxChapterCount = 1e3;
    defaultMaxWarnings = 1e3;
    readChunkSize = 64 * 1024;
    allocationError = (message) => new UnexpectedFileContentError("metadata", message);
  }
});

// node_modules/media-typer/dist/index.js
function parse(str) {
  if (!typeRegExp.test(str)) {
    throw new TypeError(`Invalid media type: ${str}`);
  }
  const slashIndex = str.indexOf("/");
  const type = str.slice(0, slashIndex).toLowerCase();
  let subtype = str.slice(slashIndex + 1).toLowerCase();
  let suffix;
  const index = subtype.lastIndexOf("+");
  if (index !== -1) {
    suffix = subtype.slice(index + 1);
    subtype = subtype.slice(0, index);
  }
  return { type, subtype, suffix };
}
var typeRegExp;
var init_dist = __esm({
  "node_modules/media-typer/dist/index.js"() {
    typeRegExp = /^[A-Za-z0-9][A-Za-z0-9!#$&^_-]{0,126}\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}$/;
  }
});

// node_modules/@borewit/text-codec/lib/index.js
function utf8Decoder() {
  if (_utf8Decoder === void 0) {
    try {
      _utf8Decoder = typeof globalThis.TextDecoder === "undefined" ? null : new globalThis.TextDecoder("utf-8");
    } catch {
      _utf8Decoder = null;
    }
  }
  return _utf8Decoder !== null && _utf8Decoder !== void 0 ? _utf8Decoder : void 0;
}
function utf8Encoder() {
  if (_utf8Encoder === void 0) {
    try {
      _utf8Encoder = typeof globalThis.TextEncoder === "undefined" ? null : new globalThis.TextEncoder();
    } catch {
      _utf8Encoder = null;
    }
  }
  return _utf8Encoder !== null && _utf8Encoder !== void 0 ? _utf8Encoder : void 0;
}
function textDecode(bytes, encoding = "utf-8") {
  switch (encoding.toLowerCase()) {
    case "utf-8":
    case "utf8": {
      const dec = utf8Decoder();
      return dec ? dec.decode(bytes) : decodeUTF8(bytes);
    }
    case "utf-16le":
      return decodeUTF16LE(bytes);
    case "us-ascii":
    case "ascii":
      return decodeASCII(bytes);
    case "latin1":
    case "iso-8859-1":
      return decodeLatin1(bytes);
    case "windows-1252":
      return decodeWindows1252(bytes);
    default:
      throw new RangeError(`Encoding '${encoding}' not supported`);
  }
}
function textEncode(input = "", encoding = "utf-8") {
  switch (encoding.toLowerCase()) {
    case "utf-8":
    case "utf8": {
      const enc = utf8Encoder();
      return enc ? enc.encode(input) : encodeUTF8(input);
    }
    case "utf-16le":
      return encodeUTF16LE(input);
    case "us-ascii":
    case "ascii":
      return encodeASCII(input);
    case "latin1":
    case "iso-8859-1":
      return encodeLatin1(input);
    case "windows-1252":
      return encodeWindows1252(input);
    default:
      throw new RangeError(`Encoding '${encoding}' not supported`);
  }
}
function flushChunk(parts, chunk) {
  if (chunk.length === 0) {
    return;
  }
  parts.push(String.fromCharCode.apply(null, chunk));
  chunk.length = 0;
}
function pushCodeUnit(parts, chunk, codeUnit) {
  chunk.push(codeUnit);
  if (chunk.length >= CHUNK) {
    flushChunk(parts, chunk);
  }
}
function pushCodePoint(parts, chunk, cp) {
  if (cp <= 65535) {
    pushCodeUnit(parts, chunk, cp);
    return;
  }
  cp -= 65536;
  pushCodeUnit(parts, chunk, 55296 + (cp >> 10));
  pushCodeUnit(parts, chunk, 56320 + (cp & 1023));
}
function decodeUTF8(bytes) {
  const parts = [];
  const chunk = [];
  let i = 0;
  if (bytes.length >= 3 && bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191) {
    i = 3;
  }
  while (i < bytes.length) {
    const b1 = bytes[i];
    if (b1 <= 127) {
      pushCodeUnit(parts, chunk, b1);
      i++;
      continue;
    }
    if (b1 < 194 || b1 > 244) {
      pushCodeUnit(parts, chunk, REPLACEMENT);
      i++;
      continue;
    }
    const length = b1 <= 223 ? 2 : b1 <= 239 ? 3 : 4;
    let cp = b1 & 127 >> length;
    let lower = b1 === 224 ? 160 : b1 === 240 ? 144 : 128;
    let upper = b1 === 237 ? 159 : b1 === 244 ? 143 : 191;
    let consumed = 1;
    i++;
    while (consumed < length && i < bytes.length) {
      const next = bytes[i];
      if (next < lower || next > upper) {
        break;
      }
      cp = cp << 6 | next & 63;
      consumed++;
      i++;
      lower = 128;
      upper = 191;
    }
    pushCodePoint(parts, chunk, consumed === length ? cp : REPLACEMENT);
  }
  flushChunk(parts, chunk);
  return parts.join("");
}
function decodeUTF16LE(bytes) {
  const parts = [];
  const chunk = [];
  const len = bytes.length;
  let i = 0;
  if (len >= 2 && bytes[0] === 255 && bytes[1] === 254) {
    i = 2;
  }
  while (i + 1 < len) {
    const u1 = bytes[i] | bytes[i + 1] << 8;
    i += 2;
    if (u1 >= 55296 && u1 <= 56319) {
      if (i + 1 < len) {
        const u2 = bytes[i] | bytes[i + 1] << 8;
        if (u2 >= 56320 && u2 <= 57343) {
          pushCodeUnit(parts, chunk, u1);
          pushCodeUnit(parts, chunk, u2);
          i += 2;
        } else {
          pushCodeUnit(parts, chunk, REPLACEMENT);
        }
      } else {
        pushCodeUnit(parts, chunk, REPLACEMENT);
      }
      continue;
    }
    if (u1 >= 56320 && u1 <= 57343) {
      pushCodeUnit(parts, chunk, REPLACEMENT);
      continue;
    }
    pushCodeUnit(parts, chunk, u1);
  }
  if (i < len) {
    pushCodeUnit(parts, chunk, REPLACEMENT);
  }
  flushChunk(parts, chunk);
  return parts.join("");
}
function decodeASCII(bytes) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const end = Math.min(bytes.length, i + CHUNK);
    const codes = new Array(end - i);
    for (let j = i, k = 0; j < end; j++, k++) {
      codes[k] = bytes[j] & 127;
    }
    parts.push(String.fromCharCode.apply(null, codes));
  }
  return parts.join("");
}
function decodeLatin1(bytes) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const end = Math.min(bytes.length, i + CHUNK);
    const codes = new Array(end - i);
    for (let j = i, k = 0; j < end; j++, k++) {
      codes[k] = bytes[j];
    }
    parts.push(String.fromCharCode.apply(null, codes));
  }
  return parts.join("");
}
function decodeWindows1252(bytes) {
  const parts = [];
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    const extra = b >= 128 && b <= 159 ? WINDOWS_1252_EXTRA[b] : void 0;
    out += extra !== null && extra !== void 0 ? extra : String.fromCharCode(b);
    if (out.length >= CHUNK) {
      parts.push(out);
      out = "";
    }
  }
  if (out) {
    parts.push(out);
  }
  return parts.join("");
}
function encodeUTF8(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let cp = str.charCodeAt(i);
    if (cp >= 55296 && cp <= 56319) {
      if (i + 1 < str.length) {
        const lo = str.charCodeAt(i + 1);
        if (lo >= 56320 && lo <= 57343) {
          cp = 65536 + (cp - 55296 << 10) + (lo - 56320);
          i++;
        } else {
          cp = REPLACEMENT;
        }
      } else {
        cp = REPLACEMENT;
      }
    } else if (cp >= 56320 && cp <= 57343) {
      cp = REPLACEMENT;
    }
    if (cp < 128) {
      out.push(cp);
    } else if (cp < 2048) {
      out.push(192 | cp >> 6, 128 | cp & 63);
    } else if (cp < 65536) {
      out.push(224 | cp >> 12, 128 | cp >> 6 & 63, 128 | cp & 63);
    } else {
      out.push(240 | cp >> 18, 128 | cp >> 12 & 63, 128 | cp >> 6 & 63, 128 | cp & 63);
    }
  }
  return new Uint8Array(out);
}
function encodeUTF16LE(str) {
  const units = [];
  for (let i = 0; i < str.length; i++) {
    const u = str.charCodeAt(i);
    if (u >= 55296 && u <= 56319) {
      if (i + 1 < str.length) {
        const lo = str.charCodeAt(i + 1);
        if (lo >= 56320 && lo <= 57343) {
          units.push(u, lo);
          i++;
        } else {
          units.push(REPLACEMENT);
        }
      } else {
        units.push(REPLACEMENT);
      }
      continue;
    }
    if (u >= 56320 && u <= 57343) {
      units.push(REPLACEMENT);
      continue;
    }
    units.push(u);
  }
  const out = new Uint8Array(units.length * 2);
  for (let i = 0; i < units.length; i++) {
    const code = units[i];
    const o = i * 2;
    out[o] = code & 255;
    out[o + 1] = code >>> 8;
  }
  return out;
}
function encodeASCII(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 127;
  }
  return out;
}
function encodeLatin1(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 255;
  }
  return out;
}
function encodeWindows1252(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const code = ch.charCodeAt(0);
    if (WINDOWS_1252_REVERSE[ch] !== void 0) {
      out[i] = WINDOWS_1252_REVERSE[ch];
      continue;
    }
    if (code >= 0 && code <= 127 || code >= 160 && code <= 255) {
      out[i] = code;
      continue;
    }
    out[i] = 63;
  }
  return out;
}
var WINDOWS_1252_EXTRA, WINDOWS_1252_REVERSE, _utf8Decoder, _utf8Encoder, CHUNK, REPLACEMENT;
var init_lib2 = __esm({
  "node_modules/@borewit/text-codec/lib/index.js"() {
    WINDOWS_1252_EXTRA = {
      128: "\u20AC",
      130: "\u201A",
      131: "\u0192",
      132: "\u201E",
      133: "\u2026",
      134: "\u2020",
      135: "\u2021",
      136: "\u02C6",
      137: "\u2030",
      138: "\u0160",
      139: "\u2039",
      140: "\u0152",
      142: "\u017D",
      145: "\u2018",
      146: "\u2019",
      147: "\u201C",
      148: "\u201D",
      149: "\u2022",
      150: "\u2013",
      151: "\u2014",
      152: "\u02DC",
      153: "\u2122",
      154: "\u0161",
      155: "\u203A",
      156: "\u0153",
      158: "\u017E",
      159: "\u0178"
    };
    WINDOWS_1252_REVERSE = {};
    for (const [code, char] of Object.entries(WINDOWS_1252_EXTRA)) {
      WINDOWS_1252_REVERSE[char] = Number.parseInt(code, 10);
    }
    CHUNK = 32 * 1024;
    REPLACEMENT = 65533;
  }
});

// node_modules/ieee754/index.js
var require_ieee754 = __commonJS({
  "node_modules/ieee754/index.js"(exports) {
    exports.read = function(buffer, offset, isLE, mLen, nBytes) {
      var e, m;
      var eLen = nBytes * 8 - mLen - 1;
      var eMax = (1 << eLen) - 1;
      var eBias = eMax >> 1;
      var nBits = -7;
      var i = isLE ? nBytes - 1 : 0;
      var d = isLE ? -1 : 1;
      var s = buffer[offset + i];
      i += d;
      e = s & (1 << -nBits) - 1;
      s >>= -nBits;
      nBits += eLen;
      for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
      }
      m = e & (1 << -nBits) - 1;
      e >>= -nBits;
      nBits += mLen;
      for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
      }
      if (e === 0) {
        e = 1 - eBias;
      } else if (e === eMax) {
        return m ? NaN : (s ? -1 : 1) * Infinity;
      } else {
        m = m + Math.pow(2, mLen);
        e = e - eBias;
      }
      return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
    };
    exports.write = function(buffer, value, offset, isLE, mLen, nBytes) {
      var e, m, c;
      var eLen = nBytes * 8 - mLen - 1;
      var eMax = (1 << eLen) - 1;
      var eBias = eMax >> 1;
      var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
      var i = isLE ? 0 : nBytes - 1;
      var d = isLE ? 1 : -1;
      var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
      value = Math.abs(value);
      if (isNaN(value) || value === Infinity) {
        m = isNaN(value) ? 1 : 0;
        e = eMax;
      } else {
        e = Math.floor(Math.log(value) / Math.LN2);
        if (value * (c = Math.pow(2, -e)) < 1) {
          e--;
          c *= 2;
        }
        if (e + eBias >= 1) {
          value += rt / c;
        } else {
          value += rt * Math.pow(2, 1 - eBias);
        }
        if (value * c >= 2) {
          e++;
          c /= 2;
        }
        if (e + eBias >= eMax) {
          m = 0;
          e = eMax;
        } else if (e + eBias >= 1) {
          m = (value * c - 1) * Math.pow(2, mLen);
          e = e + eBias;
        } else {
          m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
          e = 0;
        }
      }
      for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
      }
      e = e << mLen | m;
      eLen += mLen;
      for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
      }
      buffer[offset + i - d] |= s * 128;
    };
  }
});

// node_modules/token-types/dist/lib/index.js
var lib_exports = {};
__export(lib_exports, {
  AnsiStringType: () => AnsiStringType,
  Float16_BE: () => Float16_BE,
  Float16_LE: () => Float16_LE,
  Float32_BE: () => Float32_BE,
  Float32_LE: () => Float32_LE,
  Float64_BE: () => Float64_BE,
  Float64_LE: () => Float64_LE,
  Float80_BE: () => Float80_BE,
  Float80_LE: () => Float80_LE,
  INT16_BE: () => INT16_BE,
  INT16_LE: () => INT16_LE,
  INT24_BE: () => INT24_BE,
  INT24_LE: () => INT24_LE,
  INT32_BE: () => INT32_BE,
  INT32_LE: () => INT32_LE,
  INT64_BE: () => INT64_BE,
  INT64_LE: () => INT64_LE,
  INT8: () => INT8,
  IgnoreType: () => IgnoreType,
  StringType: () => StringType,
  UINT16_BE: () => UINT16_BE,
  UINT16_LE: () => UINT16_LE,
  UINT24_BE: () => UINT24_BE,
  UINT24_LE: () => UINT24_LE,
  UINT32_BE: () => UINT32_BE,
  UINT32_LE: () => UINT32_LE,
  UINT64_BE: () => UINT64_BE,
  UINT64_LE: () => UINT64_LE,
  UINT8: () => UINT8,
  Uint8ArrayType: () => Uint8ArrayType
});
function dv(array) {
  return new DataView(array.buffer, array.byteOffset, array.byteLength);
}
function roundToEven(x) {
  const fl = Math.floor(x);
  const frac = x - fl;
  if (frac > 0.5) {
    return fl + 1;
  }
  if (frac < 0.5) {
    return fl;
  }
  return fl % 2 === 0 ? fl : fl + 1;
}
function shiftRightRoundToEven(value, shift) {
  if (shift > 64) {
    return BigInt(0);
  }
  const shiftBig = BigInt(shift);
  const quotient = value >> shiftBig;
  const remainder = value & (BigInt(1) << shiftBig) - BigInt(1);
  const halfway = BigInt(1) << shiftBig - BigInt(1);
  if (remainder > halfway || remainder === halfway && (quotient & BigInt(1)) === BigInt(1)) {
    return quotient + BigInt(1);
  }
  return quotient;
}
function decomposeFloat64(value) {
  f64View.setFloat64(0, value);
  const high = f64View.getUint32(0);
  const low = f64View.getUint32(4);
  const expBits = high >>> 20 & 2047;
  const fraction = (high & 1048575) * 2 ** 32 + low;
  if (expBits !== 0) {
    return { significand: 2 ** 52 + fraction, exponent: expBits - 1075 };
  }
  let significand = fraction;
  let exponent = -1074;
  while (significand < 2 ** 52) {
    significand *= 2;
    exponent--;
  }
  return { significand, exponent };
}
function readBigInt80(array, offset, isLE) {
  const view = dv(array);
  return isLE ? view.getBigUint64(offset, true) | BigInt(view.getUint16(offset + 8, true)) << BigInt(64) : BigInt(view.getUint16(offset)) << BigInt(64) | view.getBigUint64(offset + 2);
}
function writeBigInt80(array, offset, bits, isLE) {
  const view = dv(array);
  const low = bits & (BigInt(1) << BigInt(64)) - BigInt(1);
  const high = Number(bits >> BigInt(64));
  if (isLE) {
    view.setBigUint64(offset, low, true);
    view.setUint16(offset + 8, high, true);
  } else {
    view.setUint16(offset, high);
    view.setBigUint64(offset + 2, low);
  }
}
function readFloat80(array, offset, isLE) {
  const bits = readBigInt80(array, offset, isLE);
  const negative = (bits >> BigInt(79) & BigInt(1)) === BigInt(1);
  const exponent = Number(bits >> BigInt(64) & BigInt(32767));
  const significand = bits & (BigInt(1) << BigInt(64)) - BigInt(1);
  if (exponent === 32767) {
    if (significand === BigInt(1) << BigInt(63)) {
      return negative ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    }
    return Number.NaN;
  }
  const unbiasedExponent = exponent === 0 ? -16382 : exponent - 16383;
  let magnitude;
  if (unbiasedExponent < -1022) {
    const shift = -unbiasedExponent - 1011;
    magnitude = Number(shiftRightRoundToEven(significand, shift)) * Number.MIN_VALUE;
  } else {
    magnitude = Number(significand) / 2 ** 63 * 2 ** unbiasedExponent;
  }
  return negative ? -magnitude : magnitude;
}
function writeFloat80(array, offset, value, isLE) {
  const negative = value < 0 || Object.is(value, -0);
  const signBit = (negative ? BigInt(1) : BigInt(0)) << BigInt(79);
  let bits;
  if (Number.isNaN(value)) {
    bits = signBit | BigInt(32767) << BigInt(64) | BigInt(1) << BigInt(63) | BigInt(1) << BigInt(62);
  } else if (!Number.isFinite(value)) {
    bits = signBit | BigInt(32767) << BigInt(64) | BigInt(1) << BigInt(63);
  } else if (value === 0) {
    bits = signBit;
  } else {
    const { significand, exponent } = decomposeFloat64(Math.abs(value));
    bits = signBit | BigInt(exponent + 16435) << BigInt(64) | BigInt(significand) << BigInt(11);
  }
  writeBigInt80(array, offset, bits, isLE);
  return offset + 10;
}
function writeFloat16(array, offset, value, isLE) {
  const negative = value < 0 || Object.is(value, -0);
  const sign = negative ? 32768 : 0;
  const absValue = Math.abs(value);
  let bits;
  if (Number.isNaN(value)) {
    bits = sign | 32256;
  } else if (!Number.isFinite(value)) {
    bits = sign | 31744;
  } else if (absValue === 0) {
    bits = sign;
  } else {
    const { significand, exponent } = decomposeFloat64(absValue);
    const exp = exponent + 52;
    if (exp < -14) {
      bits = sign | roundToEven(absValue * 2 ** 24);
    } else {
      let e = exp + 15;
      let m = roundToEven(significand / 2 ** 42);
      if (m === 2048) {
        m = 1024;
        e++;
      }
      bits = e >= 31 ? sign | 31744 : sign | e << 10 | m - 1024;
    }
  }
  dv(array).setUint16(offset, bits, isLE);
  return offset + 2;
}
var ieee754, f64View, UINT8, UINT16_LE, UINT16_BE, UINT24_LE, UINT24_BE, UINT32_LE, UINT32_BE, INT8, INT16_BE, INT16_LE, INT24_LE, INT24_BE, INT32_BE, INT32_LE, UINT64_LE, INT64_LE, UINT64_BE, INT64_BE, Float16_BE, Float16_LE, Float32_BE, Float32_LE, Float64_BE, Float64_LE, Float80_BE, Float80_LE, IgnoreType, Uint8ArrayType, StringType, AnsiStringType;
var init_lib3 = __esm({
  "node_modules/token-types/dist/lib/index.js"() {
    init_lib2();
    ieee754 = __toESM(require_ieee754(), 1);
    f64View = new DataView(new ArrayBuffer(8));
    UINT8 = {
      len: 1,
      get(array, offset) {
        return dv(array).getUint8(offset);
      },
      put(array, offset, value) {
        dv(array).setUint8(offset, value);
        return offset + 1;
      }
    };
    UINT16_LE = {
      len: 2,
      get(array, offset) {
        return dv(array).getUint16(offset, true);
      },
      put(array, offset, value) {
        dv(array).setUint16(offset, value, true);
        return offset + 2;
      }
    };
    UINT16_BE = {
      len: 2,
      get(array, offset) {
        return dv(array).getUint16(offset);
      },
      put(array, offset, value) {
        dv(array).setUint16(offset, value);
        return offset + 2;
      }
    };
    UINT24_LE = {
      len: 3,
      get(array, offset) {
        const dataView = dv(array);
        return dataView.getUint8(offset) + (dataView.getUint16(offset + 1, true) << 8);
      },
      put(array, offset, value) {
        const dataView = dv(array);
        dataView.setUint8(offset, value & 255);
        dataView.setUint16(offset + 1, value >> 8, true);
        return offset + 3;
      }
    };
    UINT24_BE = {
      len: 3,
      get(array, offset) {
        const dataView = dv(array);
        return (dataView.getUint16(offset) << 8) + dataView.getUint8(offset + 2);
      },
      put(array, offset, value) {
        const dataView = dv(array);
        dataView.setUint16(offset, value >> 8);
        dataView.setUint8(offset + 2, value & 255);
        return offset + 3;
      }
    };
    UINT32_LE = {
      len: 4,
      get(array, offset) {
        return dv(array).getUint32(offset, true);
      },
      put(array, offset, value) {
        dv(array).setUint32(offset, value, true);
        return offset + 4;
      }
    };
    UINT32_BE = {
      len: 4,
      get(array, offset) {
        return dv(array).getUint32(offset);
      },
      put(array, offset, value) {
        dv(array).setUint32(offset, value);
        return offset + 4;
      }
    };
    INT8 = {
      len: 1,
      get(array, offset) {
        return dv(array).getInt8(offset);
      },
      put(array, offset, value) {
        dv(array).setInt8(offset, value);
        return offset + 1;
      }
    };
    INT16_BE = {
      len: 2,
      get(array, offset) {
        return dv(array).getInt16(offset);
      },
      put(array, offset, value) {
        dv(array).setInt16(offset, value);
        return offset + 2;
      }
    };
    INT16_LE = {
      len: 2,
      get(array, offset) {
        return dv(array).getInt16(offset, true);
      },
      put(array, offset, value) {
        dv(array).setInt16(offset, value, true);
        return offset + 2;
      }
    };
    INT24_LE = {
      len: 3,
      get(array, offset) {
        const unsigned2 = UINT24_LE.get(array, offset);
        return unsigned2 > 8388607 ? unsigned2 - 16777216 : unsigned2;
      },
      put(array, offset, value) {
        const dataView = dv(array);
        dataView.setUint8(offset, value & 255);
        dataView.setUint16(offset + 1, value >> 8, true);
        return offset + 3;
      }
    };
    INT24_BE = {
      len: 3,
      get(array, offset) {
        const unsigned2 = UINT24_BE.get(array, offset);
        return unsigned2 > 8388607 ? unsigned2 - 16777216 : unsigned2;
      },
      put(array, offset, value) {
        const dataView = dv(array);
        dataView.setUint16(offset, value >> 8);
        dataView.setUint8(offset + 2, value & 255);
        return offset + 3;
      }
    };
    INT32_BE = {
      len: 4,
      get(array, offset) {
        return dv(array).getInt32(offset);
      },
      put(array, offset, value) {
        dv(array).setInt32(offset, value);
        return offset + 4;
      }
    };
    INT32_LE = {
      len: 4,
      get(array, offset) {
        return dv(array).getInt32(offset, true);
      },
      put(array, offset, value) {
        dv(array).setInt32(offset, value, true);
        return offset + 4;
      }
    };
    UINT64_LE = {
      len: 8,
      get(array, offset) {
        return dv(array).getBigUint64(offset, true);
      },
      put(array, offset, value) {
        dv(array).setBigUint64(offset, value, true);
        return offset + 8;
      }
    };
    INT64_LE = {
      len: 8,
      get(array, offset) {
        return dv(array).getBigInt64(offset, true);
      },
      put(array, offset, value) {
        dv(array).setBigInt64(offset, value, true);
        return offset + 8;
      }
    };
    UINT64_BE = {
      len: 8,
      get(array, offset) {
        return dv(array).getBigUint64(offset);
      },
      put(array, offset, value) {
        dv(array).setBigUint64(offset, value);
        return offset + 8;
      }
    };
    INT64_BE = {
      len: 8,
      get(array, offset) {
        return dv(array).getBigInt64(offset);
      },
      put(array, offset, value) {
        dv(array).setBigInt64(offset, value);
        return offset + 8;
      }
    };
    Float16_BE = {
      len: 2,
      get(dataView, offset) {
        return ieee754.read(dataView, offset, false, 10, this.len);
      },
      put(dataView, offset, value) {
        return writeFloat16(dataView, offset, value, false);
      }
    };
    Float16_LE = {
      len: 2,
      get(array, offset) {
        return ieee754.read(array, offset, true, 10, this.len);
      },
      put(array, offset, value) {
        return writeFloat16(array, offset, value, true);
      }
    };
    Float32_BE = {
      len: 4,
      get(array, offset) {
        return dv(array).getFloat32(offset);
      },
      put(array, offset, value) {
        dv(array).setFloat32(offset, value);
        return offset + 4;
      }
    };
    Float32_LE = {
      len: 4,
      get(array, offset) {
        return dv(array).getFloat32(offset, true);
      },
      put(array, offset, value) {
        dv(array).setFloat32(offset, value, true);
        return offset + 4;
      }
    };
    Float64_BE = {
      len: 8,
      get(array, offset) {
        return dv(array).getFloat64(offset);
      },
      put(array, offset, value) {
        dv(array).setFloat64(offset, value);
        return offset + 8;
      }
    };
    Float64_LE = {
      len: 8,
      get(array, offset) {
        return dv(array).getFloat64(offset, true);
      },
      put(array, offset, value) {
        dv(array).setFloat64(offset, value, true);
        return offset + 8;
      }
    };
    Float80_BE = {
      len: 10,
      get(array, offset) {
        return readFloat80(array, offset, false);
      },
      put(array, offset, value) {
        return writeFloat80(array, offset, value, false);
      }
    };
    Float80_LE = {
      len: 10,
      get(array, offset) {
        return readFloat80(array, offset, true);
      },
      put(array, offset, value) {
        return writeFloat80(array, offset, value, true);
      }
    };
    IgnoreType = class {
      /**
       * @param len number of bytes to ignore
       */
      constructor(len) {
        this.len = len;
      }
      get(_array, _off) {
      }
    };
    Uint8ArrayType = class {
      constructor(len) {
        this.len = len;
      }
      get(array, offset) {
        return array.subarray(offset, offset + this.len);
      }
      put(array, offset, value) {
        if (value.length !== this.len) {
          throw new RangeError(`Expected a value of ${this.len} byte(s), got ${value.length}`);
        }
        array.set(value, offset);
        return offset + this.len;
      }
    };
    StringType = class {
      constructor(len, encoding) {
        this.len = len;
        this.encoding = encoding;
      }
      get(data2, offset = 0) {
        const bytes = data2.subarray(offset, offset + this.len);
        return textDecode(bytes, this.encoding);
      }
      put(array, offset, value) {
        const bytes = textEncode(value, this.encoding);
        if (bytes.length !== this.len) {
          throw new RangeError(`Expected an encoded value of ${this.len} byte(s), got ${bytes.length}`);
        }
        array.set(bytes, offset);
        return offset + this.len;
      }
    };
    AnsiStringType = class extends StringType {
      constructor(len) {
        super(len, "windows-1252");
      }
    };
  }
});

// node_modules/music-metadata/lib/common/BasicParser.js
var BasicParser;
var init_BasicParser = __esm({
  "node_modules/music-metadata/lib/common/BasicParser.js"() {
    init_Allocation();
    BasicParser = class {
      metadata;
      tokenizer;
      options;
      /**
       * Initialize parser with output (metadata), input (tokenizer) & parsing options (options).
       * @param {INativeMetadataCollector} metadata Output
       * @param {ITokenizer} tokenizer Input
       * @param {IPrivateOptions} options Parsing options
       */
      constructor(metadata, tokenizer, options) {
        getMaxMemoryAllocation(options);
        this.metadata = metadata;
        this.tokenizer = tokenizer;
        this.options = options;
      }
      readToken(token2, position) {
        return readToken(this.tokenizer, token2, this.options, position);
      }
    };
  }
});

// node_modules/music-metadata/lib/common/Util.js
function orderTags(nativeTags) {
  const tags = /* @__PURE__ */ Object.create(null);
  for (const { id, value } of nativeTags) {
    (tags[id] ||= []).push(value);
  }
  return tags;
}
function toNativeTyped(native) {
  const typed = /* @__PURE__ */ Object.create(null);
  for (const [format, tags] of Object.entries(native)) {
    typed[format] = orderTags(tags);
  }
  return typed;
}
function getBit(buf, off, bit) {
  return (buf[off] & 1 << bit) !== 0;
}
function findZero(uint8Array, encoding) {
  const len = uint8Array.length;
  if (encoding === "utf-16le" || encoding === "utf-16be") {
    for (let i = 0; i + 1 < len; i += 2) {
      if (uint8Array[i] === 0 && uint8Array[i + 1] === 0) {
        return i;
      }
    }
    return len;
  }
  for (let i = 0; i < len; i++) {
    if (uint8Array[i] === 0) {
      return i;
    }
  }
  return len;
}
function trimRightNull(x) {
  const pos0 = x.indexOf("\0");
  return pos0 === -1 ? x : x.substring(0, pos0);
}
function splitText(text, separator, context, validateCount, { keepEmpty = false } = {}) {
  if (separator.length === 0) {
    throw new RangeError("Text separator must not be empty");
  }
  let count = 0;
  let start = 0;
  for (let end = text.indexOf(separator); end >= 0; end = text.indexOf(separator, start)) {
    if (keepEmpty || end > start) {
      ++count;
    }
    start = end + separator.length;
  }
  if (keepEmpty || start < text.length) {
    ++count;
  }
  validateCount(Math.max(count, 1), context);
  const values2 = [];
  start = 0;
  for (let end = text.indexOf(separator); end >= 0; end = text.indexOf(separator, start)) {
    if (keepEmpty || end > start) {
      values2.push(text.slice(start, end));
    }
    start = end + separator.length;
  }
  if (keepEmpty || start < text.length) {
    values2.push(text.slice(start));
  } else if (values2.length === 0) {
    values2.push("");
  }
  return values2;
}
function swapBytes(uint8Array) {
  const l = uint8Array.length;
  if ((l & 1) !== 0) {
    throw new FieldDecodingError("Buffer length must be even");
  }
  for (let i = 0; i < l; i += 2) {
    const a = uint8Array[i];
    uint8Array[i] = uint8Array[i + 1];
    uint8Array[i + 1] = a;
  }
  return uint8Array;
}
function decodeString(uint8Array, encoding) {
  if (uint8Array[0] === 255 && uint8Array[1] === 254) {
    return decodeString(uint8Array.subarray(2), encoding);
  }
  if (encoding === "utf-16le" && uint8Array[0] === 254 && uint8Array[1] === 255) {
    if ((uint8Array.length & 1) !== 0) {
      throw new FieldDecodingError("Expected even number of octets for 16-bit unicode string");
    }
    return decodeString(swapBytes(uint8Array), encoding);
  }
  if (encoding === "utf-16be") {
    if ((uint8Array.length & 1) !== 0) {
      throw new FieldDecodingError("Expected even number of octets for 16-bit unicode string");
    }
    return textDecode(swapBytes(Uint8Array.from(uint8Array)), "utf-16le");
  }
  return textDecode(uint8Array, encoding);
}
function decodeUtf16Strings(uint8Array, encoding, fatal = true) {
  let result = "";
  let bigEndian = encoding === "utf-16be";
  for (let start = 0, end = 0; start <= uint8Array.length; start = end + 2) {
    end = start;
    while (end + 1 < uint8Array.length && (uint8Array[end] !== 0 || uint8Array[end + 1] !== 0)) {
      end += 2;
    }
    if (end + 1 >= uint8Array.length) {
      end = uint8Array.length;
    }
    let text = uint8Array.subarray(start, end);
    while (text[0] === 255 && text[1] === 254 || text[0] === 254 && text[1] === 255) {
      bigEndian = text[0] === 254;
      text = text.subarray(2);
    }
    let incomplete = "";
    if (bigEndian && (text.length & 1) !== 0) {
      if (fatal) {
        throw new FieldDecodingError("Expected even number of octets for 16-bit unicode string");
      }
      text = text.subarray(0, -1);
      incomplete = "\uFFFD";
    }
    const decoded = textDecode(bigEndian ? swapBytes(Uint8Array.from(text)) : text, "utf-16le") + incomplete;
    result += start === 0 ? decoded : `\0${decoded}`;
  }
  return result;
}
function stripNulls(str) {
  str = str.replace(/^\x00+/g, "");
  str = str.replace(/\x00+$/g, "");
  return str;
}
function getBitAllignedNumber(source, byteOffset, bitOffset, len) {
  const byteOff = byteOffset + ~~(bitOffset / 8);
  const bitOff = bitOffset % 8;
  const value = source[byteOff] & 255 >> bitOff;
  const bitsLeft = len + bitOff - 8;
  if (bitsLeft <= 0) {
    return value >> -bitsLeft;
  }
  return value << bitsLeft | getBitAllignedNumber(source, byteOff + 1, 0, bitsLeft);
}
function isBitSet(source, byteOffset, bitOffset) {
  return getBitAllignedNumber(source, byteOffset, bitOffset, 1) === 1;
}
function a2hex(str) {
  const arr = [];
  for (let i = 0, l = str.length; i < l; i++) {
    const hex = Number(str.charCodeAt(i)).toString(16);
    arr.push(hex.length === 1 ? `0${hex}` : hex);
  }
  return arr.join(" ");
}
function ratioToDb(ratio) {
  return 10 * Math.log10(ratio);
}
function dbToRatio(dB) {
  return 10 ** (dB / 10);
}
function toRatio(value) {
  const match = value.trim().match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(dB)?$/i);
  if (!match) {
    return;
  }
  const number = Number(match[1]);
  if (!Number.isFinite(number)) {
    return;
  }
  const ratio = match[2] ? dbToRatio(number) : number;
  if (!Number.isFinite(ratio) || ratio < 0) {
    return;
  }
  return { dB: match[2] ? number : ratioToDb(ratio), ratio };
}
function decodeUintBE(uint8Array) {
  if (uint8Array.length === 0) {
    throw new FieldDecodingError("decodeUintBE: empty Uint8Array");
  }
  let value = 0;
  for (const byte of uint8Array) {
    value = value * 256 + byte;
    if (!Number.isSafeInteger(value)) {
      throw new FieldDecodingError("decodeUintBE: value exceeds Number.MAX_SAFE_INTEGER");
    }
  }
  return value;
}
function uint8ArrayToHex(uint8Array) {
  let hex = "";
  for (const byte of uint8Array) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}
var init_Util = __esm({
  "node_modules/music-metadata/lib/common/Util.js"() {
    init_lib2();
    init_ParseError();
  }
});

// node_modules/music-metadata/lib/common/FourCC.js
var validFourCC, FourCcToken;
var init_FourCC = __esm({
  "node_modules/music-metadata/lib/common/FourCC.js"() {
    init_lib2();
    init_ParseError();
    init_Util();
    validFourCC = /^[\x21-\x7e©][\x20-\x7e\x00()]{3}/;
    FourCcToken = {
      len: 4,
      get: (buf, off) => {
        const id = textDecode(buf.subarray(off, off + FourCcToken.len), "latin1");
        if (!id.match(validFourCC)) {
          throw new FieldDecodingError(`FourCC contains invalid characters: ${a2hex(id)} "${id}"`);
        }
        return id;
      },
      put: (buffer, offset, id) => {
        const str = textEncode(id, "latin1");
        if (str.length !== 4) {
          throw new InternalParserError("Invalid length");
        }
        buffer.set(str, offset);
        return offset + 4;
      }
    };
  }
});

// node_modules/music-metadata/lib/common/MediaFileType.js
function matches(data2, signature, offset = 0) {
  if (offset + signature.length > data2.length) {
    return false;
  }
  for (let index = 0; index < signature.length; ++index) {
    const byte = typeof signature === "string" ? signature.charCodeAt(index) : signature[index];
    if (data2[offset + index] !== byte) {
      return false;
    }
  }
  return true;
}
function hasFileTypeBox(data2) {
  return matches(data2, "ftyp", 4);
}
function getFileTypeBoxSize(data2) {
  return matches(data2, "ftyp", 4) ? data2[0] * 16777216 + data2[1] * 65536 + data2[2] * 256 + data2[3] : 0;
}
function detectFixedImageSignature(data2) {
  if (matches(data2, [255, 216, 255])) {
    return "image/jpeg";
  }
  if (matches(data2, [137, 80, 78, 71, 13, 10, 26, 10])) {
    return "image/png";
  }
  if (matches(data2, "GIF87a") || matches(data2, "GIF89a")) {
    return "image/gif";
  }
  if (matches(data2, "RIFF") && matches(data2, "WEBP", 8)) {
    return "image/webp";
  }
  if (matches(data2, "BM")) {
    return "image/bmp";
  }
  if (matches(data2, [73, 73, 42, 0]) || matches(data2, [77, 77, 0, 42])) {
    return "image/tiff";
  }
}
function detectImageType(data2) {
  if (matches(data2, "ftyp", 4)) {
    if (matches(data2, "avif", 8) || matches(data2, "avis", 8)) {
      return "image/avif";
    }
    const end = Math.min(getFileTypeBoxSize(data2), data2.length);
    for (let offset = 16; offset + 4 <= end; offset += 4) {
      if (matches(data2, "avif", offset) || matches(data2, "avis", offset)) {
        return "image/avif";
      }
    }
  }
  return detectFixedImageSignature(data2);
}
async function skipPostId3Zeros(tokenizer) {
  let probe = new Uint8Array(2048);
  while (true) {
    let length;
    try {
      length = await tokenizer.peekBuffer(probe, { mayBeLess: true });
    } catch (error) {
      if (!(error instanceof BufferSizeError) || error.maxBufferSize >= probe.length) {
        throw error;
      }
      probe = probe.subarray(0, error.maxBufferSize);
      continue;
    }
    if (length === 0 || probe[0] !== 0) {
      return;
    }
    const header2 = probe.subarray(0, length);
    const firstNonzero = header2.findIndex((byte) => byte !== 0);
    await tokenizer.ignore(firstNonzero < 0 ? length : firstNonzero);
    if (firstNonzero >= 0) {
      return;
    }
  }
}
async function detectMediaType(tokenizer, maxBufferSize) {
  const probe = new Uint8Array(Math.min(mediaTypeProbeLength, maxBufferSize));
  const length = await tokenizer.peekBuffer(probe, { mayBeLess: true });
  if (length === 0) {
    return null;
  }
  const header2 = probe.subarray(0, length);
  const type = detectMediaSignature(header2, 0);
  if (type) {
    return { type };
  }
  const mimeType = detectImageType(header2);
  if (mimeType) {
    throw new UnsupportedFileTypeError(`Guessed MIME-type not supported: ${mimeType}`);
  }
  return { fallbackType: detectMediaSignature(header2) };
}
function detectMediaSignature(data2, maxLeadingJunkBytes = 10) {
  if (matches(data2, "ID3")) {
    return "id3v2";
  }
  if (matches(data2, apeTagPreamble)) {
    return "ape-tag";
  }
  if (matches(data2, "fLaC")) {
    return "flac";
  }
  if (matches(data2, "OggS")) {
    return "ogg";
  }
  if (matches(data2, "RIFF") && (matches(data2, "WAVE", 8) || matches(data2, "AVI ", 8))) {
    return "riff";
  }
  if ((matches(data2, "RF64") || matches(data2, "BW64")) && matches(data2, "WAVE", 8)) {
    return "riff";
  }
  if (matches(data2, "FORM") && (matches(data2, "AIFF", 8) || matches(data2, "AIFC", 8))) {
    return "aiff";
  }
  if (matches(data2, "MAC ")) {
    return "apev2";
  }
  if (matches(data2, "wvpk")) {
    return "wavpack";
  }
  if (matches(data2, "MPCK") || matches(data2, "MP+")) {
    return "musepack";
  }
  if (matches(data2, "DSD ")) {
    return "dsf";
  }
  if (matches(data2, "FRM8") && matches(data2, "DSD ", 12)) {
    return "dsdiff";
  }
  if (matches(data2, "caff")) {
    return "caf";
  }
  if (matches(data2, "#!AMR")) {
    return "amr";
  }
  if (matches(data2, [48, 38, 178, 117, 142, 102, 207, 17, 166, 217, 0, 170, 0, 98, 206, 108])) {
    return "asf";
  }
  if (matches(data2, [26, 69, 223, 163])) {
    return "matroska";
  }
  if (matches(data2, "ftyp", 4)) {
    if (data2.length < 12) {
      return;
    }
    if (["avif", "avis", "heic", "heix", "hevc", "hevx", "mif1", "msf1"].some((brand) => matches(data2, brand, 8))) {
      return;
    }
    return "mp4";
  }
  if (data2.length >= 8 && isoBoxTypes.some((atom2) => matches(data2, atom2, 4))) {
    return "mp4";
  }
  for (let offset = 0; offset <= maxLeadingJunkBytes && offset + 4 <= data2.length; ++offset) {
    if (data2[offset] !== 255) {
      continue;
    }
    const second = data2[offset + 1];
    const third = data2[offset + 2];
    if ((second & 246) === 240 && (third & 60) < 52) {
      return "adts";
    }
    if ((second & 224) === 224 && (second & 24) !== 8 && (second & 6) !== 0 && (third & 240) !== 240 && (third & 12) !== 12) {
      return "mpeg";
    }
  }
}
var mediaTypeProbeLength, apeTagPreamble, isoBoxTypes;
var init_MediaFileType = __esm({
  "node_modules/music-metadata/lib/common/MediaFileType.js"() {
    init_lib();
    init_ParseError();
    mediaTypeProbeLength = 16;
    apeTagPreamble = "APETAGEX";
    isoBoxTypes = ["ftyp", "moov", "mdat", "wide", "free", "skip", "styp", "uuid"];
  }
});

// node_modules/music-metadata/lib/apev2/APEv2Token.js
function parseTagFlags(flags) {
  return {
    containsHeader: isBitSet2(flags, 31),
    containsFooter: isBitSet2(flags, 30),
    isHeader: isBitSet2(flags, 29),
    readOnly: isBitSet2(flags, 0),
    dataType: (flags & 6) >> 1
  };
}
function isBitSet2(num, bit) {
  return (num & 1 << bit) !== 0;
}
var DataType, DescriptorParser, Header, TagFooter, TagItemHeader;
var init_APEv2Token = __esm({
  "node_modules/music-metadata/lib/apev2/APEv2Token.js"() {
    init_lib3();
    init_FourCC();
    DataType = {
      text_utf8: 0,
      binary: 1,
      external_info: 2,
      reserved: 3
    };
    DescriptorParser = {
      len: 52,
      get: (buf, off) => {
        return {
          // should equal 'MAC '
          ID: FourCcToken.get(buf, off),
          // versionIndex number * 1000 (3.81 = 3810) (remember that 4-byte alignment causes this to take 4-bytes)
          version: UINT32_LE.get(buf, off + 4) / 1e3,
          // the number of descriptor bytes (allows later expansion of this header)
          descriptorBytes: UINT32_LE.get(buf, off + 8),
          // the number of header APE_HEADER bytes
          headerBytes: UINT32_LE.get(buf, off + 12),
          // the number of header APE_HEADER bytes
          seekTableBytes: UINT32_LE.get(buf, off + 16),
          // the number of header data bytes (from original file)
          headerDataBytes: UINT32_LE.get(buf, off + 20),
          // the number of bytes of APE frame data
          apeFrameDataBytes: UINT32_LE.get(buf, off + 24),
          // the high order number of APE frame data bytes
          apeFrameDataBytesHigh: UINT32_LE.get(buf, off + 28),
          // the terminating data of the file (not including tag data)
          terminatingDataBytes: UINT32_LE.get(buf, off + 32),
          // the MD5 hash of the file (see notes for usage... it's a little tricky)
          fileMD5: new Uint8ArrayType(16).get(buf, off + 36)
        };
      }
    };
    Header = {
      len: 24,
      get: (buf, off) => {
        return {
          // the compression level (see defines I.E. COMPRESSION_LEVEL_FAST)
          compressionLevel: UINT16_LE.get(buf, off),
          // any format flags (for future use)
          formatFlags: UINT16_LE.get(buf, off + 2),
          // the number of audio blocks in one frame
          blocksPerFrame: UINT32_LE.get(buf, off + 4),
          // the number of audio blocks in the final frame
          finalFrameBlocks: UINT32_LE.get(buf, off + 8),
          // the total number of frames
          totalFrames: UINT32_LE.get(buf, off + 12),
          // the bits per sample (typically 16)
          bitsPerSample: UINT16_LE.get(buf, off + 16),
          // the number of channels (1 or 2)
          channel: UINT16_LE.get(buf, off + 18),
          // the sample rate (typically 44100)
          sampleRate: UINT32_LE.get(buf, off + 20)
        };
      }
    };
    TagFooter = {
      len: 32,
      get: (buf, off) => {
        return {
          // should equal 'APETAGEX'
          ID: new StringType(8, "ascii").get(buf, off),
          // equals CURRENT_APE_TAG_VERSION
          version: UINT32_LE.get(buf, off + 8),
          // the complete size of the tag, including this footer (excludes header)
          size: UINT32_LE.get(buf, off + 12),
          // the number of fields in the tag
          fields: UINT32_LE.get(buf, off + 16),
          // reserved for later use (must be zero),
          flags: parseTagFlags(UINT32_LE.get(buf, off + 20))
        };
      }
    };
    TagItemHeader = {
      len: 8,
      get: (buf, off) => {
        return {
          // Length of assigned value in bytes
          size: UINT32_LE.get(buf, off),
          // reserved for later use (must be zero),
          flags: parseTagFlags(UINT32_LE.get(buf, off + 4))
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/apev2/APEv2Parser.js
var APEv2Parser_exports = {};
__export(APEv2Parser_exports, {
  APEv2Parser: () => APEv2Parser,
  APEv2TagParser: () => APEv2TagParser,
  ApeContentError: () => ApeContentError,
  tryParseApeHeader: () => tryParseApeHeader
});
function tryParseApeHeader(metadata, tokenizer, options) {
  const apeParser2 = new APEv2Parser(metadata, tokenizer, options);
  return apeParser2.tryParseApeHeader();
}
var tagFormat, ApeContentError, APEv2Parser, APEv2TagParser;
var init_APEv2Parser = __esm({
  "node_modules/music-metadata/lib/apev2/APEv2Parser.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_MediaFileType();
    init_Util();
    init_ParseError();
    init_APEv2Token();
    tagFormat = "APEv2";
    ApeContentError = class extends makeUnexpectedFileContentError("APEv2") {
    };
    APEv2Parser = class _APEv2Parser extends BasicParser {
      /**
       * Calculate the media file duration
       * @param ah ApeHeader
       * @return {number} duration in seconds
       */
      static calculateDuration(ah) {
        let duration = ah.totalFrames > 1 ? ah.blocksPerFrame * (ah.totalFrames - 1) : 0;
        duration += ah.finalFrameBlocks;
        return duration / ah.sampleRate;
      }
      static parseTagFooter(metadata, buffer, options) {
        const footer = TagFooter.get(buffer, buffer.length - TagFooter.len);
        if (footer.ID !== apeTagPreamble) {
          throw new ApeContentError("Unexpected APEv2 Footer ID preamble value");
        }
        const apeParser2 = new _APEv2Parser(metadata, fromBuffer(buffer, getTokenizerOptions(options)), options);
        return apeParser2.parseTags(footer);
      }
      ape = {};
      /**
       * Parse APEv1 / APEv2 header if header signature found
       */
      async tryParseApeHeader() {
        if (this.tokenizer.fileInfo.size && this.tokenizer.fileInfo.size - this.tokenizer.position < TagFooter.len) {
          return;
        }
        const footer = await this.tokenizer.peekToken(TagFooter);
        if (footer.ID === apeTagPreamble) {
          await this.tokenizer.ignore(TagFooter.len);
          return this.parseTags(footer);
        }
        if (this.tokenizer.fileInfo.size) {
          const remaining = this.tokenizer.fileInfo.size - this.tokenizer.position;
          const buffer = await this.readTagValue(remaining);
          return _APEv2Parser.parseTagFooter(this.metadata, buffer, this.options);
        }
      }
      async parse() {
        const descriptor = await this.tokenizer.readToken(DescriptorParser);
        if (descriptor.ID !== "MAC ") {
          throw new ApeContentError("Unexpected descriptor ID");
        }
        this.ape.descriptor = descriptor;
        const lenExp = descriptor.descriptorBytes - DescriptorParser.len;
        const header2 = await (lenExp > 0 ? this.parseDescriptorExpansion(lenExp) : this.parseHeader());
        this.metadata.setAudioOnly();
        await this.tokenizer.ignore(header2.forwardBytes);
        return this.tryParseApeHeader();
      }
      async parseTags(footer) {
        if (footer.fields > getMaxMetadataEntries(this.options)) {
          throw new ApeContentError(`Tag item count ${footer.fields} exceeds entry limit ${getMaxMetadataEntries(this.options)}`);
        }
        const keyBuffer = new Uint8Array(256);
        let bytesRemaining = footer.size - TagFooter.len;
        for (let i = 0; i < footer.fields; i++) {
          if (bytesRemaining < TagItemHeader.len) {
            this.metadata.addWarning(`APEv2 Tag-header: ${footer.fields - i} items remaining, but no more tag data to read.`);
            break;
          }
          const tagItemHeader = await this.tokenizer.readToken(TagItemHeader);
          bytesRemaining -= TagItemHeader.len;
          if (tagItemHeader.size >= bytesRemaining) {
            throw new ApeContentError(`Invalid tag item size: ${tagItemHeader.size}`);
          }
          const keyBytes = await this.tokenizer.peekBuffer(keyBuffer, {
            length: Math.min(keyBuffer.length, bytesRemaining - tagItemHeader.size),
            mayBeLess: true
          });
          let zero2 = keyBuffer.subarray(0, keyBytes).indexOf(0);
          if (zero2 === -1) {
            throw new ApeContentError("Unterminated tag item key");
          }
          const key = await this.tokenizer.readToken(new StringType(zero2, "ascii"));
          await this.tokenizer.ignore(1);
          bytesRemaining -= key.length + 1;
          if (this.tokenizer.fileInfo.size !== void 0 && tagItemHeader.size > this.tokenizer.fileInfo.size - this.tokenizer.position) {
            throw new ApeContentError(`Invalid tag item size: ${tagItemHeader.size}`);
          }
          bytesRemaining -= tagItemHeader.size;
          switch (tagItemHeader.flags.dataType) {
            case DataType.text_utf8: {
              const value = textDecode(await this.readTagValue(tagItemHeader.size), "utf-8");
              let valueCount = 1;
              for (let offset = value.indexOf("\0"); offset >= 0; offset = value.indexOf("\0", offset + 1)) {
                ++valueCount;
              }
              if (valueCount > getMaxMetadataEntries(this.options)) {
                throw new ApeContentError(`Text value count ${valueCount} exceeds entry limit ${getMaxMetadataEntries(this.options)}`);
              }
              const values2 = value.split(/\x00/g);
              await Promise.all(values2.map((val) => this.metadata.addTag(tagFormat, key, val)));
              break;
            }
            case DataType.binary:
              if (this.options.skipCovers) {
                await this.tokenizer.ignore(tagItemHeader.size);
              } else {
                const picData = await this.readTagValue(tagItemHeader.size);
                zero2 = findZero(picData);
                const description = textDecode(picData.subarray(0, zero2), "utf-8");
                const data2 = picData.subarray(zero2 + 1);
                await this.metadata.addTag(tagFormat, key, {
                  description,
                  data: data2
                });
              }
              break;
            case DataType.external_info:
              await this.tokenizer.ignore(tagItemHeader.size);
              break;
            case DataType.reserved:
              this.metadata.addWarning(`APEv2 header declares a reserved datatype for "${key}"`);
              await this.tokenizer.ignore(tagItemHeader.size);
              break;
          }
        }
      }
      async readTagValue(size) {
        return readBuffer(this.tokenizer, size, this.options, void 0, (message) => new ApeContentError(message));
      }
      async parseDescriptorExpansion(lenExp) {
        await this.tokenizer.ignore(lenExp);
        return this.parseHeader();
      }
      async parseHeader() {
        const header2 = await this.tokenizer.readToken(Header);
        this.metadata.setFormat("lossless", true);
        this.metadata.setFormat("container", "Monkey's Audio");
        this.metadata.setFormat("codec", "Monkey's Audio");
        this.metadata.setFormat("bitsPerSample", header2.bitsPerSample);
        this.metadata.setFormat("sampleRate", header2.sampleRate);
        this.metadata.setFormat("numberOfChannels", header2.channel);
        this.metadata.setFormat("duration", _APEv2Parser.calculateDuration(header2));
        if (!this.ape.descriptor) {
          throw new ApeContentError("Missing APE descriptor");
        }
        return {
          forwardBytes: this.ape.descriptor.seekTableBytes + this.ape.descriptor.headerDataBytes + this.ape.descriptor.apeFrameDataBytes + this.ape.descriptor.terminatingDataBytes
        };
      }
    };
    APEv2TagParser = class extends APEv2Parser {
      async parse() {
        const header2 = await this.tokenizer.readToken(TagFooter);
        if (header2.ID !== apeTagPreamble || header2.version !== 2e3 || !header2.flags.isHeader || header2.size < TagFooter.len) {
          throw new ApeContentError("Invalid leading APEv2 tag header");
        }
        const itemsEnd = this.tokenizer.position + header2.size - TagFooter.len;
        const fileSize = this.tokenizer.fileInfo.size;
        if (fileSize !== void 0 && itemsEnd > fileSize) {
          throw new ApeContentError("Leading APEv2 tag exceeds file size");
        }
        await this.parseTags(header2);
        const padding = itemsEnd - this.tokenizer.position;
        if (padding > 0 && await this.tokenizer.ignore(padding) !== padding) {
          throw new ApeContentError("Truncated leading APEv2 tag");
        }
        const footerBytes = new Uint8Array(TagFooter.len);
        if (await this.tokenizer.peekBuffer(footerBytes, { mayBeLess: true }) === TagFooter.len) {
          const footer = TagFooter.get(footerBytes, 0);
          if (footer.ID === header2.ID && !footer.flags.isHeader && footer.version === header2.version && footer.size === header2.size && footer.fields === header2.fields) {
            await this.tokenizer.ignore(TagFooter.len);
          }
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v1/ID3v1Header.js
async function hasID3v1Header(tokenizer) {
  if (tokenizer.fileInfo.size >= id3v1TagLength) {
    const tag = new Uint8Array(3);
    await tokenizer.peekBuffer(tag, { position: tokenizer.fileInfo.size - id3v1TagLength });
    return isID3v1Header(tag, 0);
  }
  return false;
}
function isID3v1Header(bytes, offset) {
  return bytes[offset] === 84 && bytes[offset + 1] === 65 && bytes[offset + 2] === 71;
}
var id3v1TagLength;
var init_ID3v1Header = __esm({
  "node_modules/music-metadata/lib/id3v1/ID3v1Header.js"() {
    id3v1TagLength = 128;
  }
});

// node_modules/music-metadata/lib/id3v1/ID3v1Parser.js
var Genres, Iid3v1Token, Id3v1StringType, ID3v1Parser;
var init_ID3v1Parser = __esm({
  "node_modules/music-metadata/lib/id3v1/ID3v1Parser.js"() {
    init_lib();
    init_lib3();
    init_APEv2Parser();
    init_BasicParser();
    init_Util();
    init_ID3v1Header();
    Genres = [
      "Blues",
      "Classic Rock",
      "Country",
      "Dance",
      "Disco",
      "Funk",
      "Grunge",
      "Hip-Hop",
      "Jazz",
      "Metal",
      "New Age",
      "Oldies",
      "Other",
      "Pop",
      "R&B",
      "Rap",
      "Reggae",
      "Rock",
      "Techno",
      "Industrial",
      "Alternative",
      "Ska",
      "Death Metal",
      "Pranks",
      "Soundtrack",
      "Euro-Techno",
      "Ambient",
      "Trip-Hop",
      "Vocal",
      "Jazz+Funk",
      "Fusion",
      "Trance",
      "Classical",
      "Instrumental",
      "Acid",
      "House",
      "Game",
      "Sound Clip",
      "Gospel",
      "Noise",
      "Alt. Rock",
      "Bass",
      "Soul",
      "Punk",
      "Space",
      "Meditative",
      "Instrumental Pop",
      "Instrumental Rock",
      "Ethnic",
      "Gothic",
      "Darkwave",
      "Techno-Industrial",
      "Electronic",
      "Pop-Folk",
      "Eurodance",
      "Dream",
      "Southern Rock",
      "Comedy",
      "Cult",
      "Gangsta Rap",
      "Top 40",
      "Christian Rap",
      "Pop/Funk",
      "Jungle",
      "Native American",
      "Cabaret",
      "New Wave",
      "Psychedelic",
      "Rave",
      "Showtunes",
      "Trailer",
      "Lo-Fi",
      "Tribal",
      "Acid Punk",
      "Acid Jazz",
      "Polka",
      "Retro",
      "Musical",
      "Rock & Roll",
      "Hard Rock",
      "Folk",
      "Folk/Rock",
      "National Folk",
      "Swing",
      "Fast-Fusion",
      "Bebob",
      "Latin",
      "Revival",
      "Celtic",
      "Bluegrass",
      "Avantgarde",
      "Gothic Rock",
      "Progressive Rock",
      "Psychedelic Rock",
      "Symphonic Rock",
      "Slow Rock",
      "Big Band",
      "Chorus",
      "Easy Listening",
      "Acoustic",
      "Humour",
      "Speech",
      "Chanson",
      "Opera",
      "Chamber Music",
      "Sonata",
      "Symphony",
      "Booty Bass",
      "Primus",
      "Porn Groove",
      "Satire",
      "Slow Jam",
      "Club",
      "Tango",
      "Samba",
      "Folklore",
      "Ballad",
      "Power Ballad",
      "Rhythmic Soul",
      "Freestyle",
      "Duet",
      "Punk Rock",
      "Drum Solo",
      "A Cappella",
      "Euro-House",
      "Dance Hall",
      "Goa",
      "Drum & Bass",
      "Club-House",
      "Hardcore",
      "Terror",
      "Indie",
      "BritPop",
      "Negerpunk",
      "Polsk Punk",
      "Beat",
      "Christian Gangsta Rap",
      "Heavy Metal",
      "Black Metal",
      "Crossover",
      "Contemporary Christian",
      "Christian Rock",
      "Merengue",
      "Salsa",
      "Thrash Metal",
      "Anime",
      "JPop",
      "Synthpop",
      "Abstract",
      "Art Rock",
      "Baroque",
      "Bhangra",
      "Big Beat",
      "Breakbeat",
      "Chillout",
      "Downtempo",
      "Dub",
      "EBM",
      "Eclectic",
      "Electro",
      "Electroclash",
      "Emo",
      "Experimental",
      "Garage",
      "Global",
      "IDM",
      "Illbient",
      "Industro-Goth",
      "Jam Band",
      "Krautrock",
      "Leftfield",
      "Lounge",
      "Math Rock",
      "New Romantic",
      "Nu-Breakz",
      "Post-Punk",
      "Post-Rock",
      "Psytrance",
      "Shoegaze",
      "Space Rock",
      "Trop Rock",
      "World Music",
      "Neoclassical",
      "Audiobook",
      "Audio Theatre",
      "Neue Deutsche Welle",
      "Podcast",
      "Indie Rock",
      "G-Funk",
      "Dubstep",
      "Garage Rock",
      "Psybient"
    ];
    Iid3v1Token = {
      len: id3v1TagLength,
      /**
       * @param buf Buffer possibly holding the 128-byte ID3v1/1.1 metadata header
       * @param off Offset in buffer in bytes
       * @returns ID3v1/1.1 header if the first 3 bytes equal 'TAG', otherwise null is returned
       */
      get: (buf, off) => {
        if (!isID3v1Header(buf, off)) {
          return null;
        }
        const zeroByte = UINT8.get(buf, off + 125);
        const track = UINT8.get(buf, off + 126);
        const hasTrack = zeroByte === 0 && track !== 0;
        return {
          title: new Id3v1StringType(30).get(buf, off + 3),
          artist: new Id3v1StringType(30).get(buf, off + 33),
          album: new Id3v1StringType(30).get(buf, off + 63),
          year: new Id3v1StringType(4).get(buf, off + 93),
          comment: new Id3v1StringType(hasTrack ? 28 : 30).get(buf, off + 97),
          track: hasTrack ? track : void 0,
          genre: UINT8.get(buf, off + 127)
        };
      }
    };
    Id3v1StringType = class {
      len;
      stringType;
      constructor(len) {
        this.len = len;
        this.stringType = new StringType(len, "latin1");
      }
      get(buf, off) {
        let value = this.stringType.get(buf, off);
        value = trimRightNull(value);
        value = value.trim();
        return value.length > 0 ? value : void 0;
      }
    };
    ID3v1Parser = class _ID3v1Parser extends BasicParser {
      apeHeader;
      constructor(metadata, tokenizer, options) {
        super(metadata, tokenizer, options);
        this.apeHeader = options.apeHeader;
      }
      static getGenre(genreIndex) {
        if (genreIndex < Genres.length) {
          return Genres[genreIndex];
        }
        return void 0;
      }
      async parse() {
        if (!this.tokenizer.fileInfo.size) {
          return;
        }
        if (this.apeHeader && isRandomAccessTokenizer(this.tokenizer) && (this.tokenizer.position <= this.apeHeader.offset || !this.metadata.native.APEv2)) {
          this.tokenizer.setPosition(this.apeHeader.offset);
          const apeParser2 = new APEv2Parser(this.metadata, this.tokenizer, this.options);
          await apeParser2.parseTags(this.apeHeader.footer);
        }
        const offset = this.tokenizer.fileInfo.size - Iid3v1Token.len;
        if (this.tokenizer.position > offset) {
          return;
        }
        if (this.options.hasID3v1 === false && isRandomAccessTokenizer(this.tokenizer)) {
          this.tokenizer.setPosition(this.tokenizer.fileInfo.size);
          return;
        }
        const header2 = await this.tokenizer.readToken(Iid3v1Token, offset);
        if (header2) {
          const props = ["title", "artist", "album", "comment", "track", "year"];
          for (const id of props) {
            if (header2[id] && header2[id] !== "") {
              await this.addTag(id, header2[id]);
            }
          }
          const genre = _ID3v1Parser.getGenre(header2.genre ?? 255);
          if (genre) {
            await this.addTag("genre", genre);
          }
        }
      }
      async addTag(id, value) {
        await this.metadata.addTag("ID3v1", id, value);
      }
    };
  }
});

// node_modules/music-metadata/lib/tokens/id3v2.js
function attachedPictureType(typeId) {
  return attachedPictureTypes[typeId];
}
function ensureAvailable(buffer, offset, length) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > buffer.length) {
    throw new RangeError(`Cannot read ${length} byte(s) at offset ${offset} from a ${buffer.length}-byte buffer`);
  }
}
var AttachedPictureType, attachedPictureTypes, UINT32SYNCSAFE;
var init_id3v2 = __esm({
  "node_modules/music-metadata/lib/tokens/id3v2.js"() {
    AttachedPictureType = {
      0: "Other",
      1: "32x32 pixels 'file icon' (PNG only)",
      2: "Other file icon",
      3: "Cover (front)",
      4: "Cover (back)",
      5: "Leaflet page",
      6: "Media (e.g. label side of CD)",
      7: "Lead artist/lead performer/soloist",
      8: "Artist/performer",
      9: "Conductor",
      10: "Band/Orchestra",
      11: "Composer",
      12: "Lyricist/text writer",
      13: "Recording Location",
      14: "During recording",
      15: "During performance",
      16: "Movie/video screen capture",
      17: "A bright coloured fish",
      18: "Illustration",
      19: "Band/artist logotype",
      20: "Publisher/Studio logotype"
    };
    attachedPictureTypes = AttachedPictureType;
    UINT32SYNCSAFE = {
      len: 4,
      get(buffer, offset) {
        ensureAvailable(buffer, offset, UINT32SYNCSAFE.len);
        return buffer[offset + 3] & 127 | buffer[offset + 2] << 7 | buffer[offset + 1] << 14 | buffer[offset] << 21;
      },
      put(buffer, offset, value) {
        ensureAvailable(buffer, offset, UINT32SYNCSAFE.len);
        if (!Number.isSafeInteger(value) || value < 0 || value > 268435455) {
          throw new RangeError(`Sync-safe integer must be between 0 and ${268435455}, got ${value}`);
        }
        buffer[offset] = value >>> 21 & 127;
        buffer[offset + 1] = value >>> 14 & 127;
        buffer[offset + 2] = value >>> 7 & 127;
        buffer[offset + 3] = value & 127;
        return offset + UINT32SYNCSAFE.len;
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v2Token.js
var LyricsContentType, TimestampFormat, ID3v2Header, TextEncodingToken, TextHeader, SyncTextHeader;
var init_ID3v2Token = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v2Token.js"() {
    init_lib3();
    init_Util();
    init_id3v2();
    LyricsContentType = {
      other: 0,
      lyrics: 1,
      text: 2,
      movement_part: 3,
      events: 4,
      chord: 5,
      trivia_pop: 6
    };
    TimestampFormat = {
      notSynchronized: 0,
      mpegFrameNumber: 1,
      milliseconds: 2
    };
    ID3v2Header = {
      len: 10,
      get: (buf, off) => {
        return {
          // ID3v2/file identifier   "ID3"
          fileIdentifier: new StringType(3, "ascii").get(buf, off),
          // ID3v2 versionIndex
          version: {
            major: INT8.get(buf, off + 3),
            revision: INT8.get(buf, off + 4)
          },
          // ID3v2 flags
          flags: {
            // Unsynchronisation
            unsynchronisation: getBit(buf, off + 5, 7),
            // Extended header
            isExtendedHeader: getBit(buf, off + 5, 6),
            // Experimental indicator
            expIndicator: getBit(buf, off + 5, 5),
            footer: getBit(buf, off + 5, 4)
          },
          size: UINT32SYNCSAFE.get(buf, off + 6)
        };
      }
    };
    TextEncodingToken = {
      len: 1,
      get: (uint8Array, off) => {
        switch (uint8Array[off]) {
          case 0:
            return { encoding: "latin1" };
          // binary
          case 1:
            return { encoding: "utf-16le", bom: true };
          case 2:
            return { encoding: "utf-16be", bom: false };
          case 3:
            return { encoding: "utf8", bom: false };
          default:
            return { encoding: "utf8", bom: false };
        }
      }
    };
    TextHeader = {
      len: 4,
      get: (uint8Array, off) => {
        const language = new StringType(3, "latin1").get(uint8Array, off + 1);
        return {
          encoding: TextEncodingToken.get(uint8Array, off),
          .../^[a-zA-Z]{3}$/.test(language) && language.toUpperCase() !== "XXX" ? { language } : {}
        };
      }
    };
    SyncTextHeader = {
      len: 6,
      get: (uint8Array, off) => {
        const text = TextHeader.get(uint8Array, off);
        return {
          ...text,
          timeStampFormat: UINT8.get(uint8Array, off + 4),
          contentType: UINT8.get(uint8Array, off + 5)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/FrameHeader.js
function getFrameHeaderLength(majorVer) {
  switch (majorVer) {
    case 2:
      return 6;
    case 3:
    case 4:
      return 10;
    default:
      throw makeUnexpectedMajorVersionError(majorVer);
  }
}
function readFrameFlags(b, majorVer) {
  if (majorVer === 3) {
    return {
      status: {
        tag_alter_preservation: getBit(b, 0, 7),
        file_alter_preservation: getBit(b, 0, 6),
        read_only: getBit(b, 0, 5)
      },
      format: {
        compression: getBit(b, 1, 7),
        encryption: getBit(b, 1, 6),
        grouping_identity: getBit(b, 1, 5),
        // Unsynchronisation and data-length-indicator do not exist as per-frame flags in ID3v2.3.
        unsynchronisation: false,
        data_length_indicator: false
      }
    };
  }
  return {
    status: {
      tag_alter_preservation: getBit(b, 0, 6),
      file_alter_preservation: getBit(b, 0, 5),
      read_only: getBit(b, 0, 4)
    },
    format: {
      grouping_identity: getBit(b, 1, 6),
      compression: getBit(b, 1, 3),
      encryption: getBit(b, 1, 2),
      unsynchronisation: getBit(b, 1, 1),
      data_length_indicator: getBit(b, 1, 0)
    }
  };
}
function removeUnsyncBytes(buffer) {
  let readI = 0;
  let writeI = 0;
  while (readI < buffer.length - 1) {
    if (readI !== writeI) {
      buffer[writeI] = buffer[readI];
    }
    readI += buffer[readI] === 255 && buffer[readI + 1] === 0 ? 2 : 1;
    writeI++;
  }
  if (readI < buffer.length) {
    buffer[writeI++] = buffer[readI];
  }
  return buffer.subarray(0, writeI);
}
function stripFrameInfo(data2, flags, majorVer) {
  if (!flags) {
    return data2;
  }
  const { format } = flags;
  if (format.unsynchronisation) {
    data2 = removeUnsyncBytes(data2);
  }
  const hasLength = majorVer === 3 ? format.compression : format.data_length_indicator;
  return data2.subarray((format.grouping_identity ? 1 : 0) + (format.encryption ? 1 : 0) + (hasLength ? 4 : 0));
}
function readFrameHeader(uint8Array, majorVer, warningCollector) {
  switch (majorVer) {
    case 2:
      return parseFrameHeaderV22(uint8Array, majorVer, warningCollector);
    case 3:
    case 4:
      return parseFrameHeaderV23V24(uint8Array, majorVer, warningCollector);
    default:
      throw makeUnexpectedMajorVersionError(majorVer);
  }
}
function asciiCode(uint8Array, offset) {
  return uint8Array[offset] & 127;
}
function parseFrameHeaderV22(uint8Array, majorVer, warningCollector) {
  const header2 = {
    id: String.fromCharCode(asciiCode(uint8Array, 0), asciiCode(uint8Array, 1), asciiCode(uint8Array, 2)),
    length: uint8Array[3] << 16 | uint8Array[4] << 8 | uint8Array[5]
  };
  if (!frameIdV22.test(header2.id)) {
    warningCollector.addWarning(`Invalid ID3v2.${majorVer} frame-header-ID: ${header2.id}`);
  }
  return header2;
}
function parseFrameHeaderV23V24(uint8Array, majorVer, warningCollector) {
  const header2 = {
    id: String.fromCharCode(asciiCode(uint8Array, 0), asciiCode(uint8Array, 1), asciiCode(uint8Array, 2), asciiCode(uint8Array, 3)),
    length: majorVer === 4 ? UINT32SYNCSAFE.get(uint8Array, 4) : uint8Array[4] * 16777216 + (uint8Array[5] << 16 | uint8Array[6] << 8 | uint8Array[7]),
    flags: readFrameFlags(uint8Array.subarray(8, 10), majorVer)
  };
  if (!frameIdV23V24.test(header2.id)) {
    warningCollector.addWarning(`Invalid ID3v2.${majorVer} frame-header-ID: ${header2.id}`);
  }
  return header2;
}
function makeUnexpectedMajorVersionError(majorVer) {
  throw new Id3v2ContentError(`Unexpected majorVer: ${majorVer}`);
}
var Id3v24FrameLengthResolver, frameIdV22, frameIdV23V24;
var init_FrameHeader = __esm({
  "node_modules/music-metadata/lib/id3v2/FrameHeader.js"() {
    init_lib2();
    init_lib3();
    init_Util();
    init_FrameParser();
    init_ID3v2Token();
    Id3v24FrameLengthResolver = class {
      data;
      paddingStart;
      /** Offsets in the frame data, and whether a frame sequence up to the end of the tag starts there */
      frameSequences = /* @__PURE__ */ new Map();
      /** Number of offsets left to examine in this tag while following frame sequences */
      examinationsLeft;
      /**
       * @param data - Frame data of the tag
       * @param maxFrames - Maximum number of frames the tag may hold
       */
      constructor(data2, maxFrames) {
        this.data = data2;
        this.examinationsLeft = 4 * maxFrames;
      }
      /**
       * Get the payload length of an ID3v2.4 frame.
       *
       * @param offset - Offset of the frame payload in the frame data, directly after the frame header
       * @param header - The 10 frame header bytes
       * @param syncSafeLength - Frame size decoded as a synchsafe integer
       */
      getFrameLength(offset, header2, syncSafeLength) {
        const plainLength = UINT32_BE.get(header2, 4);
        if (plainLength === syncSafeLength) {
          return syncSafeLength;
        }
        if (header2.subarray(4, 8).some((byte) => byte & 128)) {
          return plainLength;
        }
        const syncSafeEnd = offset + syncSafeLength;
        const plainEnd = offset + plainLength;
        const syncSafeSequence = this.isFrameSequence(syncSafeEnd);
        const plainSequence = this.isFrameSequence(plainEnd);
        if (syncSafeSequence) {
          return syncSafeLength;
        }
        if (plainSequence && syncSafeSequence === false) {
          return plainLength;
        }
        return this.frameLengthsAt(syncSafeEnd) === void 0 && this.frameLengthsAt(plainEnd) ? plainLength : syncSafeLength;
      }
      /**
       * Check whether the padding, the end of the tag, or frames leading to one of those start at the given offset.
       * The frames following may themselves have an ambiguous size: both readings are followed.
       * Each offset is resolved once per tag.
       *
       * @returns `undefined` if the number of offsets to examine in this tag is exhausted
       */
      isFrameSequence(start) {
        const known = this.frameSequences;
        const pending = [start];
        while (pending.length > 0) {
          const offset = pending[pending.length - 1];
          if (!known.has(offset)) {
            if (this.examinationsLeft <= 0) {
              return void 0;
            }
            this.examinationsLeft--;
            const frameLengths = this.frameLengthsAt(offset);
            if (typeof frameLengths === "object") {
              const ends = frameLengths.map((frameLength) => offset + 10 + frameLength);
              const unknown = ends.find((end) => !known.has(end));
              if (unknown !== void 0 && !ends.some((end) => known.get(end))) {
                pending.push(unknown);
                continue;
              }
              known.set(offset, ends.some((end) => known.get(end)));
            } else {
              known.set(offset, frameLengths === true);
            }
          }
          pending.pop();
        }
        return known.get(start);
      }
      /**
       * Get what starts at the given offset.
       *
       * @returns `true` for the padding or the end of the tag, the possible payload lengths for a frame,
       *   or `undefined` if neither starts here
       */
      frameLengthsAt(offset) {
        const data2 = this.data;
        if (offset >= data2.length) {
          return offset === data2.length ? true : void 0;
        }
        if (data2[offset] === 0) {
          return offset >= this.getPaddingStart() ? true : void 0;
        }
        if (offset + 10 > data2.length || !/^[A-Z0-9]{4}$/.test(textDecode(data2.subarray(offset, offset + 4), "ascii"))) {
          return void 0;
        }
        const remaining = data2.length - offset - 10;
        const lengths = [UINT32_BE.get(data2, offset + 4)];
        if (!data2.subarray(offset + 4, offset + 8).some((byte) => byte & 128)) {
          const syncSafeLength = UINT32SYNCSAFE.get(data2, offset + 4);
          if (syncSafeLength !== lengths[0]) {
            lengths.push(syncSafeLength);
          }
        }
        const fitting = lengths.filter((length) => length <= remaining);
        return fitting.length > 0 ? fitting : void 0;
      }
      /**
       * Offset directly after the last non-zero byte of the tag
       */
      getPaddingStart() {
        if (this.paddingStart === void 0) {
          let paddingStart = this.data.length;
          while (paddingStart > 0 && this.data[paddingStart - 1] === 0) {
            paddingStart--;
          }
          this.paddingStart = paddingStart;
        }
        return this.paddingStart;
      }
    };
    frameIdV22 = /^[A-Z0-9]{3}$/;
    frameIdV23V24 = /^[A-Z0-9]{4}$/;
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v2ChapterToken.js
var ChapterInfo;
var init_ID3v2ChapterToken = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v2ChapterToken.js"() {
    init_lib3();
    ChapterInfo = {
      len: 16,
      get: (buf, off) => {
        const startOffset = UINT32_BE.get(buf, off + 8);
        const endOffset = UINT32_BE.get(buf, off + 12);
        return {
          startTime: UINT32_BE.get(buf, off),
          endTime: UINT32_BE.get(buf, off + 4),
          startOffset: startOffset === 4294967295 ? void 0 : startOffset,
          endOffset: endOffset === 4294967295 ? void 0 : endOffset
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/FrameParser.js
function elementId(bytes) {
  return new StringType(bytes.length, defaultEnc).get(bytes, 0);
}
function parseGenre(origVal, maxEntries = defaultMaxMetadataEntries) {
  const genres = [];
  const addGenre = (value) => {
    if (genres.length >= maxEntries) {
      throw new Id3v2LimitError(`TCON value count ${genres.length + 1} exceeds entry limit ${maxEntries}`);
    }
    genres.push(value);
  };
  let word = "";
  for (let offset = 0; offset < origVal.length; ) {
    const open = origVal.indexOf("(", offset);
    if (open < 0) {
      word += origVal.slice(offset);
      break;
    }
    word += origVal.slice(offset, open);
    if (origVal[open + 1] === "(") {
      word += "(";
      offset = open + 2;
      continue;
    }
    const close = origVal.indexOf(")", open + 1);
    if (close < 0) {
      break;
    }
    if (word !== "") {
      addGenre(word);
      word = "";
    }
    const genre = parseGenreCode(origVal.slice(open + 1, close));
    if (genre) {
      addGenre(genre);
    }
    offset = close + 1;
  }
  if (word) {
    if (genres.length === 0 && word.match(/^\d*$/)) {
      word = parseGenreCode(word);
    }
    if (word) {
      addGenre(word);
    }
  }
  return genres;
}
function parseGenreCode(code) {
  if (code === "RX") {
    return "Remix";
  }
  if (code === "CR") {
    return "Cover";
  }
  if (code.match(/^\d*$/)) {
    return Genres[Number.parseInt(code, 10)];
  }
}
function getListSeparator(id, description, separator) {
  if (!isSeparatedList(id, description)) {
    return "";
  }
  return separator ?? (explicitlySeparated.has(id) || id.startsWith("TX") && description.toUpperCase() === "ALBUMARTISTS" ? "" : "/");
}
function isSeparatedList(id, description = "") {
  return separatedFrames.has(id) || (id === "TXXX" || id === "TXX") && separatedUserFrames.has(description.toUpperCase());
}
function makeUnexpectedMajorVersionError2(majorVer) {
  throw new Id3v2ContentError(`Unexpected majorVer: ${majorVer}`);
}
var defaultEnc, urlEnc, separatedFrames, separatedUserFrames, explicitlySeparated, FrameParser, Id3v2ContentError, Id3v2LimitError;
var init_FrameParser = __esm({
  "node_modules/music-metadata/lib/id3v2/FrameParser.js"() {
    init_lib3();
    init_Allocation();
    init_Util();
    init_Util();
    init_ID3v1Parser();
    init_ParseError();
    init_FrameHeader();
    init_ID3v2ChapterToken();
    init_ID3v2Token();
    defaultEnc = "latin1";
    urlEnc = { encoding: defaultEnc, bom: false };
    separatedFrames = /* @__PURE__ */ new Set([
      /* v2.3: */
      "TPE1",
      "TPE2",
      "TPE3",
      "TPE4",
      "TCOM",
      "TEXT",
      "TOLY",
      "TOPE",
      /* v2.2: */
      "TP1",
      "TCM",
      "TXT",
      "TOA",
      "TOL",
      "TSRC",
      // Retain legacy support for nonstandard slash-separated credits.
      "IPL",
      "IPLS"
    ]);
    separatedUserFrames = /* @__PURE__ */ new Set([
      "ARTISTS",
      "ALBUMARTISTS",
      "MUSICBRAINZ ARTIST ID",
      "MUSICBRAINZ COMPOSER ID",
      "MUSICBRAINZ ORIGINAL ARTIST ID",
      "MUSICBRAINZ ALBUM ARTIST ID",
      "MUSICBRAINZ ALBUM TYPE",
      "ISRC"
    ]);
    explicitlySeparated = /* @__PURE__ */ new Set(["TPE2", "TPE3", "TPE4", "TP1", "TCM", "TXT", "TOA", "TOL"]);
    FrameParser = class _FrameParser {
      maxEntries;
      id3v23Separator;
      embeddedFrameDepth = 0;
      /** Entries of the frames which are embedded in this frame */
      embeddedEntries = 0;
      major;
      warningCollector;
      /**
       * Create id3v2 frame parser
       * @param major - Major version, e.g. (4) for  id3v2.4
       * @param warningCollector - Used to collect decode issue
       */
      constructor(major, warningCollector, maxEntries = defaultMaxMetadataEntries, id3v23Separator) {
        this.maxEntries = maxEntries;
        this.id3v23Separator = id3v23Separator;
        this.major = major;
        this.warningCollector = warningCollector;
      }
      validateTextValues = (count, context) => {
        if (count > this.maxEntries) {
          throw new Id3v2LimitError(`${context} value count ${count} exceeds entry limit ${this.maxEntries}`);
        }
      };
      readData(uint8Array, type, includeCovers) {
        if (this.embeddedFrameDepth === 0) {
          this.embeddedEntries = 0;
        }
        if (uint8Array.length === 0) {
          if (type === "CHAP" || type === "CTOC") {
            throw new Id3v2ContentError(`Truncated ${type} header`);
          }
          this.warningCollector.addWarning(`id3v2.${this.major} header has empty tag type=${type}`);
          return;
        }
        const { encoding, bom } = TextEncodingToken.get(uint8Array, 0);
        const length = uint8Array.length;
        let offset = 0;
        let output = [];
        const nullTerminatorLength = _FrameParser.getNullTerminatorLength(encoding);
        let fzero;
        switch (type !== "TXXX" && type !== "TXX" && type[0] === "T" ? "T*" : type) {
          case "T*":
          // 4.2.1. Text information frames - details
          case "GRP1":
          // iTunes-specific ID3v2 grouping field
          case "GP1":
          // iTunes-specific ID3v2.2 grouping field
          case "IPL":
          // v2.2: Involved people list
          case "IPLS":
          // v2.3: Involved people list
          case "MVIN":
          case "MVNM":
          case "PCS":
          case "PCST": {
            let text;
            try {
              text = _FrameParser.trimNullPadding(_FrameParser.decodeText(uint8Array.subarray(1), encoding));
            } catch (error) {
              if (error instanceof Error) {
                this.warningCollector.addWarning(`id3v2.${this.major} type=${type} header has invalid string value: ${error.message}`);
                break;
              }
              throw error;
            }
            switch (type) {
              case "TMCL":
              // Musician credits list
              case "TIPL":
              // Involved people list
              case "IPL":
              // v2.2: Involved people list
              case "IPLS":
                output = this.functionList(this.splitValue(type, text));
                break;
              case "TRK":
              case "TRCK":
              case "TPOS":
              case "TIT1":
              case "TIT2":
              case "TIT3":
                output = text;
                break;
              case "TCOM":
              case "TEXT":
              case "TOLY":
              case "TOPE":
              case "TPE1":
              case "TPE2":
              case "TPE3":
              case "TPE4":
              case "TSRC":
                output = this.splitValue(type, text);
                break;
              case "TCO":
              case "TCON": {
                const genres = [];
                for (const value of this.splitValue(type, text)) {
                  for (const genre of parseGenre(value, this.maxEntries)) {
                    this.validateTextValues(genres.length + 1, "TCON");
                    genres.push(genre);
                  }
                }
                output = genres;
                break;
              }
              case "PCS":
              case "PCST":
                output = this.major >= 4 ? this.splitValue(type, text) : [text];
                output = Array.isArray(output) && output[0] === "" ? 1 : 0;
                break;
              default:
                output = this.splitValue(type, text);
            }
            break;
          }
          case "TXX":
          // v2.2: User defined text information frame
          case "TXXX": {
            let description;
            let text;
            try {
              const idAndData = _FrameParser.readIdentifierAndData(uint8Array.subarray(1), encoding);
              description = idAndData.id;
              text = _FrameParser.trimNullPadding(_FrameParser.decodeText(idAndData.data, encoding));
            } catch (error) {
              this.warningCollector.addWarning(`id3v2.${this.major} type=${type} header has invalid string value: ${error.message}`);
              output = null;
              break;
            }
            output = { description, text: this.splitValue(type, text, description) };
            break;
          }
          case "PIC":
          case "APIC":
            if (includeCovers) {
              const pic = {};
              uint8Array = uint8Array.subarray(1);
              switch (this.major) {
                case 2:
                  pic.format = decodeString(uint8Array.subarray(0, 3), "latin1");
                  uint8Array = uint8Array.subarray(3);
                  break;
                case 3:
                case 4:
                  fzero = findZero(uint8Array, defaultEnc);
                  pic.format = decodeString(uint8Array.subarray(0, fzero), defaultEnc);
                  uint8Array = uint8Array.subarray(fzero + 1);
                  break;
                default:
                  throw makeUnexpectedMajorVersionError2(this.major);
              }
              pic.format = _FrameParser.fixPictureMimeType(pic.format);
              pic.type = AttachedPictureType[uint8Array[0]];
              uint8Array = uint8Array.subarray(1);
              fzero = findZero(uint8Array, encoding);
              pic.description = decodeString(uint8Array.subarray(0, fzero), encoding);
              uint8Array = uint8Array.subarray(fzero + nullTerminatorLength);
              pic.data = uint8Array;
              output = pic;
            }
            break;
          case "CNT":
          case "PCNT":
            output = decodeUintBE(uint8Array);
            break;
          case "SYLT": {
            if (uint8Array.length < SyncTextHeader.len) {
              this.warningCollector.addWarning(`id3v2.${this.major} type=${type} frame has a truncated header`);
              break;
            }
            const syltHeader = SyncTextHeader.get(uint8Array, 0);
            uint8Array = uint8Array.subarray(SyncTextHeader.len);
            const result = {
              descriptor: "",
              ...syltHeader.language === void 0 ? {} : { language: syltHeader.language },
              contentType: syltHeader.contentType,
              timeStampFormat: syltHeader.timeStampFormat,
              syncText: []
            };
            let readSyllables = false;
            while (uint8Array.length > 0) {
              const nullStr = _FrameParser.readNullTerminatedString(uint8Array, syltHeader.encoding);
              uint8Array = uint8Array.subarray(nullStr.len);
              if (readSyllables) {
                if (uint8Array.length < UINT32_BE.len) {
                  this.warningCollector.addWarning(`id3v2.${this.major} type=${type} frame has a truncated timestamp`);
                  break;
                }
                this.validateTextValues(result.syncText.length + 1, "SYLT");
                const timestamp = UINT32_BE.get(uint8Array, 0);
                uint8Array = uint8Array.subarray(UINT32_BE.len);
                result.syncText.push({
                  text: nullStr.text,
                  timestamp
                });
              } else {
                result.descriptor = nullStr.text;
                readSyllables = true;
              }
            }
            output = result;
            break;
          }
          case "ULT":
          case "USLT":
          case "COM":
          case "COMM": {
            const textHeader = TextHeader.get(uint8Array, offset);
            offset += TextHeader.len;
            const descriptorStr = _FrameParser.readNullTerminatedString(uint8Array.subarray(offset), textHeader.encoding);
            offset += descriptorStr.len;
            const textStr = _FrameParser.readNullTerminatedString(uint8Array.subarray(offset), textHeader.encoding);
            const comments = {
              ...textHeader.language === void 0 ? {} : { language: textHeader.language },
              descriptor: descriptorStr.text,
              text: textStr.text
            };
            output = comments;
            break;
          }
          case "UFID": {
            const ufid = _FrameParser.readIdentifierAndData(uint8Array, defaultEnc);
            output = { owner_identifier: ufid.id, identifier: ufid.data };
            break;
          }
          case "PRIV": {
            const priv = _FrameParser.readIdentifierAndData(uint8Array, defaultEnc);
            output = { owner_identifier: priv.id, data: priv.data };
            break;
          }
          case "POPM": {
            uint8Array = uint8Array.subarray(offset);
            const emailStr = _FrameParser.readNullTerminatedString(uint8Array, urlEnc);
            const email = emailStr.text;
            uint8Array = uint8Array.subarray(emailStr.len);
            if (uint8Array.length === 0) {
              this.warningCollector.addWarning(`id3v2.${this.major} type=${type} POPM frame missing rating byte`);
              output = { email, rating: 0, counter: void 0 };
              break;
            }
            const rating = UINT8.get(uint8Array, 0);
            const counterBytes = uint8Array.subarray(UINT8.len);
            output = {
              email,
              rating,
              counter: counterBytes.length > 0 ? decodeUintBE(counterBytes) : void 0
            };
            break;
          }
          case "GEOB": {
            const encoding2 = TextEncodingToken.get(uint8Array, 0);
            uint8Array = uint8Array.subarray(1);
            const mimeTypeStr = _FrameParser.readNullTerminatedString(uint8Array, urlEnc);
            const mimeType = mimeTypeStr.text;
            uint8Array = uint8Array.subarray(mimeTypeStr.len);
            const filenameStr = _FrameParser.readNullTerminatedString(uint8Array, encoding2);
            const filename = filenameStr.text;
            uint8Array = uint8Array.subarray(filenameStr.len);
            const descriptionStr = _FrameParser.readNullTerminatedString(uint8Array, encoding2);
            const description = descriptionStr.text;
            uint8Array = uint8Array.subarray(descriptionStr.len);
            const geob = {
              type: mimeType,
              filename,
              description,
              data: uint8Array
            };
            output = geob;
            break;
          }
          // W-Frames, with the ID3v2.2 identifiers:
          case "WAF":
          case "WAR":
          case "WAS":
          case "WCM":
          case "WCP":
          case "WPB":
          case "WCOM":
          case "WCOP":
          case "WOAF":
          case "WOAR":
          case "WOAS":
          case "WORS":
          case "WPAY":
          case "WPUB":
            output = _FrameParser.readNullTerminatedString(uint8Array, urlEnc).text;
            break;
          case "WXX":
          case "WXXX": {
            const encoding2 = TextEncodingToken.get(uint8Array, 0);
            uint8Array = uint8Array.subarray(1);
            const descriptionStr = _FrameParser.readNullTerminatedString(uint8Array, encoding2);
            const description = descriptionStr.text;
            uint8Array = uint8Array.subarray(descriptionStr.len);
            output = { description, url: _FrameParser.trimNullPadding(decodeString(uint8Array, defaultEnc)) };
            break;
          }
          case "WFD":
          case "WFED": {
            const prefixed = uint8Array[0] <= 3;
            output = prefixed ? _FrameParser.readNullTerminatedString(uint8Array.subarray(1), { encoding, bom }).text : _FrameParser.readNullTerminatedString(uint8Array, urlEnc).text;
            break;
          }
          case "MCDI": {
            output = uint8Array.subarray(0, length);
            break;
          }
          // ID3v2 Chapters 1.0
          // https://mutagen-specs.readthedocs.io/en/latest/id3/id3v2-chapters-1.0.html#chapter-frame
          case "CHAP": {
            fzero = uint8Array.indexOf(0);
            if (fzero < 0) {
              throw new Id3v2ContentError("Missing CHAP element ID terminator");
            }
            if (length - fzero - 1 < ChapterInfo.len) {
              throw new Id3v2ContentError("Truncated CHAP header");
            }
            const chapter = {
              label: elementId(uint8Array.subarray(0, fzero)),
              info: ChapterInfo.get(uint8Array, fzero + 1),
              frames: this.readEmbeddedFrames(uint8Array, fzero + 1 + ChapterInfo.len, includeCovers)
            };
            output = chapter;
            break;
          }
          // ID3v2 Chapters 1.0
          // https://mutagen-specs.readthedocs.io/en/latest/id3/id3v2-chapters-1.0.html#table-of-contents-frame
          case "CTOC": {
            const idEnd = uint8Array.indexOf(0);
            if (idEnd < 0) {
              throw new Id3v2ContentError("Missing CTOC element ID terminator");
            }
            if (length - idEnd - 1 < 2) {
              throw new Id3v2ContentError("Truncated CTOC header");
            }
            const label = elementId(uint8Array.subarray(0, idEnd));
            offset = idEnd + 1;
            const flags = UINT8.get(uint8Array, offset++);
            const topLevel = (flags & 2) !== 0;
            const ordered = (flags & 1) !== 0;
            const entryCount = UINT8.get(uint8Array, offset++);
            const childElementIds = [];
            for (let i = 0; i < entryCount; i++) {
              const end = uint8Array.indexOf(0, offset);
              if (end < 0) {
                throw new Id3v2ContentError("Truncated CTOC child element ID");
              }
              const childId = elementId(uint8Array.subarray(offset, end));
              childElementIds.push(childId);
              offset = end + 1;
            }
            const toc = {
              label,
              flags: { topLevel, ordered },
              childElementIds,
              // Optional embedded sub-frames (e.g. TIT2) follow after the child list.
              frames: this.readEmbeddedFrames(uint8Array, offset, includeCovers)
            };
            output = toc;
            break;
          }
          default:
            break;
        }
        return output;
      }
      readEmbeddedFrames(data2, offset, includeCovers) {
        const frames = /* @__PURE__ */ new Map();
        const headerLength = getFrameHeaderLength(this.major);
        while (offset < data2.length) {
          if (data2.length - offset < headerLength) {
            throw new Id3v2ContentError("Truncated embedded ID3v2 frame header");
          }
          const frame = readFrameHeader(data2.subarray(offset), this.major, this.warningCollector);
          offset += headerLength;
          if (frame.length > data2.length - offset) {
            throw new Id3v2ContentError(`Embedded ID3v2 frame ${frame.id} size ${frame.length} exceeds remaining chapter data`);
          }
          this.validateTextValues(frames.size + 1, "Embedded frame");
          if (this.embeddedFrameDepth >= 32) {
            throw new Id3v2ContentError("Embedded ID3v2 frame nesting exceeds limit 32");
          }
          const body2 = data2.subarray(offset, offset + frame.length);
          if (frame.flags?.format.compression || frame.flags?.format.encryption) {
            this.warningCollector.addWarning(`Compressed or encrypted embedded ID3v2 frame ${frame.id} skipped`);
            offset += frame.length;
            continue;
          }
          ++this.embeddedFrameDepth;
          const counted = this.embeddedEntries;
          let value;
          try {
            value = this.readData(stripFrameInfo(body2, frame.flags, this.major), frame.id, includeCovers);
          } finally {
            --this.embeddedFrameDepth;
          }
          offset += frame.length;
          this.embeddedEntries = counted + countMetadataEntries(value);
          const limit2 = Math.max(this.maxEntries, defaultMaxMetadataEntries);
          if (this.embeddedEntries > limit2) {
            throw new Id3v2LimitError(`Embedded frame value count exceeds limit ${limit2}`);
          }
          frames.set(frame.id, value);
        }
        return frames;
      }
      static readNullTerminatedString(uint8Array, encoding) {
        const originalLen = uint8Array.length;
        const zeroIndex = findZero(uint8Array, encoding.encoding);
        if (zeroIndex >= originalLen) {
          return {
            text: decodeString(uint8Array, encoding.encoding),
            len: originalLen
          };
        }
        const txt = uint8Array.subarray(0, zeroIndex);
        return {
          text: decodeString(txt, encoding.encoding),
          len: zeroIndex + _FrameParser.getNullTerminatorLength(encoding.encoding)
        };
      }
      static fixPictureMimeType(pictureType) {
        pictureType = pictureType.toLocaleLowerCase();
        switch (pictureType) {
          case "jpg":
            return "image/jpeg";
          case "png":
            return "image/png";
        }
        return pictureType;
      }
      /**
       * Converts TMCL (Musician credits list) or TIPL (Involved people list)
       * @param entries
       */
      functionList(entries) {
        const roles = /* @__PURE__ */ new Map();
        for (let i = 0; i < entries.length; i += 2) {
          const role = entries[i];
          const people = entries[i + 1];
          if (role === void 0 || people === void 0) {
            break;
          }
          const names = splitText(people, ",", "people-list", this.validateTextValues, { keepEmpty: true });
          roles.set(role, (roles.get(role) ?? []).concat(_FrameParser.trimArray(names)));
        }
        return Object.fromEntries(roles);
      }
      /**
       * id3v2.4 defines that multiple T* values are separated by 0x00
       * id3v2.3 defines that TCOM, TEXT, TOLY, TOPE & TPE1 values are separated by /
       * (TCON/TCO genre values are NOT slash-separated in ID3v2.3)
       * @param tag - Tag name
       * @param text - Concatenated tag value
       * @param description - User text description, for legacy slash-separated list compatibility
       * @returns Split tag value
       */
      splitValue(tag, text, description = "") {
        let values2;
        if (this.major < 4) {
          values2 = splitText(text, "\0", tag, this.validateTextValues, { keepEmpty: true });
          if (values2.length > 1) {
            if (tag !== "IPL" && tag !== "IPLS") {
              this.warningCollector.addWarning(`ID3v2.${this.major} ${tag} uses non standard null-separator.`);
            }
          } else {
            const separator = getListSeparator(tag, description, this.id3v23Separator);
            if (separator !== "") {
              values2 = splitText(text, separator, tag, this.validateTextValues, { keepEmpty: true });
            }
          }
        } else {
          values2 = splitText(text, "\0", tag, this.validateTextValues, { keepEmpty: true });
        }
        return _FrameParser.trimArray(values2);
      }
      static trimArray(values2) {
        return values2.map((value) => _FrameParser.trimNullPadding(value).trim());
      }
      static trimNullPadding(value) {
        let end = value.length;
        while (end > 0 && value.charCodeAt(end - 1) === 0) {
          end--;
        }
        return end === value.length ? value : value.slice(0, end);
      }
      static readIdentifierAndData(uint8Array, encoding) {
        const idStr = _FrameParser.readNullTerminatedString(uint8Array, { encoding, bom: false });
        return { id: idStr.text, data: uint8Array.subarray(idStr.len) };
      }
      /** Decode the text of a text frame, which can hold several strings, each with its own byte order mark */
      static decodeText(uint8Array, encoding) {
        return encoding === "utf-16le" || encoding === "utf-16be" ? decodeUtf16Strings(uint8Array, encoding) : decodeString(uint8Array, encoding);
      }
      static getNullTerminatorLength(enc) {
        return enc.startsWith("utf-16") ? 2 : 1;
      }
    };
    Id3v2ContentError = class extends makeUnexpectedFileContentError("id3v2") {
    };
    Id3v2LimitError = class extends Id3v2ContentError {
    };
  }
});

// node_modules/music-metadata/lib/common/Inflate.js
async function inflate(data2, budget) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("this runtime cannot decompress");
  }
  if (budget.left <= 0) {
    throw new Error(limitExceeded);
  }
  const reader = new Blob([new Uint8Array(data2)]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      length += value.length;
      if (length > budget.left) {
        await reader.cancel();
        throw new Error(limitExceeded);
      }
      chunks.push(value);
    }
  } catch (error) {
    budget.left -= data2.length * maxRatio;
    throw error;
  }
  budget.left -= length;
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
var maxRatio, limitExceeded;
var init_Inflate = __esm({
  "node_modules/music-metadata/lib/common/Inflate.js"() {
    maxRatio = 1032;
    limitExceeded = "decompressed data exceeds allocation limit";
  }
});

// node_modules/music-metadata/lib/id3v2/ChainedTags.js
function frameKey({ id, value, skipped }) {
  if (skipped || repeatable.has(id)) {
    return;
  }
  if (!Object.hasOwn(identifiers, id)) {
    return id;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return;
  }
  const fields = value;
  const values2 = identifiers[id].map((name) => {
    const field = String(fields[name] ?? "");
    return name === "description" || name === "descriptor" ? field.toLowerCase() : field;
  });
  return JSON.stringify([id, ...values2]);
}
function isEmpty({ id, value }) {
  let text = value;
  if (typeof value === "object" && value !== null) {
    if (["IPL", "IPLS", "TIPL", "TMCL"].includes(id)) {
      return Object.keys(value).length === 0;
    }
    if ("syncText" in value) {
      text = value.syncText;
    } else if ("text" in value) {
      text = value.text;
    } else if ("url" in value) {
      text = value.url;
    }
  }
  return text === "" || Array.isArray(text) && text.every((item2) => item2 === "");
}
function mergeChainedTags(tags) {
  if (tags.length === 1) {
    return tags[0];
  }
  const keys = tags.map((frames) => frames.map(frameKey));
  const selected = /* @__PURE__ */ new Map();
  tags.forEach((frames, tag) => {
    frames.forEach((frame, index) => {
      const key = keys[tag][index];
      if (key !== void 0) {
        const empty = isEmpty(frame);
        if (!empty || !selected.has(key)) {
          selected.set(key, { tag, empty });
        }
      }
    });
  });
  const year = selected.get("TYER");
  return tags.flatMap((frames, tag) => frames.filter((_frame, index) => {
    const key = keys[tag][index];
    if ((key === "TDAT" || key === "TIME") && year && !year.empty && tag < year.tag) {
      return false;
    }
    return key === void 0 || selected.get(key)?.tag === tag;
  }));
}
var identifiers, repeatable;
var init_ChainedTags = __esm({
  "node_modules/music-metadata/lib/id3v2/ChainedTags.js"() {
    identifiers = {
      APIC: ["type", "description"],
      CHAP: ["label"],
      COMM: ["language", "descriptor"],
      CTOC: ["label"],
      GEOB: ["description"],
      POPM: ["email"],
      PRIV: ["owner_identifier"],
      SYLT: ["language", "descriptor"],
      TXXX: ["description"],
      UFID: ["owner_identifier"],
      USLT: ["language", "descriptor"],
      WXXX: ["description"],
      // ID3v2.2
      COM: ["language", "descriptor"],
      PIC: ["type", "description"],
      TXX: ["description"],
      ULT: ["language", "descriptor"],
      WXX: ["description"]
    };
    repeatable = /* @__PURE__ */ new Set(["AENC", "COMR", "ENCR", "EQU2", "GRID", "LINK", "RVA2", "SIGN", "USER"]);
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v2Parser.js
var ID3v2Parser_exports = {};
__export(ID3v2Parser_exports, {
  ID3v2Parser: () => ID3v2Parser
});
function hasFormatFlags({ flags }) {
  const format = flags?.format;
  return format !== void 0 && (format.grouping_identity || format.compression || format.encryption || format.unsynchronisation || format.data_length_indicator);
}
function makeUnexpectedMajorVersionError3(majorVer) {
  throw new Id3v2ContentError(`Unexpected majorVer: ${majorVer}`);
}
var ID3v2Parser;
var init_ID3v2Parser = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v2Parser.js"() {
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_Inflate();
    init_ChainedTags();
    init_FrameHeader();
    init_FrameParser();
    init_ID3v2Token();
    ID3v2Parser = class _ID3v2Parser extends BasicParser {
      static removeUnsyncBytes = removeUnsyncBytes;
      static readFrameData(uint8Array, frameHeader, majorVer, includeCovers, warningCollector, maxEntries, id3v23Separator) {
        const frameParser = new FrameParser(majorVer, warningCollector, maxEntries, id3v23Separator);
        switch (majorVer) {
          case 2:
            return frameParser.readData(uint8Array, frameHeader.id, includeCovers);
          case 3:
          case 4:
            return frameParser.readData(uint8Array, frameHeader.id, includeCovers);
          default:
            throw makeUnexpectedMajorVersionError3(majorVer);
        }
      }
      /**
       * Create a combined tag key, of tag & description
       * @param tag e.g.: COM
       * @param description e.g. iTunPGAP
       * @returns string e.g. COM:iTunPGAP
       */
      static makeDescriptionTagName(tag, description) {
        return tag + (description ? `:${description}` : "");
      }
      id3Header;
      headerType;
      /** The frames of the tags which are read, by major version */
      tags = /* @__PURE__ */ new Map();
      /** Entries held by the tags which are read: successive tags are kept until they are merged */
      entryCount = 0;
      /** Major version of the last tag which has chapters */
      chapterMajor;
      async parse() {
        await this.readTag();
        await this.addTags();
      }
      /**
       * Read a tag, without adding it to the metadata.
       * Of successive tags of the same version, the frames of the last tag replace those of the earlier ones.
       */
      async readTag() {
        const id3Header = await this.tokenizer.readToken(ID3v2Header);
        if (id3Header.fileIdentifier !== "ID3") {
          throw new Id3v2ContentError("expected ID3-header file-identifier 'ID3' was not found");
        }
        const fileSize = this.tokenizer.fileInfo.size;
        if (fileSize !== void 0) {
          const remainingBytes = fileSize - this.tokenizer.position;
          if (id3Header.size > remainingBytes) {
            throw new Id3v2ContentError(`ID3v2 tag size ${id3Header.size} exceeds remaining file size ${remainingBytes}`);
          }
        }
        this.id3Header = id3Header;
        const { major } = id3Header.version;
        const tags = await this.parseId3Data(id3Header.size);
        if (tags.some(({ id }) => id === "CHAP")) {
          this.chapterMajor = major;
        }
        const earlier = this.tags.get(major);
        if (earlier) {
          earlier.push(tags);
        } else {
          this.tags.set(major, [tags]);
        }
        if (id3Header.version.major === 4 && id3Header.flags.footer) {
          await this.tokenizer.ignore(10);
        }
      }
      /** Add the tags which are read to the metadata */
      async addTags() {
        for (const [major, chain] of this.tags) {
          const tags = mergeChainedTags(chain);
          this.headerType = `ID3v2.${major}`;
          await this.addFrames(tags);
          if (major === 3) {
            await this.mapRecordingDate(tags);
          }
          const releaseDate = tags.findLast((tag) => tag.id === "TDRL")?.value;
          if (Array.isArray(releaseDate) && releaseDate.at(-1)) {
            await this.metadata.postMap(this.headerType, { id: "releaseDate", value: releaseDate.at(-1) });
          }
          if (major === this.chapterMajor) {
            this.metadata.setFormat("chapters", this.mapId3v2Chapters(this.metadata.native[this.headerType]));
          }
        }
        this.tags.clear();
      }
      static getExtendedHeaderSize(data2, major) {
        if (data2.length < UINT32_BE.len) {
          throw new Id3v2ContentError("ID3v2 extended header size field exceeds tag boundary");
        }
        const extendedHeaderSize2 = major === 4 ? UINT32SYNCSAFE.get(data2, 0) : UINT32_BE.get(data2, 0) + 4;
        const minimumSize = major === 4 ? 6 : 10;
        if (extendedHeaderSize2 < minimumSize || extendedHeaderSize2 > data2.length) {
          throw new Id3v2ContentError(`Invalid ID3v2 extended header size: ${extendedHeaderSize2}`);
        }
        return extendedHeaderSize2;
      }
      async parseId3Data(dataLen) {
        const uint8Array = await readBuffer(this.tokenizer, dataLen, this.options, void 0, (message) => new Id3v2ContentError(message));
        return this.parseMetadata(uint8Array);
      }
      async addFrames(tags) {
        for (const tag of tags) {
          switch (tag.id) {
            case "TXX":
            case "TXXX":
              if (tag.value) {
                await this.handleTag(tag, tag.value.text, () => tag.value.description);
              }
              break;
            default:
              await (Array.isArray(tag.value) ? Promise.all(tag.value.map((value) => this.addTag(tag.id, value))) : this.addTag(tag.id, tag.value));
          }
        }
      }
      async mapRecordingDate(tags) {
        const text = (id) => tags.findLast((tag) => tag.id === id && tag.value.at(-1))?.value?.at(-1);
        const discogs = tags.findLast((tag) => tag.id === "TXXX" && tag.value.description.toUpperCase() === "DISCOGS_RELEASED" && tag.value.text.at(-1));
        const explicit = text("TDRC") ?? text("TDRV") ?? discogs?.value?.text.at(-1);
        if (explicit) {
          await this.metadata.postMap(this.headerType, { id: "date", value: explicit });
          return;
        }
        const year = text("TYER");
        if (!year || !/^\d{4}$/.test(year)) {
          return;
        }
        let date = year;
        const dayMonth = text("TDAT");
        if (dayMonth && /^\d{4}$/.test(dayMonth)) {
          const day = Number(dayMonth.slice(0, 2));
          const month = Number(dayMonth.slice(2));
          const y = Number(year);
          const leapYear = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
          const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
          if (day >= 1 && day <= daysInMonth[month - 1]) {
            date += `-${dayMonth.slice(2)}-${dayMonth.slice(0, 2)}`;
            const time = text("TIME");
            if (time && /^([01]\d|2[0-3])[0-5]\d$/.test(time)) {
              date += `T${time.slice(0, 2)}:${time.slice(2)}`;
            }
          }
        }
        await this.metadata.postMap(this.headerType, { id: "date", value: date });
      }
      async handleTag(tag, values2, descriptor, resolveValue = (value) => value) {
        await Promise.all(values2.map((value) => this.addTag(_ID3v2Parser.makeDescriptionTagName(tag.id, descriptor(value)), resolveValue(value))));
      }
      async addTag(id, value) {
        await this.metadata.addTag(this.headerType, id, value);
      }
      static *frames(data2, header2, warnings, maxEntries) {
        if (header2.flags.unsynchronisation && header2.version.major < 4) {
          data2 = _ID3v2Parser.removeUnsyncBytes(data2);
        }
        if (header2.flags.isExtendedHeader) {
          data2 = data2.subarray(_ID3v2Parser.getExtendedHeaderSize(data2, header2.version.major));
        }
        const frameLengthResolver = new Id3v24FrameLengthResolver(data2, maxEntries);
        let offset = 0;
        let frameCount = 0;
        while (true) {
          if (offset === data2.length) {
            break;
          }
          if (data2[offset] === 0) {
            if (data2.subarray(offset).some((byte) => byte !== 0)) {
              warnings.addWarning("Non-zero bytes found in ID3v2 padding");
            }
            break;
          }
          const frameHeaderLength = getFrameHeaderLength(header2.version.major);
          if (offset + frameHeaderLength > data2.length) {
            warnings.addWarning("Illegal ID3v2 tag length");
            break;
          }
          const frameHeaderBytes = data2.subarray(offset, offset + frameHeaderLength);
          offset += frameHeaderLength;
          const frameHeader = readFrameHeader(frameHeaderBytes, header2.version.major, warnings);
          if (header2.version.major === 4) {
            const frameLength = frameLengthResolver.getFrameLength(offset, frameHeaderBytes, frameHeader.length);
            if (frameLength !== frameHeader.length) {
              warnings.addWarning(`ID3v2.4 frame ${frameHeader.id} size is not a synchsafe integer, read it as a plain 32-bit integer`, "plain-frame-length");
              frameHeader.length = frameLength;
            }
          }
          if (++frameCount > maxEntries) {
            throw new Id3v2LimitError("Frame count exceeds entry limit");
          }
          const frameDataBytes = data2.subarray(offset, offset + frameHeader.length);
          offset += frameHeader.length;
          yield { frameHeader, frameDataBytes };
        }
      }
      /**
       * Get the body of a frame, as it is without its format flags
       * @param budget Number of bytes which may still be decompressed
       * @returns The body, or undefined, with a warning, when it cannot be read
       */
      async decodeFrame(data2, { id, flags }, budget) {
        if (flags?.format.encryption) {
          this.metadata.addWarning(`Encrypted ID3v2 frame ${id} skipped`);
          return;
        }
        const body2 = stripFrameInfo(data2, flags, this.id3Header.version.major);
        if (!flags?.format.compression) {
          return body2;
        }
        if (id === "APIC" && this.options.skipCovers) {
          return;
        }
        try {
          return await inflate(body2, budget);
        } catch (error) {
          this.metadata.addWarning(`Compressed ID3v2 frame ${id} skipped: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      async parseMetadata(data2) {
        const tags = [];
        const inflateBudget = { left: getMaxMemoryAllocation(this.options) };
        for (const { frameHeader, frameDataBytes } of _ID3v2Parser.frames(data2, this.id3Header, this.metadata, getMaxMetadataEntries(this.options))) {
          let body2 = frameDataBytes;
          if (hasFormatFlags(frameHeader)) {
            body2 = await this.decodeFrame(frameDataBytes, frameHeader, inflateBudget);
            if (!body2) {
              continue;
            }
          }
          const values2 = _ID3v2Parser.readFrameData(body2, frameHeader, this.id3Header.version.major, !this.options.skipCovers, this.metadata, getMaxMetadataEntries(this.options), this.options.id3v23Separator);
          if (values2) {
            this.entryCount += countMetadataEntries(values2);
            if (this.entryCount > getMaxTotalEntries(this.options)) {
              throw new Id3v2LimitError("Total frame value count exceeds limit");
            }
            tags.push({ id: frameHeader.id, value: values2 });
          }
        }
        return tags;
      }
      /**
       * Convert parsed ID3v2 chapter frames (CHAP / CTOC) to common chapter metadata.
       *
       * This function expects the `native` tags already to contain parsed `CHAP` and `CTOC` frame values,
       * as produced by `FrameParser.readData`.
       */
      mapId3v2Chapters(id3Tags) {
        if (!id3Tags) {
          return;
        }
        const chapFrames = id3Tags.filter((t) => t.id === "CHAP").map((t) => t.value);
        if (!chapFrames.length) {
          return;
        }
        const tocFrames = id3Tags.filter((t) => t.id === "CTOC").map((t) => t.value);
        const topLevelToc = tocFrames.find((t) => t.flags.topLevel);
        const chapterById = /* @__PURE__ */ new Map();
        for (const chap of chapFrames) {
          chapterById.set(chap.label, chap);
        }
        const orderedIds = topLevelToc?.childElementIds;
        const chapters = [];
        const maxChapterCount = getMaxChapterCount(this.options);
        const source = orderedIds ?? [...chapterById.keys()].sort((left, right) => (chapterById.get(left)?.info.startTime ?? 0) - (chapterById.get(right)?.info.startTime ?? 0));
        for (const id of source) {
          const chap = chapterById.get(id);
          if (!chap) {
            continue;
          }
          const frames = chap.frames;
          const title = frames.get("TIT2") ?? "";
          if (chapters.length >= maxChapterCount) {
            this.metadata.addWarning(`Chapter count exceeds the ${maxChapterCount} chapter limit`);
            break;
          }
          chapters.push({
            id,
            title,
            url: frames.get("WXXX"),
            start: chap.info.startTime / 1e3,
            end: chap.info.endTime / 1e3,
            image: frames.get("APIC")
          });
        }
        return chapters.length ? chapters : void 0;
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v2Loader.js
async function parseID3v2(metadata, tokenizer, options) {
  const Parser = await id3v2TagLoader.load();
  await new Parser(metadata, tokenizer, options).parse();
}
var id3v2Parser, id3v2TagLoader;
var init_ID3v2Loader = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v2Loader.js"() {
    id3v2TagLoader = {
      parserType: "id3v2",
      leadingHeader: true,
      extensions: [],
      mimeTypes: [],
      async load() {
        id3v2Parser ??= (await Promise.resolve().then(() => (init_ID3v2Parser(), ID3v2Parser_exports))).ID3v2Parser;
        return id3v2Parser;
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/EmbeddedID3v2.js
async function parseEmbeddedID3v2(metadata, tokenizer, options, size) {
  validateAllocation(size, options);
  if (size < ID3v2Header.len || tokenizer.fileInfo.size !== void 0 && size > tokenizer.fileInfo.size - tokenizer.position) {
    throw new EndOfStreamError();
  }
  const embeddedTokenizer = createTokenizerView(tokenizer, size);
  try {
    await parseID3v2(metadata, embeddedTokenizer, options);
    await embeddedTokenizer.consumeRemainder();
  } catch (error) {
    if (error instanceof TokenizerBoundaryError) {
      throw new Id3v2ContentError(`Embedded ID3v2 read exceeds chunk boundary: ${error.message}`);
    }
    throw error;
  } finally {
    await embeddedTokenizer.close();
  }
}
var init_EmbeddedID3v2 = __esm({
  "node_modules/music-metadata/lib/id3v2/EmbeddedID3v2.js"() {
    init_lib();
    init_Allocation();
    init_FrameParser();
    init_ID3v2Loader();
    init_ID3v2Token();
  }
});

// node_modules/music-metadata/lib/iff/index.js
var Header2;
var init_iff = __esm({
  "node_modules/music-metadata/lib/iff/index.js"() {
    init_lib3();
    init_FourCC();
    Header2 = {
      len: 8,
      get: (buf, off) => {
        return {
          // Chunk type ID
          chunkID: FourCcToken.get(buf, off),
          // Chunk size
          chunkSize: Number(BigInt(UINT32_BE.get(buf, off + 4)))
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/aiff/AiffToken.js
var compressionTypes, AiffContentError, SoundDataHeader, Common;
var init_AiffToken = __esm({
  "node_modules/music-metadata/lib/aiff/AiffToken.js"() {
    init_lib3();
    init_FourCC();
    init_ParseError();
    compressionTypes = {
      ima4: "IMA4 ADPCM",
      NONE: "not compressed	PCM	Apple Computer",
      sowt: "PCM (byte swapped)",
      fl32: "32-bit floating point IEEE 32-bit float",
      fl64: "64-bit floating point IEEE 64-bit float	Apple Computer",
      alaw: "ALaw 2:1	8-bit ITU-T G.711 A-law",
      ulaw: "\xB5Law 2:1	8-bit ITU-T G.711 \xB5-law	Apple Computer",
      ULAW: "CCITT G.711 u-law 8-bit ITU-T G.711 \xB5-law",
      ALAW: "CCITT G.711 A-law 8-bit ITU-T G.711 A-law",
      FL32: "Float 32	IEEE 32-bit float "
    };
    AiffContentError = class extends makeUnexpectedFileContentError("AIFF") {
    };
    SoundDataHeader = {
      len: 8,
      get: (buf, off) => ({
        offset: UINT32_BE.get(buf, off),
        blockSize: UINT32_BE.get(buf, off + 4)
      })
    };
    Common = class {
      len;
      isAifc;
      constructor(header2, isAifc) {
        this.isAifc = isAifc;
        const minimumChunkSize = isAifc ? 22 : 18;
        if (header2.chunkSize < minimumChunkSize) {
          throw new AiffContentError(`COMMON CHUNK size should always be at least ${minimumChunkSize}`);
        }
        this.len = header2.chunkSize;
      }
      get(buf, off) {
        const res = {
          numChannels: UINT16_BE.get(buf, off),
          numSampleFrames: UINT32_BE.get(buf, off + 2),
          sampleSize: UINT16_BE.get(buf, off + 6),
          sampleRate: Float80_BE.get(buf, off + 8)
        };
        if (this.isAifc) {
          res.compressionType = FourCcToken.get(buf, off + 18);
          if (this.len > 22) {
            const strLen = UINT8.get(buf, off + 22);
            if (strLen > 0) {
              const padding = (strLen + 1) % 2;
              if (23 + strLen + padding === this.len) {
                res.compressionName = new StringType(strLen, "latin1").get(buf, off + 23);
              } else {
                throw new AiffContentError("Illegal pstring length");
              }
            } else {
              res.compressionName = void 0;
            }
          }
        } else {
          res.compressionName = "PCM";
        }
        return res;
      }
    };
  }
});

// node_modules/music-metadata/lib/aiff/AiffParser.js
var AiffParser_exports = {};
__export(AiffParser_exports, {
  AIFFParser: () => AIFFParser
});
var AIFFParser;
var init_AiffParser = __esm({
  "node_modules/music-metadata/lib/aiff/AiffParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_FourCC();
    init_EmbeddedID3v2();
    init_iff();
    init_AiffToken();
    init_AiffToken();
    AIFFParser = class extends BasicParser {
      isCompressed = null;
      soundDataBytes;
      soundDataComplete = false;
      common;
      async parse() {
        const header2 = await this.readToken(Header2);
        if (header2.chunkID !== "FORM") {
          throw new AiffContentError("Invalid Chunk-ID, expected 'FORM'");
        }
        const type = await this.readToken(FourCcToken);
        switch (type) {
          case "AIFF":
            this.metadata.setFormat("container", type);
            this.isCompressed = false;
            break;
          case "AIFC":
            this.metadata.setFormat("container", "AIFF-C");
            this.isCompressed = true;
            break;
          default:
            throw new AiffContentError(`Unsupported AIFF type: ${type}`);
        }
        this.metadata.setFormat("lossless", !this.isCompressed);
        this.metadata.setAudioOnly();
        let remaining = header2.chunkSize - FourCcToken.len;
        if (remaining < 0) {
          throw new AiffContentError(`Invalid FORM chunk size: ${header2.chunkSize}`);
        }
        try {
          while (remaining >= Header2.len) {
            const chunkHeader = await this.readToken(Header2);
            remaining -= Header2.len;
            const available = this.tokenizer.fileInfo.size;
            if (chunkHeader.chunkSize > remaining || available !== void 0 && chunkHeader.chunkSize > available - this.tokenizer.position) {
              throw new AiffContentError(`Chunk ${chunkHeader.chunkID} size ${chunkHeader.chunkSize} exceeds remaining FORM data`);
            }
            const nextChunk = 2 * Math.round(chunkHeader.chunkSize / 2);
            const bytesRead = await this.readData(chunkHeader);
            const ignored = await this.tokenizer.ignore(nextChunk - bytesRead);
            if (chunkHeader.chunkID === "SSND") {
              this.soundDataComplete = ignored === nextChunk - bytesRead;
            }
            remaining -= nextChunk;
          }
        } catch (err) {
          if (!(err instanceof EndOfStreamError)) {
            throw err;
          }
        }
        const common = this.common;
        if (common?.compressionType === "ima4" && common.numChannels > 0 && common.numSampleFrames > 0 && common.sampleRate > 0 && this.soundDataComplete && this.soundDataBytes === common.numSampleFrames * common.numChannels * 34) {
          this.setFrameCount(common.numSampleFrames * 64);
        }
        const duration = this.metadata.format.duration;
        if (this.soundDataBytes !== void 0 && duration !== void 0 && duration > 0) {
          const bitrate = 8 * this.soundDataBytes / duration;
          if (Number.isFinite(bitrate)) {
            this.metadata.setFormat("bitrate", bitrate);
          }
        }
      }
      setFrameCount(samples) {
        this.metadata.setFormat("numberOfSamples", samples);
        const rate = this.metadata.format.sampleRate;
        const duration = rate === void 0 ? void 0 : samples / rate;
        this.metadata.setFormat("duration", Number.isFinite(duration) ? duration : void 0);
      }
      async readData(header2) {
        switch (header2.chunkID) {
          case "COMM": {
            if (this.isCompressed === null) {
              throw new AiffContentError("Failed to parse AIFF.COMM chunk when compression type is unknown");
            }
            const common = await this.readToken(new Common(header2, this.isCompressed));
            this.common = common;
            this.metadata.setFormat("bitsPerSample", common.sampleSize);
            const rate = common.sampleRate;
            this.metadata.setFormat("sampleRate", Number.isFinite(rate) && rate > 0 ? rate : void 0);
            this.metadata.setFormat("numberOfChannels", common.numChannels);
            this.setFrameCount(common.numSampleFrames);
            if (common.compressionName || common.compressionType) {
              this.metadata.setFormat("codec", common.compressionName ?? compressionTypes[common.compressionType]);
            }
            return header2.chunkSize;
          }
          case "ID3 ": {
            await parseEmbeddedID3v2(this.metadata, this.tokenizer, this.options, header2.chunkSize);
            return header2.chunkSize;
          }
          case "SSND": {
            this.soundDataComplete = false;
            if (header2.chunkSize < SoundDataHeader.len) {
              throw new AiffContentError("SSND chunk is too small to contain its header");
            }
            const sound = await this.readToken(SoundDataHeader);
            const payloadSize = header2.chunkSize - SoundDataHeader.len;
            if (sound.offset > payloadSize) {
              throw new AiffContentError("SSND alignment offset exceeds its payload size");
            }
            this.soundDataBytes = payloadSize - sound.offset;
            return SoundDataHeader.len;
          }
          case "NAME":
          // Sample name chunk
          case "AUTH":
          // Author chunk
          case "(c) ":
          // Copyright chunk
          case "ANNO":
            return this.readTextChunk(header2);
          default:
            return 0;
        }
      }
      async readTextChunk(header2) {
        const value = await this.readToken(new StringType(header2.chunkSize, "ascii"));
        let valueCount = 1;
        for (let offset = value.indexOf("\0"); offset >= 0; offset = value.indexOf("\0", offset + 1)) {
          ++valueCount;
        }
        if (valueCount > getMaxMetadataEntries(this.options)) {
          throw new AiffContentError(`Text value count ${valueCount} exceeds entry limit ${getMaxMetadataEntries(this.options)}`);
        }
        const values2 = value.split("\0").map((v) => v.trim()).filter((v) => v?.length);
        await Promise.all(values2.map((v) => this.metadata.addTag("AIFF", header2.chunkID, v)));
        return header2.chunkSize;
      }
    };
  }
});

// node_modules/music-metadata/lib/aiff/AiffLoader.js
var aiffParser, aiffParserLoader;
var init_AiffLoader = __esm({
  "node_modules/music-metadata/lib/aiff/AiffLoader.js"() {
    aiffParserLoader = {
      parserType: "aiff",
      extensions: [".aif", ".aiff", ".aifc"],
      mimeTypes: ["audio/aiff", "audio/aif", "audio/aifc", "application/aiff"],
      async load() {
        aiffParser ??= (await Promise.resolve().then(() => (init_AiffParser(), AiffParser_exports))).AIFFParser;
        return aiffParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/amr/AmrToken.js
var FrameHeader, amrFrameSizes, amrWbFrameSizes;
var init_AmrToken = __esm({
  "node_modules/music-metadata/lib/amr/AmrToken.js"() {
    init_Util();
    FrameHeader = {
      len: 1,
      get: (buf, off) => {
        return {
          frameType: getBitAllignedNumber(buf, off, 1, 4)
        };
      }
    };
    amrFrameSizes = [
      13,
      14,
      16,
      18,
      20,
      21,
      27,
      32,
      6,
      void 0,
      void 0,
      void 0,
      void 0,
      void 0,
      void 0,
      1
    ];
    amrWbFrameSizes = [
      18,
      24,
      33,
      37,
      41,
      47,
      51,
      59,
      61,
      6,
      void 0,
      void 0,
      void 0,
      void 0,
      1,
      1
    ];
  }
});

// node_modules/music-metadata/lib/amr/AmrParser.js
var AmrParser_exports = {};
__export(AmrParser_exports, {
  AmrContentError: () => AmrContentError,
  AmrParser: () => AmrParser
});
var AmrContentError, framesPerSecond, variants, magicProbeLength, estimateProbeLength, AmrParser;
var init_AmrParser = __esm({
  "node_modules/music-metadata/lib/amr/AmrParser.js"() {
    init_lib2();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_ParseError();
    init_AmrToken();
    AmrContentError = class extends makeUnexpectedFileContentError("AMR") {
    };
    framesPerSecond = 50;
    variants = [
      { magic: "#!AMR-WB_MC1.0\n", codec: "AMR-WB", multiChannel: true, sampleRate: 16e3, frameSizes: amrWbFrameSizes },
      { magic: "#!AMR_MC1.0\n", codec: "AMR", multiChannel: true, sampleRate: 8e3, frameSizes: amrFrameSizes },
      { magic: "#!AMR-WB\n", codec: "AMR-WB", multiChannel: false, sampleRate: 16e3, frameSizes: amrWbFrameSizes },
      { magic: "#!AMR\n", codec: "AMR", multiChannel: false, sampleRate: 8e3, frameSizes: amrFrameSizes }
    ];
    magicProbeLength = Math.max(...variants.map((variant) => variant.magic.length));
    estimateProbeLength = 4096;
    AmrParser = class extends BasicParser {
      async parse() {
        const probe = new Uint8Array(magicProbeLength);
        const probed = await this.tokenizer.peekBuffer(probe, { mayBeLess: true });
        const header2 = textDecode(probe.subarray(0, probed), "latin1");
        const variant = variants.find((candidate) => header2.startsWith(candidate.magic));
        if (!variant) {
          throw new AmrContentError("Invalid AMR magic number");
        }
        await this.tokenizer.ignore(variant.magic.length);
        let channels = 1;
        if (variant.multiChannel) {
          channels = await this.tokenizer.readToken(UINT32_BE) & 15;
          if (channels === 0) {
            throw new AmrContentError("Invalid number of channels: 0");
          }
        }
        this.metadata.setFormat("container", variant.codec);
        this.metadata.setFormat("codec", variant.codec);
        this.metadata.setFormat("lossless", false);
        this.metadata.setFormat("sampleRate", variant.sampleRate);
        this.metadata.setFormat("numberOfChannels", channels);
        this.metadata.setAudioOnly();
        const audioStart = this.tokenizer.position;
        const size = this.tokenizer.fileInfo.size;
        if (this.options.duration) {
          const walk2 = await this.walkFrames(variant, size === void 0 ? void 0 : size - audioStart);
          this.setDuration(variant, Math.floor(walk2.frames / channels), walk2.bytes);
          return;
        }
        if (size === void 0) {
          return;
        }
        const audioBytes = size - audioStart;
        const window = audioBytes > estimateProbeLength;
        const walk = await this.walkFrames(variant, Math.min(audioBytes, estimateProbeLength), window);
        if (!window) {
          this.setDuration(variant, Math.floor(walk.frames / channels), walk.bytes);
          return;
        }
        if (walk.frames === 0 || !walk.constantType || !walk.valid) {
          return;
        }
        const frameSize = walk.bytes / walk.frames;
        this.setDuration(variant, Math.floor(audioBytes / frameSize / channels), audioBytes);
      }
      setDuration(variant, frameBlocks, audioBytes) {
        if (frameBlocks === 0) {
          return;
        }
        const duration = frameBlocks / framesPerSecond;
        this.metadata.setFormat("numberOfSamples", frameBlocks * variant.sampleRate / framesPerSecond);
        this.metadata.setFormat("duration", duration);
        this.metadata.setFormat("bitrate", 8 * audioBytes / duration);
      }
      /**
       * Walk the frame headers, reading the input in blocks rather than frame by frame.
       * @param length Number of bytes to walk, undefined to walk to the end of the input
       * @param window The bytes walked are only the start of the audio: a frame which continues past them is not truncated
       */
      async walkFrames(variant, length, window = false) {
        const buffer = new Uint8Array(Math.min(64 * 1024, getMaxMemoryAllocation(this.options)));
        let remaining = length ?? Number.POSITIVE_INFINITY;
        let frames = 0;
        let bytes = 0;
        let firstType;
        let constantType = true;
        let carry = 0;
        let lastSize = 0;
        while (remaining > 0) {
          const read2 = await this.tokenizer.readBuffer(buffer, {
            length: Math.min(buffer.length, remaining),
            mayBeLess: true
          });
          if (read2 === 0) {
            break;
          }
          remaining -= read2;
          let offset = carry;
          while (offset < read2) {
            const { frameType } = FrameHeader.get(buffer, offset);
            const size = variant.frameSizes[frameType];
            if (size === void 0) {
              this.metadata.addWarning(`Invalid ${variant.codec} frame type ${frameType} at offset ${this.tokenizer.position - read2 + offset}`);
              return { frames, bytes, constantType, valid: false };
            }
            firstType ??= frameType;
            constantType &&= frameType === firstType;
            ++frames;
            bytes += size;
            lastSize = size;
            offset += size;
          }
          carry = offset - read2;
        }
        if (carry > 0) {
          if (!window) {
            this.metadata.addWarning(`Truncated ${variant.codec} frame at the end of the audio`);
          }
          --frames;
          bytes -= lastSize;
        }
        return { frames, bytes, constantType, valid: true };
      }
    };
  }
});

// node_modules/music-metadata/lib/amr/AmrLoader.js
var amrParser, amrParserLoader;
var init_AmrLoader = __esm({
  "node_modules/music-metadata/lib/amr/AmrLoader.js"() {
    amrParserLoader = {
      parserType: "amr",
      extensions: [".amr", ".awb"],
      mimeTypes: ["audio/amr", "audio/amr-wb"],
      async load() {
        amrParser ??= (await Promise.resolve().then(() => (init_AmrParser(), AmrParser_exports))).AmrParser;
        return amrParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/apev2/Apev2Loader.js
var apeParser, apeTagParser, apeParserLoader, apeTagLoader;
var init_Apev2Loader = __esm({
  "node_modules/music-metadata/lib/apev2/Apev2Loader.js"() {
    apeParserLoader = {
      parserType: "apev2",
      extensions: [".ape"],
      mimeTypes: ["audio/ape", "audio/monkeys-audio"],
      async load() {
        apeParser ??= (await Promise.resolve().then(() => (init_APEv2Parser(), APEv2Parser_exports))).APEv2Parser;
        return apeParser;
      }
    };
    apeTagLoader = {
      parserType: "ape-tag",
      leadingHeader: true,
      extensions: [],
      mimeTypes: [],
      async load() {
        apeTagParser ??= (await Promise.resolve().then(() => (init_APEv2Parser(), APEv2Parser_exports))).APEv2TagParser;
        return apeTagParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/type.js
var TrackType, TrackTypeValueToKeyMap;
var init_type = __esm({
  "node_modules/music-metadata/lib/type.js"() {
    init_ID3v2Token();
    TrackType = {
      video: 1,
      audio: 2,
      complex: 3,
      logo: 4,
      subtitle: 17,
      button: 18,
      control: 32,
      /** Timed metadata (library extension to the Matroska track types). */
      metadata: 33
    };
    TrackTypeValueToKeyMap = {
      [TrackType.video]: "video",
      [TrackType.audio]: "audio",
      [TrackType.complex]: "complex",
      [TrackType.logo]: "logo",
      [TrackType.subtitle]: "subtitle",
      [TrackType.button]: "button",
      [TrackType.control]: "control",
      [TrackType.metadata]: "metadata"
    };
  }
});

// node_modules/win-guid/lib/guid.js
function parseWindowsGuid(guid) {
  let s = guid.trim();
  if (s.length !== 36 || s[8] !== "-" || s[13] !== "-" || s[18] !== "-" || s[23] !== "-") {
    throw new Error(`Invalid GUID format: ${guid}`);
  }
  let v;
  const out = new Uint8Array(16);
  v = parseInt(s.slice(0, 8), 16);
  out[0] = v & 255;
  out[1] = v >>> 8 & 255;
  out[2] = v >>> 16 & 255;
  out[3] = v >>> 24 & 255;
  v = parseInt(s.slice(9, 13), 16);
  out[4] = v & 255;
  out[5] = v >>> 8 & 255;
  v = parseInt(s.slice(14, 18), 16);
  out[6] = v & 255;
  out[7] = v >>> 8 & 255;
  v = parseInt(s.slice(19, 23), 16);
  out[8] = v >>> 8 & 255;
  out[9] = v & 255;
  v = parseInt(s.slice(24, 32), 16);
  out[10] = v >>> 24 & 255;
  out[11] = v >>> 16 & 255;
  out[12] = v >>> 8 & 255;
  out[13] = v & 255;
  v = parseInt(s.slice(32, 36), 16);
  out[14] = v >>> 8 & 255;
  out[15] = v & 255;
  for (let i = 0; i < 16; i++) {
    if (!Number.isFinite(out[i])) {
      throw new Error(`Invalid GUID format: ${guid}`);
    }
  }
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(s)) {
    throw new Error(`Invalid GUID format: ${guid}`);
  }
  return out;
}
var Guid;
var init_guid = __esm({
  "node_modules/win-guid/lib/guid.js"() {
    Guid = class _Guid {
      constructor(bytes) {
        if (bytes.length !== 16)
          throw new Error("GUID must be exactly 16 bytes");
        this.bytes = bytes;
      }
      static fromString(guid) {
        return new _Guid(parseWindowsGuid(guid));
      }
      /**
       * Convert Windows / CFBF byte order into canonical GUID string:
       * xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
       */
      toString() {
        const b = this.bytes;
        const hx = (n) => n.toString(16).padStart(2, "0");
        const g1 = hx(b[3]) + hx(b[2]) + hx(b[1]) + hx(b[0]);
        const g2 = hx(b[5]) + hx(b[4]);
        const g3 = hx(b[7]) + hx(b[6]);
        const g4 = hx(b[8]) + hx(b[9]);
        const g5 = hx(b[10]) + hx(b[11]) + hx(b[12]) + hx(b[13]) + hx(b[14]) + hx(b[15]);
        return `${g1}-${g2}-${g3}-${g4}-${g5}`.toUpperCase();
      }
      /**
       * Compare against a Uint8Array containing GUID bytes
       * in Windows / CFBF layout.
       */
      equals(buf, offset = 0) {
        if (offset < 0 || buf.length - offset < 16)
          return false;
        const a = this.bytes;
        for (let i = 0; i < 16; i++) {
          if (buf[offset + i] !== a[i])
            return false;
        }
        return true;
      }
    };
  }
});

// node_modules/music-metadata/lib/asf/AsfGuid.js
var AsfGuid;
var init_AsfGuid = __esm({
  "node_modules/music-metadata/lib/asf/AsfGuid.js"() {
    init_guid();
    AsfGuid = class _AsfGuid {
      // 10.1 Top-level ASF object GUIDs
      static HeaderObject = new _AsfGuid("75B22630-668E-11CF-A6D9-00AA0062CE6C");
      static DataObject = new _AsfGuid("75B22636-668E-11CF-A6D9-00AA0062CE6C");
      static SimpleIndexObject = new _AsfGuid("33000890-E5B1-11CF-89F4-00A0C90349CB");
      static IndexObject = new _AsfGuid("D6E229D3-35DA-11D1-9034-00A0C90349BE");
      static MediaObjectIndexObject = new _AsfGuid("FEB103F8-12AD-4C64-840F-2A1D2F7AD48C");
      static TimecodeIndexObject = new _AsfGuid("3CB73FD0-0C4A-4803-953D-EDF7B6228F0C");
      // 10.2 Header Object GUIDs
      static FilePropertiesObject = new _AsfGuid("8CABDCA1-A947-11CF-8EE4-00C00C205365");
      static StreamPropertiesObject = new _AsfGuid("B7DC0791-A9B7-11CF-8EE6-00C00C205365");
      static HeaderExtensionObject = new _AsfGuid("5FBF03B5-A92E-11CF-8EE3-00C00C205365");
      static CodecListObject = new _AsfGuid("86D15240-311D-11D0-A3A4-00A0C90348F6");
      static ScriptCommandObject = new _AsfGuid("1EFB1A30-0B62-11D0-A39B-00A0C90348F6");
      static MarkerObject = new _AsfGuid("F487CD01-A951-11CF-8EE6-00C00C205365");
      static BitrateMutualExclusionObject = new _AsfGuid("D6E229DC-35DA-11D1-9034-00A0C90349BE");
      static ErrorCorrectionObject = new _AsfGuid("75B22635-668E-11CF-A6D9-00AA0062CE6C");
      static ContentDescriptionObject = new _AsfGuid("75B22633-668E-11CF-A6D9-00AA0062CE6C");
      static ExtendedContentDescriptionObject = new _AsfGuid("D2D0A440-E307-11D2-97F0-00A0C95EA850");
      static ContentBrandingObject = new _AsfGuid("2211B3FA-BD23-11D2-B4B7-00A0C955FC6E");
      static StreamBitratePropertiesObject = new _AsfGuid("7BF875CE-468D-11D1-8D82-006097C9A2B2");
      static ContentEncryptionObject = new _AsfGuid("2211B3FB-BD23-11D2-B4B7-00A0C955FC6E");
      static ExtendedContentEncryptionObject = new _AsfGuid("298AE614-2622-4C17-B935-DAE07EE9289C");
      static DigitalSignatureObject = new _AsfGuid("2211B3FC-BD23-11D2-B4B7-00A0C955FC6E");
      static PaddingObject = new _AsfGuid("1806D474-CADF-4509-A4BA-9AABCB96AAE8");
      // 10.3 Header Extension Object GUIDs
      static ExtendedStreamPropertiesObject = new _AsfGuid("14E6A5CB-C672-4332-8399-A96952065B5A");
      static AdvancedMutualExclusionObject = new _AsfGuid("A08649CF-4775-4670-8A16-6E35357566CD");
      static GroupMutualExclusionObject = new _AsfGuid("D1465A40-5A79-4338-B71B-E36B8FD6C249");
      static StreamPrioritizationObject = new _AsfGuid("D4FED15B-88D3-454F-81F0-ED5C45999E24");
      static BandwidthSharingObject = new _AsfGuid("A69609E6-517B-11D2-B6AF-00C04FD908E9");
      static LanguageListObject = new _AsfGuid("7C4346A9-EFE0-4BFC-B229-393EDE415C85");
      static MetadataObject = new _AsfGuid("C5F8CBEA-5BAF-4877-8467-AA8C44FA4CCA");
      static MetadataLibraryObject = new _AsfGuid("44231C94-9498-49D1-A141-1D134E457054");
      static IndexParametersObject = new _AsfGuid("D6E229DF-35DA-11D1-9034-00A0C90349BE");
      static MediaObjectIndexParametersObject = new _AsfGuid("6B203BAD-3F11-48E4-ACA8-D7613DE2CFA7");
      static TimecodeIndexParametersObject = new _AsfGuid("F55E496D-9797-4B5D-8C8B-604DFE9BFB24");
      static CompatibilityObject = new _AsfGuid("26F18B5D-4584-47EC-9F5F-0E651F0452C9");
      static AdvancedContentEncryptionObject = new _AsfGuid("43058533-6981-49E6-9B74-AD12CB86D58C");
      // 10.4 Stream Properties Object Stream Type GUIDs
      static AudioMedia = new _AsfGuid("F8699E40-5B4D-11CF-A8FD-00805F5C442B");
      static VideoMedia = new _AsfGuid("BC19EFC0-5B4D-11CF-A8FD-00805F5C442B");
      static CommandMedia = new _AsfGuid("59DACFC0-59E6-11D0-A3AC-00A0C90348F6");
      static JFIF_Media = new _AsfGuid("B61BE100-5B4E-11CF-A8FD-00805F5C442B");
      static Degradable_JPEG_Media = new _AsfGuid("35907DE0-E415-11CF-A917-00805F5C442B");
      static FileTransferMedia = new _AsfGuid("91BD222C-F21C-497A-8B6D-5AA86BFC0185");
      static BinaryMedia = new _AsfGuid("3AFB65E2-47EF-40F2-AC2C-70A90D71D343");
      static ASF_Index_Placeholder_Object = new _AsfGuid("D9AADE20-7C17-4F9C-BC28-8555DD98E2A2");
      static fromBin(bin, offset = 0) {
        return new _AsfGuid(_AsfGuid.decode(bin, offset));
      }
      /**
       * Decode GUID in format like "B503BF5F-2EA9-CF11-8EE3-00C00C205365"
       * @param objectId Binary GUID
       * @param offset Read offset in bytes, default 0
       * @returns GUID as dashed hexadecimal representation
       */
      static decode(objectId, offset = 0) {
        return new Guid(objectId.subarray(offset, offset + 16)).toString();
      }
      /**
       * Decode stream type
       * @param mediaType Media type GUID
       * @returns Media type
       */
      static decodeMediaType(mediaType) {
        switch (mediaType.str) {
          case _AsfGuid.AudioMedia.str:
            return "audio";
          case _AsfGuid.VideoMedia.str:
            return "video";
          case _AsfGuid.CommandMedia.str:
            return "command";
          case _AsfGuid.Degradable_JPEG_Media.str:
            return "degradable-jpeg";
          case _AsfGuid.FileTransferMedia.str:
            return "file-transfer";
          case _AsfGuid.BinaryMedia.str:
            return "binary";
        }
      }
      /**
       * Encode GUID
       * @param guid GUID like: "B503BF5F-2EA9-CF11-8EE3-00C00C205365"
       * @returns Encoded Binary GUID
       */
      static encode(guid) {
        return parseWindowsGuid(guid);
      }
      str;
      constructor(str) {
        this.str = str;
      }
      equals(guid) {
        return this.str === guid.str;
      }
      toBin() {
        return _AsfGuid.encode(this.str);
      }
    };
  }
});

// node_modules/music-metadata/lib/asf/AsfUtil.js
function getParserForAttr(i) {
  return attributeParsers[i];
}
function parseUnicodeAttr(uint8Array) {
  return stripNulls(decodeString(uint8Array, "utf-16le"));
}
function parseByteArrayAttr(buf) {
  return new Uint8Array(buf);
}
function parseBoolAttr(buf, offset = 0) {
  return parseWordAttr(buf, offset) === 1;
}
function parseDWordAttr(buf, offset = 0) {
  return UINT32_LE.get(buf, offset);
}
function parseQWordAttr(buf, offset = 0) {
  return UINT64_LE.get(buf, offset);
}
function parseWordAttr(buf, offset = 0) {
  return UINT16_LE.get(buf, offset);
}
var attributeParsers;
var init_AsfUtil = __esm({
  "node_modules/music-metadata/lib/asf/AsfUtil.js"() {
    init_lib3();
    init_Util();
    attributeParsers = [
      parseUnicodeAttr,
      parseByteArrayAttr,
      parseBoolAttr,
      parseDWordAttr,
      parseQWordAttr,
      parseWordAttr,
      parseByteArrayAttr
    ];
  }
});

// node_modules/music-metadata/lib/asf/AsfObject.js
async function readString(reader) {
  const length = await reader.readNumber(UINT16_LE);
  return (await reader.readToken(new StringType(length * 2, "utf-16le"))).replace("\0", "");
}
async function readCodecEntries(tokenizer, payloadSize, maxEntries = defaultMaxMetadataEntries) {
  const reader = createTokenizerView(tokenizer, payloadSize);
  const entries = [];
  try {
    const codecHeader = await reader.readToken(CodecListObjectHeader);
    if (codecHeader.entryCount > maxEntries) {
      throw new AsfContentParseError(`ASF Codec List entry count ${codecHeader.entryCount} exceeds entry limit ${maxEntries}`);
    }
    for (let i = 0; i < codecHeader.entryCount; ++i) {
      entries.push(await readCodecEntry(reader));
    }
    await reader.consumeRemainder();
  } catch (error) {
    if (error instanceof EndOfStreamError || error instanceof TokenizerBoundaryError) {
      throw new AsfContentParseError(`Unexpected end of ASF Codec List Object: ${error.message}`);
    }
    throw error;
  } finally {
    await reader.close();
  }
  return entries;
}
async function readInformation(reader) {
  const length = await reader.readNumber(UINT16_LE);
  return reader.readToken(new Uint8ArrayType(length));
}
async function readCodecEntry(reader) {
  const type = await reader.readNumber(UINT16_LE);
  return {
    type: {
      videoCodec: (type & 1) === 1,
      audioCodec: (type & 2) === 2
    },
    codecName: await readString(reader),
    description: await readString(reader),
    information: await readInformation(reader)
  };
}
var AsfContentParseError, ByteCursor, DataType2, TopLevelHeaderObjectToken, HeaderObjectToken, State, FilePropertiesObject, StreamPropertiesObject, HeaderExtensionObject, CodecListObjectHeader, ContentDescriptionObjectState, ExtendedContentDescriptionObjectState, ExtendedStreamPropertiesObjectState, MetadataObjectState, MetadataLibraryObjectState, WmPictureToken;
var init_AsfObject = __esm({
  "node_modules/music-metadata/lib/asf/AsfObject.js"() {
    init_Allocation();
    init_lib();
    init_lib3();
    init_ID3v2Token();
    init_ParseError();
    init_AsfGuid();
    init_AsfUtil();
    AsfContentParseError = class extends makeUnexpectedFileContentError("ASF") {
    };
    ByteCursor = class {
      context;
      data;
      position = 0;
      constructor(buf, off, length, context) {
        this.context = context;
        if (off < 0 || length < 0 || length > buf.length - off) {
          throw new AsfContentParseError(`Truncated ${context}`);
        }
        this.data = buf.subarray(off, off + length);
      }
      get remaining() {
        return this.data.length - this.position;
      }
      require(length, message = `Truncated ${this.context}`) {
        if (length > this.remaining) {
          throw new AsfContentParseError(message);
        }
      }
      read(token2) {
        this.require(token2.len);
        const value = token2.get(this.data, this.position);
        this.position += token2.len;
        return value;
      }
      bytes(length, message) {
        this.require(length, message);
        const start = this.position;
        this.position += length;
        return this.data.subarray(start, this.position);
      }
    };
    DataType2 = {
      /**
       * Unicode string. The data consists of a sequence of Unicode characters.
       */
      UnicodeString: 0,
      /**
       * BYTE array. The type of data is implementation-specific.
       */
      ByteArray: 1,
      /**
       * BOOL. The data is 2 bytes long and should be interpreted as a 16-bit unsigned integer. Only 0x0000 or 0x0001 are permitted values.
       */
      Bool: 2,
      /**
       * DWORD. The data is 4 bytes long and should be interpreted as a 32-bit unsigned integer.
       */
      DWord: 3,
      /**
       * QWORD. The data is 8 bytes long and should be interpreted as a 64-bit unsigned integer.
       */
      QWord: 4,
      /**
       * WORD. The data is 2 bytes long and should be interpreted as a 16-bit unsigned integer.
       */
      Word: 5
    };
    TopLevelHeaderObjectToken = {
      len: 30,
      get: (buf, off) => {
        const base = HeaderObjectToken.get(buf, off);
        if (base.objectSize < TopLevelHeaderObjectToken.len) {
          throw new AsfContentParseError(`Invalid ASF top-level header object size: ${base.objectSize}`);
        }
        return {
          ...base,
          numberOfHeaderObjects: UINT32_LE.get(buf, off + 24)
          // reserved: 2 bytes
        };
      }
    };
    HeaderObjectToken = {
      len: 24,
      get: (buf, off) => {
        const objectSize2 = UINT64_LE.get(buf, off + 16);
        if (objectSize2 < BigInt(HeaderObjectToken.len) || objectSize2 > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new AsfContentParseError(`Invalid ASF header object size: ${objectSize2}`);
        }
        const header2 = {
          objectId: AsfGuid.fromBin(buf, off),
          objectSize: Number(objectSize2)
        };
        return header2;
      }
    };
    State = class {
      len;
      constructor(header2) {
        this.len = header2.objectSize - HeaderObjectToken.len;
      }
      postProcessTag(tags, name, valueType, data2) {
        if (name === "WM/Picture") {
          tags.push({ id: name, value: WmPictureToken.fromBuffer(data2) });
        } else {
          const parseAttr = getParserForAttr(valueType);
          if (!parseAttr) {
            throw new AsfContentParseError(`unexpected value headerType: ${valueType}`);
          }
          const buffer = data2;
          const minimumLength = valueType === DataType2.QWord ? 8 : valueType === DataType2.DWord ? 4 : valueType === DataType2.Bool || valueType === DataType2.Word ? 2 : 0;
          if (buffer.length < minimumLength) {
            throw new AsfContentParseError(`Truncated ASF attribute ${name} of type ${valueType}`);
          }
          tags.push({ id: name, value: parseAttr(buffer) });
        }
      }
    };
    FilePropertiesObject = class extends State {
      static guid = AsfGuid.FilePropertiesObject;
      get(buf, off) {
        const flags = UINT32_LE.get(buf, off + 64);
        return {
          fileId: AsfGuid.fromBin(buf, off),
          fileSize: UINT64_LE.get(buf, off + 16),
          creationDate: UINT64_LE.get(buf, off + 24),
          dataPacketsCount: UINT64_LE.get(buf, off + 32),
          playDuration: UINT64_LE.get(buf, off + 40),
          sendDuration: UINT64_LE.get(buf, off + 48),
          preroll: UINT64_LE.get(buf, off + 56),
          flags: {
            broadcast: (flags & 1) !== 0,
            seekable: (flags & 2) !== 0
          },
          // flagsNumeric: Token.UINT32_LE.get(buf, off + 64),
          minimumDataPacketSize: UINT32_LE.get(buf, off + 68),
          maximumDataPacketSize: UINT32_LE.get(buf, off + 72),
          maximumBitrate: UINT32_LE.get(buf, off + 76)
        };
      }
    };
    StreamPropertiesObject = class extends State {
      static guid = AsfGuid.StreamPropertiesObject;
      get(buf, off) {
        const available = Math.min(this.len, buf.length - off);
        if (available < 54) {
          throw new AsfContentParseError("Truncated Stream Properties Object");
        }
        const typeSpecificSize = UINT32_LE.get(buf, off + 40);
        const correctionSize = UINT32_LE.get(buf, off + 44);
        if (typeSpecificSize + correctionSize > available - 54) {
          throw new AsfContentParseError("ASF stream data exceeds Stream Properties Object payload");
        }
        const result = {
          streamType: AsfGuid.decodeMediaType(AsfGuid.fromBin(buf, off)),
          errorCorrectionType: AsfGuid.fromBin(buf, off + 16),
          streamNumber: UINT16_LE.get(buf, off + 48) & 127
        };
        const data2 = off + 54;
        if (result.streamType === "audio" && typeSpecificSize >= 16) {
          result.codecId = `0x${UINT16_LE.get(buf, data2).toString(16).padStart(4, "0")}`;
          result.audio = {
            channels: UINT16_LE.get(buf, data2 + 2),
            samplingFrequency: UINT32_LE.get(buf, data2 + 4)
          };
          const bitDepth = UINT16_LE.get(buf, data2 + 14);
          if (bitDepth > 0) {
            result.audio.bitDepth = bitDepth;
          }
          const bytesPerSecond = UINT32_LE.get(buf, data2 + 8);
          if (bytesPerSecond > 0) {
            result.bitrate = bytesPerSecond * 8;
          }
        } else if (result.streamType === "video" && typeSpecificSize >= 11) {
          result.video = {
            pixelWidth: UINT32_LE.get(buf, data2),
            pixelHeight: UINT32_LE.get(buf, data2 + 4)
          };
          const formatSize = UINT16_LE.get(buf, data2 + 9);
          if (formatSize > typeSpecificSize - 11) {
            throw new AsfContentParseError("ASF video format data exceeds stream data");
          }
          if (formatSize >= 20) {
            result.codecId = new StringType(4, "ascii").get(buf, data2 + 27);
          }
        }
        return result;
      }
    };
    HeaderExtensionObject = class {
      static guid = AsfGuid.HeaderExtensionObject;
      len;
      constructor() {
        this.len = 22;
      }
      get(buf, off) {
        if (off < 0 || this.len > buf.length - off) {
          throw new AsfContentParseError("Truncated Header Extension Object");
        }
        const view = new DataView(buf.buffer, buf.byteOffset + off, this.len);
        return {
          reserved1: AsfGuid.fromBin(buf, off),
          reserved2: view.getUint16(16, true),
          extensionDataSize: view.getUint32(18, true)
        };
      }
    };
    CodecListObjectHeader = {
      len: 20,
      get: (buf, off) => {
        const view = new DataView(buf.buffer, off);
        return {
          entryCount: view.getUint16(16, true)
        };
      }
    };
    ContentDescriptionObjectState = class _ContentDescriptionObjectState extends State {
      static guid = AsfGuid.ContentDescriptionObject;
      static contentDescTags = ["Title", "Author", "Copyright", "Description", "Rating"];
      get(buf, off) {
        const cursor = new ByteCursor(buf, off, this.len, "Content Description Object");
        const lengths = cursor.bytes(10, "Truncated Content Description Object");
        const tags = [];
        for (const [i, tagName] of _ContentDescriptionObjectState.contentDescTags.entries()) {
          const length = UINT16_LE.get(lengths, i * 2);
          const value = cursor.bytes(length, `${tagName} length ${length} exceeds Content Description payload`);
          if (length > 0) {
            tags.push({ id: tagName, value: parseUnicodeAttr(value) });
          }
        }
        return tags;
      }
    };
    ExtendedContentDescriptionObjectState = class extends State {
      static guid = AsfGuid.ExtendedContentDescriptionObject;
      get(buf, off) {
        const cursor = new ByteCursor(buf, off, this.len, "Extended Content Description Object");
        const tags = [];
        const attrCount = cursor.read(UINT16_LE);
        if (attrCount > cursor.remaining / 6) {
          throw new AsfContentParseError("Extended Content Description count exceeds payload");
        }
        for (let i = 0; i < attrCount; i += 1) {
          cursor.require(6, "Truncated Extended Content Description record");
          const nameLen = cursor.read(UINT16_LE);
          cursor.require(nameLen + 4, "Extended Content Description name exceeds payload");
          const name = parseUnicodeAttr(cursor.bytes(nameLen, "Extended Content Description name exceeds payload"));
          const valueType = cursor.read(UINT16_LE);
          const valueLen = cursor.read(UINT16_LE);
          const value = cursor.bytes(valueLen, "Extended Content Description value exceeds payload");
          this.postProcessTag(tags, name, valueType, value);
        }
        return tags;
      }
    };
    ExtendedStreamPropertiesObjectState = class extends State {
      static guid = AsfGuid.ExtendedStreamPropertiesObject;
      get(buf, off) {
        const end = off + Math.min(this.len, buf.length - off);
        if (end - off < 64) {
          throw new AsfContentParseError("Truncated Extended Stream Properties Object");
        }
        const flags = UINT32_LE.get(buf, off + 44);
        const result = {
          startTime: UINT64_LE.get(buf, off),
          endTime: UINT64_LE.get(buf, off + 8),
          dataBitrate: UINT32_LE.get(buf, off + 16),
          bufferSize: UINT32_LE.get(buf, off + 20),
          initialBufferFullness: UINT32_LE.get(buf, off + 24),
          alternateDataBitrate: UINT32_LE.get(buf, off + 28),
          alternateBufferSize: UINT32_LE.get(buf, off + 32),
          alternateInitialBufferFullness: UINT32_LE.get(buf, off + 36),
          maximumObjectSize: UINT32_LE.get(buf, off + 40),
          flags: {
            reliableFlag: (flags & 1) !== 0,
            seekableFlag: (flags & 2) !== 0,
            resendLiveCleanpointsFlag: (flags & 8) !== 0
          },
          streamNumber: UINT16_LE.get(buf, off + 48) & 127,
          streamLanguageId: UINT16_LE.get(buf, off + 50),
          averageTimePerFrame: Number(UINT64_LE.get(buf, off + 52)),
          streamNameCount: UINT16_LE.get(buf, off + 60),
          payloadExtensionSystems: UINT16_LE.get(buf, off + 62),
          streamNames: [],
          streamPropertiesObject: null
        };
        let cursor = off + 64;
        const requireBytes = (length) => {
          if (length > end - cursor) {
            throw new AsfContentParseError("ASF extended stream data exceeds object payload");
          }
        };
        for (let index = 0; index < result.streamNameCount; ++index) {
          requireBytes(4);
          const language = UINT16_LE.get(buf, cursor);
          const length = UINT16_LE.get(buf, cursor + 2);
          cursor += 4;
          requireBytes(length);
          result.streamNames.push({
            streamLanguageId: language,
            streamName: parseUnicodeAttr(buf.subarray(cursor, cursor + length))
          });
          cursor += length;
        }
        for (let index = 0; index < result.payloadExtensionSystems; ++index) {
          requireBytes(22);
          const length = UINT32_LE.get(buf, cursor + 18);
          cursor += 22;
          requireBytes(length);
          cursor += length;
        }
        if (cursor < end) {
          requireBytes(HeaderObjectToken.len);
          const header2 = HeaderObjectToken.get(buf, cursor);
          if (!header2.objectId.equals(AsfGuid.StreamPropertiesObject) || header2.objectSize !== end - cursor) {
            throw new AsfContentParseError("Invalid embedded ASF Stream Properties Object");
          }
          result.streamPropertiesObject = new StreamPropertiesObject(header2).get(buf, cursor + HeaderObjectToken.len);
        }
        return result;
      }
    };
    MetadataObjectState = class extends State {
      static guid = AsfGuid.MetadataObject;
      get(uint8Array, off) {
        const cursor = new ByteCursor(uint8Array, off, this.len, "Metadata Object");
        const tags = [];
        const descriptionRecordsCount = cursor.read(UINT16_LE);
        if (descriptionRecordsCount > cursor.remaining / 12) {
          throw new AsfContentParseError("Metadata record count exceeds payload");
        }
        for (let i = 0; i < descriptionRecordsCount; i += 1) {
          cursor.require(12, "Truncated Metadata record header");
          cursor.read(UINT32_LE);
          const nameLen = cursor.read(UINT16_LE);
          const dataType = cursor.read(UINT16_LE);
          const dataLen = cursor.read(UINT32_LE);
          const name = parseUnicodeAttr(cursor.bytes(nameLen, "Metadata name exceeds payload"));
          const data2 = cursor.bytes(dataLen, "Metadata value exceeds payload");
          this.postProcessTag(tags, name, dataType, data2);
        }
        return tags;
      }
    };
    MetadataLibraryObjectState = class extends MetadataObjectState {
      static guid = AsfGuid.MetadataLibraryObject;
    };
    WmPictureToken = class _WmPictureToken {
      static fromBuffer(buffer) {
        const pic = new _WmPictureToken(buffer.length);
        return pic.get(buffer, 0);
      }
      len;
      constructor(len) {
        this.len = len;
      }
      get(buffer, offset) {
        const payload = buffer.subarray(offset, offset + this.len);
        if (payload.length < 5) {
          throw new AsfContentParseError("Truncated ASF picture header");
        }
        const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
        const typeId = view.getUint8(0);
        const size = view.getUint32(1, true);
        let index = 5;
        const readString2 = (field) => {
          const start = index;
          while (index + 2 <= payload.length) {
            const codeUnit = view.getUint16(index, true);
            index += 2;
            if (codeUnit === 0) {
              return new StringType(index - start - 2, "utf-16le").get(payload, start);
            }
          }
          throw new AsfContentParseError(`Unterminated ASF picture ${field}`);
        };
        const format = readString2("MIME type");
        const description = readString2("description");
        return {
          type: AttachedPictureType[typeId],
          format,
          description,
          size,
          data: payload.slice(index)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/asf/AsfParser.js
var AsfParser_exports = {};
__export(AsfParser_exports, {
  AsfParser: () => AsfParser
});
var headerType, AsfParser;
var init_AsfParser = __esm({
  "node_modules/music-metadata/lib/asf/AsfParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_type();
    init_AsfGuid();
    init_AsfObject();
    init_AsfObject();
    headerType = "asf";
    AsfParser = class extends BasicParser {
      streams = /* @__PURE__ */ new Map();
      codecs = [];
      extendedStreams = /* @__PURE__ */ new Map();
      streamBitrates = /* @__PURE__ */ new Map();
      async parse() {
        const header2 = await this.readToken(TopLevelHeaderObjectToken);
        if (!header2.objectId.equals(AsfGuid.HeaderObject)) {
          throw new AsfContentParseError(`expected asf header; but was not found; got: ${header2.objectId.str}`);
        }
        if (header2.numberOfHeaderObjects < 1 || header2.numberOfHeaderObjects > 1e4) {
          throw new AsfContentParseError(`Unrealistic number of ASF header objects: ${header2.numberOfHeaderObjects}`);
        }
        await this.parseObjectHeaders(header2.numberOfHeaderObjects, header2.objectSize - TopLevelHeaderObjectToken.len);
        for (const stream of this.streams.values()) {
          const type = stream.streamType === "audio" ? TrackType.audio : stream.streamType === "video" ? TrackType.video : stream.streamType === "command" ? TrackType.control : stream.streamType === "binary" ? TrackType.metadata : void 0;
          const codec = this.codecs.find((codec2) => {
            if (type === TrackType.audio && codec2.type.audioCodec && codec2.information.length >= 2) {
              return stream.codecId === `0x${UINT16_LE.get(codec2.information, 0).toString(16).padStart(4, "0")}`;
            }
            return type === TrackType.video && codec2.type.videoCodec && codec2.information.length >= 4 && stream.codecId === new StringType(4, "ascii").get(codec2.information, 0);
          });
          const track = { id: stream.streamNumber, type };
          const extended = this.extendedStreams.get(stream.streamNumber);
          if (stream.codecId !== void 0) {
            track.codecId = stream.codecId;
          }
          if (codec) {
            track.codecName = codec.codecName;
          }
          if (stream.audio) {
            track.audio = stream.audio;
          }
          if (stream.video) {
            track.video = stream.video;
          }
          if (extended) {
            if (extended.endTime > extended.startTime) {
              track.duration = Number(extended.endTime - extended.startTime) / 1e3;
            }
            const name = extended.streamNames[0]?.streamName;
            if (name) {
              track.name = name;
            }
            if (track.video && extended.averageTimePerFrame > 0) {
              track.video.frameRate = 1e7 / extended.averageTimePerFrame;
            }
          }
          const bitrate = this.streamBitrates.get(stream.streamNumber) ?? (extended && extended.dataBitrate > 0 ? extended.dataBitrate : stream.bitrate);
          if (bitrate !== void 0) {
            track.bitrate = bitrate;
          }
          this.metadata.addStreamInfo(track);
        }
        const audio = [...this.streams.values()].find((stream) => stream.audio)?.audio;
        if (audio) {
          this.metadata.setFormat("sampleRate", audio.samplingFrequency);
          this.metadata.setFormat("numberOfChannels", audio.channels);
          if (audio.bitDepth !== void 0) {
            this.metadata.setFormat("bitsPerSample", audio.bitDepth);
          }
        }
      }
      async parseObjectHeaders(numberOfObjectHeaders, remainingHeaderSize) {
        let tags;
        for (let index = 0; index < numberOfObjectHeaders; ++index) {
          const { header: header2, payloadSize } = await this.readObjectHeader(remainingHeaderSize, "header");
          switch (header2.objectId.str) {
            case FilePropertiesObject.guid.str: {
              this.validateAllocationSize(payloadSize, "File Properties Object");
              const fpo = await this.readToken(new FilePropertiesObject(header2));
              if (!fpo.flags.broadcast) {
                const duration = Number(fpo.playDuration) / 1e7 - Number(fpo.preroll) / 1e3;
                if (Number.isFinite(duration) && duration > 0) {
                  this.metadata.setFormat("duration", duration);
                  this.metadata.setFormat("containerDuration", duration);
                }
              }
              this.metadata.setFormat("bitrate", fpo.maximumBitrate);
              break;
            }
            case StreamPropertiesObject.guid.str: {
              this.validateAllocationSize(payloadSize, "Stream Properties Object");
              const spo = await this.readToken(new StreamPropertiesObject(header2));
              this.metadata.setFormat("container", `ASF/${spo.streamType}`);
              if (spo.streamType === "audio") {
                this.metadata.setFormat("hasAudio", true);
              } else if (spo.streamType === "video") {
                this.metadata.setFormat("hasVideo", true);
              }
              this.streams.set(spo.streamNumber, spo);
              break;
            }
            case HeaderExtensionObject.guid.str: {
              const extensionHeaderToken = new HeaderExtensionObject();
              if (payloadSize < extensionHeaderToken.len) {
                throw new AsfContentParseError(`ASF Header Extension Object payload is too small: ${payloadSize} bytes`);
              }
              const extHeader = await this.readToken(extensionHeaderToken);
              const expectedExtensionSize = payloadSize - extensionHeaderToken.len;
              if (extHeader.extensionDataSize !== expectedExtensionSize) {
                throw new AsfContentParseError(`ASF extension data size ${extHeader.extensionDataSize} does not match enclosing payload size ${expectedExtensionSize}`);
              }
              await this.parseExtensionObject(extHeader.extensionDataSize);
              break;
            }
            case ContentDescriptionObjectState.guid.str:
              this.validateAllocationSize(payloadSize, "Content Description Object");
              tags = await this.readToken(new ContentDescriptionObjectState(header2));
              await this.addTags(tags);
              break;
            case ExtendedContentDescriptionObjectState.guid.str:
              this.validateAllocationSize(payloadSize, "Extended Content Description Object");
              tags = await this.readToken(new ExtendedContentDescriptionObjectState(header2));
              await this.addTags(tags);
              break;
            case AsfGuid.CodecListObject.str: {
              this.validateAllocationSize(payloadSize, "Codec List Object");
              let codecs2;
              try {
                codecs2 = await readCodecEntries(this.tokenizer, payloadSize, Math.min(getMaxMetadataEntries(this.options), getMaxTotalEntries(this.options) - this.codecs.length));
              } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                throw new AsfContentParseError(`Invalid ASF Codec List Object: ${message}`);
              }
              for (const codec of codecs2) {
                this.codecs.push(codec);
              }
              const audioCodecs = codecs2.filter((codec) => codec.type.audioCodec).map((codec) => codec.codecName).join("/");
              this.metadata.setFormat("codec", audioCodecs);
              break;
            }
            case AsfGuid.StreamBitratePropertiesObject.str: {
              if (payloadSize < 2) {
                throw new AsfContentParseError("Truncated Stream Bitrate Properties Object");
              }
              const count = await this.readToken(UINT16_LE);
              if (count * 6 > payloadSize - 2) {
                throw new AsfContentParseError("ASF stream bitrate records exceed object payload");
              }
              for (let index2 = 0; index2 < count; ++index2) {
                const streamNumber = await this.readToken(UINT16_LE) & 127;
                this.streamBitrates.set(streamNumber, await this.readToken(UINT32_LE));
              }
              await this.ignorePayload(payloadSize - 2 - count * 6, "Stream Bitrate Properties Object");
              break;
            }
            case AsfGuid.PaddingObject.str:
              await this.ignorePayload(payloadSize, "Padding Object");
              break;
            default:
              this.metadata.addWarning(`Ignore ASF-Object-GUID: ${header2.objectId.str}`);
              await this.ignorePayload(payloadSize, `object ${header2.objectId.str}`);
          }
          remainingHeaderSize -= header2.objectSize;
        }
        if (remainingHeaderSize !== 0) {
          throw new AsfContentParseError(`ASF header child objects leave ${remainingHeaderSize} payload byte(s) unaccounted`);
        }
      }
      async addTags(tags) {
        for (const { id, value } of tags) {
          await this.metadata.addTag(headerType, id, value);
        }
      }
      async readObjectHeader(remainingSize, containerType) {
        if (remainingSize < HeaderObjectToken.len) {
          throw new AsfContentParseError(`Insufficient ASF ${containerType} data for an object header: ${remainingSize} bytes`);
        }
        const header2 = await this.readToken(HeaderObjectToken);
        if (header2.objectSize > remainingSize) {
          throw new AsfContentParseError(`ASF ${containerType} object size ${header2.objectSize} exceeds remaining ${containerType} payload size ${remainingSize}`);
        }
        return {
          header: header2,
          payloadSize: this.validatePayloadAvailability(header2, `${containerType} object`)
        };
      }
      validatePayloadAvailability(header2, objectType) {
        const payloadSize = header2.objectSize - HeaderObjectToken.len;
        const fileSize = this.tokenizer.fileInfo.size;
        if (fileSize !== void 0) {
          const available = fileSize - this.tokenizer.position;
          if (payloadSize > available) {
            throw new AsfContentParseError(`ASF ${objectType} payload size ${payloadSize} exceeds available input size ${available}`);
          }
        }
        return payloadSize;
      }
      validateAllocationSize(payloadSize, objectType) {
        validateAllocation(payloadSize, this.options, (message) => new AsfContentParseError(`ASF ${objectType}: ${message}`));
      }
      async ignorePayload(payloadSize, objectType) {
        let ignored;
        try {
          ignored = await this.tokenizer.ignore(payloadSize);
        } catch (error) {
          if (error instanceof EndOfStreamError) {
            throw new AsfContentParseError(`Unexpected end of ASF ${objectType}`);
          }
          throw error;
        }
        if (ignored !== payloadSize) {
          throw new AsfContentParseError(`Unexpected end of ASF ${objectType}; missing ${payloadSize - ignored} bytes`);
        }
      }
      async parseExtensionObject(extensionSize) {
        while (extensionSize > 0) {
          const { header: header2, payloadSize } = await this.readObjectHeader(extensionSize, "extension");
          switch (header2.objectId.str) {
            case ExtendedStreamPropertiesObjectState.guid.str: {
              this.validateAllocationSize(payloadSize, "Extended Stream Properties Object");
              const extended = await this.readToken(new ExtendedStreamPropertiesObjectState(header2));
              this.extendedStreams.set(extended.streamNumber, extended);
              if (extended.streamPropertiesObject) {
                const stream = extended.streamPropertiesObject;
                this.streams.set(stream.streamNumber, stream);
                this.metadata.setFormat("container", `ASF/${stream.streamType}`);
              }
              break;
            }
            case MetadataObjectState.guid.str: {
              this.validateAllocationSize(payloadSize, "Metadata Object");
              const moTags = await this.readToken(new MetadataObjectState(header2));
              await this.addTags(moTags);
              break;
            }
            case MetadataLibraryObjectState.guid.str: {
              this.validateAllocationSize(payloadSize, "Metadata Library Object");
              const mlTags = await this.readToken(new MetadataLibraryObjectState(header2));
              await this.addTags(mlTags);
              break;
            }
            case AsfGuid.PaddingObject.str:
              await this.ignorePayload(payloadSize, "extension Padding Object");
              break;
            case AsfGuid.CompatibilityObject.str:
              await this.ignorePayload(payloadSize, "Compatibility Object");
              break;
            case AsfGuid.ASF_Index_Placeholder_Object.str:
              await this.ignorePayload(payloadSize, "Index Placeholder Object");
              break;
            default:
              this.metadata.addWarning(`Ignore ASF-Object-GUID: ${header2.objectId.str}`);
              await this.ignorePayload(payloadSize, `extension object ${header2.objectId.str}`);
              break;
          }
          extensionSize -= header2.objectSize;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/asf/AsfLoader.js
var asfParser, asfParserLoader;
var init_AsfLoader = __esm({
  "node_modules/music-metadata/lib/asf/AsfLoader.js"() {
    asfParserLoader = {
      parserType: "asf",
      extensions: [".asf", ".wma", ".wmv"],
      mimeTypes: ["audio/ms-wma", "video/ms-wmv", "audio/ms-asf", "video/ms-asf", "application/vnd.ms-asf"],
      async load() {
        asfParser ??= (await Promise.resolve().then(() => (init_AsfParser(), AsfParser_exports))).AsfParser;
        return asfParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/caf/CafToken.js
function varIntsPerPacket(desc) {
  return (desc.bytesPerPacket === 0 ? 1 : 0) + (desc.framesPerPacket === 0 ? 1 : 0);
}
function decodePacketTableEntries(body2, desc, numberPackets) {
  const expected = numberPackets * varIntsPerPacket(desc);
  if (expected === 0) {
    return 0;
  }
  if (expected > body2.length) {
    throw new CafContentError(`Packet Table data section holds ${body2.length} byte(s) for ${expected} packet table entries`);
  }
  let offset = 0;
  for (let i = 0; i < expected; ++i) {
    let byte;
    do {
      if (offset >= body2.length) {
        throw new CafContentError("Packet Table data section ends in the middle of a variable length integer");
      }
      byte = body2[offset++];
    } while ((byte & 128) !== 0);
  }
  return offset;
}
function parseChannelDescriptions(body2, count, maxEntries = defaultMaxMetadataEntries) {
  if (count * channelDescriptionLen > body2.length) {
    throw new CafContentError(`Channel Layout chunk declares ${count} description(s) for ${body2.length} byte(s)`);
  }
  if (count > maxEntries) {
    throw new CafContentError(`Channel Layout description count ${count} exceeds entry limit ${maxEntries}`);
  }
  const descriptions = [];
  for (let i = 0; i < count; ++i) {
    const off = i * channelDescriptionLen;
    descriptions.push({
      channelLabel: UINT32_BE.get(body2, off),
      channelFlags: UINT32_BE.get(body2, off + 4),
      coordinates: [
        Float32_BE.get(body2, off + 8),
        Float32_BE.get(body2, off + 12),
        Float32_BE.get(body2, off + 16)
      ]
    });
  }
  return descriptions;
}
function parseInfoEntries(body2, maxEntries = defaultMaxMetadataEntries) {
  const readString2 = (from) => {
    const end = body2.indexOf(0, from);
    if (end < 0) {
      throw new CafContentError("Information chunk contains an unterminated string");
    }
    return { value: textDecode(body2.subarray(from, end), "utf8"), next: end + 1 };
  };
  const numEntries = UINT32_BE.get(body2, 0);
  if (numEntries > maxEntries) {
    throw new CafContentError(`Information entry count ${numEntries} exceeds entry limit ${maxEntries}`);
  }
  const entries = [];
  let offset = 4;
  for (let i = 0; i < numEntries; ++i) {
    const key = readString2(offset);
    const value = readString2(key.next);
    entries.push({ key: key.value, value: value.value });
    offset = value.next;
  }
  return entries;
}
var CafContentError, decodeFourCC, FileHeader, ChunkHeader, AudioDescription, PacketTableHeader, ChannelLayoutHeader, channelDescriptionLen;
var init_CafToken = __esm({
  "node_modules/music-metadata/lib/caf/CafToken.js"() {
    init_lib2();
    init_lib3();
    init_Allocation();
    init_ParseError();
    CafContentError = class extends makeUnexpectedFileContentError("CAF") {
    };
    decodeFourCC = (buf, off) => textDecode(buf.subarray(off, off + 4), "latin1");
    FileHeader = {
      len: 8,
      get: (buf, off) => {
        return {
          fileType: decodeFourCC(buf, off),
          fileVersion: UINT16_BE.get(buf, off + 4),
          fileFlags: UINT16_BE.get(buf, off + 6)
        };
      }
    };
    ChunkHeader = {
      len: 12,
      get: (buf, off) => {
        return {
          chunkType: decodeFourCC(buf, off),
          chunkSize: Number(INT64_BE.get(buf, off + 4))
        };
      }
    };
    AudioDescription = {
      len: 32,
      get: (buf, off) => {
        return {
          sampleRate: Float64_BE.get(buf, off),
          formatId: decodeFourCC(buf, off + 8),
          formatFlags: UINT32_BE.get(buf, off + 12),
          bytesPerPacket: UINT32_BE.get(buf, off + 16),
          framesPerPacket: UINT32_BE.get(buf, off + 20),
          channelsPerFrame: UINT32_BE.get(buf, off + 24),
          bitsPerChannel: UINT32_BE.get(buf, off + 28)
        };
      }
    };
    PacketTableHeader = {
      len: 24,
      get: (buf, off) => {
        return {
          numberPackets: Number(INT64_BE.get(buf, off)),
          numberValidFrames: Number(INT64_BE.get(buf, off + 8)),
          primingFrames: INT32_BE.get(buf, off + 16),
          remainderFrames: INT32_BE.get(buf, off + 20)
        };
      }
    };
    ChannelLayoutHeader = {
      len: 12,
      get: (buf, off) => {
        return {
          channelLayoutTag: UINT32_BE.get(buf, off),
          channelBitmap: UINT32_BE.get(buf, off + 4),
          numberChannelDescriptions: UINT32_BE.get(buf, off + 8)
        };
      }
    };
    channelDescriptionLen = 20;
  }
});

// node_modules/music-metadata/lib/caf/CafParser.js
var CafParser_exports = {};
__export(CafParser_exports, {
  CafParser: () => CafParser
});
var codecByFormatId, editCountLen, numEntriesLen, CafParser;
var init_CafParser = __esm({
  "node_modules/music-metadata/lib/caf/CafParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_CafToken();
    init_CafToken();
    codecByFormatId = {
      lpcm: { codec: "PCM", lossless: true },
      ima4: { codec: "IMA4 ADPCM", lossless: false },
      alac: { codec: "ALAC", lossless: true },
      flac: { codec: "FLAC", lossless: true },
      ulaw: { codec: "ITU-T G.711 mu-law", lossless: false },
      alaw: { codec: "ITU-T G.711 A-law", lossless: false },
      ".mp1": { codec: "MPEG-1 Layer I", lossless: false },
      ".mp2": { codec: "MPEG-1 Layer II", lossless: false },
      ".mp3": { codec: "MPEG-1 Layer III", lossless: false },
      "aac ": { codec: "AAC", lossless: false },
      aace: { codec: "AAC", lossless: false },
      aacf: { codec: "AAC", lossless: false },
      aacg: { codec: "AAC", lossless: false },
      aach: { codec: "AAC", lossless: false },
      aacl: { codec: "AAC", lossless: false },
      aacp: { codec: "AAC", lossless: false }
    };
    editCountLen = 4;
    numEntriesLen = 4;
    CafParser = class extends BasicParser {
      desc;
      packetTable;
      dataBytes;
      expectedFirstChunk = true;
      reachedEndOfFile = false;
      async parse() {
        const header2 = await this.tokenizer.readToken(FileHeader);
        if (header2.fileType !== "caff") {
          throw new CafContentError(`Invalid file-type, expected 'caff', found '${header2.fileType}'`);
        }
        this.metadata.setFormat("container", "CAF");
        this.metadata.setAudioOnly();
        while (!this.reachedEndOfFile && !this.endOfFileReached()) {
          let chunkHeader;
          try {
            chunkHeader = await this.tokenizer.readToken(ChunkHeader);
          } catch (error) {
            if (error instanceof EndOfStreamError) {
              break;
            }
            throw error;
          }
          if (this.expectedFirstChunk) {
            this.expectedFirstChunk = false;
            if (chunkHeader.chunkType !== "desc") {
              throw new CafContentError(`Expected an Audio Description chunk, found '${chunkHeader.chunkType}'`);
            }
          }
          await this.readChunk(chunkHeader);
        }
        if (!this.desc) {
          throw new CafContentError("Missing Audio Description chunk");
        }
        this.applyDerivedFormat();
      }
      endOfFileReached() {
        const { size } = this.tokenizer.fileInfo;
        return size !== void 0 && size - this.tokenizer.position < ChunkHeader.len;
      }
      async readChunk(header2) {
        switch (header2.chunkType) {
          case "desc":
            return this.readAudioDescription(header2.chunkSize);
          case "pakt":
            return this.readPacketTable(header2.chunkSize);
          case "data":
            return this.readAudioData(header2.chunkSize);
          case "info":
            return this.readInfo(header2.chunkSize);
          case "chan":
            return this.readChannelLayout(header2.chunkSize);
          default:
            return this.skipUnknownChunk(header2.chunkSize);
        }
      }
      async readAudioDescription(chunkSize) {
        if (chunkSize < AudioDescription.len) {
          throw new CafContentError(`Audio Description chunk size ${chunkSize} is smaller than ${AudioDescription.len}`);
        }
        this.desc = await this.tokenizer.readToken(AudioDescription);
        await this.tokenizer.ignore(chunkSize - AudioDescription.len);
        this.applyAudioDescription(this.desc);
      }
      applyAudioDescription(desc) {
        this.metadata.setFormat("sampleRate", desc.sampleRate);
        this.metadata.setFormat("numberOfChannels", desc.channelsPerFrame);
        if (desc.bitsPerChannel > 0) {
          this.metadata.setFormat("bitsPerSample", desc.bitsPerChannel);
        }
        const codec = codecByFormatId[desc.formatId];
        this.metadata.setFormat("codec", codec ? codec.codec : desc.formatId);
        if (codec) {
          this.metadata.setFormat("lossless", codec.lossless);
        }
      }
      async readPacketTable(chunkSize) {
        const desc = this.desc;
        if (!desc) {
          throw new CafContentError("Packet Table chunk found before the Audio Description chunk");
        }
        if (chunkSize < PacketTableHeader.len) {
          throw new CafContentError(`Packet Table chunk size ${chunkSize} is smaller than ${PacketTableHeader.len}`);
        }
        this.validateChunkAvailability(chunkSize, "Packet Table");
        const packetTable = await this.tokenizer.readToken(PacketTableHeader);
        const body2 = await this.readChunkBody(chunkSize - PacketTableHeader.len, "Packet Table");
        decodePacketTableEntries(body2, desc, packetTable.numberPackets);
        this.packetTable = packetTable;
      }
      async readAudioData(chunkSize) {
        if (chunkSize >= 0 && chunkSize < editCountLen) {
          throw new CafContentError(`Audio Data chunk size ${chunkSize} is too small to hold mEditCount`);
        }
        if (chunkSize >= 0) {
          this.validateChunkAvailability(chunkSize, "Audio Data");
        }
        if (await this.tokenizer.ignore(editCountLen) !== editCountLen) {
          throw new EndOfStreamError();
        }
        if (chunkSize === -1) {
          this.reachedEndOfFile = true;
          const { size } = this.tokenizer.fileInfo;
          if (size !== void 0) {
            this.dataBytes = size - this.tokenizer.position;
            await this.tokenizer.ignore(this.dataBytes);
            return;
          }
          if (!this.options.duration) {
            return;
          }
          const desc = this.desc;
          if (!desc || desc.sampleRate <= 0 || this.deriveFrameCount(desc) !== void 0 || desc.bytesPerPacket <= 0 || desc.framesPerPacket <= 0) {
            return;
          }
          this.dataBytes = await this.readToPhysicalEof();
          return;
        }
        const dataBytes = chunkSize - editCountLen;
        if (await this.tokenizer.ignore(dataBytes) !== dataBytes) {
          throw new EndOfStreamError();
        }
        this.dataBytes = dataBytes;
      }
      /**
       * Consume the remaining input, counting bytes until physical end-of-stream.
       * Only needed for duration recovery when neither the data chunk nor the input declares a size.
       */
      async readToPhysicalEof() {
        const buffer = new Uint8Array(64 * 1024);
        let bytes = 0;
        for (; ; ) {
          const read2 = await this.tokenizer.readBuffer(buffer, { mayBeLess: true });
          if (read2 === 0) {
            return bytes;
          }
          bytes += read2;
        }
      }
      async readInfo(chunkSize) {
        if (chunkSize < numEntriesLen) {
          throw new CafContentError(`Information chunk size ${chunkSize} is too small to hold mNumEntries`);
        }
        const body2 = await this.readChunkBody(chunkSize, "Information");
        const entries = parseInfoEntries(body2, getMaxMetadataEntries(this.options));
        for (const { key, value } of entries) {
          if (["artist", "composer", "lyricist", "genre"].includes(key)) {
            let count = 1;
            for (let offset = value.indexOf(","); offset >= 0; offset = value.indexOf(",", offset + 1)) {
              ++count;
            }
            if (count > getMaxMetadataEntries(this.options)) {
              throw new CafContentError(`Comma-separated value count ${count} exceeds entry limit ${getMaxMetadataEntries(this.options)}`);
            }
          }
          await this.metadata.addTag("CAF", key, value);
        }
      }
      async readChannelLayout(chunkSize) {
        if (chunkSize < ChannelLayoutHeader.len) {
          throw new CafContentError(`Channel Layout chunk size ${chunkSize} is smaller than ${ChannelLayoutHeader.len}`);
        }
        this.validateChunkAvailability(chunkSize, "Channel Layout");
        const header2 = await this.tokenizer.readToken(ChannelLayoutHeader);
        const descriptionLen = header2.numberChannelDescriptions * channelDescriptionLen;
        const bodyLen = ChannelLayoutHeader.len + descriptionLen;
        if (bodyLen > chunkSize) {
          throw new CafContentError(`Channel Layout chunk declares ${header2.numberChannelDescriptions} description(s) which exceed its size of ${chunkSize}`);
        }
        const descriptions = descriptionLen > 0 ? parseChannelDescriptions(await this.readChunkBody(descriptionLen, "Channel Layout"), header2.numberChannelDescriptions, getMaxMetadataEntries(this.options)) : [];
        await this.addChannelLayout(header2, descriptions);
        await this.tokenizer.ignore(chunkSize - bodyLen);
      }
      async addChannelLayout(header2, descriptions) {
        await this.metadata.addTag("CAF", "channelLayoutTag", header2.channelLayoutTag);
        await this.metadata.addTag("CAF", "channelLayoutBitmap", header2.channelBitmap);
        if (descriptions.length > 0) {
          await this.metadata.addTag("CAF", "channelLayoutDescriptions", descriptions);
        }
      }
      /**
       * Rejects a whole chunk whose declared size exceeds the remaining input.
       * Only applicable when the total input size is known.
       */
      validateChunkAvailability(chunkSize, chunkType) {
        const { size } = this.tokenizer.fileInfo;
        if (size !== void 0) {
          const available = size - this.tokenizer.position;
          if (chunkSize > available) {
            throw new CafContentError(`${chunkType} chunk size ${chunkSize} exceeds available input size ${available}`);
          }
        }
      }
      /**
       * Reads a chunk body without trusting its declared size.
       * @param chunkSize Declared body size
       * @param chunkType Chunk name for error messages
       */
      async readChunkBody(chunkSize, chunkType) {
        this.validateChunkAvailability(chunkSize, chunkType);
        return this.readToken(new Uint8ArrayType(chunkSize));
      }
      async skipUnknownChunk(chunkSize) {
        if (chunkSize < 0) {
          throw new CafContentError(`Chunk size ${chunkSize} may only be -1 for an Audio Data chunk`);
        }
        await this.tokenizer.ignore(chunkSize);
      }
      // Deferred: the packet table and audio payload may arrive after the description
      applyDerivedFormat() {
        const desc = this.desc;
        if (!desc || desc.sampleRate <= 0) {
          return;
        }
        const frames = this.deriveFrameCount(desc);
        if (frames === void 0) {
          return;
        }
        const duration = frames / desc.sampleRate;
        this.metadata.setFormat("numberOfSamples", frames);
        this.metadata.setFormat("duration", duration);
        if (this.dataBytes !== void 0) {
          this.metadata.setFormat("bitrate", 8 * this.dataBytes / duration);
        }
      }
      deriveFrameCount(desc) {
        const packetTable = this.packetTable;
        if (packetTable) {
          if (packetTable.numberValidFrames > 0) {
            return packetTable.numberValidFrames;
          }
        }
        if (desc.bytesPerPacket > 0 && desc.framesPerPacket > 0 && this.dataBytes !== void 0) {
          const frames = Math.floor(this.dataBytes / desc.bytesPerPacket) * desc.framesPerPacket;
          if (frames > 0) {
            return frames;
          }
        }
        return void 0;
      }
    };
  }
});

// node_modules/music-metadata/lib/caf/CafLoader.js
var cafParser, cafParserLoader;
var init_CafLoader = __esm({
  "node_modules/music-metadata/lib/caf/CafLoader.js"() {
    cafParserLoader = {
      parserType: "caf",
      extensions: [".caf", ".caff"],
      mimeTypes: ["audio/caf", "application/caf"],
      async load() {
        cafParser ??= (await Promise.resolve().then(() => (init_CafParser(), CafParser_exports))).CafParser;
        return cafParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/lrc/LyricsParser.js
function isLrc(input) {
  return LRC_LINE_REGEX.test(input);
}
function parseLyrics(input, maxLines = defaultMaxMetadataEntries, maxTextLength = defaultMaxMemoryAllocation) {
  if (isLrc(input)) {
    return parseLrc(input, maxLines, maxTextLength);
  }
  return toUnsyncedLyrics(input);
}
function normalizeLyricsTag(lyrics) {
  return {
    ...lyrics,
    contentType: lyrics.contentType ?? LyricsContentType.lyrics,
    timeStampFormat: lyrics.timeStampFormat ?? TimestampFormat.notSynchronized,
    syncText: lyrics.syncText ?? []
  };
}
function toUnsyncedLyrics(lyrics) {
  return {
    contentType: LyricsContentType.lyrics,
    timeStampFormat: TimestampFormat.notSynchronized,
    text: lyrics.trim(),
    syncText: []
  };
}
function tagTime(minutes, seconds, fraction) {
  const ms = fraction ? Number.parseInt(fraction.padEnd(3, "0"), 10) : 0;
  return (Number.parseInt(minutes, 10) * 60 + Number.parseInt(seconds, 10)) * 1e3 + ms;
}
function parseWords(text, maxWords) {
  const words = [];
  const addWord = (word) => {
    if (words.length >= maxWords) {
      throw new LyricsContentError("Word count exceeds entry limit");
    }
    words.push(word);
  };
  let timestamp;
  let offset = 0;
  let tagged = false;
  for (const match of text.matchAll(WORD_TIME_TAG_REGEX)) {
    tagged = true;
    if (match.index > offset) {
      addWord({ timestamp, text: text.slice(offset, match.index) });
    }
    timestamp = tagTime(match[1], match[2], match[3]);
    offset = match.index + match[0].length;
  }
  if (!tagged) {
    return;
  }
  if (offset < text.length) {
    addWord({ timestamp, text: text.slice(offset) });
  }
  let start = 0;
  let end = words.length;
  while (start < end && words[start].text.trim() === "") {
    ++start;
  }
  while (end > start && words[end - 1].text.trim() === "") {
    --end;
  }
  const line = words.slice(start, end);
  if (line.length > 0) {
    line[0].text = line[0].text.trimStart();
    line[line.length - 1].text = line[line.length - 1].text.trimEnd();
  }
  return line;
}
function parseLrc(lrcString, maxLines = defaultMaxMetadataEntries, maxTextLength = defaultMaxMemoryAllocation, wordTimes = false) {
  let lineCount = 1;
  for (let offset = 0; offset < lrcString.length; ++offset) {
    const char = lrcString.charCodeAt(offset);
    if (char === 10 || char === 13 && lrcString.charCodeAt(offset + 1) !== 10) {
      ++lineCount;
    }
  }
  if (lineCount > maxLines) {
    throw new LyricsContentError(`Line count ${lineCount} exceeds entry limit ${maxLines}`);
  }
  const entries = [];
  const leading = [];
  let repeatedLines = false;
  let entryCount = 0;
  let hasWords = false;
  let textLength2 = 0;
  let textLineCount = 0;
  const addLine = (text) => {
    textLength2 += text.length + (textLineCount++ > 0 ? 1 : 0);
    if (textLength2 > maxTextLength) {
      throw new LyricsContentError(`Lyrics text length exceeds allocation limit ${maxTextLength}`);
    }
  };
  for (const line of lrcString.split(LINE_BREAK_REGEX)) {
    const match = line.match(LEADING_TIME_TAGS_REGEX);
    if (!match) {
      const text = line.trim();
      if (text.length > 0 && !ID_TAG_REGEX.test(text)) {
        addLine(text);
        (entries.length > 0 ? entries[entries.length - 1].untimed : leading).push(text);
      }
      continue;
    }
    const source = line.slice(match[0].length).trim();
    let tagCount = 0;
    const lineWords = wordTimes ? parseWords(source, maxLines - entryCount) : void 0;
    for (const [, minutes, seconds, fraction] of match[1].matchAll(TIME_TAG_REGEX)) {
      const lineTime = tagTime(minutes, seconds, fraction);
      entryCount += lineWords?.length || 1;
      if (entryCount > maxLines) {
        throw new LyricsContentError(`Line count ${entryCount} exceeds entry limit ${maxLines}`);
      }
      const words = lineWords?.map((word) => ({ timestamp: word.timestamp ?? lineTime, text: word.text }));
      const text = words ? words.map((word) => word.text).join("") : source;
      addLine(text);
      entries.push({ timestamp: words?.[0]?.timestamp ?? lineTime, text, untimed: [], ...words && { words } });
      hasWords ||= words !== void 0;
      ++tagCount;
    }
    repeatedLines ||= tagCount > 1;
  }
  if (repeatedLines) {
    entries.sort((a, b) => a.timestamp - b.timestamp);
  }
  const textLines = leading;
  const syncText = [];
  for (const { timestamp, text, untimed, words } of entries) {
    if (hasWords) {
      const lineBreak = syncText.length > 0 ? "\n" : "";
      const parts = words?.length ? words : [{ timestamp, text }];
      parts.forEach((word, index) => {
        syncText.push({ timestamp: word.timestamp, text: index === 0 ? lineBreak + word.text : word.text });
      });
    } else {
      syncText.push({ timestamp, text });
    }
    textLines.push(text);
    for (const line of untimed) {
      textLines.push(line);
    }
  }
  if (hasWords && entries.length === 1 && syncText.length > 1) {
    syncText[syncText.length - 1].text += "\n";
  }
  return {
    contentType: LyricsContentType.lyrics,
    timeStampFormat: TimestampFormat.milliseconds,
    text: textLines.join("\n"),
    syncText
  };
}
var TIME_TAG, LRC_LINE_REGEX, LINE_BREAK_REGEX, LEADING_TIME_TAGS_REGEX, TIME_TAG_REGEX, WORD_TIME_TAG_REGEX, ID_TAG_REGEX, LyricsContentError;
var init_LyricsParser = __esm({
  "node_modules/music-metadata/lib/lrc/LyricsParser.js"() {
    init_Allocation();
    init_ParseError();
    init_type();
    TIME_TAG = "\\[\\d{1,3}:\\d{2}(?:[.:]\\d{1,3})?]";
    LRC_LINE_REGEX = new RegExp(`(?:^\\uFEFF?|[\\r\\n])[ \\t]*${TIME_TAG}`);
    LINE_BREAK_REGEX = /\r\n?|\n/;
    LEADING_TIME_TAGS_REGEX = new RegExp(`^\\uFEFF?[ \\t]*((?:${TIME_TAG}[ \\t]*)+)`);
    TIME_TAG_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?]/g;
    WORD_TIME_TAG_REGEX = /<(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?>/g;
    ID_TAG_REGEX = /^\[(?:al|ar|au|by|id|la|length|lr|offset|re|ti|tool|ve|#):[^\]]*]$/i;
    LyricsContentError = class extends makeUnexpectedFileContentError("lyrics") {
    };
  }
});

// node_modules/music-metadata/lib/wav/OriginationDate.js
function parseOriginationDate(value) {
  const match = /^(\d{4})\D(0[1-9]|1[0-2])\D(0[1-9]|[12]\d|3[01])$/.exec(value);
  return match && match[1] !== "0000" ? match.slice(1).join("-") : void 0;
}
var originationDate;
var init_OriginationDate = __esm({
  "node_modules/music-metadata/lib/wav/OriginationDate.js"() {
    originationDate = { offset: 320, length: 10 };
  }
});

// node_modules/music-metadata/lib/common/Artists.js
function getArtist(common) {
  const { artist, artists } = common;
  const repeated = artists !== void 0 && artists.length > 1 && artists[0] === artist;
  if (artist !== void 0 && !repeated) {
    return artist;
  }
  return artists?.length ? artists.join(", ") : artist;
}
function getArtists(common) {
  return common.artists ?? (common.artist !== void 0 ? [common.artist] : void 0);
}
var init_Artists = __esm({
  "node_modules/music-metadata/lib/common/Artists.js"() {
  }
});

// node_modules/music-metadata/lib/common/GenericTagMapper.js
var CommonTagMapper;
var init_GenericTagMapper = __esm({
  "node_modules/music-metadata/lib/common/GenericTagMapper.js"() {
    CommonTagMapper = class {
      static maxRatingScore = 1;
      static toIntOrNull(str) {
        const cleaned = Number.parseInt(str, 10);
        return Number.isNaN(cleaned) ? null : cleaned;
      }
      // TODO: a string of 1of1 would fail to be converted
      // converts 1/10 to no : 1, of : 10
      // or 1 to no : 1, of : 0
      static normalizeTrack(origVal) {
        const split = origVal.toString().split("/", 2);
        return {
          no: Number.parseInt(split[0], 10) || null,
          of: Number.parseInt(split[1], 10) || null
        };
      }
      tagTypes;
      tagMap;
      constructor(tagTypes, tagMap2) {
        this.tagTypes = tagTypes;
        this.tagMap = tagMap2;
      }
      /**
       * Process and set common tags
       * write common tags to
       * @param tag Native tag
       * @param warnings Register warnings
       * @return common name
       */
      mapGenericTag(tag, warnings) {
        tag = { id: tag.id, value: tag.value };
        this.postMap(tag, warnings);
        const id = this.getCommonName(tag.id);
        if (id) {
          return { id, value: tag.value };
        }
        const name = this.getCustomName(tag);
        return name === void 0 ? null : { id: "customTags", value: { name, value: tag.value } };
      }
      /**
       * Name of a text tag which is defined by a user or an application, and maps to no other common tag
       * @param tag Native tag which has no common name
       * @return Name of the custom tag, undefined if the native tag is not a custom text tag
       */
      getCustomName(_tag) {
        return void 0;
      }
      /**
       * Convert native tag key to common tag key
       * @param tag Native header tag
       * @return common tag name (alias)
       */
      getCommonName(tag) {
        return Object.hasOwn(this.tagMap, tag) ? this.tagMap[tag] : void 0;
      }
      /**
       * Handle post mapping exceptions / correction
       * @param tag Tag e.g. {"©alb", "Buena Vista Social Club")
       * @param warnings Used to register warnings
       */
      postMap(_tag, _warnings) {
        return;
      }
    };
  }
});

// node_modules/music-metadata/lib/aiff/AiffTagMap.js
var tagMap, AiffTagMapper;
var init_AiffTagMap = __esm({
  "node_modules/music-metadata/lib/aiff/AiffTagMap.js"() {
    init_GenericTagMapper();
    tagMap = {
      NAME: "title",
      AUTH: "artist",
      "(c) ": "copyright",
      ANNO: "comments"
    };
    AiffTagMapper = class extends CommonTagMapper {
      constructor() {
        super(["AIFF"], tagMap);
      }
    };
  }
});

// node_modules/music-metadata/lib/common/CaseInsensitiveTagMap.js
function normalizeMap(tagMap2) {
  const cached = normalizedMaps.get(tagMap2);
  if (cached) {
    return cached;
  }
  const upperCaseMap = /* @__PURE__ */ Object.create(null);
  for (const [tag, commonName] of Object.entries(tagMap2)) {
    upperCaseMap[tag.toUpperCase()] = commonName;
  }
  normalizedMaps.set(tagMap2, Object.freeze(upperCaseMap));
  return upperCaseMap;
}
var normalizedMaps, CaseInsensitiveTagMap;
var init_CaseInsensitiveTagMap = __esm({
  "node_modules/music-metadata/lib/common/CaseInsensitiveTagMap.js"() {
    init_GenericTagMapper();
    normalizedMaps = /* @__PURE__ */ new WeakMap();
    CaseInsensitiveTagMap = class extends CommonTagMapper {
      constructor(tagTypes, tagMap2) {
        super(tagTypes, normalizeMap(tagMap2));
      }
      /**
       * @tag  Native header tag
       * @return common tag name (alias)
       */
      getCommonName(tag) {
        return super.getCommonName(tag.toUpperCase());
      }
    };
  }
});

// node_modules/music-metadata/lib/common/SharedTagMaps.js
function prefixTags(prefix, tags) {
  const result = {};
  for (const [name, field] of Object.entries(tags)) {
    result[prefix + name] = field;
  }
  return result;
}
var musicBrainzDescriptions, musicBrainzIds, replayGainTags, discogsTags;
var init_SharedTagMaps = __esm({
  "node_modules/music-metadata/lib/common/SharedTagMaps.js"() {
    musicBrainzDescriptions = {
      "MusicBrainz Composer Id": "mbComposerId",
      "MusicBrainz Original Artist Id": "mbOriginalArtistId",
      "MusicBrainz Original Album Id": "mbOriginalReleaseId",
      "MusicBrainz Album Status": "releaseStatus",
      "MusicBrainz Album Type": "releaseType",
      /**
       * Release country as documented: https://picard.musicbrainz.org/docs/mappings/#cite_note-0
       */
      "MusicBrainz Album Release Country": "releaseCountry",
      "MusicBrainz Release Track Id": "mbReleaseTrackId",
      "MusicBrainz Album Id": "mbReleaseId",
      "MusicBrainz Artist Id": "mbArtistId",
      "MusicBrainz Album Artist Id": "mbAlbumArtistId",
      "MusicBrainz Release Group Id": "mbReleaseGroupId",
      "MusicBrainz Work Id": "mbWorkId",
      "MusicBrainz Disc Id": "mbDiscId",
      "MusicBrainz TRM Id": "mbTrmId"
    };
    musicBrainzIds = {
      MUSICBRAINZ_COMPOSERID: "mbComposerId",
      MUSICBRAINZ_ORIGINALARTISTID: "mbOriginalArtistId",
      MUSICBRAINZ_ORIGINALALBUMID: "mbOriginalReleaseId",
      MUSICBRAINZ_ALBUMID: "mbReleaseId",
      MUSICBRAINZ_ARTISTID: "mbArtistId",
      MUSICBRAINZ_ALBUMARTISTID: "mbAlbumArtistId",
      MUSICBRAINZ_RELEASEGROUPID: "mbReleaseGroupId",
      MUSICBRAINZ_WORKID: "mbWorkId",
      MUSICBRAINZ_TRMID: "mbTrmId",
      MUSICBRAINZ_DISCID: "mbDiscId"
    };
    replayGainTags = {
      REPLAYGAIN_ALBUM_RANGE: "replayGainAlbumRange",
      REPLAYGAIN_TRACK_RANGE: "replayGainTrackRange",
      REPLAYGAIN_REFERENCE_LOUDNESS: "replayGainReferenceLoudness",
      REPLAYGAIN_TRACK_GAIN: "replayGainTrackGain",
      REPLAYGAIN_TRACK_PEAK: "replayGainTrackPeak",
      REPLAYGAIN_ALBUM_GAIN: "replayGainAlbumGain",
      REPLAYGAIN_ALBUM_PEAK: "replayGainAlbumPeak"
    };
    discogsTags = {
      DISCOGS_ARTIST_ID: "discogsArtistId",
      DISCOGS_ARTISTS: "artists",
      DISCOGS_ARTIST_NAME: "artists",
      DISCOGS_ALBUM_ARTISTS: "albumArtists",
      DISCOGS_CATALOG: "catalogNumber",
      DISCOGS_COUNTRY: "releaseCountry",
      DISCOGS_DATE: "originalDate",
      DISCOGS_LABEL: "labels",
      DISCOGS_LABEL_ID: "discogsLabelId",
      DISCOGS_MASTER_RELEASE_ID: "discogsMasterReleaseId",
      DISCOGS_RATING: "discogsRating",
      DISCOGS_RELEASED: "date",
      DISCOGS_RELEASE_ID: "discogsReleaseId",
      DISCOGS_VOTES: "discogsVotes"
    };
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/VorbisTagMapper.js
var vorbisTagMap, VorbisTagMapper;
var init_VorbisTagMapper = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/VorbisTagMapper.js"() {
    init_GenericTagMapper();
    init_SharedTagMaps();
    vorbisTagMap = {
      ...musicBrainzIds,
      DIRECTOR: "directors",
      ORIGINALFILENAME: "originalFilename",
      ITUNES_CDDB_1: "itunesCddb1",
      ...replayGainTags,
      TECHNICIAN: "technicians",
      LONGDESCRIPTION: "longDescription",
      TVSHOW: "tvShow",
      TVSHOWSORT: "tvShowSort",
      TVSEASON: "tvSeason",
      TVEPISODE: "tvEpisode",
      TVEPISODEID: "tvEpisodeId",
      TVNETWORK: "tvNetwork",
      PODCAST: "podcast",
      PODCASTURL: "podcastUrl",
      GAPLESS: "gapless",
      MUSICIP_FINGERPRINT: "musicIpFingerprint",
      "PERFORMER:INSTRUMENT": "performer:instrument",
      AVERAGELEVEL: "averageLevel",
      PEAKLEVEL: "peakLevel",
      ORIGINALALBUM: "originalAlbum",
      ORIGINALARTIST: "originalArtist",
      CATEGORY: "categories",
      HDVIDEO: "hdVideo",
      KEYWORDS: "keywords",
      MOVEMENTNAME: "movement",
      MOVEMENT: "movement",
      MOVEMENTNUMBER: "movementNumber",
      MOVEMENTTOTAL: "movementTotal",
      PODCASTID: "podcastId",
      SHOWMOVEMENT: "showMovement",
      STIK: "stik",
      PLAYCOUNTER: "playCounter",
      TITLE: "title",
      ARTIST: "artist",
      ARTISTS: "artists",
      ALBUMARTISTS: "albumArtists",
      ALBUMARTIST: "albumArtist",
      "ALBUM ARTIST": "albumArtist",
      ALBUM: "album",
      DATE: "date",
      ORIGINALDATE: "originalDate",
      ORIGINALYEAR: "originalYear",
      RELEASEDATE: "releaseDate",
      RECORDINGDATE: "recordingDate",
      COMMENT: "comments",
      DESCRIPTION: "description",
      TRACKNUMBER: "trackNumber",
      DISCNUMBER: "discNumber",
      GENRE: "genres",
      METADATA_BLOCK_PICTURE: "picture",
      COMPOSER: "composers",
      LYRICS: "lyrics",
      UNSYNCEDLYRICS: "lyrics",
      ALBUMSORT: "albumSort",
      TITLESORT: "titleSort",
      WORK: "work",
      ARTISTSORT: "artistSort",
      ALBUMARTISTSORT: "albumArtistSort",
      COMPOSERSORT: "composerSort",
      LYRICIST: "lyricists",
      WRITER: "writers",
      CONDUCTOR: "conductors",
      PERFORMER: "performer:instrument",
      REMIXER: "remixers",
      ARRANGER: "arrangers",
      ENGINEER: "engineers",
      PRODUCER: "producers",
      DJMIXER: "djMixers",
      MIXER: "mixers",
      LABEL: "labels",
      ORGANIZATION: "labels",
      PUBLISHER: "labels",
      GROUPING: "grouping",
      SUBTITLE: "subtitles",
      DISCSUBTITLE: "discSubtitle",
      TRACKTOTAL: "trackTotal",
      DISCTOTAL: "discTotal",
      COMPILATION: "compilation",
      RATING: "rating",
      BPM: "bpm",
      KEY: "key",
      MOOD: "mood",
      MEDIA: "media",
      CATALOGNUMBER: "catalogNumber",
      RELEASESTATUS: "releaseStatus",
      RELEASETYPE: "releaseType",
      RELEASECOUNTRY: "releaseCountry",
      SCRIPT: "script",
      LANGUAGE: "language",
      COPYRIGHT: "copyright",
      LICENSE: "license",
      ENCODEDBY: "encodedBy",
      ENCODERSETTINGS: "encoderSettings",
      BARCODE: "barcode",
      ISRC: "isrcs",
      ASIN: "asin",
      MUSICBRAINZ_TRACKID: "mbRecordingId",
      MUSICBRAINZ_RELEASETRACKID: "mbReleaseTrackId",
      ACOUSTID_ID: "acoustId",
      ACOUSTID_FINGERPRINT: "acoustIdFingerprint",
      ACOUSTID_ID_FINGERPRINT: "acoustIdFingerprint",
      MUSICIP_PUID: "musicIpPuid",
      FINGERPRINT: "musicIpFingerprint",
      WEBSITE: "website",
      NOTES: "notes",
      TOTALTRACKS: "trackTotal",
      TOTALDISCS: "discTotal",
      // Discogs
      ...discogsTags,
      CATALOGID: "catalogNumber",
      STYLE: "genres",
      //
      // To Sure if these (REPLAYGAIN_MINMAX, REPLAYGAIN_ALBUM_MINMAX & REPLAYGAIN_UNDO) are used for Vorbis:
      REPLAYGAIN_MINMAX: "replayGainTrackMinMax",
      REPLAYGAIN_ALBUM_MINMAX: "replayGainAlbumMinMax",
      REPLAYGAIN_UNDO: "replayGainUndo"
    };
    VorbisTagMapper = class _VorbisTagMapper extends CommonTagMapper {
      hasStandardDate = false;
      static toRating(email, rating, maxScore) {
        return {
          source: email ? email.toLowerCase() : void 0,
          rating: Number.parseFloat(rating) / maxScore * CommonTagMapper.maxRatingScore
        };
      }
      constructor() {
        super(["vorbis"], vorbisTagMap);
      }
      mapGenericTag(tag, warnings) {
        if (tag.id === "FINGERPRINT" && (typeof tag.value !== "string" || !tag.value.startsWith("MusicMagic Fingerprint"))) {
          return null;
        }
        if (tag.id === "DATE") {
          if (typeof tag.value !== "string" || tag.value.trim().length === 0) {
            return null;
          }
          this.hasStandardDate = true;
        } else if (tag.id === "DISCOGS_RELEASED" && this.hasStandardDate) {
          return null;
        }
        return super.mapGenericTag(tag, warnings);
      }
      postMap(tag) {
        if (tag.id === "FINGERPRINT") {
          tag.value = tag.value.slice("MusicMagic Fingerprint".length).trimStart();
        }
        if (tag.id === "RATING") {
          tag.value = _VorbisTagMapper.toRating(void 0, tag.value, 100);
        } else if (tag.id.indexOf("RATING:") === 0) {
          const keys = tag.id.split(":", 2);
          tag.value = _VorbisTagMapper.toRating(keys[1], tag.value, 1);
          tag.id = keys[0];
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/apev2/APEv2TagMapper.js
var apev2TagMap, apev2ReservedCommentDescriptors, APEv2TagMapper;
var init_APEv2TagMapper = __esm({
  "node_modules/music-metadata/lib/apev2/APEv2TagMapper.js"() {
    init_CaseInsensitiveTagMap();
    init_SharedTagMaps();
    init_VorbisTagMapper();
    apev2TagMap = {
      ...musicBrainzIds,
      DIRECTOR: "directors",
      ORIGINALFILENAME: "originalFilename",
      ITUNES_CDDB_1: "itunesCddb1",
      ...replayGainTags,
      Title: "title",
      Artist: "artist",
      Artists: "artists",
      "Album Artist": "albumArtist",
      Key: "key",
      "Original Artist": "originalArtist",
      Originalalbum: "originalAlbum",
      MOVEMENTNAME: "movement",
      MOVEMENT: "movementNumber",
      MOVEMENTNUMBER: "movementNumber",
      MOVEMENTTOTAL: "movementTotal",
      SHOWMOVEMENT: "showMovement",
      "Album Artists": "albumArtists",
      ALBUMARTISTS: "albumArtists",
      Album: "album",
      Year: "date",
      Date: "date",
      Originalyear: "originalYear",
      Originaldate: "originalDate",
      Releasedate: "releaseDate",
      Recordingdate: "recordingDate",
      Comment: "comments",
      Track: "trackNumber",
      Disc: "discNumber",
      DISCNUMBER: "discNumber",
      // ToDo: backwards compatibility', valid tag?
      Genre: "genres",
      "Cover Art (Front)": "picture",
      "Cover Art (Back)": "picture",
      Composer: "composers",
      Lyrics: "lyrics",
      ALBUMSORT: "albumSort",
      TITLESORT: "titleSort",
      WORK: "work",
      ARTISTSORT: "artistSort",
      ALBUMARTISTSORT: "albumArtistSort",
      COMPOSERSORT: "composerSort",
      Lyricist: "lyricists",
      Writer: "writers",
      Conductor: "conductors",
      Performer: "performer:instrument",
      MixArtist: "remixers",
      Arranger: "arrangers",
      Engineer: "engineers",
      Producer: "producers",
      DJMixer: "djMixers",
      Mixer: "mixers",
      Label: "labels",
      Grouping: "grouping",
      Subtitle: "subtitles",
      DiscSubtitle: "discSubtitle",
      Compilation: "compilation",
      BPM: "bpm",
      Mood: "mood",
      Media: "media",
      CatalogNumber: "catalogNumber",
      MUSICBRAINZ_ALBUMSTATUS: "releaseStatus",
      MUSICBRAINZ_ALBUMTYPE: "releaseType",
      RELEASECOUNTRY: "releaseCountry",
      Script: "script",
      Language: "language",
      Copyright: "copyright",
      LICENSE: "license",
      EncodedBy: "encodedBy",
      EncoderSettings: "encoderSettings",
      Barcode: "barcode",
      ISRC: "isrcs",
      ASIN: "asin",
      musicbrainz_trackid: "mbRecordingId",
      musicbrainz_releasetrackid: "mbReleaseTrackId",
      Acoustid_Id: "acoustId",
      ACOUSTID_FINGERPRINT: "acoustIdFingerprint",
      MUSICIP_PUID: "musicIpPuid",
      Weblink: "website",
      MP3GAIN_ALBUM_MINMAX: "replayGainAlbumMinMax",
      MP3GAIN_MINMAX: "replayGainTrackMinMax",
      MP3GAIN_UNDO: "replayGainUndo",
      RATING: "rating"
    };
    apev2ReservedCommentDescriptors = /* @__PURE__ */ new Set(["ITUNPGAP", "ITUNES_CDDB_1"]);
    APEv2TagMapper = class extends CaseInsensitiveTagMap {
      constructor() {
        super(["APEv2"], apev2TagMap);
      }
      postMap(tag) {
        const key = tag.id.toUpperCase();
        if ((key === "COVER ART (FRONT)" || key === "COVER ART (BACK)") && typeof tag.value === "object" && tag.value !== null) {
          tag.value.type = key === "COVER ART (FRONT)" ? "Cover (front)" : "Cover (back)";
        }
        if (key.startsWith("COMMENT ") && !apev2ReservedCommentDescriptors.has(key.slice("COMMENT ".length)) && typeof tag.value === "string") {
          tag.value = { descriptor: tag.id.slice("COMMENT ".length), text: tag.value };
          tag.id = "Comment";
        }
        if (key === "RATING") {
          tag.value = VorbisTagMapper.toRating(void 0, tag.value, 100);
        } else if (key.startsWith("RATING:")) {
          tag.value = VorbisTagMapper.toRating(tag.id.slice("RATING:".length), tag.value, 1);
          tag.id = "RATING";
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/asf/AsfTagMapper.js
var asfTagMap, AsfTagMapper;
var init_AsfTagMapper = __esm({
  "node_modules/music-metadata/lib/asf/AsfTagMapper.js"() {
    init_GenericTagMapper();
    init_SharedTagMaps();
    init_Util();
    asfTagMap = {
      "MusicBrainz/Composer Id": "mbComposerId",
      "MusicBrainz/Original Artist Id": "mbOriginalArtistId",
      "MusicBrainz/Original Album Id": "mbOriginalReleaseId",
      "WM/Director": "directors",
      "WM/OriginalFilename": "originalFilename",
      ...replayGainTags,
      replaygain_album_range: "replayGainAlbumRange",
      replaygain_track_range: "replayGainTrackRange",
      replaygain_reference_loudness: "replayGainReferenceLoudness",
      Title: "title",
      Author: "artist",
      "WM/AlbumArtist": "albumArtist",
      "WM/ALBUMARTISTS": "albumArtists",
      "WM/AlbumArtists": "albumArtists",
      "WM/AlbumTitle": "album",
      "WM/Year": "date",
      // changed to 'year' to 'date' based on Picard mappings; ToDo: check me
      "WM/OriginalReleaseTime": "originalDate",
      "WM/RecordingDate": "recordingDate",
      "WM/OriginalReleaseYear": "originalYear",
      Description: "comments",
      "WM/TrackNumber": "trackNumber",
      TotalTracks: "trackTotal",
      "WM/PartOfSet": "discNumber",
      "WM/Genre": "genres",
      "WM/Composer": "composers",
      "WM/Lyrics_Synchronised": "lyrics",
      "WM/Lyrics": "lyrics",
      "WM/AlbumSortOrder": "albumSort",
      "WM/TitleSortOrder": "titleSort",
      "WM/ArtistSortOrder": "artistSort",
      "WM/AlbumArtistSortOrder": "albumArtistSort",
      "WM/ComposerSortOrder": "composerSort",
      "WM/Writer": "lyricists",
      "WM/Conductor": "conductors",
      "WM/ModifiedBy": "remixers",
      "WM/Engineer": "engineers",
      "WM/Producer": "producers",
      "WM/DJMixer": "djMixers",
      "WM/Mixer": "mixers",
      "WM/Publisher": "labels",
      "WM/ContentGroupDescription": "grouping",
      "WM/SubTitle": "subtitles",
      "WM/SetSubTitle": "discSubtitle",
      replaygain_track_gain: "replayGainTrackGain",
      replaygain_track_peak: "replayGainTrackPeak",
      replaygain_album_gain: "replayGainAlbumGain",
      replaygain_album_peak: "replayGainAlbumPeak",
      "WM/IsCompilation": "compilation",
      "WM/SharedUserRating": "rating",
      POPULARIMETER: "rating",
      "WM/BeatsPerMinute": "bpm",
      "WM/Mood": "mood",
      "WM/Media": "media",
      "WM/CatalogNo": "catalogNumber",
      "MusicBrainz/Album Status": "releaseStatus",
      "MusicBrainz/Album Type": "releaseType",
      "MusicBrainz/Album Release Country": "releaseCountry",
      "WM/Script": "script",
      "WM/Language": "language",
      Copyright: "copyright",
      LICENSE: "license",
      "WM/EncodedBy": "encodedBy",
      "WM/EncodingSettings": "encoderSettings",
      "WM/Barcode": "barcode",
      "WM/ISRC": "isrcs",
      "MusicBrainz/Track Id": "mbRecordingId",
      "MusicBrainz/Release Track Id": "mbReleaseTrackId",
      "MusicBrainz/Album Id": "mbReleaseId",
      "MusicBrainz/Artist Id": "mbArtistId",
      "MusicBrainz/Album Artist Id": "mbAlbumArtistId",
      "MusicBrainz/Release Group Id": "mbReleaseGroupId",
      "MusicBrainz/Work Id": "mbWorkId",
      "MusicBrainz/TRM Id": "mbTrmId",
      "MusicBrainz/Disc Id": "mbDiscId",
      "Acoustid/Id": "acoustId",
      "Acoustid/Fingerprint": "acoustIdFingerprint",
      "MusicIP/PUID": "musicIpPuid",
      "WM/ARTISTS": "artists",
      ARTISTS: "artists",
      "WM/InitialKey": "key",
      ASIN: "asin",
      "WM/Work": "work",
      "WM/AuthorURL": "website",
      "WM/Picture": "picture"
    };
    AsfTagMapper = class _AsfTagMapper extends CommonTagMapper {
      static toRating(rating) {
        const value = typeof rating === "number" ? rating : Number.parseFloat(rating);
        if (!Number.isFinite(value) || value <= 0) {
          return { rating: void 0 };
        }
        return { rating: value / 99 };
      }
      constructor() {
        super(["asf"], asfTagMap);
      }
      postMap(tag, warnings) {
        if (/^replayGain(Track|Album)(Gain|Peak)$/.test(this.getCommonName(tag.id) ?? "")) {
          const value = typeof tag.value === "string" ? tag.value.trim().match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(dB)?$/i) : null;
          const normalized = value ? `${value[1]}${value[2] ? " dB" : ""}` : void 0;
          const ratio = normalized ? toRatio(normalized) : void 0;
          if (!ratio || !Number.isFinite(ratio.ratio) || Number.isNaN(ratio.dB)) {
            warnings.addWarning(`Invalid ASF ReplayGain value for ${tag.id}`);
            tag.id = "";
          } else {
            tag.value = normalized;
          }
        }
        if (tag.id === "WM/Lyrics_Synchronised" && typeof tag.value !== "string") {
          warnings.addWarning("Unsupported binary ASF synchronized lyrics");
          tag.id = "";
        }
        switch (tag.id) {
          case "POPULARIMETER": {
            const [email, rating] = tag.value.split("|", 2);
            const value = Number(rating);
            const valid = /^\d+$/.test(rating) && Number.isInteger(value) && value >= 0 && value <= 255;
            if (!valid) {
              warnings.addWarning(`Invalid ASF POPULARIMETER rating: ${rating}`);
            }
            tag.value = {
              source: email,
              rating: valid && value > 0 ? (value - 1) / 254 * CommonTagMapper.maxRatingScore : void 0
            };
            break;
          }
          case "WM/SharedUserRating": {
            const keys = tag.id.split(":", 2);
            tag.value = _AsfTagMapper.toRating(tag.value);
            tag.id = keys[0];
            break;
          }
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/caf/CafTagMap.js
var infoTagMap, commaSeparatedKeys, CafTagMapper;
var init_CafTagMap = __esm({
  "node_modules/music-metadata/lib/caf/CafTagMap.js"() {
    init_GenericTagMapper();
    infoTagMap = {
      tempo: "bpm",
      "key signature": "key",
      artist: "artist",
      album: "album",
      "track number": "trackNumber",
      year: "year",
      composer: "composers",
      lyricist: "lyricists",
      genre: "genres",
      title: "title",
      "recorded date": "date",
      comments: "comments",
      copyright: "copyright",
      "source encoder": "encoderSettings",
      "encoding application": "encodedBy"
    };
    commaSeparatedKeys = /* @__PURE__ */ new Set(["artist", "composer", "lyricist", "genre"]);
    CafTagMapper = class extends CommonTagMapper {
      constructor() {
        super(["CAF"], infoTagMap);
      }
      mapGenericTag(tag, warnings) {
        if (commaSeparatedKeys.has(tag.id) && typeof tag.value === "string") {
          tag = {
            id: tag.id,
            value: tag.value.split(",").map((value) => value.trim()).filter((value) => value.length > 0)
          };
        }
        return super.mapGenericTag(tag, warnings);
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v1/ID3v1TagMap.js
var id3v1TagMap, ID3v1TagMapper;
var init_ID3v1TagMap = __esm({
  "node_modules/music-metadata/lib/id3v1/ID3v1TagMap.js"() {
    init_GenericTagMapper();
    id3v1TagMap = {
      title: "title",
      artist: "artist",
      album: "album",
      year: "year",
      comment: "comments",
      track: "trackNumber",
      genre: "genres"
    };
    ID3v1TagMapper = class extends CommonTagMapper {
      constructor() {
        super(["ID3v1"], id3v1TagMap);
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v24TagMapper.js
function toUrlTag(tag) {
  if (tag.id === "WXXX" || tag.id === "WXX") {
    const { url, description } = tag.value;
    return { type: "user", url, description };
  }
  return Object.hasOwn(urlTypes, tag.id) ? { type: urlTypes[tag.id], url: tag.value } : void 0;
}
function isCustomTextFrame(id) {
  return (id === "TXXX" || id.startsWith("TXXX:")) && !mappedIds.has(id.toUpperCase());
}
var involvedPeopleTags, userTextTags, id3v24TagMap, urlTypes, mappedIds, ID3v24TagMapper;
var init_ID3v24TagMapper = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v24TagMapper.js"() {
    init_lib3();
    init_CaseInsensitiveTagMap();
    init_GenericTagMapper();
    init_SharedTagMaps();
    init_Util();
    involvedPeopleTags = {
      arranger: "arrangers",
      engineer: "engineers",
      producer: "producers",
      "DJ-mix": "djMixers",
      mix: "mixers"
    };
    userTextTags = {
      ...musicBrainzDescriptions,
      ...replayGainTags,
      DIRECTOR: "directors",
      iTunes_CDDB_1: "itunesCddb1",
      WORK: "work",
      TECHNICIAN: "technicians",
      LONGDESCRIPTION: "longDescription",
      TVSHOW: "tvShow",
      TVSHOWSORT: "tvShowSort",
      TVSEASON: "tvSeason",
      TVEPISODE: "tvEpisode",
      TVEPISODEID: "tvEpisodeId",
      TVNETWORK: "tvNetwork",
      GAPLESS: "gapless",
      PERFORMER: "performer:instrument",
      "PERFORMER:INSTRUMENT": "performer:instrument",
      NOTES: "notes",
      HDVIDEO: "hdVideo",
      SHOWMOVEMENT: "showMovement",
      STIK: "stik",
      Artists: "artists",
      ALBUMARTISTS: "albumArtists",
      Writer: "writers",
      CATALOGNUMBER: "catalogNumber",
      /**
       * Release country as implemented // ToDo: report
       */
      RELEASECOUNTRY: "releaseCountry",
      SCRIPT: "script",
      LICENSE: "license",
      BARCODE: "barcode",
      ISRC: "isrcs",
      ASIN: "asin",
      originalyear: "originalYear",
      ACOUSTID_ID: "acoustId",
      "Acoustid Id": "acoustId",
      "Acoustid Fingerprint": "acoustIdFingerprint",
      "MusicIP PUID": "musicIpPuid",
      "MusicMagic Fingerprint": "musicIpFingerprint",
      // ID3v2.3 has no TMOO: Picard writes the mood as TXXX:mood
      MOOD: "mood",
      // ID3v2.3 has no TDRL: it is written as user defined text
      RELEASEDATE: "releaseDate",
      // Discogs
      ...discogsTags,
      CATALOGID: "catalogNumber",
      STYLE: "genres",
      MP3GAIN_MINMAX: "replayGainTrackMinMax",
      MP3GAIN_ALBUM_MINMAX: "replayGainAlbumMinMax",
      MP3GAIN_UNDO: "replayGainUndo",
      RECORDINGDATE: "recordingDate"
    };
    id3v24TagMap = {
      TOFN: "originalFilename",
      // id3v2.3
      TIT2: "title",
      TPE1: "artist",
      TPE2: "albumArtist",
      TALB: "album",
      TDRV: "date",
      // [ 'date', 'year' ] ToDo: improve 'year' mapping
      /**
       * Original release year
       */
      TORY: "originalYear",
      TPOS: "discNumber",
      TCON: "genres",
      APIC: "picture",
      TCOM: "composers",
      USLT: "lyrics",
      TSOA: "albumSort",
      TSOT: "titleSort",
      TOAL: "originalAlbum",
      TSOP: "artistSort",
      TSO2: "albumArtistSort",
      TSOC: "composerSort",
      TEXT: "lyricists",
      TPE3: "conductors",
      TPE4: "remixers",
      ...prefixTags("IPLS:", involvedPeopleTags),
      TPUB: "labels",
      TIT1: "grouping",
      TIT3: "subtitles",
      TRCK: "trackNumber",
      TCMP: "compilation",
      POPM: "rating",
      TBPM: "bpm",
      TMED: "media",
      TLAN: "language",
      TCOP: "copyright",
      TENC: "encodedBy",
      TSSE: "encoderSettings",
      "UFID:http://musicbrainz.org": "mbRecordingId",
      WOAR: "website",
      // id3v2.4
      // ToDo: In same sequence as defined at http://id3.org/id3v2.4.0-frames
      TDRC: "date",
      // date YYYY-MM-DD
      TYER: "year",
      TDOR: "originalDate",
      ...prefixTags("TIPL:", involvedPeopleTags),
      TMOO: "mood",
      ...prefixTags("TXXX:", userTextTags),
      WCOP: "license",
      TSRC: "isrcs",
      // additional mappings:
      SYLT: "lyrics",
      TSST: "discSubtitle",
      TKEY: "key",
      COMM: "comments",
      TOPE: "originalArtist",
      // Windows Media Player
      "PRIV:AverageLevel": "averageLevel",
      "PRIV:PeakValue": "peakLevel",
      "PRIV:PeakLevel": "peakLevel",
      MVNM: "movement",
      MVIN: "movementNumber",
      PCST: "podcast",
      TCAT: "categories",
      TDES: "description",
      TDRL: "releaseDate",
      TGID: "podcastId",
      TKWD: "keywords",
      WFED: "podcastUrl",
      // Further links, see ID3v24TagMapper.postMap
      WCOM: "urls",
      WOAF: "urls",
      WOAS: "urls",
      WORS: "urls",
      WPAY: "urls",
      WPUB: "urls",
      WXXX: "urls",
      GRP1: "grouping",
      PCNT: "playCounter"
    };
    urlTypes = {
      WCOM: "commercial",
      WOAF: "audioFile",
      WOAS: "audioSource",
      WORS: "radioStation",
      WPAY: "payment",
      WPUB: "publisher",
      // ID3v2.2
      WCM: "commercial",
      WAF: "audioFile",
      WAS: "audioSource",
      WPB: "publisher"
    };
    mappedIds = new Set(Object.keys(id3v24TagMap).map((id) => id.toUpperCase()));
    ID3v24TagMapper = class _ID3v24TagMapper extends CaseInsensitiveTagMap {
      static toRating(popm) {
        return {
          source: popm.email,
          rating: popm.rating > 0 ? (popm.rating - 1) / 254 * CommonTagMapper.maxRatingScore : void 0
        };
      }
      constructor() {
        super(["ID3v2.3", "ID3v2.4"], id3v24TagMap);
      }
      /**
       * A user defined text frame (TXXX) which maps to no other common tag, is a custom tag
       */
      getCustomName(tag) {
        return isCustomTextFrame(tag.id) && typeof tag.value === "string" ? tag.id.slice(5) : void 0;
      }
      /**
       * Handle post mapping exceptions / correction
       * @param tag to post map
       * @param warnings Wil be used to register (collect) warnings
       */
      postMap(tag, warnings) {
        switch (tag.id) {
          case "UFID":
            {
              const idTag = tag.value;
              if (idTag.owner_identifier === "http://musicbrainz.org") {
                tag.id += `:${idTag.owner_identifier}`;
                tag.value = decodeString(idTag.identifier, "latin1");
              }
            }
            break;
          case "PRIV":
            {
              const customTag = tag.value;
              switch (customTag.owner_identifier) {
                // decode Windows Media Player
                case "AverageLevel":
                case "PeakValue":
                case "PeakLevel":
                  tag.id += `:${customTag.owner_identifier}`;
                  tag.value = customTag.data.length === 4 ? UINT32_LE.get(customTag.data, 0) : null;
                  if (tag.value === null) {
                    warnings.addWarning(`Failed to parse PRIV:${customTag.owner_identifier}`);
                  }
                  break;
                default:
                  warnings.addWarning(`Unknown PRIV owner-identifier: ${customTag.owner_identifier.slice(0, 128)}`);
              }
            }
            break;
          case "POPM":
            tag.value = _ID3v24TagMapper.toRating(tag.value);
            break;
          default:
            tag.value = toUrlTag(tag) ?? tag.value;
            break;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/id3v2/ID3v22TagMapper.js
var id3v22TagMap, ID3v22TagMapper;
var init_ID3v22TagMapper = __esm({
  "node_modules/music-metadata/lib/id3v2/ID3v22TagMapper.js"() {
    init_CaseInsensitiveTagMap();
    init_SharedTagMaps();
    init_ID3v24TagMapper();
    id3v22TagMap = {
      TT2: "title",
      TP1: "artist",
      TP2: "albumArtist",
      TAL: "album",
      TYE: "year",
      COM: "comments",
      ULT: "lyrics",
      ...prefixTags("IPL:", involvedPeopleTags),
      TRK: "trackNumber",
      TPA: "discNumber",
      TCO: "genres",
      PIC: "picture",
      TCM: "composers",
      TOR: "originalDate",
      TOT: "originalAlbum",
      TXT: "lyricists",
      TP3: "conductors",
      TPB: "labels",
      TT1: "grouping",
      TT3: "subtitles",
      TLA: "language",
      TCR: "copyright",
      WCP: "license",
      TEN: "encodedBy",
      TSS: "encoderSettings",
      WAR: "website",
      PCS: "podcast",
      TCP: "compilation",
      TDR: "date",
      TS2: "albumArtistSort",
      TSA: "albumSort",
      TSC: "composerSort",
      TSP: "artistSort",
      TST: "titleSort",
      WFD: "podcastUrl",
      TBP: "bpm",
      GP1: "grouping",
      WCM: "urls",
      WAF: "urls",
      WAS: "urls",
      WPB: "urls",
      WXX: "urls",
      // A user defined text frame (TXX) maps as TXXX does in ID3v2.3 and ID3v2.4
      ...prefixTags("TXX:", userTextTags)
    };
    ID3v22TagMapper = class extends CaseInsensitiveTagMap {
      constructor() {
        super(["ID3v2.2"], id3v22TagMap);
      }
      /**
       * A user defined text frame (TXX) which maps to no other common tag, is a custom tag
       */
      getCustomName(tag) {
        const id = tag.id === "TXX" || tag.id.startsWith("TXX:") ? `TXXX${tag.id.slice(3)}` : void 0;
        return id && isCustomTextFrame(id) && typeof tag.value === "string" ? id.slice(5) : void 0;
      }
      postMap(tag) {
        tag.value = toUrlTag(tag) ?? tag.value;
      }
    };
  }
});

// node_modules/music-metadata/lib/matroska/MatroskaTagMapper.js
var ebmlTagMap, MatroskaTagMapper;
var init_MatroskaTagMapper = __esm({
  "node_modules/music-metadata/lib/matroska/MatroskaTagMapper.js"() {
    init_CaseInsensitiveTagMap();
    ebmlTagMap = {
      "segment:title": "title",
      "album:ARTIST": "albumArtist",
      "album:ARTISTSORT": "albumArtistSort",
      "album:TITLE": "album",
      "album:DATE_RECORDED": "originalDate",
      "album:DATE_RELEASED": "releaseDate",
      "album:PART_NUMBER": "discNumber",
      "album:TOTAL_PARTS": "trackTotal",
      // Flat names written by ffmpeg, and tools built on it such as yt-dlp
      "track:ALBUM": "album",
      "track:ALBUM_ARTIST": "albumArtist",
      "track:COMPOSER": "composers",
      "track:DATE": "date",
      "track:DISC": "discNumber",
      "track:ARTIST": "artist",
      "track:ARTISTSORT": "artistSort",
      "track:TITLE": "title",
      "track:PART_NUMBER": "trackNumber",
      "track:MUSICBRAINZ_TRACKID": "mbRecordingId",
      "track:MUSICBRAINZ_ALBUMID": "mbReleaseId",
      "track:MUSICBRAINZ_ARTISTID": "mbArtistId",
      "track:PUBLISHER": "labels",
      "track:GENRE": "genres",
      "track:ENCODER": "encodedBy",
      "track:ENCODER_OPTIONS": "encoderSettings",
      "edition:TOTAL_PARTS": "discTotal",
      picture: "picture"
    };
    MatroskaTagMapper = class extends CaseInsensitiveTagMap {
      constructor() {
        super(["matroska"], ebmlTagMap);
      }
      mapGenericTag(tag, warnings) {
        if (tag.id.toUpperCase() === "TRACK:DATE" && typeof tag.value !== "string") {
          return null;
        }
        return super.mapGenericTag(tag, warnings);
      }
    };
  }
});

// node_modules/music-metadata/lib/mp4/MP4TextAtoms.js
var iTunesPrefix, textAtoms;
var init_MP4TextAtoms = __esm({
  "node_modules/music-metadata/lib/mp4/MP4TextAtoms.js"() {
    init_SharedTagMaps();
    iTunesPrefix = "----:com.apple.iTunes:";
    textAtoms = {
      catg: "categories",
      egid: "podcastId",
      purl: "podcastUrl",
      tvsh: "tvShow",
      sosn: "tvShowSort",
      tven: "tvEpisodeId",
      tvnn: "tvNetwork",
      keyw: "keywords",
      "\xA9nam": "title",
      "\xA9ART": "artist",
      aART: "albumArtist",
      "\xA9alb": "album",
      "\xA9day": "date",
      "\xA9gen": "genres",
      "\xA9wrt": "composers",
      "\xA9cmt": "comments",
      cprt: "copyright",
      desc: "description",
      ldes: "longDescription",
      "\xA9wrk": "work",
      "\xA9mvn": "movement",
      "\xA9dir": "directors",
      "\xA9too": "encodedBy",
      "\xA9grp": "grouping",
      soal: "albumSort",
      sonm: "titleSort",
      soar: "artistSort",
      soaa: "albumArtistSort",
      soco: "composerSort",
      ...prefixTags(iTunesPrefix, {
        ...musicBrainzDescriptions,
        iTunes_CDDB_1: "itunesCddb1",
        REPLAYGAIN_ALBUM_RANGE: "replayGainAlbumRange",
        REPLAYGAIN_TRACK_RANGE: "replayGainTrackRange",
        REPLAYGAIN_REFERENCE_LOUDNESS: "replayGainReferenceLoudness",
        ARRANGER: "arrangers",
        PERFORMER: "performer:instrument",
        ARTISTS: "artists",
        ALBUMARTISTS: "albumArtists",
        LYRICIST: "lyricists",
        CONDUCTOR: "conductors",
        REMIXER: "remixers",
        DJMIXER: "djMixers",
        ENGINEER: "engineers",
        PRODUCER: "producers",
        ORIGINALDATE: "originalDate",
        ORIGINALYEAR: "originalYear",
        RELEASEDATE: "releaseDate",
        RECORDINGDATE: "recordingDate",
        MOOD: "mood",
        MEDIA: "media",
        SUBTITLE: "subtitles",
        DISCSUBTITLE: "discSubtitle",
        SCRIPT: "script",
        ASIN: "asin",
        MIXER: "mixers",
        LABEL: "labels",
        LANGUAGE: "language",
        initialkey: "key",
        ISRC: "isrcs",
        CATALOGNUMBER: "catalogNumber",
        BARCODE: "barcode",
        LICENSE: "license",
        "MusicBrainz Track Id": "mbRecordingId",
        "Acoustid Id": "acoustId",
        "Acoustid Fingerprint": "acoustIdFingerprint",
        "MusicIP PUID": "musicIpPuid",
        fingerprint: "musicIpFingerprint",
        replaygain_track_gain: "replayGainTrackGain",
        replaygain_track_peak: "replayGainTrackPeak",
        replaygain_album_gain: "replayGainAlbumGain",
        replaygain_album_peak: "replayGainAlbumPeak",
        replaygain_track_minmax: "replayGainTrackMinMax",
        replaygain_album_minmax: "replayGainAlbumMinMax",
        replaygain_undo: "replayGainUndo"
      })
    };
  }
});

// node_modules/music-metadata/lib/mp4/MP4TagMapper.js
var mp4TagMap, tagType, MP4TagMapper;
var init_MP4TagMapper = __esm({
  "node_modules/music-metadata/lib/mp4/MP4TagMapper.js"() {
    init_CaseInsensitiveTagMap();
    init_MP4TextAtoms();
    mp4TagMap = {
      "mdta:title": "title",
      "mdta:album": "album",
      "mdta:artist": "artist",
      "mdta:album_artist": "albumArtist",
      "mdta:albumartist": "albumArtist",
      "mdta:composer": "composers",
      "mdta:date": "date",
      "mdta:comment": "comments",
      "mdta:description": "description",
      "mdta:synopsis": "longDescription",
      "mdta:genre": "genres",
      "mdta:track": "trackNumber",
      "mdta:disc": "discNumber",
      "mdta:publisher": "labels",
      "mdta:subtitle": "subtitles",
      "mdta:language": "language",
      "mdta:copyright": "copyright",
      "mdta:encoder": "encodedBy",
      "mdta:asin": "asin",
      "mdta:com.apple.quicktime.title": "title",
      "mdta:com.apple.quicktime.album": "album",
      "mdta:com.apple.quicktime.artist": "artist",
      "mdta:com.apple.quicktime.creationdate": "date",
      "mdta:com.apple.quicktime.comment": "comments",
      "mdta:com.apple.quicktime.description": "description",
      "mdta:com.apple.quicktime.genre": "genres",
      "mdta:com.apple.quicktime.copyright": "copyright",
      [`${iTunesPrefix}Movement Name`]: "movement",
      [`${iTunesPrefix}Movement`]: "movementNumber",
      [`${iTunesPrefix}Movement Total`]: "movementTotal",
      ...textAtoms,
      /**
       * ToDo: Album artist seems to be stored here while Picard documentation says: aART
       */
      [`${iTunesPrefix}Band`]: "albumArtist",
      "\xA9com": "comments",
      trkn: "trackNumber",
      disk: "discNumber",
      covr: "picture",
      "\xA9lyr": "lyrics",
      cpil: "compilation",
      tmpo: "bpm",
      tvsn: "tvSeason",
      tves: "tvEpisode",
      pcst: "podcast",
      "\xA9cpy": "copyright",
      pgap: "gapless",
      [`${iTunesPrefix}NOTES`]: "comments",
      // Additional mappings:
      gnre: "genres",
      // ToDo: check mapping
      [`${iTunesPrefix}ALBUMARTISTSORT`]: "albumArtistSort",
      "\xA9mvi": "movementNumber",
      "\xA9mvc": "movementTotal",
      hdvd: "hdVideo",
      shwm: "showMovement",
      stik: "stik",
      rate: "rating"
    };
    tagType = "iTunes";
    MP4TagMapper = class extends CaseInsensitiveTagMap {
      constructor() {
        super([tagType], mp4TagMap);
      }
      postMap(tag, _warnings) {
        if (tag.id.toUpperCase() === "----:COM.APPLE.ITUNES:FINGERPRINT" && typeof tag.value === "string" && tag.value.startsWith("MusicMagic Fingerprint")) {
          tag.value = tag.value.slice("MusicMagic Fingerprint".length).trimStart();
        }
        switch (tag.id) {
          case "rate":
            tag.value = {
              source: void 0,
              rating: Number.parseFloat(tag.value) / 100
            };
            break;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/riff/RiffInfoTagMap.js
var riffInfoTagMap, RiffInfoTagMapper;
var init_RiffInfoTagMap = __esm({
  "node_modules/music-metadata/lib/riff/RiffInfoTagMap.js"() {
    init_GenericTagMapper();
    riffInfoTagMap = {
      IART: "artist",
      // Artist
      ICRD: "date",
      // DateCreated
      "bext.originationDate": "recordingDate",
      // Broadcast Audio Extension
      INAM: "title",
      // Title
      TITL: "title",
      IPRD: "album",
      // Product
      ITRK: "trackNumber",
      IPRT: "trackNumber",
      // Additional tag for track index
      COMM: "comments",
      // Comments
      ICMT: "comments",
      // Country
      ICOP: "copyright",
      ICNT: "releaseCountry",
      GNRE: "genres",
      // Genre
      IWRI: "writers",
      // WrittenBy
      RATE: "rating",
      YEAR: "year",
      ISFT: "encodedBy",
      // Software
      CODE: "encodedBy",
      // EncodedBy
      TURL: "website",
      // URL,
      IGNR: "genres",
      // Genre
      IENG: "engineers",
      // Engineer
      ITCH: "technicians",
      // Technician
      IMED: "media",
      // Original Media
      IRPD: "album"
      // Product, where the file was intended for
    };
    RiffInfoTagMapper = class extends CommonTagMapper {
      constructor() {
        super(["exif"], riffInfoTagMap);
      }
    };
  }
});

// node_modules/music-metadata/lib/common/CombinedTagMapper.js
var CombinedTagMapper;
var init_CombinedTagMapper = __esm({
  "node_modules/music-metadata/lib/common/CombinedTagMapper.js"() {
    init_AiffTagMap();
    init_APEv2TagMapper();
    init_AsfTagMapper();
    init_CafTagMap();
    init_ID3v1TagMap();
    init_ID3v22TagMapper();
    init_ID3v24TagMapper();
    init_MatroskaTagMapper();
    init_MP4TagMapper();
    init_VorbisTagMapper();
    init_ParseError();
    init_RiffInfoTagMap();
    CombinedTagMapper = class {
      tagMappers = {};
      constructor() {
        [
          new ID3v1TagMapper(),
          new ID3v22TagMapper(),
          new ID3v24TagMapper(),
          new MP4TagMapper(),
          new VorbisTagMapper(),
          new APEv2TagMapper(),
          new AsfTagMapper(),
          new RiffInfoTagMapper(),
          new MatroskaTagMapper(),
          new AiffTagMapper(),
          new CafTagMapper()
        ].forEach((mapper2) => {
          this.registerTagMapper(mapper2);
        });
      }
      /**
       * Convert native to generic (common) tags
       * @param tagType Originating tag format
       * @param tag     Native tag to map to a generic tag id
       * @param warnings
       * @return Generic tag result (output of this function)
       */
      mapTag(tagType2, tag, warnings) {
        const tagMapper2 = this.tagMappers[tagType2];
        if (tagMapper2) {
          return this.tagMappers[tagType2].mapGenericTag(tag, warnings);
        }
        throw new InternalParserError(`No generic tag mapper defined for tag-format: ${tagType2}`);
      }
      registerTagMapper(genericTagMapper) {
        for (const tagType2 of genericTagMapper.tagTypes) {
          this.tagMappers[tagType2] = genericTagMapper;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/common/GenericTagTypes.js
function isSingleton(alias) {
  return commonTags[alias]?.multiple === false;
}
function isUnique(alias) {
  return commonTags[alias]?.unique !== false;
}
var single, list, uniqueList, commonTags;
var init_GenericTagTypes = __esm({
  "node_modules/music-metadata/lib/common/GenericTagTypes.js"() {
    single = { multiple: false, unique: true };
    list = { multiple: true, unique: false };
    uniqueList = { multiple: true, unique: true };
    commonTags = {
      chapters: list,
      customTags: list,
      urls: list,
      year: single,
      trackNumber: single,
      discNumber: single,
      title: single,
      artist: single,
      artists: uniqueList,
      albumArtist: single,
      albumArtists: uniqueList,
      album: single,
      date: single,
      originalDate: single,
      originalYear: single,
      releaseDate: single,
      recordingDate: single,
      comments: list,
      genres: uniqueList,
      picture: uniqueList,
      composers: uniqueList,
      lyrics: list,
      albumSort: single,
      titleSort: single,
      work: single,
      artistSort: single,
      albumArtistSort: single,
      composerSort: single,
      lyricists: uniqueList,
      writers: uniqueList,
      conductors: uniqueList,
      remixers: uniqueList,
      arrangers: uniqueList,
      engineers: uniqueList,
      publishers: uniqueList,
      producers: uniqueList,
      djMixers: uniqueList,
      mixers: uniqueList,
      technicians: uniqueList,
      labels: uniqueList,
      grouping: single,
      subtitles: list,
      description: list,
      longDescription: single,
      discSubtitle: list,
      trackTotal: single,
      discTotal: single,
      movementTotal: single,
      compilation: single,
      rating: list,
      bpm: single,
      mood: single,
      media: single,
      catalogNumber: uniqueList,
      tvShow: single,
      tvShowSort: single,
      tvSeason: single,
      tvEpisode: single,
      tvEpisodeId: single,
      tvNetwork: single,
      podcast: single,
      podcastUrl: single,
      releaseStatus: single,
      releaseType: list,
      releaseCountry: single,
      script: single,
      language: single,
      copyright: single,
      license: single,
      encodedBy: single,
      encoderSettings: single,
      gapless: single,
      barcode: single,
      isrcs: list,
      asin: single,
      mbComposerId: list,
      mbOriginalArtistId: list,
      mbOriginalReleaseId: single,
      directors: list,
      originalFilename: single,
      itunesCddb1: single,
      replayGainAlbumRange: single,
      replayGainTrackRange: single,
      replayGainReferenceLoudness: single,
      mbRecordingId: single,
      mbReleaseTrackId: single,
      mbReleaseId: single,
      mbArtistId: list,
      mbAlbumArtistId: list,
      mbReleaseGroupId: single,
      mbWorkId: single,
      mbTrmId: single,
      mbDiscId: single,
      acoustId: single,
      acoustIdFingerprint: single,
      musicIpPuid: single,
      musicIpFingerprint: single,
      website: single,
      "performer:instrument": uniqueList,
      averageLevel: single,
      peakLevel: single,
      notes: list,
      originalAlbum: single,
      originalArtist: single,
      discogsArtistId: uniqueList,
      discogsReleaseId: single,
      discogsLabelId: single,
      discogsMasterReleaseId: single,
      discogsVotes: single,
      discogsRating: single,
      replayGainTrackGainRatio: single,
      replayGainTrackPeakRatio: single,
      replayGainTrackGain: single,
      replayGainTrackPeak: single,
      replayGainAlbumGain: single,
      replayGainAlbumPeak: single,
      replayGainUndo: single,
      replayGainTrackMinMax: single,
      replayGainAlbumMinMax: single,
      key: single,
      categories: list,
      hdVideo: single,
      keywords: list,
      movement: single,
      movementNumber: single,
      podcastId: single,
      showMovement: single,
      stik: single,
      playCounter: single
    };
  }
});

// node_modules/music-metadata/lib/common/TrackInfo.js
function normalizeBitrate(bitrate) {
  return bitrate !== void 0 && Number.isFinite(bitrate) && bitrate > 0 ? bitrate : void 0;
}
function createAudioTrackInfo(format) {
  const audio = {};
  const track = { type: TrackType.audio, audio };
  if (format.codec !== void 0) {
    track.codecName = format.codec;
  }
  if (format.codecProfile !== void 0) {
    track.codecProfile = format.codecProfile;
  }
  if (format.duration !== void 0) {
    track.duration = format.duration;
  }
  const bitrate = normalizeBitrate(format.bitrate);
  if (bitrate !== void 0) {
    track.bitrate = bitrate;
  }
  if (format.lossless !== void 0) {
    track.lossless = format.lossless;
  }
  if (format.sampleRate !== void 0) {
    audio.samplingFrequency = format.sampleRate;
  }
  if (format.numberOfChannels !== void 0) {
    audio.channels = format.numberOfChannels;
  }
  if (format.bitsPerSample !== void 0) {
    audio.bitDepth = format.bitsPerSample;
  }
  if (format.numberOfSamples !== void 0) {
    audio.numberOfSamples = format.numberOfSamples;
  }
  return track;
}
function finalizeContainerInfo(metadata, fileSize) {
  const { format } = metadata;
  let duration = format.containerDuration;
  if (duration === void 0) {
    const durations = format.trackInfo.filter((track) => track.type === TrackType.audio || track.type === TrackType.video).map((track) => track.duration);
    if (durations.length > 0 && durations.every((duration2) => duration2 !== void 0 && duration2 > 0 && Number.isFinite(duration2))) {
      duration = durations.reduce((maximum, trackDuration) => Math.max(maximum, trackDuration), 0);
    } else if (!format.hasVideo) {
      duration = format.duration;
    }
  }
  if (duration !== void 0 && Number.isFinite(duration) && duration > 0) {
    metadata.setFormat("containerDuration", duration);
    if (format.duration === void 0) {
      metadata.setFormat("duration", duration);
    }
    if (fileSize !== void 0 && Number.isSafeInteger(fileSize) && fileSize > 0) {
      const bitrate = 8 * fileSize / duration;
      if (Number.isFinite(bitrate)) {
        metadata.setFormat("overallBitrate", bitrate);
      }
    }
  }
}
var init_TrackInfo = __esm({
  "node_modules/music-metadata/lib/common/TrackInfo.js"() {
    init_type();
  }
});

// node_modules/music-metadata/lib/common/VorbisMovement.js
var VorbisMovement;
var init_VorbisMovement = __esm({
  "node_modules/music-metadata/lib/common/VorbisMovement.js"() {
    init_GenericTagMapper();
    VorbisMovement = class {
      name;
      numeric;
      text;
      legacy;
      total;
      add(key, value) {
        switch (key.toUpperCase()) {
          case "MOVEMENTNAME":
            this.name = value;
            break;
          case "MOVEMENT":
            if (/^\d+(?:\/\d+)?$/.test(value)) {
              this.numeric = value;
            } else {
              this.text = value;
            }
            break;
          case "MOVEMENTNUMBER": {
            const pair = CommonTagMapper.normalizeTrack(value);
            pair.of = this.legacy?.of ?? pair.of;
            this.legacy = pair;
            break;
          }
          case "MOVEMENTTOTAL":
            this.total = CommonTagMapper.toIntOrNull(value);
            break;
          default:
            return false;
        }
        return true;
      }
      get value() {
        const canonical = this.name !== void 0 || this.legacy === void 0;
        const index = canonical && this.numeric !== void 0 ? CommonTagMapper.normalizeTrack(this.numeric) : { ...this.legacy ?? { no: null, of: null } };
        if (this.total !== void 0) {
          index.of = this.total;
        }
        return {
          name: this.name ?? this.text ?? (canonical ? void 0 : this.numeric),
          index
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/common/MetadataCollector.js
function joinArtists(artists) {
  if (artists.length > 2) {
    return `${artists.slice(0, artists.length - 1).join(", ")} & ${artists[artists.length - 1]}`;
  }
  return artists.join(" & ");
}
var TagPriority, MetadataCollector;
var init_MetadataCollector = __esm({
  "node_modules/music-metadata/lib/common/MetadataCollector.js"() {
    init_LyricsParser();
    init_ParseError();
    init_OriginationDate();
    init_Allocation();
    init_Artists();
    init_CombinedTagMapper();
    init_GenericTagMapper();
    init_GenericTagTypes();
    init_MediaFileType();
    init_TrackInfo();
    init_Util();
    init_VorbisMovement();
    TagPriority = {
      matroska: 1,
      APEv2: 2,
      vorbis: 3,
      "ID3v2.4": 4,
      "ID3v2.3": 5,
      "ID3v2.2": 6,
      exif: 7,
      asf: 8,
      iTunes: 9,
      AIFF: 10,
      CAF: 11,
      ID3v1: 12,
      // Consider as the worst because of the field length limit
      artificial: 500
      // Filled using alternative tags
    };
    MetadataCollector = class {
      format = {
        tagTypes: [],
        trackInfo: []
      };
      native = {};
      vorbisMovement = new VorbisMovement();
      get nativeTyped() {
        return toNativeTyped(this.native);
      }
      common = Object.defineProperties({}, {
        getArtist: {
          value() {
            return getArtist(this);
          }
        },
        getArtists: {
          value() {
            return getArtists(this);
          }
        }
      });
      quality = {
        warnings: []
      };
      /**
       * Keeps track of origin priority for each mapped id
       */
      commonOrigin = {};
      /**
       * The selected year tag (e.g. TYER or ID3v1), which applies when the selected date holds no year
       */
      yearTag;
      tagMapper = new CombinedTagMapper();
      opts;
      /** Entries retained by all tags together */
      entryCount = 0;
      /** The limits are read once, not for each tag or warning */
      maxTotalEntries;
      maxWarnings;
      constructor(opts) {
        this.opts = opts;
        this.maxTotalEntries = getMaxTotalEntries(opts ?? {});
        this.maxWarnings = getMaxWarnings(opts ?? {});
      }
      /**
       * @returns {boolean} true if one or more tags have been found
       */
      hasAny() {
        return Object.keys(this.native).length > 0;
      }
      addStreamInfo(streamInfo) {
        if (normalizeBitrate(streamInfo.bitrate) === void 0) {
          delete streamInfo.bitrate;
        }
        const limit2 = this.maxTotalEntries;
        if (this.format.trackInfo.length >= limit2) {
          throw new UnexpectedFileContentError("metadata", `Track count exceeds limit ${limit2}`);
        }
        this.format.trackInfo.push(streamInfo);
      }
      setFormat(key, value) {
        if ((value === null || typeof value !== "object") && Object.is(this.format[key], value)) {
          return;
        }
        this.format[key] = value;
        if (key === "chapters") {
          this.common.chapters = this.format.chapters;
          this.opts?.observer?.({ metadata: this, tag: { type: "common", id: "chapters", value } });
        }
        if (this.opts?.observer) {
          this.opts.observer({ metadata: this, tag: { type: "format", id: key, value } });
        }
      }
      setAudioOnly() {
        this.setFormat("hasAudio", true);
        this.setFormat("hasVideo", false);
      }
      registerTagType(tagType2) {
        if (!this.format.tagTypes.includes(tagType2)) {
          this.format.tagTypes.push(tagType2);
        }
      }
      async addTag(tagType2, tagId, value) {
        this.addNativeTag(tagType2, tagId, value);
        this.toCommon(tagType2, tagId, value);
      }
      addNativeTag(tagType2, tagId, value) {
        this.reserveEntries(countMetadataEntries(value));
        if (!this.native[tagType2]) {
          this.registerTagType(tagType2);
          this.native[tagType2] = [];
        }
        this.native[tagType2].push({ id: tagId, value });
      }
      /** Count the lines of parsed lyrics, of which the text is already counted as one entry */
      reserveLyricLines({ syncText }) {
        this.reserveEntries(Math.max(0, syncText.length - 1));
      }
      reserveEntries(count) {
        const limit2 = this.maxTotalEntries;
        this.entryCount += count;
        if (this.entryCount > limit2) {
          throw new UnexpectedFileContentError("metadata", `Total metadata entry count exceeds limit ${limit2}`);
        }
      }
      addWarning(warning) {
        const { warnings } = this.quality;
        if (warnings.length < this.maxWarnings) {
          warnings.push({ message: warning });
        } else if (warnings.length === this.maxWarnings) {
          warnings.push({ message: `Warning limit of ${this.maxWarnings} exceeded, further warnings are omitted` });
        }
      }
      async postMap(tagType2, tag) {
        this.mapCommon(tagType2, tag);
      }
      /**
       * Map a common tag. Synchronous: every native tag passes through here, and an asynchronous
       * step per tag would cost more than the mapping itself.
       */
      mapCommon(tagType2, tag) {
        switch (tag.id) {
          case "artist":
            this.handleSingularArtistTag(tagType2, tag, "artist", "artists");
            return;
          case "albumArtist":
            this.handleSingularArtistTag(tagType2, tag, "albumArtist", "albumArtists");
            return;
          case "artists":
            this.handlePluralArtistTag(tagType2, tag, "artist", "artists");
            return;
          case "albumArtists":
            this.handlePluralArtistTag(tagType2, tag, "albumArtist", "albumArtists");
            return;
          case "picture": {
            const picture = this.postFixPicture(tag.value);
            if (picture !== null) {
              tag.value = picture;
              this.setGenericTag(tagType2, tag);
            }
            return;
          }
          case "trackTotal":
          case "discTotal":
          case "movementTotal": {
            const total = CommonTagMapper.toIntOrNull(tag.value);
            if (total !== null) {
              this.setGenericTag(tagType2, { id: tag.id, value: total });
            }
            return;
          }
          case "trackNumber":
          case "discNumber":
          case "movementNumber": {
            const pair = CommonTagMapper.normalizeTrack(tag.value);
            if (pair.no !== null) {
              this.setGenericTag(tagType2, { id: tag.id, value: pair.no });
            }
            const totalId = tag.id === "trackNumber" ? "trackTotal" : tag.id === "discNumber" ? "discTotal" : "movementTotal";
            if (pair.of !== null && (this.common[totalId] === void 0 || TagPriority[tagType2] < this.commonOrigin[totalId])) {
              this.setGenericTag(tagType2, { id: totalId, value: pair.of });
            }
            return;
          }
          case "year": {
            const priority = TagPriority[tagType2];
            if (!this.yearTag || priority <= this.yearTag.priority) {
              this.yearTag = { priority, value: Number.parseInt(tag.value, 10) };
            }
            this.updateYear();
            return;
          }
          case "bpm":
          case "originalYear":
            tag.value = Number.parseInt(tag.value, 10);
            break;
          case "date":
            this.setGenericTag(tagType2, tag);
            this.updateYear();
            return;
          case "recordingDate":
            if (tagType2 === "exif") {
              const date = parseOriginationDate(String(tag.value));
              if (date === void 0) {
                return;
              }
              tag.value = date;
            }
            break;
          case "tvSeason":
          case "tvEpisode":
          case "hdVideo":
          case "stik":
          case "playCounter":
          case "discogsLabelId":
          case "discogsReleaseId":
          case "discogsMasterReleaseId":
          case "discogsArtistId":
          case "discogsVotes":
            tag.value = typeof tag.value === "string" ? Number.parseInt(tag.value, 10) : tag.value;
            break;
          case "averageLevel":
          case "peakLevel": {
            const value = typeof tag.value === "string" && tag.value.trim() ? Number(tag.value) : tag.value;
            if (typeof value !== "number" || !Number.isFinite(value)) {
              return;
            }
            tag.value = value;
            break;
          }
          case "discogsRating":
            tag.value = typeof tag.value === "string" ? Number.parseFloat(tag.value) : tag.value;
            break;
          case "replayGainTrackGain":
          case "replayGainTrackPeak":
          case "replayGainAlbumGain":
          case "replayGainAlbumPeak": {
            const ratio = toRatio(tag.value);
            if (!ratio) {
              this.addWarning(`Invalid ReplayGain value for ${tagType2}.${tag.id}`);
              return;
            }
            tag.value = ratio;
            break;
          }
          case "replayGainAlbumRange":
          case "replayGainTrackRange":
          case "replayGainReferenceLoudness": {
            const unit = tag.id === "replayGainReferenceLoudness" ? "dB" : "(?:dB|LU)";
            const match = typeof tag.value === "string" ? tag.value.trim().match(new RegExp(`^([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)\\s*(?:${unit})?$`, "i")) : null;
            const value = typeof tag.value === "number" ? tag.value : match ? Number(match[1]) : Number.NaN;
            if (!Number.isFinite(value) || tag.id !== "replayGainReferenceLoudness" && value < 0) {
              this.addWarning(`Invalid ReplayGain value for ${tagType2}.${tag.id}`);
              return;
            }
            tag.value = value;
            break;
          }
          case "replayGainAlbumMinMax":
          case "replayGainTrackMinMax":
            tag.value = tag.value.split(",", 2).map((v) => Number.parseInt(v, 10));
            break;
          case "replayGainUndo": {
            const [left, right, wrap] = tag.value.split(",", 3);
            tag.value = {
              leftChannel: Number.parseInt(left, 10),
              rightChannel: Number.parseInt(right, 10),
              ...wrap?.trim().toUpperCase() === "W" ? { wrap: true } : {}
            };
            break;
          }
          case "rating": {
            if (typeof tag.value !== "object" || tag.value === null) {
              return;
            }
            const { rating } = tag.value;
            if (rating !== void 0 && !(Number.isFinite(rating) && rating >= 0 && rating <= 1)) {
              return;
            }
            break;
          }
          case "gapless":
          // iTunes gap-less flag
          case "compilation":
          case "podcast":
          case "showMovement":
            tag.value = tag.value === "1" || tag.value === 1 || tag.value === true;
            break;
          case "isrcs": {
            const commonTag = this.common[tag.id];
            if (commonTag && commonTag.indexOf(tag.value) !== -1) {
              return;
            }
            break;
          }
          case "comments":
            if (typeof tag.value === "string") {
              tag.value = { text: tag.value };
            }
            if (tag.value.descriptor === "iTunes_CDDB_1") {
              this.setGenericTag(tagType2, { id: "itunesCddb1", value: tag.value.text ?? "" });
            }
            if (tag.value.descriptor === "iTunPGAP") {
              this.setGenericTag(tagType2, { id: "gapless", value: tag.value.text === "1" });
              return;
            }
            break;
          case "lyrics":
            if (typeof tag.value === "string") {
              tag.value = parseLyrics(tag.value, getMaxMetadataEntries(this.opts ?? {}), getMaxMemoryAllocation(this.opts ?? {}));
              this.reserveLyricLines(tag.value);
            } else if (tag.value && typeof tag.value === "object" && !Array.isArray(tag.value)) {
              const lyrics = tag.value;
              if (lyrics.syncText === void 0 && typeof lyrics.text === "string" && isLrc(lyrics.text)) {
                tag.value = {
                  ...lyrics,
                  ...parseLrc(lyrics.text, getMaxMetadataEntries(this.opts ?? {}), getMaxMemoryAllocation(this.opts ?? {}))
                };
                this.reserveLyricLines(tag.value);
              } else {
                tag.value = normalizeLyricsTag(lyrics);
              }
            }
            break;
          default:
        }
        if (tag.value !== null) {
          this.setGenericTag(tagType2, tag);
        }
      }
      /**
       * Convert native tags to common tags
       * @returns {IAudioMetadata} Native + common tags
       */
      toCommonMetadata() {
        return {
          format: this.format,
          native: this.native,
          get nativeTyped() {
            return toNativeTyped(this.native);
          },
          quality: this.quality,
          common: this.common
        };
      }
      /**
       * Handle singular artist tags (artist, albumartist) and cross-populate to plural form
       */
      handleSingularArtistTag(tagType2, tag, singularId, pluralId) {
        const previousPriority = this.commonOrigin[singularId];
        const priority = TagPriority[tagType2];
        if (previousPriority === priority) {
          const first = this.common[singularId];
          if (!this.common[pluralId] && typeof first === "string") {
            this.setGenericTag("artificial", { id: pluralId, value: first });
          }
          this.mapCommon("artificial", { id: pluralId, value: tag.value });
          return;
        }
        if (priority < previousPriority && this.commonOrigin[pluralId] === TagPriority.artificial) {
          delete this.common[pluralId];
          delete this.commonOrigin[pluralId];
        }
        this.setGenericTag(tagType2, tag);
      }
      /**
       * Handle plural artist tags (artists, albumartists) and cross-populate to singular form
       */
      handlePluralArtistTag(tagType2, tag, singularId, pluralId) {
        if (!this.common[singularId] || this.commonOrigin[singularId] === TagPriority.artificial) {
          if (!this.common[pluralId] || this.common[pluralId].indexOf(tag.value) === -1) {
            const values2 = (this.common[pluralId] || []).concat([tag.value]);
            const value = joinArtists(values2);
            this.setGenericTag("artificial", { id: singularId, value });
          }
        }
        this.setGenericTag(tagType2, tag);
      }
      /**
       * Fix some common issues with picture object
       * @param picture Picture
       */
      postFixPicture(picture) {
        if (picture.data && picture.data.length > 0) {
          if (!picture.format) {
            const mimeType = detectImageType(picture.data);
            if (mimeType) {
              picture.format = mimeType;
            } else {
              return null;
            }
          }
          picture.format = picture.format.toLocaleLowerCase();
          switch (picture.format) {
            case "image/jpg":
              picture.format = "image/jpeg";
          }
          return picture;
        }
        this.addWarning("Empty picture tag found");
        return null;
      }
      /**
       * Convert native tag to common tags
       */
      toCommon(tagType2, tagId, value) {
        if ((tagType2 === "ID3v2.2" && tagId === "IPL" || tagType2 === "ID3v2.3" && tagId === "IPLS" || tagType2 === "ID3v2.4" && (tagId === "TIPL" || tagId === "TMCL")) && value !== null && typeof value === "object") {
          for (const [role, people] of Object.entries(value)) {
            if (Array.isArray(people)) {
              for (const person of people) {
                if (typeof person === "string" && person.length > 0) {
                  const credit = this.tagMapper.mapTag(tagType2, { id: `${tagId}:${role}`, value: person }, this);
                  if (credit) {
                    this.mapCommon(tagType2, credit);
                  } else if (tagId !== "TIPL") {
                    this.mapCommon(tagType2, {
                      id: "performer:instrument",
                      value: role && role.toLowerCase() !== "performer" ? `${person} (${role})` : person
                    });
                  }
                }
              }
            }
          }
          return;
        }
        if (tagType2 === "vorbis" && this.vorbisMovement.add(tagId, String(value))) {
          const movement = this.vorbisMovement.value;
          if (movement.name !== void 0) {
            this.mapCommon(tagType2, { id: "movement", value: movement.name });
          }
          if (movement.index.of === null) {
            delete this.common.movementTotal;
          } else {
            this.mapCommon(tagType2, { id: "movementTotal", value: String(movement.index.of) });
          }
          this.mapCommon(tagType2, { id: "movementNumber", value: String(movement.index.no ?? "") });
          return;
        }
        const tag = { id: tagId, value };
        const genericTag = this.tagMapper.mapTag(tagType2, tag, this);
        if (genericTag) {
          if (Array.isArray(genericTag.value)) {
            for (const value2 of genericTag.value) {
              this.mapCommon(tagType2, { id: genericTag.id, value: value2 });
            }
          } else {
            this.mapCommon(tagType2, genericTag);
          }
        }
      }
      /**
       * Set generic tag
       */
      setGenericTag(tagType2, tag) {
        const prio0 = this.commonOrigin[tag.id] || 1e3;
        const prio1 = TagPriority[tagType2];
        if (isSingleton(tag.id)) {
          if (prio1 <= prio0) {
            this.common[tag.id] = tag.value;
            this.commonOrigin[tag.id] = prio1;
          } else {
            return;
          }
        } else {
          if (prio1 === prio0) {
            if (!isUnique(tag.id) || this.common[tag.id].indexOf(tag.value) === -1) {
              this.common[tag.id].push(tag.value);
            } else {
              return;
            }
          } else if (prio1 < prio0) {
            this.common[tag.id] = [tag.value];
            this.commonOrigin[tag.id] = prio1;
          } else {
            return;
          }
        }
        this.notifyCommonTag(tag);
      }
      /**
       * common.year is derived from the selected tags, in whichever order they arrive:
       * the year of common.date, or else the selected year tag.
       */
      updateYear() {
        const dateYear = Number.parseInt(this.common.date?.substring(0, 4) ?? "", 10);
        const year = Number.isNaN(dateYear) ? this.yearTag?.value : dateYear;
        if (Object.is(year, this.common.year)) {
          return;
        }
        if (year === void 0) {
          delete this.common.year;
        } else {
          this.common.year = year;
          this.notifyCommonTag({ id: "year", value: year });
        }
      }
      notifyCommonTag(tag) {
        if (this.opts?.observer) {
          this.opts.observer({ metadata: this, tag: { type: "common", id: tag.id, value: tag.value } });
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/dsdiff/DsdiffToken.js
var ChunkHeader64;
var init_DsdiffToken = __esm({
  "node_modules/music-metadata/lib/dsdiff/DsdiffToken.js"() {
    init_lib3();
    init_FourCC();
    ChunkHeader64 = {
      len: 12,
      get: (buf, off) => {
        return {
          // Group-ID
          chunkID: FourCcToken.get(buf, off),
          // Size
          chunkSize: INT64_BE.get(buf, off + 4)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/dsdiff/DsdiffParser.js
var DsdiffParser_exports = {};
__export(DsdiffParser_exports, {
  DsdiffContentParseError: () => DsdiffContentParseError,
  DsdiffParser: () => DsdiffParser
});
var DsdiffContentParseError, DsdiffParser;
var init_DsdiffParser = __esm({
  "node_modules/music-metadata/lib/dsdiff/DsdiffParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_FourCC();
    init_EmbeddedID3v2();
    init_ParseError();
    init_DsdiffToken();
    DsdiffContentParseError = class extends makeUnexpectedFileContentError("DSDIFF") {
    };
    DsdiffParser = class extends BasicParser {
      input = this.tokenizer;
      readToken(token2) {
        return readToken(this.input, token2, this.options);
      }
      async parse() {
        const header2 = await this.readToken(ChunkHeader64);
        if (header2.chunkID !== "FRM8") {
          throw new DsdiffContentParseError("Unexpected chunk-ID");
        }
        this.validateChunkSize(header2);
        this.requireChunkSize(header2, FourCcToken.len);
        this.metadata.setAudioOnly();
        const type = (await this.readToken(FourCcToken)).trim();
        switch (type) {
          case "DSD":
            this.metadata.setFormat("container", `DSDIFF/${type}`);
            this.metadata.setFormat("lossless", true);
            await this.readChunks(header2.chunkSize - BigInt(FourCcToken.len), (child) => this.readData(child));
            return;
          default:
            throw new DsdiffContentParseError(`Unsupported DSDIFF type: ${type}`);
        }
      }
      validateChunkSize(header2, remainingSize) {
        const size = header2.chunkSize;
        if (size < 0n || size > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new DsdiffContentParseError(`Invalid chunk size: ${size}`);
        }
        const paddedSize = size + (size & 1n);
        if (remainingSize !== void 0 && paddedSize > remainingSize) {
          throw new DsdiffContentParseError(`Chunk ${header2.chunkID} size ${size} exceeds its enclosing chunk`);
        }
        const fileSize = this.input.fileInfo.size;
        if (fileSize !== void 0 && paddedSize > BigInt(fileSize - this.input.position)) {
          throw new DsdiffContentParseError(`Chunk ${header2.chunkID} size ${size} exceeds remaining file size`);
        }
      }
      requireChunkSize(header2, minimum) {
        if (header2.chunkSize < BigInt(minimum)) {
          throw new DsdiffContentParseError(`Chunk ${header2.chunkID} is too small: ${header2.chunkSize}`);
        }
      }
      async ignoreBytes(length) {
        if (await this.input.ignore(Number(length)) !== Number(length)) {
          throw new DsdiffContentParseError("Unexpected end of chunk");
        }
      }
      async readChunks(remainingSize, handle) {
        while (remainingSize >= ChunkHeader64.len) {
          const header2 = await this.readToken(ChunkHeader64);
          this.validateChunkSize(header2, remainingSize - BigInt(ChunkHeader64.len));
          const source = this.input;
          const payload = createTokenizerView(source, Number(header2.chunkSize));
          this.input = payload;
          try {
            await handle(header2);
            await this.ignoreBytes(BigInt(payload.remaining));
          } finally {
            this.input = source;
            await payload.close();
          }
          const padding = header2.chunkSize & 1n;
          await this.ignoreBytes(padding);
          remainingSize -= BigInt(ChunkHeader64.len) + header2.chunkSize + padding;
        }
        return remainingSize;
      }
      async readData(header2) {
        switch (header2.chunkID.trim()) {
          case "FVER": {
            this.requireChunkSize(header2, UINT32_LE.len);
            await this.readToken(UINT32_LE);
            break;
          }
          case "PROP": {
            this.requireChunkSize(header2, FourCcToken.len);
            const propType = await this.readToken(FourCcToken);
            if (propType !== "SND ") {
              throw new DsdiffContentParseError("Unexpected PROP-chunk ID");
            }
            await this.handleSoundPropertyChunks(header2.chunkSize - BigInt(FourCcToken.len));
            break;
          }
          case "ID3": {
            await parseEmbeddedID3v2(this.metadata, this.input, this.options, Number(header2.chunkSize));
            break;
          }
          case "DSD":
            if (this.metadata.format.numberOfChannels) {
              this.metadata.setFormat("numberOfSamples", Number(header2.chunkSize * BigInt(8) / BigInt(this.metadata.format.numberOfChannels)));
            }
            if (this.metadata.format.numberOfSamples && this.metadata.format.sampleRate) {
              this.metadata.setFormat("duration", this.metadata.format.numberOfSamples / this.metadata.format.sampleRate);
            }
            break;
          default:
            break;
        }
      }
      async handleSoundPropertyChunks(remainingSize) {
        remainingSize = await this.readChunks(remainingSize, async (sndPropHeader) => {
          switch (sndPropHeader.chunkID.trim()) {
            case "FS": {
              this.requireChunkSize(sndPropHeader, UINT32_BE.len);
              const sampleRate = await this.readToken(UINT32_BE);
              this.metadata.setFormat("sampleRate", sampleRate);
              break;
            }
            case "CHNL": {
              this.requireChunkSize(sndPropHeader, UINT16_BE.len);
              const numChannels = await this.readToken(UINT16_BE);
              this.metadata.setFormat("numberOfChannels", numChannels);
              await this.handleChannelChunks(sndPropHeader.chunkSize - BigInt(UINT16_BE.len));
              break;
            }
            case "CMPR": {
              this.requireChunkSize(sndPropHeader, FourCcToken.len + UINT8.len);
              const compressionIdCode = (await this.readToken(FourCcToken)).trim();
              const count = await this.readToken(UINT8);
              this.requireChunkSize(sndPropHeader, FourCcToken.len + UINT8.len + count);
              const compressionName = await this.readToken(new StringType(count, "ascii"));
              if (compressionIdCode === "DSD") {
                this.metadata.setFormat("lossless", true);
                this.metadata.setFormat("bitsPerSample", 1);
              }
              this.metadata.setFormat("codec", `${compressionIdCode} (${compressionName})`);
              break;
            }
            case "ABSS": {
              this.requireChunkSize(sndPropHeader, 8);
              await this.readToken(UINT16_BE);
              await this.readToken(UINT8);
              await this.readToken(UINT8);
              await this.readToken(UINT32_BE);
              break;
            }
            case "LSCO": {
              this.requireChunkSize(sndPropHeader, UINT16_BE.len);
              await this.readToken(UINT16_BE);
              break;
            }
            default:
          }
        });
        if (remainingSize !== 0n) {
          throw new DsdiffContentParseError("Incomplete sound-property chunk header");
        }
        if (this.metadata.format.lossless && this.metadata.format.sampleRate && this.metadata.format.numberOfChannels && this.metadata.format.bitsPerSample) {
          const bitrate = this.metadata.format.sampleRate * this.metadata.format.numberOfChannels * this.metadata.format.bitsPerSample;
          this.metadata.setFormat("bitrate", bitrate);
        }
      }
      async handleChannelChunks(remainingSize) {
        while (remainingSize >= FourCcToken.len) {
          await this.readToken(FourCcToken);
          remainingSize -= BigInt(FourCcToken.len);
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/dsdiff/DsdiffLoader.js
var dsdiffParser, dsdiffParserLoader;
var init_DsdiffLoader = __esm({
  "node_modules/music-metadata/lib/dsdiff/DsdiffLoader.js"() {
    dsdiffParserLoader = {
      parserType: "dsdiff",
      extensions: [".dff"],
      mimeTypes: ["audio/dsf", "audio/dsd", "audio/dff"],
      async load() {
        dsdiffParser ??= (await Promise.resolve().then(() => (init_DsdiffParser(), DsdiffParser_exports))).DsdiffParser;
        return dsdiffParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/lyrics3/Lyrics3.js
function getLyricsHeaderLength(beforeID3v1) {
  if (beforeID3v1.length >= 15) {
    const txt = textDecode(beforeID3v1.subarray(-15), "latin1");
    if (txt.substring(6) === endTag2) {
      return Number.parseInt(txt.substring(0, 6), 10) + 15;
    }
  }
  return 0;
}
var endTag2;
var init_Lyrics3 = __esm({
  "node_modules/music-metadata/lib/lyrics3/Lyrics3.js"() {
    init_lib2();
    endTag2 = "LYRICS200";
  }
});

// node_modules/music-metadata/lib/id3v1/TrailingTags.js
async function scanAppendingHeaders(tokenizer, options = {}) {
  const size = tokenizer.fileInfo.size;
  options.hasID3v1 = false;
  options.apeHeader = void 0;
  if (size <= TagFooter.len) {
    return;
  }
  const tail = new Uint8Array(Math.min(size, id3v1TagLength + TagFooter.len));
  const start = size - tail.length;
  await tokenizer.peekBuffer(tail, { position: start });
  const id3Offset = tail.length - id3v1TagLength;
  const endsInApeFooter = TagFooter.get(tail, tail.length - TagFooter.len).ID === apeTagPreamble;
  options.hasID3v1 = id3Offset >= 0 && isID3v1Header(tail, id3Offset) && !endsInApeFooter;
  const apeEnd = options.hasID3v1 ? size - id3v1TagLength - getLyricsHeaderLength(tail.subarray(0, id3Offset)) : size;
  if (Number.isNaN(apeEnd) || apeEnd <= TagFooter.len) {
    return;
  }
  const position = apeEnd - TagFooter.len;
  let footerBytes = tail;
  let offset = position - start;
  if (offset < 0 || apeEnd > size) {
    footerBytes = new Uint8Array(TagFooter.len);
    await tokenizer.peekBuffer(footerBytes, { position });
    offset = 0;
  }
  const footer = TagFooter.get(footerBytes, offset);
  if (footer.ID === apeTagPreamble) {
    options.apeHeader = { footer, offset: footer.flags.isHeader ? apeEnd : apeEnd - footer.size };
  }
}
var init_TrailingTags = __esm({
  "node_modules/music-metadata/lib/id3v1/TrailingTags.js"() {
    init_APEv2Token();
    init_MediaFileType();
    init_Lyrics3();
    init_ID3v1Header();
  }
});

// node_modules/music-metadata/lib/id3v1/AbstractID3v1Parser.js
var AbstractID3v1Parser;
var init_AbstractID3v1Parser = __esm({
  "node_modules/music-metadata/lib/id3v1/AbstractID3v1Parser.js"() {
    init_lib();
    init_BasicParser();
    init_ID3v1Parser();
    init_TrailingTags();
    AbstractID3v1Parser = class extends BasicParser {
      async parse() {
        const randomAccess = isRandomAccessTokenizer(this.tokenizer);
        if (randomAccess && !this.options.skipPostHeaders) {
          await scanAppendingHeaders(this.tokenizer, this.options);
        }
        if (!await this.untilEndOfStream(() => this.parseAudioData())) {
          return;
        }
        if (this.options.skipPostHeaders && this.metadata.hasAny()) {
          this.finalize();
          return;
        }
        if (randomAccess && this.options.skipPostHeaders) {
          await scanAppendingHeaders(this.tokenizer, this.options);
        }
        if (await this.untilEndOfStream(() => new ID3v1Parser(this.metadata, this.tokenizer, this.options).parse())) {
          this.finalize();
        }
      }
      /**
       * Run a parse step; an unexpected end of the stream ends parsing without an error.
       * @returns `false` if the stream ended
       */
      async untilEndOfStream(step) {
        try {
          await step();
          return true;
        } catch (err) {
          if (err instanceof EndOfStreamError) {
            return false;
          }
          throw err;
        }
      }
      finalize() {
        return;
      }
    };
  }
});

// node_modules/music-metadata/lib/dsf/DsfChunk.js
var ChunkHeader2, DsdChunk, FormatChunk;
var init_DsfChunk = __esm({
  "node_modules/music-metadata/lib/dsf/DsfChunk.js"() {
    init_lib3();
    init_FourCC();
    ChunkHeader2 = {
      len: 12,
      get: (buf, off) => {
        return { id: FourCcToken.get(buf, off), size: UINT64_LE.get(buf, off + 4) };
      }
    };
    DsdChunk = {
      len: 16,
      get: (buf, off) => {
        return {
          fileSize: UINT64_LE.get(buf, off),
          metadataPointer: UINT64_LE.get(buf, off + 8)
        };
      }
    };
    FormatChunk = {
      len: 40,
      get: (buf, off) => {
        return {
          formatVersion: INT32_LE.get(buf, off),
          formatID: INT32_LE.get(buf, off + 4),
          channelType: INT32_LE.get(buf, off + 8),
          channelNum: INT32_LE.get(buf, off + 12),
          samplingFrequency: INT32_LE.get(buf, off + 16),
          bitsPerSample: INT32_LE.get(buf, off + 20),
          sampleCount: INT64_LE.get(buf, off + 24),
          blockSizePerChannel: INT32_LE.get(buf, off + 32)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/dsf/DsfParser.js
var DsfParser_exports = {};
__export(DsfParser_exports, {
  DsdContentParseError: () => DsdContentParseError,
  DsfParser: () => DsfParser
});
var DsdContentParseError, DsfParser;
var init_DsfParser = __esm({
  "node_modules/music-metadata/lib/dsf/DsfParser.js"() {
    init_AbstractID3v1Parser();
    init_ID3v2Loader();
    init_ID3v2Token();
    init_ParseError();
    init_DsfChunk();
    DsdContentParseError = class extends makeUnexpectedFileContentError("DSD") {
    };
    DsfParser = class extends AbstractID3v1Parser {
      async parseAudioData() {
        const p0 = this.tokenizer.position;
        const chunkHeader = await this.tokenizer.readToken(ChunkHeader2);
        if (chunkHeader.id !== "DSD ") {
          throw new DsdContentParseError("Invalid chunk signature");
        }
        if (chunkHeader.size !== BigInt(ChunkHeader2.len + DsdChunk.len)) {
          throw new DsdContentParseError(`Invalid DSD chunk size: ${chunkHeader.size}`);
        }
        this.metadata.setFormat("container", "DSF");
        this.metadata.setFormat("lossless", true);
        this.metadata.setAudioOnly();
        const dsdChunk = await this.tokenizer.readToken(DsdChunk);
        if (dsdChunk.fileSize < chunkHeader.size) {
          throw new DsdContentParseError(`Invalid DSF file size: ${dsdChunk.fileSize}`);
        }
        await this.parseChunks(dsdChunk.fileSize - chunkHeader.size);
        if (dsdChunk.metadataPointer === 0n) {
          return;
        }
        const metadataOffset = dsdChunk.metadataPointer - BigInt(this.tokenizer.position - p0);
        if (metadataOffset < 0n || metadataOffset > BigInt(Number.MAX_SAFE_INTEGER) || dsdChunk.metadataPointer + BigInt(ID3v2Header.len) > dsdChunk.fileSize) {
          throw new DsdContentParseError(`Invalid metadata pointer: ${dsdChunk.metadataPointer}`);
        }
        await this.tokenizer.ignore(Number(metadataOffset));
        return parseID3v2(this.metadata, this.tokenizer, this.options);
      }
      async parseChunks(bytesRemaining) {
        const chunkHeaderSize = BigInt(ChunkHeader2.len);
        while (bytesRemaining >= chunkHeaderSize) {
          const chunkHeader = await this.tokenizer.readToken(ChunkHeader2);
          if (chunkHeader.size < chunkHeaderSize) {
            throw new DsdContentParseError(`Invalid ${chunkHeader.id} chunk size: ${chunkHeader.size}`);
          }
          if (chunkHeader.size > bytesRemaining) {
            throw new DsdContentParseError(`${chunkHeader.id} chunk exceeds remaining file size`);
          }
          const payloadSize = chunkHeader.size - chunkHeaderSize;
          switch (chunkHeader.id) {
            case "fmt ": {
              if (payloadSize < BigInt(FormatChunk.len)) {
                throw new DsdContentParseError(`Invalid fmt chunk size: ${chunkHeader.size}`);
              }
              const formatChunk = await this.tokenizer.readToken(FormatChunk);
              this.metadata.setFormat("numberOfChannels", formatChunk.channelNum);
              this.metadata.setFormat("sampleRate", formatChunk.samplingFrequency);
              this.metadata.setFormat("bitsPerSample", formatChunk.bitsPerSample);
              this.metadata.setFormat("numberOfSamples", Number(formatChunk.sampleCount));
              this.metadata.setFormat("duration", Number(formatChunk.sampleCount) / formatChunk.samplingFrequency);
              const bitrate = formatChunk.bitsPerSample * formatChunk.samplingFrequency * formatChunk.channelNum;
              this.metadata.setFormat("bitrate", bitrate);
              return;
            }
            default:
              await this.tokenizer.ignore(Number(payloadSize));
              break;
          }
          bytesRemaining -= chunkHeader.size;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/dsf/DsfLoader.js
var dsfParser, dsfParserLoader;
var init_DsfLoader = __esm({
  "node_modules/music-metadata/lib/dsf/DsfLoader.js"() {
    dsfParserLoader = {
      parserType: "dsf",
      extensions: [".dsf"],
      mimeTypes: ["audio/dsf"],
      async load() {
        dsfParser ??= (await Promise.resolve().then(() => (init_DsfParser(), DsfParser_exports))).DsfParser;
        return dsfParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/common/Base64.js
function decodeBase64(value) {
  if (typeof Buffer !== "undefined") {
    const decoded = Buffer.from(value, "base64");
    return new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.byteLength);
  }
  const binary = atob(value.replace(/\s/g, ""));
  const result = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    result[i] = binary.charCodeAt(i);
  }
  return result;
}
function encodeBase64(data2) {
  let binary = "";
  for (const byte of data2) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
var init_Base64 = __esm({
  "node_modules/music-metadata/lib/common/Base64.js"() {
  }
});

// node_modules/music-metadata/lib/tokens/flac.js
function ensureAvailable2(buffer, offset, length, createError) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > buffer.length) {
    throw createError(`Cannot read ${length} byte(s) at offset ${offset} from a ${buffer.length}-byte buffer`);
  }
}
function pictureTypeToNumber(type) {
  if (type === void 0) {
    return 0;
  }
  const index = PICTURE_TYPES.indexOf(type);
  return Math.max(index, 0);
}
function normalizePictureMimeType(format) {
  switch (format.toLowerCase()) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    default:
      return format;
  }
}
function decodePicture(buffer, offset = 0, options = {}) {
  const createError = options.createError ?? ((message) => new RangeError(message));
  ensureAvailable2(buffer, offset, 32, createError);
  let cursor = offset;
  const typeId = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  const formatLength = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  ensureAvailable2(buffer, cursor, formatLength, createError);
  const format = textDecode(buffer.subarray(cursor, cursor + formatLength), "utf-8");
  cursor += formatLength;
  ensureAvailable2(buffer, cursor, 4, createError);
  const descriptionLength = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  ensureAvailable2(buffer, cursor, descriptionLength, createError);
  const description = textDecode(buffer.subarray(cursor, cursor + descriptionLength), "utf-8");
  cursor += descriptionLength;
  ensureAvailable2(buffer, cursor, 20, createError);
  const width = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  const height = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  const colourDepth = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  const colours = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  const dataLength = UINT32_BE.get(buffer, cursor);
  cursor += 4;
  ensureAvailable2(buffer, cursor, dataLength, createError);
  const data2 = options.shareData ? buffer.subarray(cursor, cursor + dataLength) : new Uint8Array(buffer.subarray(cursor, cursor + dataLength));
  cursor += dataLength;
  if (options.requireExactData && cursor !== buffer.length) {
    throw createError(`FLAC PICTURE has ${buffer.length - cursor} trailing byte(s)`);
  }
  return {
    typeId,
    type: attachedPictureType(typeId),
    format,
    description,
    width,
    height,
    colour_depth: colourDepth,
    indexed_color: colours,
    colourDepth,
    colours,
    data: data2
  };
}
var BlockType, MAX_BLOCK_LENGTH, BlockHeader, PICTURE_TYPES;
var init_flac = __esm({
  "node_modules/music-metadata/lib/tokens/flac.js"() {
    init_lib2();
    init_lib3();
    init_id3v2();
    BlockType = {
      STREAMINFO: 0,
      PADDING: 1,
      APPLICATION: 2,
      SEEKTABLE: 3,
      VORBIS_COMMENT: 4,
      CUESHEET: 5,
      PICTURE: 6
    };
    MAX_BLOCK_LENGTH = 16777215;
    BlockHeader = {
      len: 4,
      get(buffer, offset) {
        ensureAvailable2(buffer, offset, BlockHeader.len, (message) => new RangeError(message));
        return {
          lastBlock: (buffer[offset] & 128) !== 0,
          type: buffer[offset] & 127,
          length: UINT24_BE.get(buffer, offset + 1)
        };
      },
      put(buffer, offset, value) {
        ensureAvailable2(buffer, offset, BlockHeader.len, (message) => new RangeError(message));
        if (!Number.isSafeInteger(value.length) || value.length < 0 || value.length > MAX_BLOCK_LENGTH) {
          throw new RangeError(`FLAC metadata block length must be between 0 and ${MAX_BLOCK_LENGTH}, got ${value.length}`);
        }
        if (!Number.isSafeInteger(value.type) || value.type < 0 || value.type > 126) {
          throw new RangeError(`FLAC metadata block type must be between 0 and 126, got ${value.type}`);
        }
        buffer[offset] = (value.lastBlock ? 128 : 0) | value.type;
        return UINT24_BE.put(buffer, offset + 1, value.length);
      }
    };
    PICTURE_TYPES = [
      "Other",
      "32x32 pixels 'file icon' (PNG only)",
      "Other file icon",
      "Cover (front)",
      "Cover (back)",
      "Leaflet page",
      "Media (e.g. label side of CD)",
      "Lead artist/lead performer/soloist",
      "Artist/performer",
      "Conductor",
      "Band/Orchestra",
      "Composer",
      "Lyricist/text writer",
      "Recording Location",
      "During recording",
      "During performance",
      "Movie/video screen capture",
      "A bright coloured fish",
      "Illustration",
      "Band/artist logotype",
      "Publisher/Studio logotype"
    ];
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/Vorbis.js
var VorbisPictureToken, CommonHeader, IdentificationHeader;
var init_Vorbis = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/Vorbis.js"() {
    init_lib3();
    init_Base64();
    init_flac();
    VorbisPictureToken = class _VorbisPictureToken {
      options;
      static fromBase64(base64str) {
        return _VorbisPictureToken.fromBuffer(decodeBase64(base64str));
      }
      static fromBuffer(buffer) {
        const pic = new _VorbisPictureToken(buffer.length);
        return pic.get(buffer, 0);
      }
      len;
      constructor(len, options = {}) {
        this.options = options;
        this.len = len;
      }
      get(buffer, offset) {
        const picture = decodePicture(buffer.subarray(offset, offset + this.len), 0, {
          ...this.options,
          shareData: true
        });
        return { ...picture, type: picture.type ?? "Other" };
      }
    };
    CommonHeader = {
      len: 7,
      get: (buf, off) => {
        return {
          packetType: UINT8.get(buf, off),
          vorbis: new StringType(6, "ascii").get(buf, off + 1)
        };
      }
    };
    IdentificationHeader = {
      len: 23,
      get: (uint8Array, off) => {
        return {
          version: UINT32_LE.get(uint8Array, off + 0),
          channelMode: UINT8.get(uint8Array, off + 4),
          sampleRate: UINT32_LE.get(uint8Array, off + 5),
          bitrateMax: INT32_LE.get(uint8Array, off + 9),
          bitrateNominal: INT32_LE.get(uint8Array, off + 13),
          bitrateMin: INT32_LE.get(uint8Array, off + 17)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/VorbisChapters.js
function parseTime(value) {
  const match = /^(\d{1,6}):([0-5]?\d):([0-5]?\d)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) {
    return void 0;
  }
  const [, hours, minutes, seconds, fraction = "0"] = match;
  return Number(`${Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)}.${fraction}`);
}
function mapVorbisChapters(metadata, options) {
  const entries = /* @__PURE__ */ new Map();
  for (const { id, value } of metadata.native.vorbis ?? []) {
    const match = chapterKey.exec(id);
    if (!match || typeof value !== "string") {
      continue;
    }
    const number = Number(match[1]);
    const entry = entries.get(number) ?? {};
    entries.set(number, entry);
    entry[match[2]?.toLowerCase() ?? "time"] = value;
  }
  let chapters = [];
  for (const [number, { time, name, url }] of entries) {
    const start = time === void 0 ? void 0 : parseTime(time);
    if (start === void 0) {
      metadata.addWarning(`Vorbis chapter ${number} has no valid start time`);
      continue;
    }
    chapters.push({ title: name ?? "", start, ...url ? { url: { url, description: "" } } : {} });
  }
  if (chapters.length === 0) {
    return;
  }
  chapters.sort((left, right) => left.start - right.start);
  chapters.forEach((chapter, index) => {
    const end = index + 1 < chapters.length ? chapters[index + 1].start : metadata.format.duration;
    if (end !== void 0 && end > chapter.start) {
      chapter.end = end;
    }
  });
  const maxChapterCount = getMaxChapterCount(options);
  if (chapters.length > maxChapterCount) {
    metadata.addWarning(`Chapter count exceeds the ${maxChapterCount} chapter limit`);
    chapters = chapters.slice(0, maxChapterCount);
  }
  metadata.setFormat("chapters", chapters);
}
var chapterKey;
var init_VorbisChapters = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/VorbisChapters.js"() {
    init_Allocation();
    chapterKey = /^CHAPTER(\d{2,})(NAME|URL)?$/i;
  }
});

// node_modules/music-metadata/lib/tokens/vorbis.js
function validateMaxComments(maxComments) {
  if (maxComments !== Number.POSITIVE_INFINITY && (!Number.isSafeInteger(maxComments) || maxComments < 0)) {
    throw new RangeError("maxComments must be a non-negative safe integer or Infinity");
  }
}
function parseVorbisComment(data2, options = {}) {
  const createError = options.createError ?? ((message) => new VorbisCommentError(message));
  const decoder = new VorbisDecoder(data2, 0, {
    createError,
    ...options.maxComments === void 0 ? {} : { maxComments: options.maxComments }
  });
  const requireFieldSeparator = options.requireFieldSeparator ?? true;
  const { vendor, comments: parsedComments } = decoder.parseCommentList(createError);
  const comments = [];
  let index = 0;
  for (const comment of parsedComments) {
    if (requireFieldSeparator && comment.key.length === 0) {
      throw createError(`Malformed Vorbis Comment at index ${index}: missing field separator`);
    }
    comments.push({ key: comment.key, value: comment.value });
    index++;
  }
  if (decoder.remaining !== 0) {
    throw createError(`Vorbis Comment block has ${decoder.remaining} trailing byte(s)`);
  }
  return { vendor, comments };
}
var DEFAULT_MAX_COMMENT_COUNT, VorbisCommentError, VorbisDecoder;
var init_vorbis = __esm({
  "node_modules/music-metadata/lib/tokens/vorbis.js"() {
    init_lib2();
    init_lib3();
    DEFAULT_MAX_COMMENT_COUNT = 1e5;
    VorbisCommentError = class extends Error {
      constructor(message) {
        super(message);
        this.name = "VorbisCommentError";
      }
    };
    VorbisDecoder = class {
      data;
      offset;
      createError;
      maxComments;
      constructor(data2, offset = 0, options = {}) {
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > data2.length) {
          throw new RangeError(`Invalid Vorbis Comment offset ${offset} for a ${data2.length}-byte buffer`);
        }
        this.data = data2;
        this.offset = offset;
        this.createError = options.createError ?? ((message) => new VorbisCommentError(message));
        this.maxComments = options.maxComments ?? DEFAULT_MAX_COMMENT_COUNT;
        validateMaxComments(this.maxComments);
      }
      get remaining() {
        return this.data.length - this.offset;
      }
      readInt32() {
        if (this.remaining < 4) {
          throw this.createError("Truncated Vorbis comment length");
        }
        const value = UINT32_LE.get(this.data, this.offset);
        this.offset += 4;
        return value;
      }
      readStringUtf8() {
        const length = this.readInt32();
        if (length > this.remaining) {
          throw this.createError(`Vorbis comment length ${length} exceeds remaining data ${this.remaining}`);
        }
        const value = textDecode(this.data.subarray(this.offset, this.offset + length), "utf-8");
        this.offset += length;
        return value;
      }
      /**
       * Decode the shared structure, leaving packet framing and metadata policy to
       * callers. Iterating the returned comments consumes the underlying buffer.
       */
      parseCommentList(createCountError = this.createError, maxComments = this.maxComments) {
        validateMaxComments(maxComments);
        const vendor = this.readStringUtf8();
        const count = this.readInt32();
        if (count > Math.floor(this.remaining / 4)) {
          throw createCountError(`Vorbis comment count ${count} exceeds remaining data`);
        }
        if (count > maxComments) {
          throw createCountError(`Vorbis comment count ${count} exceeds entry limit ${maxComments}`);
        }
        return { vendor, comments: this.parseUserComments(count) };
      }
      parseUserComment() {
        const offset0 = this.offset;
        const value = this.readStringUtf8();
        const separator = value.indexOf("=");
        return {
          key: value.substring(0, separator),
          value: value.substring(separator + 1),
          len: this.offset - offset0
        };
      }
      *parseUserComments(count) {
        for (let index = 0; index < count; index++) {
          yield this.parseUserComment();
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/VorbisDecoder.js
var VorbisCommentError2, VorbisDecoder2;
var init_VorbisDecoder = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/VorbisDecoder.js"() {
    init_Allocation();
    init_ParseError();
    init_vorbis();
    VorbisCommentError2 = class extends makeUnexpectedFileContentError("Vorbis") {
    };
    VorbisDecoder2 = class extends VorbisDecoder {
      constructor(data2, offset = 0, options = {}) {
        super(data2, offset, {
          createError: (message) => new VorbisCommentError2(message),
          maxComments: options.maxComments ?? defaultMaxMetadataEntries
        });
      }
      parseUserComment() {
        const tag = super.parseUserComment();
        return { ...tag, key: tag.key.toUpperCase() };
      }
      parseCommentList(createCountError, maxComments) {
        return super.parseCommentList(createCountError, maxComments);
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/VorbisTag.js
async function addVorbisTag(metadata, options, id, value) {
  if (id === "METADATA_BLOCK_PICTURE" && typeof value === "string") {
    if (options.skipCovers) {
      return;
    }
    try {
      value = VorbisPictureToken.fromBase64(value);
    } catch (error) {
      if (typeof error === "object" && error !== null && "name" in error && error.name === "InvalidCharacterError") {
        metadata.addWarning("Invalid base64 in METADATA_BLOCK_PICTURE; picture skipped");
        return;
      }
      if (error instanceof RangeError) {
        metadata.addWarning(`Malformed METADATA_BLOCK_PICTURE; picture skipped: ${error.message}`);
        return;
      }
      throw error;
    }
  }
  await metadata.addTag("vorbis", id, value);
}
var init_VorbisTag = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/VorbisTag.js"() {
    init_Vorbis();
  }
});

// node_modules/music-metadata/lib/flac/FlacToken.js
function computeCrc8(data2, start, end) {
  let crc2 = 0;
  for (let i = start; i < end; ++i) {
    crc2 = FLAC_CRC8_TABLE[crc2 ^ data2[i]];
  }
  return crc2;
}
function readUtf8CodedNumber(buf, offset) {
  if (offset >= buf.length) {
    throw new FlacContentError("Missing UTF-8 coded number");
  }
  const first = buf[offset];
  if (first < 128) {
    return { value: first, bytesRead: 1 };
  }
  let length = 0;
  let mask = 128;
  while ((first & mask) !== 0) {
    ++length;
    mask >>= 1;
    if (length > 7) {
      throw new FlacContentError("UTF-8 coded number exceeds 7 bytes");
    }
  }
  if (length < 2 || offset + length > buf.length) {
    throw new FlacContentError("Invalid or truncated UTF-8 coded number");
  }
  let value = first & 127 >> length;
  for (let i = 1; i < length; ++i) {
    const continuation = buf[offset + i];
    if ((continuation & 192) !== 128) {
      throw new FlacContentError("Invalid UTF-8 coded number continuation byte");
    }
    value = value * 64 + (continuation & 63);
  }
  return { value, bytesRead: length };
}
function parseFlacFrameHeader(buf, offset) {
  if (!Number.isSafeInteger(offset) || offset < 0 || buf.length - offset < 6) {
    throw new FlacContentError(`Truncated or invalid FLAC frame header at offset ${offset}`);
  }
  if (buf[offset] !== 255) {
    throw new FlacContentError(`Invalid FLAC frame sync byte at offset ${offset}: 0x${buf[offset].toString(16)}`);
  }
  const b1 = buf[offset + 1];
  if ((b1 & 252) !== 248) {
    throw new FlacContentError(`Invalid FLAC frame sync code at offset ${offset}`);
  }
  const reservedBit = (b1 & 2) !== 0;
  if (reservedBit) {
    throw new FlacContentError(`FLAC frame reserved bit set at offset ${offset}`);
  }
  const blockingStrategy = (b1 & 1) !== 0;
  const b2 = buf[offset + 2];
  const blockSizeBits = b2 >> 4 & 15;
  const sampleRateBits = b2 & 15;
  const b3 = buf[offset + 3];
  const channelAssignment = b3 >> 4 & 15;
  const sampleSizeBits = b3 >> 1 & 7;
  const sampleSizeReserved = b3 & 1;
  if (channelAssignment > 10 || sampleSizeBits === 3) {
    throw new FlacContentError(`FLAC frame reserved channel assignment or sample size at offset ${offset}`);
  }
  if (sampleSizeReserved !== 0) {
    throw new FlacContentError(`FLAC frame sample size reserved bit set at offset ${offset}`);
  }
  let blockSize;
  if (blockSizeBits === 0) {
    throw new FlacContentError(`FLAC frame block size bits reserved at offset ${offset}`);
  }
  if (blockSizeBits === 1) {
    blockSize = 192;
  } else if (blockSizeBits >= 2 && blockSizeBits <= 5) {
    blockSize = 576 * 2 ** (blockSizeBits - 2);
  } else {
    blockSize = 2 ** blockSizeBits;
  }
  let sampleRate;
  const sampleRateTable = {
    1: 88200,
    2: 176400,
    3: 192e3,
    4: 8e3,
    5: 16e3,
    6: 22050,
    7: 24e3,
    8: 32e3,
    9: 44100,
    10: 48e3,
    11: 96e3
  };
  if (sampleRateBits >= 1 && sampleRateBits <= 11) {
    sampleRate = sampleRateTable[sampleRateBits];
  } else if (sampleRateBits === 15) {
    throw new FlacContentError(`FLAC frame sample rate bits forbidden at offset ${offset}`);
  }
  let pos = offset + 4;
  const coded = readUtf8CodedNumber(buf, pos);
  const number = coded.value;
  pos += coded.bytesRead;
  if (!blockingStrategy && number > 2147483647) {
    throw new FlacContentError("FLAC frame number exceeds 31 bits");
  }
  const blockSizeBytes = blockSizeBits === 6 ? 1 : blockSizeBits === 7 ? 2 : 0;
  const sampleRateBytes = sampleRateBits === 12 ? 1 : sampleRateBits === 13 || sampleRateBits === 14 ? 2 : 0;
  if (pos + blockSizeBytes + sampleRateBytes >= buf.length) {
    throw new FlacContentError("Truncated FLAC frame extensions or missing CRC-8");
  }
  if (blockSizeBits === 6) {
    blockSize = buf[pos] + 1;
  } else if (blockSizeBits === 7) {
    blockSize = UINT16_BE.get(buf, pos) + 1;
    if (blockSize === 65536) {
      throw new FlacContentError("FLAC frame block size 65536 is forbidden");
    }
  }
  pos += blockSizeBytes;
  if (sampleRateBits === 12) {
    sampleRate = buf[pos] * 1e3;
  } else if (sampleRateBits === 13 || sampleRateBits === 14) {
    sampleRate = UINT16_BE.get(buf, pos) * (sampleRateBits === 14 ? 10 : 1);
  }
  pos += sampleRateBytes;
  const crc8Position = pos;
  const storedCrc8 = buf[pos++];
  return {
    blockingStrategy,
    blockSize,
    sampleRate,
    channelAssignment,
    sampleSizeBits,
    number,
    headerBytes: pos - offset,
    crc8Position,
    storedCrc8
  };
}
function validateFlacFrameCrc8(buf, crc8Position, storedCrc8) {
  if (!Number.isSafeInteger(crc8Position) || crc8Position < 0 || crc8Position >= buf.length) {
    return false;
  }
  const computed = computeCrc8(buf, 0, crc8Position);
  return computed === storedCrc8;
}
var FlacContentError, BlockStreamInfo, FLAC_CRC8_TABLE;
var init_FlacToken = __esm({
  "node_modules/music-metadata/lib/flac/FlacToken.js"() {
    init_lib3();
    init_Util();
    init_ParseError();
    init_flac();
    FlacContentError = class extends makeUnexpectedFileContentError("FLAC") {
    };
    BlockStreamInfo = {
      len: 34,
      get: (buf, off) => {
        return {
          minimumBlockSize: UINT16_BE.get(buf, off),
          maximumBlockSize: UINT16_BE.get(buf, off + 2),
          minimumFrameSize: UINT24_BE.get(buf, off + 4),
          maximumFrameSize: UINT24_BE.get(buf, off + 7),
          sampleRate: UINT24_BE.get(buf, off + 10) >> 4,
          channels: getBitAllignedNumber(buf, off + 12, 4, 3) + 1,
          bitsPerSample: getBitAllignedNumber(buf, off + 12, 7, 5) + 1,
          totalSamples: getBitAllignedNumber(buf, off + 13, 4, 36),
          fileMD5: new Uint8ArrayType(16).get(buf, off + 18)
        };
      }
    };
    FLAC_CRC8_TABLE = (() => {
      const table2 = new Uint8Array(256);
      for (let i = 0; i < 256; ++i) {
        let crc2 = i;
        for (let j = 0; j < 8; ++j) {
          crc2 = (crc2 & 128) !== 0 ? (crc2 << 1 ^ 7) & 255 : crc2 << 1 & 255;
        }
        table2[i] = crc2;
      }
      return table2;
    })();
  }
});

// node_modules/music-metadata/lib/flac/FlacParser.js
var FlacParser_exports = {};
__export(FlacParser_exports, {
  FlacParser: () => FlacParser,
  malformedPicture: () => malformedPicture
});
var FlacContentError2, MalformedPictureError, malformedPicture, FlacParser;
var init_FlacParser = __esm({
  "node_modules/music-metadata/lib/flac/FlacParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_FourCC();
    init_AbstractID3v1Parser();
    init_Vorbis();
    init_VorbisChapters();
    init_VorbisDecoder();
    init_VorbisTag();
    init_ParseError();
    init_FlacToken();
    FlacContentError2 = class extends makeUnexpectedFileContentError("FLAC") {
    };
    MalformedPictureError = class extends Error {
    };
    malformedPicture = (message) => new MalformedPictureError(message);
    FlacParser = class extends AbstractID3v1Parser {
      streamInfo;
      metadataBuffer;
      async parseAudioData() {
        if (isRandomAccessTokenizer(this.tokenizer)) {
          this.metadataBuffer = {
            tokenizer: this.tokenizer,
            data: new Uint8Array(Math.min(4096, getMaxMemoryAllocation(this.options))),
            position: this.tokenizer.position,
            length: 0
          };
        }
        const fourCC = await this.readToken(FourCcToken);
        if (fourCC.toString() !== "fLaC") {
          throw new FlacContentError2("Invalid FLAC preamble");
        }
        let blockHeader;
        do {
          blockHeader = await this.readToken(BlockHeader);
          await this.parseDataBlock(blockHeader);
        } while (!blockHeader.lastBlock);
        this.metadataBuffer = void 0;
        const audioOffset = this.tokenizer.position;
        if (this.options.duration && !this.metadata.format.duration && this.streamInfo) {
          try {
            await this.scanFramesForDuration();
          } finally {
            if (isRandomAccessTokenizer(this.tokenizer)) {
              this.tokenizer.setPosition(audioOffset);
            }
          }
        }
        if (this.tokenizer.fileInfo.size && this.metadata.format.duration) {
          const dataSize = this.tokenizer.fileInfo.size - audioOffset;
          this.metadata.setFormat("bitrate", 8 * dataSize / this.metadata.format.duration);
        }
        mapVorbisChapters(this.metadata, this.options);
      }
      async readToken(token2, position) {
        const cache = this.metadataBuffer;
        if (!cache || position !== void 0 || token2.len > cache.data.length) {
          return super.readToken(token2, position);
        }
        validateAllocation(token2.len, this.options);
        const fileSize = this.tokenizer.fileInfo.size;
        if (fileSize !== void 0 && token2.len > fileSize - this.tokenizer.position) {
          throw new EndOfStreamError();
        }
        let offset = this.tokenizer.position - cache.position;
        if (offset < 0 || offset + token2.len > cache.length) {
          cache.position = this.tokenizer.position;
          cache.length = await this.tokenizer.peekBuffer(cache.data, {
            length: Math.min(cache.data.length, fileSize === void 0 ? cache.data.length : fileSize - cache.position),
            mayBeLess: true
          });
          if (cache.length < token2.len) {
            return super.readToken(token2, position);
          }
          offset = 0;
        }
        cache.tokenizer.setPosition(this.tokenizer.position + token2.len);
        if (token2 instanceof VorbisPictureToken) {
          return token2.get(cache.data.slice(offset, offset + token2.len), 0);
        }
        return token2.get(cache.data, offset);
      }
      /**
       * Scan FLAC audio frames to recover the total sample count when STREAMINFO
       * totalSamples is zero. Walks frame headers looking for valid sync codes and
       * CRC-8, tracking the last frame number / coded sample number. Gated behind
       * `duration: true`; traverses the remaining input, including streams of unknown size.
       */
      async scanFramesForDuration() {
        const sampleRate = this.metadata.format.sampleRate;
        const streamInfo = this.streamInfo;
        if (!sampleRate || !streamInfo) {
          return;
        }
        const fixedBlockSize = streamInfo.minimumBlockSize > 0 && streamInfo.minimumBlockSize === streamInfo.maximumBlockSize ? streamInfo.minimumBlockSize : void 0;
        let lastFrameNumber = -1;
        let lastCodedSampleNumber = -1;
        let frameBlockSize;
        let nominalBlockSize = fixedBlockSize;
        let blockingStrategy = false;
        let frameCount = 0;
        const overlap = 15;
        const data2 = new Uint8Array(Math.min(64 * 1024, getMaxMemoryAllocation(this.options)));
        let retained = 0;
        while (true) {
          const remaining = this.tokenizer.fileInfo.size === void 0 ? data2.length - retained : Math.max(0, this.tokenizer.fileInfo.size - this.tokenizer.position);
          const read2 = await this.tokenizer.readBuffer(data2.subarray(retained), {
            length: Math.min(data2.length - retained, remaining),
            mayBeLess: true
          });
          const atEnd = read2 === 0 || this.tokenizer.position === this.tokenizer.fileInfo.size;
          const scanData = data2.subarray(0, retained + read2);
          const scanEnd = atEnd ? scanData.length : Math.max(0, scanData.length - overlap);
          for (let i = scanData.indexOf(255); i >= 0 && i < scanEnd; i = scanData.indexOf(255, i + 1)) {
            try {
              const header2 = parseFlacFrameHeader(scanData, i);
              if (!validateFlacFrameCrc8(scanData.subarray(i, i + header2.headerBytes), header2.crc8Position - i, header2.storedCrc8)) {
                continue;
              }
              if (frameCount > 0 && (header2.blockingStrategy !== blockingStrategy || header2.number <= (blockingStrategy ? lastCodedSampleNumber : lastFrameNumber))) {
                continue;
              }
              ++frameCount;
              blockingStrategy = header2.blockingStrategy;
              if (header2.blockingStrategy) {
                lastCodedSampleNumber = header2.number;
              } else {
                lastFrameNumber = header2.number;
                nominalBlockSize ??= header2.blockSize;
              }
              frameBlockSize = header2.blockSize;
            } catch {
            }
          }
          if (atEnd) {
            break;
          }
          retained = scanData.length - scanEnd;
          data2.copyWithin(0, scanEnd, scanData.length);
        }
        let totalSamples;
        if (!blockingStrategy && lastFrameNumber >= 0 && nominalBlockSize && frameBlockSize) {
          totalSamples = lastFrameNumber * nominalBlockSize + frameBlockSize;
        } else if (blockingStrategy && lastCodedSampleNumber >= 0 && frameBlockSize) {
          totalSamples = lastCodedSampleNumber + frameBlockSize;
        }
        if (totalSamples && totalSamples > 0) {
          this.metadata.setFormat("numberOfSamples", totalSamples);
          this.metadata.setFormat("duration", totalSamples / sampleRate);
        }
      }
      async parseDataBlock(blockHeader) {
        switch (blockHeader.type) {
          case BlockType.STREAMINFO:
            return this.readBlockStreamInfo(blockHeader.length);
          case BlockType.PADDING:
            break;
          case BlockType.APPLICATION:
            break;
          case BlockType.SEEKTABLE:
            break;
          case BlockType.VORBIS_COMMENT:
            return this.readComment(blockHeader.length);
          case BlockType.CUESHEET:
            break;
          case BlockType.PICTURE:
            await this.parsePicture(blockHeader.length);
            return;
          default:
            this.metadata.addWarning(`Unknown block type: ${blockHeader.type}`);
        }
        return this.tokenizer.ignore(blockHeader.length).then();
      }
      /**
       * Parse STREAMINFO
       */
      async readBlockStreamInfo(dataLen) {
        if (dataLen !== BlockStreamInfo.len) {
          throw new FlacContentError2("Unexpected block-stream-info length");
        }
        const streamInfo = await this.readToken(BlockStreamInfo);
        if (this.metadataBuffer) {
          streamInfo.fileMD5 = new Uint8Array(streamInfo.fileMD5);
        }
        this.streamInfo = streamInfo;
        this.metadata.setFormat("container", "FLAC");
        this.processsStreamInfo(streamInfo);
      }
      /**
       * Parse STREAMINFO
       */
      processsStreamInfo(streamInfo) {
        this.metadata.setFormat("codec", "FLAC");
        this.metadata.setFormat("hasAudio", true);
        this.metadata.setFormat("lossless", true);
        this.metadata.setFormat("numberOfChannels", streamInfo.channels);
        this.metadata.setFormat("bitsPerSample", streamInfo.bitsPerSample);
        this.metadata.setFormat("sampleRate", streamInfo.sampleRate);
        if (streamInfo.totalSamples > 0) {
          this.metadata.setFormat("duration", streamInfo.totalSamples / streamInfo.sampleRate);
        }
      }
      /**
       * Read VORBIS_COMMENT from tokenizer
       * Ref: https://www.xiph.org/vorbis/doc/Vorbis_I_spec.html#x1-640004.2.3
       */
      async readComment(dataLen) {
        const data2 = await this.readToken(new Uint8ArrayType(dataLen));
        return this.parseComment(data2);
      }
      /**
       * Parse VORBIS_COMMENT
       * Ref: https://www.xiph.org/vorbis/doc/Vorbis_I_spec.html#x1-640004.2.3
       */
      async parseComment(data2) {
        const decoder = new VorbisDecoder2(data2, 0);
        const { vendor, comments } = decoder.parseCommentList((message) => new FlacContentError2(message), getMaxMetadataEntries(this.options));
        if (vendor.length > 0) {
          this.metadata.setFormat("tool", vendor);
        }
        for (const tag of comments) {
          if (tag.key === "ENCODER") {
            this.metadata.setFormat("tool", tag.value);
          }
          await this.addTag(tag.key, tag.value);
        }
      }
      async parsePicture(dataLen) {
        if (this.options.skipCovers) {
          return this.tokenizer.ignore(dataLen);
        }
        return this.addPicture(() => this.readToken(new VorbisPictureToken(dataLen, { createError: malformedPicture })));
      }
      /**
       * Add a picture, or a warning if it is malformed
       * @param read Reads the picture, with `malformedPicture` as the error factory
       */
      async addPicture(read2) {
        let picture;
        try {
          picture = await read2();
        } catch (error) {
          if (error instanceof MalformedPictureError) {
            this.metadata.addWarning(`Malformed FLAC picture skipped: ${error.message}`);
            return;
          }
          throw error;
        }
        return this.addPictureTag(picture);
      }
      addPictureTag(picture) {
        return this.addTag("METADATA_BLOCK_PICTURE", picture);
      }
      addTag(id, value) {
        return addVorbisTag(this.metadata, this.options, id, value);
      }
    };
  }
});

// node_modules/music-metadata/lib/flac/FlacLoader.js
var flacParser, flacParserLoader;
var init_FlacLoader = __esm({
  "node_modules/music-metadata/lib/flac/FlacLoader.js"() {
    flacParserLoader = {
      parserType: "flac",
      extensions: [".flac"],
      mimeTypes: ["audio/flac"],
      async load() {
        flacParser ??= (await Promise.resolve().then(() => (init_FlacParser(), FlacParser_exports))).FlacParser;
        return flacParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/ebml/types.js
var DataType3;
var init_types = __esm({
  "node_modules/music-metadata/lib/ebml/types.js"() {
    DataType3 = {
      string: 0,
      uint: 1,
      uid: 2,
      bool: 3,
      binary: 4,
      float: 5,
      int: 6
    };
  }
});

// node_modules/music-metadata/lib/ebml/EbmlIterator.js
function readSize(data2) {
  const unknown = data2[0] === 255 >> data2.length && data2.subarray(1).every((byte) => byte === 255);
  return unknown ? -1 : readUIntBE(data2, data2.length);
}
function readUIntBE(buf, len) {
  return Number(readUIntBeAsBigInt(buf, len));
}
function readUIntBeAsBigInt(buf, len) {
  const normalizedNumber = new Uint8Array(8);
  const cleanNumber = buf.subarray(0, len);
  try {
    normalizedNumber.set(cleanNumber, 8 - len);
    return UINT64_BE.get(normalizedNumber, 0);
  } catch (_error) {
    return BigInt(-1);
  }
}
var EbmlContentError, ParseAction, EbmlIterator;
var init_EbmlIterator = __esm({
  "node_modules/music-metadata/lib/ebml/EbmlIterator.js"() {
    init_lib();
    init_lib3();
    init_lib3();
    init_Allocation();
    init_ParseError();
    init_types();
    EbmlContentError = class extends makeUnexpectedFileContentError("EBML") {
    };
    ParseAction = {
      ReadNext: 0,
      // Continue reading the next elements
      IgnoreElement: 2,
      // Ignore (do not read) this element
      SkipSiblings: 3,
      // Skip all remaining elements at the same level
      TerminateParsing: 4,
      // Terminate the parsing process
      SkipElement: 5
      // Consider the element has read, assume position is at the next element
    };
    EbmlIterator = class {
      options;
      parserMap = /* @__PURE__ */ new Map();
      ebmlMaxIDLength = 4;
      ebmlMaxSizeLength = 8;
      tokenizer;
      elementHeader;
      pendingElement;
      truncatedPayload = false;
      stopTraversal = false;
      /** Whether a payload or known-size container ended before its boundary. */
      get hasTruncatedPayload() {
        return this.truncatedPayload;
      }
      /**
       * @param {ITokenizer} tokenizer Input
       * @param tokenizer
       */
      constructor(tokenizer, options = {}) {
        this.options = options;
        this.tokenizer = tokenizer;
        const maxMemoryAllocation = getMaxMemoryAllocation(options);
        this.elementHeader = new Uint8Array(Math.min(12, maxMemoryAllocation));
        this.parserMap.set(DataType3.uint, (e) => this.readUint(e));
        this.parserMap.set(DataType3.int, (e) => this.readInt(e));
        this.parserMap.set(DataType3.string, (e) => this.readString(e));
        this.parserMap.set(DataType3.binary, (e) => this.readBuffer(e));
        this.parserMap.set(DataType3.uid, async (e) => this.readBuffer(e));
        this.parserMap.set(DataType3.bool, (e) => this.readFlag(e));
        this.parserMap.set(DataType3.float, (e) => this.readFloat(e));
      }
      async iterate(dtdElement, posDone, listener) {
        const root = { ...dtdElement, id: 0, parent: void 0 };
        const tree = await this.parseContainer(
          root,
          posDone,
          {
            startNext: listener.startNext,
            collect: listener.collect ?? (() => true),
            binaryPrefixLength: listener.binaryPrefixLength,
            elementValue: async (element, value, offset) => {
              await listener.elementValue?.(element, value, offset);
              await listener.onElement?.({ id: element.id, element, value, offset });
            }
          },
          listener.collect?.(root) ?? true,
          // An unbounded synthetic root must not turn normal stream EOF into truncation.
          posDone === Number.MAX_SAFE_INTEGER || posDone === Number.POSITIVE_INFINITY
        );
        return tree;
      }
      async parseContainer(dtdElement, posDone, listener, collect, unknownSize = false) {
        const tree = {};
        while (this.pendingElement || this.tokenizer.position < posDone) {
          let element;
          const elementPosition = this.pendingElement?.position ?? this.tokenizer.position;
          try {
            if (this.pendingElement) {
              element = this.pendingElement.header;
              this.pendingElement = void 0;
            } else {
              element = await this.readElement();
            }
          } catch (error) {
            if (error instanceof EndOfStreamError) {
              this.truncatedPayload ||= !unknownSize && elementPosition < posDone || this.tokenizer.position > elementPosition || await this.tokenizer.peekBuffer(this.elementHeader, { mayBeLess: true }) > 0;
              break;
            }
            throw error;
          }
          const definition = dtdElement.container?.[element.id];
          if (!definition && unknownSize) {
            let ancestor = dtdElement.parent;
            while (ancestor) {
              if (ancestor.container?.[element.id]) {
                this.pendingElement = { header: element, position: elementPosition };
                return tree;
              }
              ancestor = ancestor.parent;
            }
          }
          if (definition) {
            const child = { ...definition, id: element.id, parent: dtdElement, length: element.len };
            const action = await listener.startNext(child);
            switch (action) {
              case ParseAction.ReadNext:
                {
                  if (child.container) {
                    const declaredEnd = element.len >= 0 ? this.tokenizer.position + element.len : posDone;
                    const childEnd = Math.min(posDone, this.tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY, declaredEnd);
                    this.truncatedPayload ||= element.len >= 0 && declaredEnd > childEnd;
                    const res = await this.parseContainer(child, childEnd, listener, collect || listener.collect(child), element.len < 0);
                    if (collect) {
                      this.collect(tree, child, res);
                    }
                    if (this.stopTraversal) {
                      return tree;
                    }
                    await listener.elementValue(child, res, elementPosition);
                  } else {
                    const parser = child.value === void 0 ? void 0 : this.parserMap.get(child.value);
                    if (typeof parser === "function") {
                      const end = Math.min(posDone, this.tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY);
                      if (!Number.isSafeInteger(element.len) || element.len < 0 || element.len > end - this.tokenizer.position) {
                        throw new EbmlContentError(`Invalid element length: ${element.len}`);
                      }
                      const prefix = child.value === DataType3.binary ? listener.binaryPrefixLength?.(child) : void 0;
                      if (prefix !== void 0 && (!Number.isSafeInteger(prefix) || prefix < 0)) {
                        throw new EbmlContentError(`Invalid binary prefix length: ${prefix}`);
                      }
                      const length = prefix === void 0 ? element.len : Math.min(element.len, prefix);
                      let value;
                      try {
                        value = await parser({ ...element, len: length });
                      } catch (error) {
                        if (prefix === void 0 || !(error instanceof EndOfStreamError)) {
                          throw error;
                        }
                        this.truncatedPayload = true;
                        this.stopTraversal = true;
                        return tree;
                      }
                      if (length < element.len && !await this.ignore(element.len - length, posDone)) {
                        return tree;
                      }
                      if (collect) {
                        this.collect(tree, child, value);
                      }
                      await listener.elementValue(child, value, elementPosition);
                    } else {
                      if (!await this.ignore(element.len, posDone)) {
                        return tree;
                      }
                    }
                  }
                }
                break;
              case ParseAction.SkipElement:
                break;
              case ParseAction.IgnoreElement:
                if (!await this.ignore(element.len, posDone)) {
                  return tree;
                }
                break;
              case ParseAction.SkipSiblings:
                if (!await this.ignore(posDone - this.tokenizer.position, posDone)) {
                  return tree;
                }
                break;
              case ParseAction.TerminateParsing:
                return tree;
            }
          } else {
            switch (element.id) {
              case 236:
                if (!await this.ignore(element.len, posDone)) {
                  return tree;
                }
                break;
              default:
                if (!await this.ignore(element.len, posDone)) {
                  return tree;
                }
            }
          }
        }
        return tree;
      }
      collect(tree, element, value) {
        if (element.multiple) {
          const values2 = tree[element.name] ??= [];
          if (Array.isArray(values2)) {
            if (values2.length >= getMaxMetadataEntries(this.options)) {
              throw new EbmlContentError("Collected EBML element count exceeds entry limit");
            }
            values2.push(value);
          }
        } else {
          tree[element.name] = value;
        }
      }
      async ignore(length, posDone) {
        const end = Math.min(posDone, this.tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY);
        const boundedLength = length < 0 ? end - this.tokenizer.position : Math.min(length, end - this.tokenizer.position);
        if (!Number.isSafeInteger(boundedLength) || boundedLength < 0) {
          throw new EbmlContentError(`Invalid element length: ${length}`);
        }
        this.truncatedPayload ||= length >= 0 && boundedLength < length;
        try {
          const complete = await this.tokenizer.ignore(boundedLength) === boundedLength;
          this.truncatedPayload ||= !complete;
          return complete;
        } catch (error) {
          if (error instanceof EndOfStreamError) {
            this.truncatedPayload = true;
            return false;
          }
          throw error;
        }
      }
      async readVintData(maxLength) {
        const msb = await this.tokenizer.peekNumber(UINT8);
        let mask = 128;
        let oc = 1;
        while ((msb & mask) === 0) {
          if (oc > maxLength) {
            throw new EbmlContentError("VINT value exceeding maximum size");
          }
          ++oc;
          mask >>= 1;
        }
        const id = new Uint8Array(oc);
        await this.tokenizer.readBuffer(id);
        return id;
      }
      async readElement() {
        if (isRandomAccessTokenizer(this.tokenizer) && this.elementHeader.length === 12) {
          const available = await this.tokenizer.peekBuffer(this.elementHeader, { mayBeLess: true });
          const width = (offset, maximum) => {
            if (offset >= available) {
              throw new EndOfStreamError();
            }
            for (let length = 1; length <= maximum; ++length) {
              if ((this.elementHeader[offset] & 128 >> length - 1) !== 0) {
                if (offset + length > available) {
                  throw new EndOfStreamError();
                }
                return length;
              }
            }
            throw new EbmlContentError("VINT value exceeding maximum size");
          };
          const idLength = width(0, this.ebmlMaxIDLength);
          const sizeLength = width(idLength, this.ebmlMaxSizeLength);
          const id2 = readUIntBE(this.elementHeader.subarray(0, idLength), idLength);
          const lenField2 = this.elementHeader.subarray(idLength, idLength + sizeLength);
          lenField2[0] ^= 128 >> sizeLength - 1;
          this.tokenizer.setPosition(this.tokenizer.position + idLength + sizeLength);
          return { id: id2, len: readSize(lenField2) };
        }
        const id = await this.readVintData(this.ebmlMaxIDLength);
        const lenField = await this.readVintData(this.ebmlMaxSizeLength);
        lenField[0] ^= 128 >> lenField.length - 1;
        return {
          id: readUIntBE(id, id.length),
          len: readSize(lenField)
        };
      }
      async readFloat(e) {
        switch (e.len) {
          case 0:
            return 0;
          case 4:
            return this.tokenizer.readNumber(Float32_BE);
          case 8:
            return this.tokenizer.readNumber(Float64_BE);
          case 10:
            return this.tokenizer.readNumber(Float64_BE);
          default:
            throw new EbmlContentError(`Invalid IEEE-754 float length: ${e.len}`);
        }
      }
      async readFlag(e) {
        return await this.readUint(e) === 1;
      }
      async readUint(e) {
        const buf = await this.readBuffer(e);
        return readUIntBE(buf, e.len);
      }
      async readInt(e) {
        const buffer = await this.readBuffer(e);
        const value = readUIntBeAsBigInt(buffer, e.len);
        return Number(buffer[0] & 128 ? value - (1n << BigInt(8 * e.len)) : value);
      }
      async readString(e) {
        const buf = await this.readBuffer(e);
        const rawString = new StringType(e.len, "utf-8").get(buf, 0);
        return rawString.replace(/\x00.*$/g, "");
      }
      async readBuffer(e) {
        return readBuffer(this.tokenizer, e.len, this.options, void 0, (message) => new EbmlContentError(message));
      }
    };
  }
});

// node_modules/music-metadata/lib/matroska/MatroskaDtd.js
var matroskaDtd;
var init_MatroskaDtd = __esm({
  "node_modules/music-metadata/lib/matroska/MatroskaDtd.js"() {
    init_types();
    matroskaDtd = {
      name: "dtd",
      container: {
        440786851: {
          // 5.1
          name: "ebml",
          container: {
            17030: { name: "ebmlVersion", value: DataType3.uint },
            // 5.1.1
            17143: { name: "ebmlReadVersion", value: DataType3.uint },
            // 5.1.2
            17138: { name: "ebmlMaxIDWidth", value: DataType3.uint },
            // 5.1.3
            17139: { name: "ebmlMaxSizeWidth", value: DataType3.uint },
            // 5.1.4
            17026: { name: "docType", value: DataType3.string },
            // 5.1.5
            17031: { name: "docTypeVersion", value: DataType3.uint },
            // 5.1.6
            17029: { name: "docTypeReadVersion", value: DataType3.uint }
            // 5.1.7
          }
        },
        // Matroska segments
        408125543: {
          name: "segment",
          container: {
            // Meta Seek Information (also known as MetaSeek)
            290298740: {
              name: "seekHead",
              multiple: true,
              container: {
                19899: {
                  name: "seek",
                  multiple: true,
                  container: {
                    21419: { name: "id", value: DataType3.binary },
                    21420: { name: "position", value: DataType3.uint }
                  }
                }
              }
            },
            // Segment Information
            357149030: {
              name: "info",
              container: {
                29604: { name: "uid", value: DataType3.uid },
                29572: { name: "filename", value: DataType3.string },
                3979555: { name: "prevUID", value: DataType3.uid },
                3965867: { name: "prevFilename", value: DataType3.string },
                4110627: { name: "nextUID", value: DataType3.uid },
                4096955: { name: "nextFilename", value: DataType3.string },
                2807729: { name: "timecodeScale", value: DataType3.uint },
                17545: { name: "duration", value: DataType3.float },
                17505: { name: "dateUTC", value: DataType3.int },
                31657: { name: "title", value: DataType3.string },
                19840: { name: "muxingApp", value: DataType3.string },
                22337: { name: "writingApp", value: DataType3.string }
              }
            },
            // Cluster
            524531317: {
              name: "cluster",
              multiple: true,
              container: {
                231: { name: "timecode", value: DataType3.uint },
                22612: {
                  name: "silentTracks",
                  container: {
                    22743: { name: "trackNumber", value: DataType3.uint, multiple: true }
                  }
                },
                167: { name: "position", value: DataType3.uint },
                171: { name: "prevSize", value: DataType3.uint },
                160: {
                  name: "blockGroup",
                  multiple: true,
                  container: {
                    161: { name: "block", value: DataType3.binary },
                    162: { name: "blockVirtual", value: DataType3.binary },
                    155: { name: "blockDuration", value: DataType3.uint },
                    30114: { name: "discardPadding", value: DataType3.int }
                  }
                },
                163: { name: "simpleBlock", value: DataType3.binary, multiple: true }
              }
            },
            // Track
            374648427: {
              name: "tracks",
              container: {
                174: {
                  name: "entries",
                  multiple: true,
                  container: {
                    215: { name: "trackNumber", value: DataType3.uint },
                    29637: { name: "uid", value: DataType3.uid },
                    131: { name: "trackType", value: DataType3.uint },
                    185: { name: "flagEnabled", value: DataType3.bool },
                    136: { name: "flagDefault", value: DataType3.bool },
                    21930: { name: "flagForced", value: DataType3.bool },
                    // extended
                    156: { name: "flagLacing", value: DataType3.bool },
                    28135: { name: "minCache", value: DataType3.uint },
                    28152: { name: "maxCache", value: DataType3.uint },
                    2352003: { name: "defaultDuration", value: DataType3.uint },
                    2306383: { name: "trackTimecodeScale", value: DataType3.float },
                    22186: { name: "codecDelay", value: DataType3.uint },
                    21358: { name: "name", value: DataType3.string },
                    2274716: { name: "language", value: DataType3.string },
                    2274717: { name: "languageIETF", value: DataType3.string },
                    134: { name: "codecID", value: DataType3.string },
                    25506: { name: "codecPrivate", value: DataType3.binary },
                    2459272: { name: "codecName", value: DataType3.string },
                    3839639: { name: "codecSettings", value: DataType3.string },
                    3883072: { name: "codecInfoUrl", value: DataType3.string, multiple: true },
                    2536e3: { name: "codecDownloadUrl", value: DataType3.string, multiple: true },
                    170: { name: "codecDecodeAll", value: DataType3.bool },
                    28587: { name: "trackOverlay", value: DataType3.uint, multiple: true },
                    // Video
                    224: {
                      name: "video",
                      container: {
                        154: { name: "flagInterlaced", value: DataType3.uint },
                        21432: { name: "stereoMode", value: DataType3.uint },
                        176: { name: "pixelWidth", value: DataType3.uint },
                        186: { name: "pixelHeight", value: DataType3.uint },
                        21680: { name: "displayWidth", value: DataType3.uint },
                        21690: { name: "displayHeight", value: DataType3.uint },
                        21682: { name: "displayUnit", value: DataType3.uint },
                        21683: { name: "aspectRatioType", value: DataType3.uint },
                        3061028: { name: "colourSpace", value: DataType3.binary },
                        3126563: { name: "gammaValue", value: DataType3.float }
                      }
                    },
                    // Audio
                    225: {
                      name: "audio",
                      container: {
                        181: { name: "samplingFrequency", value: DataType3.float },
                        30901: { name: "outputSamplingFrequency", value: DataType3.float },
                        159: { name: "channels", value: DataType3.uint },
                        // https://www.matroska.org/technical/specs/index.html
                        32123: { name: "channelPositions", value: DataType3.binary },
                        25188: { name: "bitDepth", value: DataType3.uint }
                      }
                    },
                    // Content Encoding
                    28032: {
                      name: "contentEncodings",
                      container: {
                        25152: {
                          name: "contentEncoding",
                          multiple: true,
                          container: {
                            20529: { name: "order", value: DataType3.uint },
                            20530: { name: "scope", value: DataType3.uint },
                            20531: { name: "type", value: DataType3.uint },
                            20532: {
                              name: "contentCompression",
                              container: {
                                16980: { name: "contentCompAlgo", value: DataType3.uint },
                                16981: { name: "contentCompSettings", value: DataType3.binary }
                              }
                            },
                            20533: {
                              name: "contentEncryption",
                              container: {
                                18401: { name: "contentEncAlgo", value: DataType3.uint },
                                18402: { name: "contentEncKeyID", value: DataType3.binary },
                                18403: { name: "contentSignature", value: DataType3.binary },
                                18404: { name: "contentSigKeyID", value: DataType3.binary },
                                18405: { name: "contentSigAlgo", value: DataType3.uint },
                                18406: { name: "contentSigHashAlgo", value: DataType3.uint }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            // Cueing Data
            475249515: {
              name: "cues",
              container: {
                187: {
                  name: "cuePoint",
                  multiple: true,
                  container: {
                    179: { name: "cueTime", value: DataType3.uint },
                    183: {
                      name: "positions",
                      multiple: true,
                      container: {
                        247: { name: "track", value: DataType3.uint },
                        241: { name: "clusterPosition", value: DataType3.uint },
                        21368: { name: "blockNumber", value: DataType3.uint },
                        234: { name: "codecState", value: DataType3.uint },
                        219: {
                          name: "reference",
                          multiple: true,
                          container: {
                            150: { name: "time", value: DataType3.uint },
                            151: { name: "cluster", value: DataType3.uint },
                            21343: { name: "number", value: DataType3.uint },
                            235: { name: "codecState", value: DataType3.uint }
                          }
                        },
                        240: { name: "relativePosition", value: DataType3.uint }
                        // extended
                      }
                    }
                  }
                }
              }
            },
            // Attachment
            423732329: {
              name: "attachments",
              container: {
                24999: {
                  name: "attachedFiles",
                  multiple: true,
                  container: {
                    18046: { name: "description", value: DataType3.string },
                    18030: { name: "name", value: DataType3.string },
                    18016: { name: "mimeType", value: DataType3.string },
                    18012: { name: "data", value: DataType3.binary },
                    18094: { name: "uid", value: DataType3.uid }
                  }
                }
              }
            },
            // Chapters
            272869232: {
              name: "chapters",
              container: {
                17849: {
                  name: "editionEntry",
                  multiple: true,
                  container: {
                    182: {
                      name: "chapterAtom",
                      multiple: true,
                      container: {
                        29636: { name: "uid", value: DataType3.uid },
                        145: { name: "timeStart", value: DataType3.uint },
                        146: { name: "timeEnd", value: DataType3.uint },
                        152: { name: "hidden", value: DataType3.bool },
                        17816: { name: "enabled", value: DataType3.bool },
                        143: {
                          name: "track",
                          container: {
                            137: { name: "trackUID", value: DataType3.uid, multiple: true }
                          }
                        },
                        128: {
                          name: "display",
                          multiple: true,
                          container: {
                            133: { name: "string", value: DataType3.string },
                            17276: { name: "language", value: DataType3.string, multiple: true },
                            17278: { name: "country", value: DataType3.string, multiple: true }
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            // Tagging
            307544935: {
              name: "tags",
              multiple: true,
              container: {
                29555: {
                  name: "tag",
                  multiple: true,
                  container: {
                    25536: {
                      name: "target",
                      container: {
                        25541: { name: "tagTrackUID", value: DataType3.uid, multiple: true },
                        25540: { name: "tagChapterUID", value: DataType3.uid, multiple: true },
                        25542: { name: "tagAttachmentUID", value: DataType3.uid, multiple: true },
                        25546: { name: "targetType", value: DataType3.string },
                        // extended
                        26826: { name: "targetTypeValue", value: DataType3.uint },
                        // extended
                        25545: { name: "tagEditionUID", value: DataType3.uid, multiple: true }
                        // extended
                      }
                    },
                    26568: {
                      name: "simpleTags",
                      multiple: true,
                      container: {
                        17827: { name: "name", value: DataType3.string },
                        17543: { name: "string", value: DataType3.string },
                        17541: { name: "binary", value: DataType3.binary },
                        17530: { name: "language", value: DataType3.string },
                        // extended
                        17531: { name: "languageIETF", value: DataType3.string },
                        // extended
                        17540: { name: "default", value: DataType3.bool }
                        // extended
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/matroska/types.js
var TargetType;
var init_types2 = __esm({
  "node_modules/music-metadata/lib/matroska/types.js"() {
    init_type();
    TargetType = {
      10: "shot",
      20: "scene",
      30: "track",
      40: "part",
      50: "album",
      60: "edition",
      70: "collection"
    };
  }
});

// node_modules/music-metadata/lib/matroska/MatroskaParser.js
var MatroskaParser_exports = {};
__export(MatroskaParser_exports, {
  MatroskaParser: () => MatroskaParser
});
function statisticsDuration(value) {
  const match = value?.match(/^(\d+):([0-5]\d):([0-5]\d(?:\.\d+)?)$/);
  if (match) {
    const seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return seconds;
    }
  }
  return void 0;
}
function isCompleteTrack(entry) {
  return typeof entry.trackNumber === "number" && Number.isSafeInteger(entry.trackNumber) && entry.trackNumber > 0 && typeof entry.codecID === "string" && entry.codecID.length > 0 && Object.values(TrackType).some((type) => type === entry.trackType);
}
function isCompleteFile(file) {
  return typeof file.name === "string" && typeof file.mimeType === "string" && file.data instanceof Uint8Array && file.uid instanceof Uint8Array;
}
function videoInfo(video) {
  const { flagInterlaced, ...properties } = video;
  const result = properties;
  if (flagInterlaced === 1 || flagInterlaced === 2) {
    result.flagInterlaced = flagInterlaced === 1;
  }
  return result;
}
var targetTypes, MatroskaParser;
var init_MatroskaParser = __esm({
  "node_modules/music-metadata/lib/matroska/MatroskaParser.js"() {
    init_Allocation();
    init_BasicParser();
    init_TrackInfo();
    init_EbmlIterator();
    init_MatroskaDtd();
    init_types2();
    targetTypes = TargetType;
    MatroskaParser = class extends BasicParser {
      tracksByUid = /* @__PURE__ */ new Map();
      trackStatistics = /* @__PURE__ */ new Map();
      /** SeekHead positions in the file, ascending */
      seekOffsets = [];
      /** First entry of seekOffsets that may still lie ahead */
      nextSeek = 0;
      seekHeadCount = 0;
      seekHeadOffset = 0;
      selectedAudioTrackUid;
      albumCandidates = [];
      /**
       * Use index to skip multiple segment/cluster elements at once.
       * Significant performance impact
       */
      flagUseIndexToSkipClusters = this.options.mkvUseIndex ?? false;
      /**
       * When `duration: true` and no duration from Segment Info / track statistics,
       * scan Cluster block timing to recover presentation duration.
       */
      flagScanClusterTiming = false;
      skippedClusterTiming = false;
      timecodeScaleNs = 1e6;
      clusterTimecode;
      /** Bytes of all clusters, undefined when not known */
      clusterBytes = 0;
      clusterTracks = /* @__PURE__ */ new Map();
      selectedAudioTrackNumber;
      tracksRead = false;
      pendingClusterBlocks = [];
      pendingTrackBlocks = [];
      async parse() {
        const containerSize = this.tokenizer.fileInfo.size ?? Number.MAX_SAFE_INTEGER;
        const attachmentMimeTypes = /* @__PURE__ */ new WeakMap();
        const matroskaIterator = new EbmlIterator(this.tokenizer, this.options);
        await matroskaIterator.iterate(matroskaDtd, containerSize, {
          // Process tags and attachments one at a time. Never assemble a Segment/root tree.
          collect: (element) => [290298740, 357149030, 374648427, 29555, 24999].includes(element.id) || this.flagScanClusterTiming && element.id === 160,
          // Track VINT (up to 8 bytes), signed timestamp, flags and optional lace count.
          // Never allocate encoded frames or accumulate whole Clusters to recover timing.
          binaryPrefixLength: (element) => element.id === 161 || element.id === 163 ? 12 : void 0,
          startNext: async (element) => {
            switch (element.id) {
              case 408125543:
                this.seekHeadOffset = this.tokenizer.position;
                this.seekOffsets = [];
                this.seekHeadCount = 0;
                return ParseAction.ReadNext;
              case 423732329:
                return this.options.skipCovers ? ParseAction.IgnoreElement : ParseAction.ReadNext;
              case 18012: {
                const mimeType = element.parent && attachmentMimeTypes.get(element.parent);
                return mimeType !== void 0 && !mimeType.startsWith("image/") ? ParseAction.IgnoreElement : ParseAction.ReadNext;
              }
              case 290298740:
                return this.flagUseIndexToSkipClusters && ++this.seekHeadCount <= 2 ? ParseAction.ReadNext : ParseAction.IgnoreElement;
              case 25506:
              // CodecPrivate is not exposed as metadata.
              case 28032:
              // ContentEncodings
              case 272869232:
              // Chapters are not currently exposed by this parser.
              case 475249515:
                return ParseAction.IgnoreElement;
              case 524531317:
                this.clusterTimecode = void 0;
                this.pendingClusterBlocks = [];
                this.addClusterBytes(element.length);
                this.flagScanClusterTiming = !!this.options.duration && this.metadata.format.duration === void 0 && statisticsDuration(this.selectedAudioTrackUid ? this.trackStatistics.get(this.selectedAudioTrackUid)?.get("DURATION") : void 0) === void 0;
                this.skippedClusterTiming ||= !this.flagScanClusterTiming;
                if (this.flagScanClusterTiming || element.length === -1) {
                  return ParseAction.ReadNext;
                }
                if (this.flagUseIndexToSkipClusters) {
                  while (this.nextSeek < this.seekOffsets.length && this.seekOffsets[this.nextSeek] <= this.tokenizer.position) {
                    ++this.nextSeek;
                  }
                  const next = this.seekOffsets[this.nextSeek];
                  if (next !== void 0) {
                    const ignoreSize = next - this.tokenizer.position;
                    this.clusterBytes = void 0;
                    await this.tokenizer.ignore(ignoreSize);
                    return ParseAction.SkipElement;
                  }
                }
                return ParseAction.IgnoreElement;
              case 160:
                return this.flagScanClusterTiming ? ParseAction.ReadNext : ParseAction.IgnoreElement;
              case 161:
              // Block
              case 163:
                if (element.length !== void 0 && element.length > (this.tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY) - this.tokenizer.position) {
                  return ParseAction.IgnoreElement;
                }
                return this.flagScanClusterTiming ? ParseAction.ReadNext : ParseAction.IgnoreElement;
              case 162:
                return ParseAction.IgnoreElement;
              default:
                return ParseAction.ReadNext;
            }
          },
          onElement: async (event) => {
            switch (event.id) {
              case 17026:
                this.metadata.setFormat("container", `EBML/${event.value}`);
                break;
              case 290298740: {
                const seekHead = event.value;
                const offsets = (seekHead.seek ?? []).flatMap(({ position }) => position === void 0 ? [] : [position + this.seekHeadOffset]);
                this.seekOffsets = [...this.seekOffsets, ...offsets].sort((a, b) => a - b);
                this.nextSeek = 0;
                break;
              }
              case 357149030:
                {
                  const info = event.value;
                  if (info.title !== void 0) {
                    await this.addTag("segment:title", info.title);
                  }
                  const timecodeScale = info.timecodeScale ? info.timecodeScale : 1e6;
                  this.timecodeScaleNs = timecodeScale;
                  if (typeof info.duration === "number") {
                    const duration = info.duration * timecodeScale / 1e9;
                    if (Number.isFinite(duration) && duration > 0) {
                      this.metadata.setFormat("duration", duration);
                      this.metadata.setFormat("containerDuration", duration);
                    }
                  }
                }
                break;
              case 374648427:
                {
                  const audioTracks = event.value;
                  if (audioTracks?.entries) {
                    const entries = audioTracks.entries.filter((entry) => {
                      if (isCompleteTrack(entry)) {
                        return true;
                      }
                      this.clusterBytes = void 0;
                      this.metadata.addWarning("Ignoring Matroska track without valid TrackNumber, TrackType or CodecID");
                      return false;
                    }).filter(isCompleteTrack);
                    entries.forEach((entry) => {
                      const stream = {
                        id: entry.trackNumber,
                        codecId: entry.codecID,
                        codecName: entry.codecName ?? entry.codecID.replace(/^[AV]_/, ""),
                        codecSettings: entry.codecSettings,
                        flagDefault: entry.flagDefault ?? true,
                        flagLacing: entry.flagLacing ?? true,
                        flagEnabled: entry.flagEnabled ?? true,
                        flagForced: entry.flagForced ?? false,
                        language: entry.languageIETF ?? entry.language ?? "eng",
                        name: entry.name,
                        type: entry.trackType,
                        audio: entry.trackType === TrackType.audio ? {
                          ...entry.audio,
                          samplingFrequency: entry.audio?.samplingFrequency ?? 8e3,
                          channels: entry.audio?.channels ?? 1
                        } : void 0,
                        video: entry.trackType === TrackType.video && entry.video ? videoInfo(entry.video) : void 0
                      };
                      if (stream.video && entry.defaultDuration && entry.defaultDuration > 0) {
                        stream.video = { ...stream.video, frameRate: 1e9 / entry.defaultDuration };
                      }
                      this.clusterTracks.set(entry.trackNumber, {
                        stream,
                        defaultDurationNs: entry.defaultDuration && entry.defaultDuration > 0 ? entry.defaultDuration : void 0,
                        timestampScale: entry.trackTimecodeScale && entry.trackTimecodeScale > 0 ? entry.trackTimecodeScale : 1,
                        codecDelayNs: entry.codecDelay ?? 0,
                        maxEnds: /* @__PURE__ */ new Map(),
                        maxEstimatedEnds: /* @__PURE__ */ new Map()
                      });
                      if (entry.uid) {
                        const key = this.uidKey(entry.uid);
                        this.tracksByUid.set(key, stream);
                      }
                      this.metadata.addStreamInfo(stream);
                    });
                    this.tracksRead = true;
                    for (const { block, clusterTimestamp } of this.pendingTrackBlocks) {
                      this.processBlockTiming(block, clusterTimestamp);
                    }
                    this.pendingTrackBlocks = [];
                    const audioTrack = entries.filter((entry) => entry.trackType === TrackType.audio && entry.flagEnabled !== false).reduce((acc, cur) => {
                      if (!acc) {
                        return cur;
                      }
                      const currentDefault = cur.flagDefault ?? true;
                      const previousDefault = acc.flagDefault ?? true;
                      if (currentDefault !== previousDefault) {
                        return currentDefault ? cur : acc;
                      }
                      if (cur.trackNumber < acc.trackNumber) {
                        return cur;
                      }
                      return acc;
                    }, null);
                    if (audioTrack) {
                      this.selectedAudioTrackNumber = audioTrack.trackNumber;
                      if (audioTrack.uid) {
                        this.selectedAudioTrackUid = this.uidKey(audioTrack.uid);
                      }
                      this.metadata.setFormat("codec", audioTrack.codecID.replace(/^A_/, ""));
                      this.metadata.setFormat("hasAudio", true);
                      this.metadata.setFormat("sampleRate", audioTrack.audio?.outputSamplingFrequency ?? audioTrack.audio?.samplingFrequency ?? 8e3);
                      this.metadata.setFormat("numberOfChannels", audioTrack.audio?.channels ?? 1);
                      if (audioTrack.audio?.bitDepth !== void 0) {
                        this.metadata.setFormat("bitsPerSample", audioTrack.audio.bitDepth);
                      }
                    }
                    for (const [flag, type] of [
                      ["hasAudio", TrackType.audio],
                      ["hasVideo", TrackType.video]
                    ]) {
                      this.metadata.setFormat(flag, this.metadata.format.trackInfo.some((track) => track.type === type));
                    }
                  }
                }
                break;
              case 29555: {
                const tag = event.value;
                const target = tag.target;
                for (const uid of target?.tagTrackUID ?? []) {
                  const key = this.uidKey(uid);
                  if (key !== "0") {
                    const statistics = this.trackStatistics.get(key) ?? /* @__PURE__ */ new Map();
                    for (const simpleTag of tag.simpleTags ?? []) {
                      if (simpleTag.name && typeof simpleTag.string === "string") {
                        statistics.set(simpleTag.name.toUpperCase(), simpleTag.string);
                      }
                    }
                    this.trackStatistics.set(key, statistics);
                  }
                }
                const targetType = target?.targetTypeValue !== void 0 ? targetTypes[target.targetTypeValue] ?? "track" : target?.targetType ?? "track";
                const isTrackTarget = targetType.toLowerCase() === "track";
                const targetUidKeys = (target?.tagTrackUID ?? []).map((uid) => this.uidKey(uid)).filter((uid) => uid !== "0");
                const selectedAudioUid = this.selectedAudioTrackUid;
                const targetsSelectedAudio = selectedAudioUid !== void 0 && targetUidKeys.includes(selectedAudioUid);
                const isUntargeted = (target?.tagTrackUID ?? []).length === 0;
                for (const simpleTag of tag.simpleTags ?? []) {
                  const value = simpleTag.string ?? simpleTag.binary;
                  if (simpleTag.name && value !== void 0) {
                    const nameUpper = simpleTag.name.toUpperCase();
                    if (isTrackTarget && nameUpper === "ALBUM") {
                      this.metadata.addNativeTag("matroska", "track:ALBUM", value);
                      this.albumCandidates.push({
                        value,
                        targetUIDs: targetUidKeys,
                        untargeted: isUntargeted
                      });
                    } else if (isTrackTarget && (nameUpper === "DATE" || nameUpper === "DISC" || nameUpper === "COMPOSER" || nameUpper === "ALBUM_ARTIST")) {
                      if (selectedAudioUid !== void 0 && !targetsSelectedAudio && !isUntargeted) {
                        this.metadata.addNativeTag("matroska", `track:${simpleTag.name}`, value);
                      } else {
                        await this.addTag(`${targetType}:${simpleTag.name}`, value);
                      }
                    } else {
                      await this.addTag(`${targetType}:${simpleTag.name}`, value);
                    }
                  }
                }
                break;
              }
              case 18016:
                if (event.element.parent) {
                  attachmentMimeTypes.set(event.element.parent, event.value);
                }
                break;
              case 24999: {
                const file = event.value;
                if (file.mimeType?.startsWith("image/")) {
                  if (isCompleteFile(file)) {
                    await this.addTag("picture", {
                      data: file.data,
                      format: file.mimeType,
                      description: file.description,
                      name: file.name
                    });
                  } else {
                    this.metadata.addWarning("Ignoring incomplete Matroska image attachment");
                  }
                }
                break;
              }
              // Cluster block-timing duration scan (only when flagScanClusterTiming)
              case 231:
                if (this.flagScanClusterTiming) {
                  this.clusterTimecode = event.value;
                  for (const block of this.pendingClusterBlocks) {
                    this.processBlockTiming(block, event.value);
                  }
                  this.pendingClusterBlocks = [];
                }
                break;
              case 524531317:
                this.skippedClusterTiming ||= this.pendingClusterBlocks.length > 0;
                this.pendingClusterBlocks = [];
                break;
              case 163:
                if (this.flagScanClusterTiming) {
                  this.processBlockPayload(event.value);
                }
                break;
              case 160:
                if (this.flagScanClusterTiming && event.value.block) {
                  this.processBlockPayload(event.value.block, event.value.blockDuration, event.value.discardPadding);
                }
                break;
            }
          }
        });
        this.skippedClusterTiming ||= matroskaIterator.hasTruncatedPayload;
        this.applyTrackStatistics();
        this.applyClusterTiming();
        if (matroskaIterator.hasTruncatedPayload) {
          this.clusterBytes = void 0;
        }
        this.applyBitrate();
        await this.resolveTrackAlbum();
      }
      /**
       * Parse a SimpleBlock / Block binary payload and update the max presentation
       * end time for the referenced track. Block payload layout:
       *   TrackNumber (vint), Timestamp (int16 BE), Flags (1 byte), [lace data], Frame data
       */
      processBlockPayload(data2, blockDuration, discardPadding = 0) {
        if (data2.length < 4) {
          return;
        }
        const first = data2[0];
        let trackNumberLength = 1;
        let mask = 128;
        while ((first & mask) === 0) {
          ++trackNumberLength;
          mask >>= 1;
          if (trackNumberLength > 8) {
            return;
          }
        }
        if (trackNumberLength + 3 > data2.length) {
          return;
        }
        let trackNumber = first & 127 >> trackNumberLength - 1;
        for (let i = 1; i < trackNumberLength; ++i) {
          trackNumber = trackNumber * 256 + data2[i];
        }
        if (!Number.isSafeInteger(trackNumber) || trackNumber <= 0) {
          return;
        }
        const pos = trackNumberLength;
        const timestamp = data2[pos] << 8 | data2[pos + 1];
        const signedTimestamp = timestamp & 32768 ? timestamp - 65536 : timestamp;
        const lacing = data2[pos + 2] >> 1 & 3;
        if (lacing && data2.length < pos + 4) {
          return;
        }
        const frameCount = lacing ? data2[pos + 3] + 1 : 1;
        const block = {
          trackNumber,
          timestamp: signedTimestamp,
          frameCount,
          duration: blockDuration,
          padding: Math.max(0, discardPadding)
        };
        if (this.clusterTimecode === void 0) {
          this.checkTimingEntryLimit(this.pendingClusterBlocks.length);
          this.pendingClusterBlocks.push(block);
        } else {
          this.processBlockTiming(block, this.clusterTimecode);
        }
      }
      processBlockTiming(block, clusterTimestamp) {
        const track = this.clusterTracks.get(block.trackNumber);
        if (!track) {
          if (!this.tracksRead) {
            this.checkTimingEntryLimit(this.pendingTrackBlocks.length);
            this.pendingTrackBlocks.push({ block, clusterTimestamp });
          }
          return;
        }
        const presentation = clusterTimestamp + block.timestamp * track.timestampScale;
        if (!Number.isFinite(presentation)) {
          return;
        }
        const lastTs = track.lastTimestamp;
        if (lastTs !== void 0) {
          const delta = presentation - lastTs;
          if (delta > 0) {
            const curMin = track.minDelta;
            if (curMin === void 0 || delta < curMin) {
              track.minDelta = delta;
            }
          }
        }
        track.lastTimestamp = presentation;
        if (block.duration !== void 0) {
          this.recordTimingEnd(track.maxEnds, presentation + block.duration * track.timestampScale, -block.padding);
        } else if (track.defaultDurationNs !== void 0) {
          this.recordTimingEnd(track.maxEnds, presentation, track.defaultDurationNs * block.frameCount - block.padding);
        } else {
          this.recordTimingEnd(track.maxEstimatedEnds, presentation, -block.padding);
        }
      }
      checkTimingEntryLimit(count) {
        if (count >= getMaxMetadataEntries(this.options)) {
          throw new EbmlContentError("Matroska timing entry count exceeds entry limit");
        }
      }
      recordTimingEnd(ends, timestamp, adjustmentNs) {
        if (!Number.isFinite(timestamp) || !Number.isFinite(adjustmentNs)) {
          return;
        }
        const previous = ends.get(adjustmentNs);
        if (previous === void 0) {
          this.checkTimingEntryLimit(ends.size);
        }
        ends.set(adjustmentNs, Math.max(previous ?? Number.NEGATIVE_INFINITY, timestamp));
      }
      applyClusterTiming() {
        for (const track of this.clusterTracks.values()) {
          if (this.skippedClusterTiming) {
            break;
          }
          let endNs = 0;
          for (const [adjustmentNs, timestamp] of track.maxEnds) {
            endNs = Math.max(endNs, timestamp * this.timecodeScaleNs + adjustmentNs - track.codecDelayNs);
          }
          if (track.minDelta !== void 0) {
            for (const [adjustmentNs, timestamp] of track.maxEstimatedEnds) {
              endNs = Math.max(endNs, (timestamp + track.minDelta) * this.timecodeScaleNs + adjustmentNs - track.codecDelayNs);
            }
          }
          const duration2 = endNs / 1e9;
          if (Number.isFinite(duration2) && duration2 > 0) {
            track.stream.duration ??= duration2;
          }
        }
        const duration = this.selectedAudioTrackNumber === void 0 ? void 0 : this.clusterTracks.get(this.selectedAudioTrackNumber)?.stream.duration;
        if (duration !== void 0 && this.metadata.format.duration === void 0) {
          this.metadata.setFormat("duration", duration);
        }
      }
      addClusterBytes(length) {
        const size = this.tokenizer.fileInfo.size;
        if (length === void 0 || length < 0 || // Unknown length, as written to a stream
        size !== void 0 && length > size - this.tokenizer.position) {
          this.clusterBytes = void 0;
        } else if (this.clusterBytes !== void 0) {
          this.clusterBytes += length;
        }
      }
      /**
       * Set the bitrate of the selected audio track.
       * Without track statistics it follows from the size of the clusters, when these hold no other track.
       */
      applyBitrate() {
        const stream = this.selectedAudioTrackNumber === void 0 ? void 0 : this.clusterTracks.get(this.selectedAudioTrackNumber)?.stream;
        if (!stream) {
          return;
        }
        const duration = stream.duration ?? this.metadata.format.duration;
        let bitrate = normalizeBitrate(stream.bitrate);
        if (bitrate === void 0 && this.metadata.format.trackInfo.length === 1 && this.clusterBytes && duration) {
          bitrate = normalizeBitrate(this.clusterBytes * 8 / duration);
        }
        if (bitrate !== void 0) {
          stream.bitrate = bitrate;
          this.metadata.setFormat("bitrate", bitrate);
        }
      }
      async resolveTrackAlbum() {
        if (this.albumCandidates.length === 0) {
          return;
        }
        const selectedAudioUid = this.selectedAudioTrackUid;
        const targetsSelectedAudio = (candidate) => selectedAudioUid !== void 0 && candidate.targetUIDs.includes(selectedAudioUid);
        const targetsVideoOnly = (candidate) => candidate.targetUIDs.length > 0 && candidate.targetUIDs.every((uid) => this.tracksByUid.get(uid)?.type === TrackType.video);
        const selected = this.albumCandidates.findLast(targetsSelectedAudio) ?? this.albumCandidates.findLast((candidate) => candidate.untargeted) ?? this.albumCandidates.findLast((candidate) => !targetsVideoOnly(candidate)) ?? this.albumCandidates[this.albumCandidates.length - 1];
        if (this.metadata.common.album === void 0) {
          await this.metadata.postMap("matroska", { id: "album", value: selected.value });
        }
      }
      uidKey(uid) {
        return Array.from(uid, (byte) => byte.toString(16).padStart(2, "0")).join("").replace(/^0+/, "") || "0";
      }
      applyTrackStatistics() {
        for (const [uid, tags] of this.trackStatistics) {
          const track = this.tracksByUid.get(uid);
          if (!track) {
            continue;
          }
          const duration = statisticsDuration(tags.get("DURATION"));
          if (duration !== void 0) {
            track.duration = duration;
          }
          const number = (name) => {
            const value = tags.get(name);
            if (value && /^\d+$/.test(value)) {
              const result = Number(value);
              if (Number.isSafeInteger(result) && result >= 0) {
                return result;
              }
            }
            return void 0;
          };
          const bitrate = number("BPS");
          const size = number("NUMBER_OF_BYTES");
          if (bitrate !== void 0 && bitrate > 0) {
            track.bitrate = bitrate;
          } else if (size !== void 0 && track.duration) {
            track.bitrate = size * 8 / track.duration;
          }
          const frames = number("NUMBER_OF_FRAMES");
          if (track.video && frames !== void 0 && frames > 0 && track.duration) {
            track.video.frameRate ??= frames / track.duration;
          }
        }
      }
      async addTag(tagId, value) {
        await this.metadata.addTag("matroska", tagId, value);
      }
    };
  }
});

// node_modules/music-metadata/lib/matroska/MatroskaLoader.js
var matroskaParser, matroskaParserLoader;
var init_MatroskaLoader = __esm({
  "node_modules/music-metadata/lib/matroska/MatroskaLoader.js"() {
    matroskaParserLoader = {
      parserType: "matroska",
      extensions: [".mka", ".mkv", ".mk3d", ".mks", ".webm"],
      mimeTypes: ["audio/matroska", "video/matroska", "audio/webm", "video/webm"],
      async load() {
        matroskaParser ??= (await Promise.resolve().then(() => (init_MatroskaParser(), MatroskaParser_exports))).MatroskaParser;
        return matroskaParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/mp4/AtomToken.js
function readTimeHeader(buf, off) {
  const version = UINT8.get(buf, off);
  const wide = version === 1;
  const timestamp = wide ? SecondsSinceMacEpoch64 : SecondsSinceMacEpoch;
  return {
    version,
    flags: UINT24_BE.get(buf, off + 1),
    creationTime: timestamp.get(buf, off + 4),
    modificationTime: timestamp.get(buf, off + (wide ? 12 : 8)),
    timeScale: UINT32_BE.get(buf, off + (wide ? 20 : 12)),
    duration: wide ? Number(UINT64_BE.get(buf, off + 24)) : UINT32_BE.get(buf, off + 16)
  };
}
function matrixRotation(buf, off) {
  const [a, b, u, c, d, v, w] = [0, 4, 8, 12, 16, 20, 32].map((position) => INT32_BE.get(buf, off + position));
  if (u !== 0 || v !== 0 || w !== 1073741824) {
    return void 0;
  }
  const quarterTurns = ["1,0,0,1", "0,1,-1,0", "-1,0,0,-1", "0,-1,1,0"].indexOf([a, b, c, d].map((value) => value / 65536).join());
  return quarterTurns < 0 ? void 0 : quarterTurns * 90;
}
function readTokenTable(buf, token2, off, remainingLen, numberOfEntries, maxEntries = maxMp4StructureEntries) {
  if (remainingLen === 0) {
    return [];
  }
  if (remainingLen !== numberOfEntries * token2.len) {
    throw new Mp4ContentError("mismatch number-of-entries with remaining atom-length");
  }
  if (numberOfEntries > maxEntries) {
    throw new Mp4ContentError(`MP4 table entry count ${numberOfEntries} exceeds entry limit ${maxEntries}`);
  }
  const entries = [];
  for (let n = 0; n < numberOfEntries; ++n) {
    entries.push(token2.get(buf, off));
    off += token2.len;
  }
  return entries;
}
var Mp4ContentError, maxMp4StructureEntries, Header3, ExtendedSize, ftyp, FixedLengthAtom, SecondsSinceMacEpoch, SecondsSinceMacEpoch64, MdhdAtom, MvhdAtom, DataAtomHeader, NameAtom, TrackHeaderAtom, stsdHeader, SampleDescriptionTable, StsdAtom, SoundSampleDescriptionVersion, SoundSampleDescriptionV0, SimpleTableAtom, TimeToSampleToken, SttsAtom, SampleToChunkToken, StscAtom, StszAtom, StcoAtom, Co64Atom, ChapterText, ChapterListAtom, TrackFragmentHeaderBox, TrackRunBox, HandlerBox, ChapterTrackReferenceBox;
var init_AtomToken = __esm({
  "node_modules/music-metadata/lib/mp4/AtomToken.js"() {
    init_lib2();
    init_lib3();
    init_Allocation();
    init_FourCC();
    init_Util();
    init_ParseError();
    Mp4ContentError = class extends makeUnexpectedFileContentError("MP4") {
    };
    maxMp4StructureEntries = 5e6;
    Header3 = {
      len: 8,
      get: (buf, off) => {
        const length = UINT32_BE.get(buf, off);
        if (length < 0) {
          throw new Mp4ContentError("Invalid atom header length");
        }
        return {
          length: BigInt(length),
          name: new StringType(4, "latin1").get(buf, off + 4)
        };
      },
      put: (buf, off, hdr) => {
        UINT32_BE.put(buf, off, Number(hdr.length));
        return FourCcToken.put(buf, off + 4, hdr.name);
      }
    };
    ExtendedSize = UINT64_BE;
    ftyp = {
      len: 4,
      get: (buf, off) => {
        return {
          type: new StringType(4, "ascii").get(buf, off)
        };
      }
    };
    FixedLengthAtom = class {
      len;
      /**
       *
       * @param {number} len Length as specified in the size field
       * @param {number} expLen Total length of sum of specified fields in the standard
       * @param atomId Atom ID
       */
      constructor(len, expLen, atomId) {
        if (len < expLen) {
          throw new Mp4ContentError(`Atom ${atomId} expected to be ${expLen}, but specifies ${len} bytes long.`);
        }
        this.len = len;
      }
    };
    SecondsSinceMacEpoch = {
      len: 4,
      get: (buf, off) => {
        const secondsSinceUnixEpoch = UINT32_BE.get(buf, off) - 2082844800;
        return new Date(secondsSinceUnixEpoch * 1e3);
      }
    };
    SecondsSinceMacEpoch64 = {
      len: 8,
      get: (buf, off) => {
        const secondsSinceUnixEpoch = Number(UINT64_BE.get(buf, off)) - 2082844800;
        return new Date(secondsSinceUnixEpoch * 1e3);
      }
    };
    MdhdAtom = class extends FixedLengthAtom {
      constructor(len) {
        super(len, 24, "mdhd");
      }
      get(buf, off) {
        const version = UINT8.get(buf, off);
        if (version !== 0 && version !== 1) {
          throw new FieldDecodingError("Invalid mdhd version header");
        }
        const tail = off + (version === 1 ? 32 : 20);
        return {
          ...readTimeHeader(buf, off),
          language: UINT16_BE.get(buf, tail),
          quality: UINT16_BE.get(buf, tail + 2)
        };
      }
    };
    MvhdAtom = class extends FixedLengthAtom {
      constructor(len) {
        super(len, 100, "mvhd");
      }
      get(buf, off) {
        const tail = off + (UINT8.get(buf, off) === 1 ? 32 : 20);
        return {
          ...readTimeHeader(buf, off),
          preferredRate: UINT32_BE.get(buf, tail),
          preferredVolume: UINT16_BE.get(buf, tail + 4),
          // Reserved (10 bytes) and matrix structure (36 bytes).
          previewTime: UINT32_BE.get(buf, tail + 52),
          previewDuration: UINT32_BE.get(buf, tail + 56),
          posterTime: UINT32_BE.get(buf, tail + 60),
          selectionTime: UINT32_BE.get(buf, tail + 64),
          selectionDuration: UINT32_BE.get(buf, tail + 68),
          currentTime: UINT32_BE.get(buf, tail + 72),
          nextTrackID: UINT32_BE.get(buf, tail + 76)
        };
      }
    };
    DataAtomHeader = {
      len: 8,
      get(buf, off) {
        if (off < 0 || buf.length - off < 8) {
          throw new Mp4ContentError("Truncated data atom header");
        }
        return {
          type: { set: UINT8.get(buf, off), type: UINT24_BE.get(buf, off + 1) },
          locale: UINT32_BE.get(buf, off + 4)
        };
      }
    };
    NameAtom = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        return {
          version: UINT8.get(buf, off),
          flags: UINT24_BE.get(buf, off + 1),
          name: new StringType(this.len - 4, "utf-8").get(buf, off + 4)
        };
      }
    };
    TrackHeaderAtom = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        const available = Math.min(this.len, buf.length - off);
        if (available < 4) {
          throw new Mp4ContentError("Truncated tkhd header");
        }
        const version = UINT8.get(buf, off);
        if (version === 0 && available < 38 || version === 1 && available < 50) {
          throw new Mp4ContentError("Truncated tkhd header");
        }
        const flags = UINT24_BE.get(buf, off + 1);
        switch (version) {
          case 0:
            return {
              version,
              flags,
              creationTime: SecondsSinceMacEpoch.get(buf, off + 4),
              modificationTime: SecondsSinceMacEpoch.get(buf, off + 8),
              trackId: UINT32_BE.get(buf, off + 12),
              // reserved 4 bytes
              duration: UINT32_BE.get(buf, off + 20),
              // reserved 8 bytes
              layer: UINT16_BE.get(buf, off + 32),
              alternateGroup: UINT16_BE.get(buf, off + 34),
              volume: UINT16_BE.get(buf, off + 36),
              // ToDo: fixed point
              ...available >= 84 ? {
                displayWidth: UINT32_BE.get(buf, off + 76) / 65536,
                displayHeight: UINT32_BE.get(buf, off + 80) / 65536,
                rotation: matrixRotation(buf, off + 40)
              } : {}
            };
          case 1:
            return {
              version,
              flags,
              creationTime: SecondsSinceMacEpoch64.get(buf, off + 4),
              modificationTime: SecondsSinceMacEpoch64.get(buf, off + 12),
              trackId: UINT32_BE.get(buf, off + 20),
              // reserved 4 bytes
              duration: Number(UINT64_BE.get(buf, off + 28)),
              // reserved 8 bytes
              layer: UINT16_BE.get(buf, off + 44),
              alternateGroup: UINT16_BE.get(buf, off + 46),
              volume: UINT16_BE.get(buf, off + 48),
              // ToDo: fixed point
              ...available >= 96 ? {
                displayWidth: UINT32_BE.get(buf, off + 88) / 65536,
                displayHeight: UINT32_BE.get(buf, off + 92) / 65536,
                rotation: matrixRotation(buf, off + 52)
              } : {}
            };
          default:
            throw new FieldDecodingError("Invalid tkhd version header");
        }
      }
    };
    stsdHeader = {
      len: 8,
      get: (buf, off) => {
        return {
          version: UINT8.get(buf, off),
          flags: UINT24_BE.get(buf, off + 1),
          numberOfEntries: UINT32_BE.get(buf, off + 4)
        };
      }
    };
    SampleDescriptionTable = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        const descrLen = this.len - 12;
        return {
          dataFormat: FourCcToken.get(buf, off),
          dataReferenceIndex: UINT16_BE.get(buf, off + 10),
          description: descrLen > 0 ? new Uint8ArrayType(descrLen).get(buf, off + 12) : void 0
        };
      }
    };
    StsdAtom = class {
      maxEntries;
      len;
      constructor(len, maxEntries = maxMp4StructureEntries) {
        this.maxEntries = maxEntries;
        this.len = len;
      }
      get(buf, off) {
        const end = Math.min(off + this.len, buf.length);
        if (end - off < stsdHeader.len) {
          throw new Mp4ContentError("Truncated stsd header");
        }
        const header2 = stsdHeader.get(buf, off);
        off += stsdHeader.len;
        const table2 = [];
        for (let n = 0; n < header2.numberOfEntries; ++n) {
          if (end - off < UINT32_BE.len) {
            throw new Mp4ContentError("Truncated stsd sample entry");
          }
          const size = UINT32_BE.get(buf, off);
          if (size < 16 || size > end - off) {
            throw new Mp4ContentError(`Invalid stsd sample entry size: ${size}`);
          }
          if (n >= this.maxEntries) {
            throw new Mp4ContentError(`stsd entry count ${header2.numberOfEntries} exceeds entry limit ${this.maxEntries}`);
          }
          off += UINT32_BE.len;
          table2.push(new SampleDescriptionTable(size - UINT32_BE.len).get(buf, off));
          off += size - UINT32_BE.len;
        }
        return {
          header: header2,
          table: table2
        };
      }
    };
    SoundSampleDescriptionVersion = {
      len: 8,
      get(buf, off) {
        return {
          version: INT16_BE.get(buf, off),
          revision: INT16_BE.get(buf, off + 2),
          vendor: INT32_BE.get(buf, off + 4)
        };
      }
    };
    SoundSampleDescriptionV0 = {
      len: 12,
      get(buf, off) {
        return {
          numAudioChannels: INT16_BE.get(buf, off + 0),
          sampleSize: INT16_BE.get(buf, off + 2),
          compressionId: INT16_BE.get(buf, off + 4),
          packetSize: INT16_BE.get(buf, off + 6),
          // Unsigned 16.16 fixed point
          sampleRate: UINT16_BE.get(buf, off + 8) + UINT16_BE.get(buf, off + 10) / 65536
        };
      }
    };
    SimpleTableAtom = class {
      maxEntries;
      len;
      token;
      constructor(len, token2, maxEntries = maxMp4StructureEntries) {
        this.maxEntries = maxEntries;
        this.len = len;
        this.token = token2;
      }
      get(buf, off) {
        const nrOfEntries = INT32_BE.get(buf, off + 4);
        return {
          version: INT8.get(buf, off + 0),
          flags: INT24_BE.get(buf, off + 1),
          numberOfEntries: nrOfEntries,
          entries: readTokenTable(buf, this.token, off + 8, this.len - 8, nrOfEntries, this.maxEntries)
        };
      }
    };
    TimeToSampleToken = {
      len: 8,
      get(buf, off) {
        return {
          count: UINT32_BE.get(buf, off + 0),
          duration: UINT32_BE.get(buf, off + 4)
        };
      }
    };
    SttsAtom = class extends SimpleTableAtom {
      constructor(len, maxEntries) {
        super(len, TimeToSampleToken, maxEntries);
      }
    };
    SampleToChunkToken = {
      len: 12,
      get(buf, off) {
        return {
          firstChunk: UINT32_BE.get(buf, off),
          samplesPerChunk: UINT32_BE.get(buf, off + 4),
          sampleDescriptionId: UINT32_BE.get(buf, off + 8)
        };
      }
    };
    StscAtom = class extends SimpleTableAtom {
      constructor(len, maxEntries) {
        super(len, SampleToChunkToken, maxEntries);
      }
    };
    StszAtom = class {
      maxRetainedEntries;
      len;
      constructor(len, maxRetainedEntries = 0) {
        this.maxRetainedEntries = maxRetainedEntries;
        this.len = len;
      }
      get(buf, off) {
        if (this.len < 12) {
          throw new Mp4ContentError("Invalid stsz payload length");
        }
        const sampleSize = UINT32_BE.get(buf, off + 4);
        const numberOfEntries = UINT32_BE.get(buf, off + 8);
        const tableLength = this.len - 12;
        if (tableLength !== 0 && tableLength !== numberOfEntries * UINT32_BE.len) {
          throw new Mp4ContentError("mismatch number-of-entries with remaining atom-length");
        }
        const tableEntries = tableLength / UINT32_BE.len;
        const retainedCount = Math.min(tableEntries, this.maxRetainedEntries);
        const entries = [];
        let totalSize = sampleSize * numberOfEntries;
        const table2 = new DataView(buf.buffer, buf.byteOffset + off + 12, tableLength);
        for (let index = 0; index < tableEntries; ++index) {
          const size = table2.getUint32(index * UINT32_BE.len);
          if (sampleSize === 0) {
            totalSize += size;
          }
          if (index < retainedCount) {
            entries.push(size);
          }
        }
        return {
          version: INT8.get(buf, off),
          flags: INT24_BE.get(buf, off + 1),
          sampleSize,
          numberOfEntries,
          totalSize: sampleSize > 0 || tableEntries > 0 ? totalSize : void 0,
          entries
        };
      }
    };
    StcoAtom = class extends SimpleTableAtom {
      constructor(len, maxEntries) {
        super(len, UINT32_BE, maxEntries);
      }
    };
    Co64Atom = class extends SimpleTableAtom {
      constructor(len, maxEntries) {
        super(len, {
          len: 8,
          get(buf, off) {
            const offset = UINT64_BE.get(buf, off);
            if (offset > BigInt(Number.MAX_SAFE_INTEGER)) {
              throw new Mp4ContentError("Chunk offset exceeds Number.MAX_SAFE_INTEGER");
            }
            return Number(offset);
          }
        }, maxEntries);
      }
    };
    ChapterText = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        const available = Math.min(this.len, buf.length - off);
        if (available < 2) {
          return "";
        }
        const titleLen = Math.min(UINT16_BE.get(buf, off), available - 2);
        const bytes = buf.subarray(off + 2, off + 2 + titleLen);
        if (bytes[0] === 254 && bytes[1] === 255) {
          const littleEndian = new Uint8Array(bytes.length - 2);
          for (let i = 2; i + 1 < bytes.length; i += 2) {
            littleEndian[i - 2] = bytes[i + 1];
            littleEndian[i - 1] = bytes[i];
          }
          return textDecode(littleEndian, "utf-16le");
        }
        if (bytes[0] === 255 && bytes[1] === 254) {
          return textDecode(bytes.subarray(2), "utf-16le");
        }
        return textDecode(bytes);
      }
    };
    ChapterListAtom = class {
      len;
      maxChapters;
      onLimit;
      /** True only when every declared chapter is returned, without limiting or truncation. */
      isComplete = false;
      constructor(len, maxChapters3 = defaultMaxChapterCount, onLimit) {
        this.len = len;
        this.maxChapters = maxChapters3;
        this.onLimit = onLimit;
      }
      get(buf, off) {
        this.isComplete = false;
        const end = off + Math.min(this.len, buf.length - off);
        if (end - off < 5) {
          return [];
        }
        const version = UINT8.get(buf, off);
        if (version > 1) {
          throw new Mp4ContentError(`Unsupported chpl version: ${version}`);
        }
        let position = off + (version === 1 ? 8 : 4);
        if (position >= end) {
          return [];
        }
        const count = UINT8.get(buf, position++);
        if (count > this.maxChapters) {
          this.onLimit?.();
        }
        const chapters = [];
        for (let i = 0; i < Math.min(count, this.maxChapters + 1) && position + 9 <= end; ++i) {
          const start = UINT64_BE.get(buf, position);
          const titleLength = UINT8.get(buf, position + 8);
          position += 9;
          if (position + titleLength > end) {
            break;
          }
          if (start > BigInt(Number.MAX_SAFE_INTEGER)) {
            if (i === this.maxChapters) {
              break;
            }
            throw new Mp4ContentError("Chapter start exceeds Number.MAX_SAFE_INTEGER");
          }
          const previous = chapters.at(-1);
          if (previous && Number(start) > previous.start) {
            previous.end = Number(start);
          }
          if (i === this.maxChapters) {
            break;
          }
          chapters.push({
            title: textDecode(buf.subarray(position, position + titleLength)),
            start: Number(start),
            timeScale: 1e7
          });
          position += titleLength;
        }
        this.isComplete = chapters.length === count;
        return chapters;
      }
    };
    TrackFragmentHeaderBox = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        const flagOffset = off + 1;
        const header2 = {
          version: INT8.get(buf, off),
          flags: {
            baseDataOffsetPresent: getBit(buf, flagOffset + 2, 0),
            sampleDescriptionIndexPresent: getBit(buf, flagOffset + 2, 1),
            defaultSampleDurationPresent: getBit(buf, flagOffset + 2, 3),
            defaultSampleSizePresent: getBit(buf, flagOffset + 2, 4),
            defaultSampleFlagsPresent: getBit(buf, flagOffset + 2, 5),
            defaultDurationIsEmpty: getBit(buf, flagOffset, 0),
            defaultBaseIsMoof: getBit(buf, flagOffset, 1)
          },
          trackId: UINT32_BE.get(buf, 4)
        };
        let dynOffset = 8;
        if (header2.flags.baseDataOffsetPresent) {
          header2.baseDataOffset = UINT64_BE.get(buf, dynOffset);
          dynOffset += 8;
        }
        if (header2.flags.sampleDescriptionIndexPresent) {
          header2.sampleDescriptionIndex = UINT32_BE.get(buf, dynOffset);
          dynOffset += 4;
        }
        if (header2.flags.defaultSampleDurationPresent) {
          header2.defaultSampleDuration = UINT32_BE.get(buf, dynOffset);
          dynOffset += 4;
        }
        if (header2.flags.defaultSampleSizePresent) {
          header2.defaultSampleSize = UINT32_BE.get(buf, dynOffset);
          dynOffset += 4;
        }
        if (header2.flags.defaultSampleFlagsPresent) {
          header2.defaultSampleFlags = UINT32_BE.get(buf, dynOffset);
        }
        return header2;
      }
    };
    TrackRunBox = class {
      maxSampleCount;
      len;
      constructor(len, maxSampleCount = maxMp4StructureEntries) {
        this.maxSampleCount = maxSampleCount;
        this.len = len;
      }
      get(buf, off) {
        const flagOffset = off + 1;
        const trun = {
          version: INT8.get(buf, off),
          flags: {
            dataOffsetPresent: getBit(buf, flagOffset + 2, 0),
            firstSampleFlagsPresent: getBit(buf, flagOffset + 2, 2),
            sampleDurationPresent: getBit(buf, flagOffset + 1, 0),
            sampleSizePresent: getBit(buf, flagOffset + 1, 1),
            sampleFlagsPresent: getBit(buf, flagOffset + 1, 2),
            sampleCompositionTimeOffsetsPresent: getBit(buf, flagOffset + 1, 3)
          },
          sampleCount: UINT32_BE.get(buf, off + 4),
          duration: 0,
          size: 0,
          timingComplete: true,
          explicitSampleCount: 0
        };
        let dynOffset = off + 8;
        if (trun.flags.dataOffsetPresent) {
          trun.dataOffset = UINT32_BE.get(buf, dynOffset);
          dynOffset += 4;
        }
        if (trun.flags.firstSampleFlagsPresent) {
          trun.firstSampleFlags = UINT32_BE.get(buf, dynOffset);
          dynOffset += 4;
        }
        const sampleFields = Number(trun.flags.sampleDurationPresent) + Number(trun.flags.sampleSizePresent) + Number(trun.flags.sampleFlagsPresent) + Number(trun.flags.sampleCompositionTimeOffsetsPresent);
        if (dynOffset + sampleFields * 4 * trun.sampleCount > off + this.len) {
          throw new Mp4ContentError("Invalid trun sample count");
        }
        if (sampleFields === 0) {
          return trun;
        }
        if (trun.sampleCount > this.maxSampleCount) {
          throw new Mp4ContentError(`trun sample count ${trun.sampleCount} exceeds entry limit ${this.maxSampleCount}`);
        }
        for (let n = 0; n < trun.sampleCount; ++n) {
          if (trun.flags.sampleDurationPresent) {
            const duration = UINT32_BE.get(buf, dynOffset);
            trun.duration += duration;
            trun.timingComplete &&= duration > 0;
            dynOffset += 4;
          }
          if (trun.flags.sampleSizePresent) {
            trun.size += UINT32_BE.get(buf, dynOffset);
            dynOffset += 4;
          }
          dynOffset += 4 * (Number(trun.flags.sampleFlagsPresent) + Number(trun.flags.sampleCompositionTimeOffsetsPresent));
        }
        trun.explicitSampleCount = trun.sampleCount;
        return trun;
      }
    };
    HandlerBox = class {
      len;
      constructor(len) {
        this.len = len;
      }
      get(buf, off) {
        const _flagOffset = off + 1;
        const charTypeToken = new StringType(4, "utf-8");
        return {
          version: INT8.get(buf, off),
          flags: UINT24_BE.get(buf, off + 1),
          componentType: charTypeToken.get(buf, off + 4),
          handlerType: charTypeToken.get(buf, off + 8),
          componentName: new StringType(this.len - 28, "utf-8").get(buf, off + 28)
        };
      }
    };
    ChapterTrackReferenceBox = class {
      maxEntries;
      len;
      constructor(len, maxEntries = maxMp4StructureEntries) {
        this.maxEntries = maxEntries;
        this.len = len;
      }
      get(buf, off) {
        if (this.len % UINT32_BE.len !== 0) {
          throw new Mp4ContentError("Invalid chapter track-reference length");
        }
        const count = this.len / UINT32_BE.len;
        if (count > this.maxEntries) {
          throw new Mp4ContentError(`Chapter track-reference count ${count} exceeds entry limit ${this.maxEntries}`);
        }
        let dynOffset = 0;
        const trackIds = [];
        while (dynOffset < this.len) {
          trackIds.push(UINT32_BE.get(buf, off + dynOffset));
          dynOffset += 4;
        }
        return trackIds;
      }
    };
  }
});

// node_modules/music-metadata/lib/mp4/Atom.js
var maxAtomDepth, userDataTerminatorLength, Atom;
var init_Atom = __esm({
  "node_modules/music-metadata/lib/mp4/Atom.js"() {
    init_AtomToken();
    init_AtomToken();
    maxAtomDepth = 64;
    userDataTerminatorLength = 4;
    Atom = class _Atom {
      payloadLength;
      reserveAtom;
      static async readAtom(tokenizer, dataHandler, parent, remaining, reserveAtom = () => void 0) {
        let depth = 0;
        for (let ancestor = parent; ancestor; ancestor = ancestor.parent) {
          if (++depth >= maxAtomDepth) {
            throw new Mp4ContentError(`MP4 atom nesting exceeds limit ${maxAtomDepth}`);
          }
        }
        const offset = tokenizer.position;
        remaining = Math.min(remaining, (tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY) - offset);
        if (remaining < Header3.len) {
          throw new Mp4ContentError("Truncated atom header");
        }
        const header2 = await tokenizer.readToken(Header3);
        const extended = header2.length === 1n;
        if (extended) {
          if (remaining < 16) {
            throw new Mp4ContentError("Truncated extended atom header");
          }
          header2.length = await tokenizer.readToken(ExtendedSize);
        }
        const headerLength = extended ? 16 : 8;
        if ((extended || header2.length !== 0n) && header2.length < BigInt(headerLength)) {
          throw new Mp4ContentError(`Invalid atom size: ${header2.length}`);
        }
        if (header2.length > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new Mp4ContentError(`Atom size exceeds Number.MAX_SAFE_INTEGER: ${header2.length}`);
        }
        const length = header2.length === 0n ? remaining : Number(header2.length);
        if (length > remaining) {
          throw new Mp4ContentError(`Atom '${header2.name}' at offset ${offset} exceeds remaining bytes: ${header2.length} > ${remaining}`);
        }
        const payloadLength = length - headerLength;
        reserveAtom();
        const atomBean = new _Atom(header2, extended, parent, payloadLength, reserveAtom);
        await atomBean.readData(tokenizer, dataHandler, payloadLength);
        return atomBean;
      }
      atomPath;
      header;
      extended;
      parent;
      constructor(header2, extended, parent, payloadLength, reserveAtom = () => void 0) {
        this.payloadLength = payloadLength;
        this.reserveAtom = reserveAtom;
        this.header = header2;
        this.extended = extended;
        this.parent = parent;
        this.atomPath = (this.parent ? `${this.parent.atomPath}.` : "") + this.header.name;
      }
      getHeaderLength() {
        return this.extended ? 16 : 8;
      }
      getPayloadLength() {
        return this.payloadLength;
      }
      async readAtoms(tokenizer, dataHandler, size) {
        while (size > 0) {
          if (size === Number.POSITIVE_INFINITY) {
            const header2 = new Uint8Array(Header3.len);
            const bytesRead = await tokenizer.peekBuffer(header2, { mayBeLess: true });
            if (bytesRead === 0) {
              return;
            }
            if (bytesRead < Header3.len) {
              if (this.isUserDataTerminator(header2, bytesRead)) {
                await tokenizer.ignore(bytesRead);
                return;
              }
              throw new Mp4ContentError("Truncated atom header");
            }
          }
          if (size === userDataTerminatorLength && this.header.name === "udta") {
            const remainder = new Uint8Array(userDataTerminatorLength);
            const bytesRead = await tokenizer.peekBuffer(remainder, { mayBeLess: true });
            if (this.isUserDataTerminator(remainder, bytesRead)) {
              await tokenizer.ignore(bytesRead);
              return;
            }
          }
          const atomBean = await _Atom.readAtom(tokenizer, dataHandler, this, size, this.reserveAtom);
          size = atomBean.header.length === 0n ? 0 : size - Number(atomBean.header.length);
        }
      }
      /** QuickTime: the user data list may end with a 32-bit zero */
      isUserDataTerminator(remainder, length) {
        return this.header.name === "udta" && length === userDataTerminatorLength && remainder.subarray(0, length).every((byte) => byte === 0);
      }
      async readData(tokenizer, dataHandler, remaining) {
        switch (this.header.name) {
          // "Container" atoms, contains nested atoms
          case "moov":
          // The Movie Atom: contains other atoms
          case "udta":
          // User defined atom
          case "mdia":
          // Media atom
          case "minf":
          // Media Information Atom
          case "stbl":
          // The Sample Table Atom
          case "<id>":
          case "ilst":
          case "tref":
          case "mvex":
          case "moof":
            return this.readAtoms(tokenizer, dataHandler, remaining);
          case "meta": {
            if (remaining < 8) {
              throw new Mp4ContentError("Truncated meta atom");
            }
            const peekHeader = await tokenizer.peekToken(Header3);
            const paddingLength = peekHeader.name === "hdlr" ? 0 : 4;
            await tokenizer.ignore(paddingLength);
            return this.readAtoms(tokenizer, dataHandler, remaining - paddingLength);
          }
          default:
            return dataHandler(this, remaining);
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/mp4/ChapterEdit.js
function chapterEditBounds(data2, movieScale, mediaScale) {
  if (!data2 || data2.length < 8 || !Number.isSafeInteger(movieScale) || movieScale <= 0 || !Number.isSafeInteger(mediaScale) || mediaScale <= 0) {
    throw new Mp4ContentError("Unsupported chapter edit list");
  }
  const version = data2[0];
  const wide = version === 1;
  const width = wide ? 8 : 4;
  const entrySize = 2 * width + 4;
  const count = UINT32_BE.get(data2, 4);
  if (version > 1 || UINT24_BE.get(data2, 1) !== 0 || count < 1 || count > 2 || data2.length !== 8 + count * entrySize) {
    throw new Mp4ContentError("Unsupported chapter edit list");
  }
  let delay = 0;
  let endTick = 0;
  let endRemainder = 0;
  for (let i = 0; i < count; i++) {
    const offset = 8 + i * entrySize;
    const duration = wide ? UINT64_BE.get(data2, offset) : BigInt(UINT32_BE.get(data2, offset));
    const mediaTime = wide ? Number(INT64_BE.get(data2, offset + width)) : INT32_BE.get(data2, offset + width);
    if (UINT32_BE.get(data2, offset + 2 * width) !== 65536) {
      throw new Mp4ContentError("Unsupported chapter edit list");
    }
    if (count === 2 && i === 0 && mediaTime === -1) {
      const product = duration * BigInt(mediaScale);
      const divisor = BigInt(movieScale);
      const ticks = product / divisor;
      if (product % divisor !== 0n || ticks > BigInt(Number.MAX_SAFE_INTEGER)) {
        throw new Mp4ContentError("Unsafe chapter edit timestamp");
      }
      delay = Number(ticks);
    } else if (i !== count - 1 || mediaTime !== 0) {
      throw new Mp4ContentError("Unsupported chapter edit list");
    } else {
      const divisor = BigInt(movieScale);
      const product = BigInt(delay) * divisor + duration * BigInt(mediaScale);
      if (product > BigInt(Number.MAX_SAFE_INTEGER) * divisor) {
        throw new Mp4ContentError("Unsafe chapter edit timestamp");
      }
      endTick = Number(product / divisor);
      endRemainder = Number(product % divisor);
    }
  }
  return { start: delay, endTick, endRemainder };
}
var init_ChapterEdit = __esm({
  "node_modules/music-metadata/lib/mp4/ChapterEdit.js"() {
    init_lib3();
    init_AtomToken();
  }
});

// node_modules/music-metadata/lib/mp4/MP4Parser.js
var MP4Parser_exports = {};
__export(MP4Parser_exports, {
  MP4Parser: () => MP4Parser
});
function supportsSeeking(tokenizer) {
  return tokenizer.supportsRandomAccess() && "setPosition" in tokenizer && typeof tokenizer.setPosition === "function";
}
function isAudioTrack(track) {
  const [ssd] = track.soundSampleDescription ?? [];
  if (!ssd) {
    return false;
  }
  if (track.handler) {
    return track.handler.handlerType === "soun" || track.handler.handlerType === "audi";
  }
  return !!ssd.description && ssd.description.numAudioChannels > 0;
}
function readAacLcChannels(objectType, config) {
  if (objectType !== 2 || config.length < 2) {
    return void 0;
  }
  const frequencyIndex = (config[0] & 7) << 1 | config[1] >>> 7;
  let channelConfigByte = 1;
  if (frequencyIndex === 15) {
    if (config.length < 5) {
      return void 0;
    }
    channelConfigByte = 4;
  }
  const channelConfig = config[channelConfigByte] >>> 3 & 15;
  if (channelConfig >= 1 && channelConfig <= 7) {
    return channelConfig === 7 ? 8 : channelConfig;
  }
  if (channelConfig === 0 && config.length > channelConfigByte + 1) {
    const pceByte = channelConfigByte + 1;
    if ((config[pceByte] & 128) !== 0) {
      const profile = config[pceByte] >>> 6;
      if (profile === 0) {
        const channels = config[pceByte] >> 1 & 7;
        if (channels > 0) {
          return channels;
        }
      }
    }
  }
  return void 0;
}
var tagFormat2, maxChapterTitleBytes, encoderDict, mpegAudioEncoders, MP4Parser;
var init_MP4Parser = __esm({
  "node_modules/music-metadata/lib/mp4/MP4Parser.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_Util();
    init_ID3v1Parser();
    init_type();
    init_Atom();
    init_AtomToken();
    init_AtomToken();
    init_ChapterEdit();
    tagFormat2 = "iTunes";
    maxChapterTitleBytes = 2 + 65535;
    encoderDict = {
      raw: {
        lossy: false,
        format: "raw"
      },
      MAC3: {
        lossy: true,
        format: "MACE 3:1"
      },
      MAC6: {
        lossy: true,
        format: "MACE 6:1"
      },
      ima4: {
        lossy: true,
        format: "IMA 4:1"
      },
      ulaw: {
        lossy: true,
        format: "uLaw 2:1"
      },
      alaw: {
        lossy: true,
        format: "uLaw 2:1"
      },
      Qclp: {
        lossy: true,
        format: "QUALCOMM PureVoice"
      },
      ".mp3": {
        lossy: true,
        format: "MPEG-1 layer 3"
      },
      // 3GPP, named as the AMR parser does
      samr: {
        lossy: true,
        format: "AMR"
      },
      sawb: {
        lossy: true,
        format: "AMR-WB"
      },
      alac: {
        lossy: false,
        format: "ALAC"
      },
      "ac-3": {
        lossy: true,
        format: "AC-3"
      },
      "ac-4": {
        lossy: true,
        format: "AC-4"
      },
      "ec-3": {
        lossy: true,
        format: "E-AC-3"
      },
      fLaC: {
        lossy: false,
        format: "FLAC"
      },
      Opus: {
        lossy: true,
        format: "Opus"
      },
      mp4a: {
        lossy: true,
        format: "MPEG-4/AAC"
      },
      mp4s: {
        lossy: true,
        format: "MP4S"
      },
      // Closed Captioning Media, https://developer.apple.com/library/archive/documentation/QuickTime/QTFF/QTFFChap3/qtff3.html#//apple_ref/doc/uid/TP40000939-CH205-SW87
      c608: {
        lossy: true,
        format: "CEA-608"
      },
      c708: {
        lossy: true,
        format: "CEA-708"
      }
    };
    mpegAudioEncoders = {
      105: { lossy: true, format: "MPEG-2 layer 3" },
      107: { lossy: true, format: "MPEG-1 layer 3" }
    };
    MP4Parser = class _MP4Parser extends BasicParser {
      maxChapterCount = getMaxChapterCount(this.options);
      static read_BE_Integer(array, signed2) {
        const integerType = (signed2 ? "INT" : "UINT") + array.length * 8 + (array.length > 1 ? "_BE" : "");
        const token2 = lib_exports[integerType];
        if (!token2) {
          throw new Mp4ContentError(`Token for integer type not found: "${integerType}"`);
        }
        return Number(token2.get(array, 0));
      }
      // Metadata and sample tables are buffered; media data is skipped separately.
      // A bound is also necessary for streams whose total size is unknown.
      validatePayloadLength(length) {
        validateAllocation(length, this.options, (message) => new Mp4ContentError(message));
      }
      async readToken(token2, position) {
        return readToken(this.tokenizer, token2, this.options, position, (message) => new Mp4ContentError(message));
      }
      movieHeader;
      trackDefaults = /* @__PURE__ */ new Map();
      tracks = /* @__PURE__ */ new Map();
      mediaDataRanges = [];
      /** Whether the fragment index may still be used to skip movie fragments */
      fragmentIndexUsable = false;
      /** The movie fragments skipped with the fragment index */
      skippedFragments;
      /** The tracks of the movie fragments read since fragments were skipped */
      fragmentTracks = /* @__PURE__ */ new Set();
      /** The fragment statistics of each track, when fragments were skipped */
      statisticsBeforeSkipping = /* @__PURE__ */ new Map();
      /** Whether a fragment read after the skipped fragments continues their timing */
      skippedTimingNeeded = false;
      /** Whether only movie fragments are handled */
      fragmentsOnly = false;
      streamedChapters = /* @__PURE__ */ new Map();
      streamedChapterCount;
      neroChapters = [];
      neroChaptersComplete = false;
      /** The chapters of the QuickTime chapter track, published once their audio sample offsets are known */
      quickTimeChapters;
      hasVideoTrack = false;
      hasAudioTrack = false;
      remainingAtoms = 0;
      maxMetadataEntries = 0;
      metadataKeys = /* @__PURE__ */ new WeakMap();
      pendingTags = [];
      async parse() {
        this.hasVideoTrack = false;
        this.hasAudioTrack = false;
        this.maxMetadataEntries = getMaxMetadataEntries(this.options);
        this.remainingAtoms = maxMp4StructureEntries;
        this.tracks.clear();
        this.mediaDataRanges = [];
        this.streamedChapters.clear();
        this.streamedChapterCount = void 0;
        this.neroChapters = [];
        this.neroChaptersComplete = false;
        this.quickTimeChapters = void 0;
        this.trackDefaults.clear();
        this.movieHeader = void 0;
        this.pendingTags = [];
        this.metadataKeys = /* @__PURE__ */ new WeakMap();
        this.skippedFragments = void 0;
        this.skippedTimingNeeded = false;
        this.fragmentsOnly = false;
        this.fragmentTracks.clear();
        this.fragmentIndexUsable = !this.options.duration && this.tokenizer.fileInfo.size !== void 0 && supportsSeeking(this.tokenizer);
        await this.parseRootAtoms(this.tokenizer.fileInfo.size ?? Number.POSITIVE_INFINITY);
        await this.parseSkippedFragments();
        if (this.mediaDataRanges.length > 0 && supportsSeeking(this.tokenizer)) {
          const tokenizer = this.tokenizer;
          const position = tokenizer.position;
          try {
            await this.parseChapters(this.mediaDataRanges);
          } finally {
            tokenizer.setPosition(position);
          }
        }
        if (this.streamedChapterCount !== void 0 && this.streamedChapters.size !== this.streamedChapterCount) {
          if (this.neroChapters.length === 0) {
            throw new Mp4ContentError("Chapter chunk exceeding media data bounds");
          }
          this.addWarning("Cannot read chapter track: Chapter chunk exceeding media data bounds");
        }
        const formatList = [];
        this.tracks.forEach((track) => {
          const trackFormats = [];
          for (const ssd of track.soundSampleDescription) {
            const encoderInfo = ssd.encoder ?? encoderDict[ssd.dataFormat];
            if (encoderInfo) {
              trackFormats.push(encoderInfo.format);
            }
          }
          if (trackFormats.length >= 1) {
            formatList.push(trackFormats.join("/"));
          }
        });
        if (formatList.length > 0) {
          this.metadata.setFormat("codec", [...new Set(formatList)].join("+"));
        }
        const audioTracks = [...this.tracks.values()].filter(isAudioTrack);
        for (const track of this.tracks.values()) {
          this.calculateTrackTiming(track);
        }
        for (const audioTrack of audioTracks) {
          const ssd = audioTrack.soundSampleDescription[0];
          this.metadata.setFormat("codecProfile", ssd.codecProfile);
          if (audioTracks.length > 1 && !(ssd.description && audioTrack.media.header)) {
            this.metadata.setFormat("sampleRate", void 0);
            this.metadata.setFormat("bitsPerSample", void 0);
            this.metadata.setFormat("numberOfChannels", void 0);
          }
          if (ssd.description && audioTrack.media.header) {
            this.metadata.setFormat("sampleRate", ssd.description.sampleRate);
            this.metadata.setFormat("bitsPerSample", ssd.description.sampleSize);
            this.metadata.setFormat("numberOfChannels", ssd.description.numAudioChannels);
            if (audioTrack.media.header.timeScale === 0 && audioTrack.timeToSampleTable.length > 0 && ssd.description.sampleRate > 0) {
              const totalSampleSize = audioTrack.timeToSampleTable.map((ttstEntry) => ttstEntry.count * ttstEntry.duration).reduce((total, sampleSize) => total + sampleSize);
              audioTrack.duration = totalSampleSize / ssd.description.sampleRate;
            }
          }
          const encoderInfo = ssd.encoder ?? encoderDict[ssd.dataFormat];
          if (encoderInfo) {
            this.metadata.setFormat("lossless", !encoderInfo.lossy);
          } else if (audioTracks.length > 1) {
            this.metadata.setFormat("lossless", void 0);
          }
        }
        if (audioTracks.length >= 1) {
          const firstAudioTrack = audioTracks[0];
          if (firstAudioTrack.duration) {
            this.metadata.setFormat("duration", firstAudioTrack.duration);
            if (firstAudioTrack.sizeInBytes) {
              this.metadata.setFormat("bitrate", 8 * firstAudioTrack.sizeInBytes / firstAudioTrack.duration);
            }
          }
        }
        for (const track of this.tracks.values()) {
          this.metadata.addStreamInfo(this.getTrackInfo(track));
        }
        this.setTrackKinds();
        const movieDuration = this.getDuration(this.movieHeader);
        const endTimes = [...this.tracks.values()].filter((track) => isAudioTrack(track) || track.handler?.handlerType === "vide").map((track) => track.endTime);
        const fragmented = [...this.tracks.values()].some((track) => track.fragmentStatistics);
        if ((movieDuration === void 0 || fragmented) && endTimes.length > 0 && endTimes.every((endTime) => endTime !== void 0)) {
          this.metadata.setFormat("containerDuration", endTimes.reduce((maximum, endTime) => Math.max(maximum, endTime), movieDuration ?? 0));
        } else if (movieDuration !== void 0) {
          this.metadata.setFormat("containerDuration", movieDuration);
        }
        const quickTimeChapters = this.quickTimeChapters;
        if (this.options.includeChapters && this.neroChapters.length > 0 && !quickTimeChapters?.some((chapter) => chapter.title)) {
          const finalChapter = this.neroChapters[this.neroChapters.length - 1];
          const duration = this.metadata.format.containerDuration ?? this.metadata.format.duration;
          if (this.neroChaptersComplete && duration !== void 0) {
            const end = Math.round(duration * (finalChapter.timeScale ?? 1));
            if (Number.isSafeInteger(end) && end > finalChapter.start) {
              finalChapter.end = end;
            }
          }
          this.metadata.setFormat("chapters", this.neroChapters);
        } else if (quickTimeChapters) {
          for (const chapter of quickTimeChapters) {
            const sampleOffset = this.chapterSampleOffset(chapter.start, chapter.timeScale, this.metadata.format.sampleRate);
            if (sampleOffset !== void 0) {
              chapter.sampleOffset = sampleOffset;
            }
          }
          this.metadata.setFormat("chapters", quickTimeChapters);
        }
      }
      /**
       * Read the boxes at the top level
       * @param remainingFileSize - Number of bytes to read, from the current position
       */
      async parseRootAtoms(remainingFileSize) {
        while (remainingFileSize > 0) {
          try {
            const token2 = await this.tokenizer.peekToken(Header3);
            if (token2.name === "\0\0\0\0") {
              const errMsg = `Error at offset=${this.tokenizer.position}: box.id=0`;
              this.addWarning(errMsg);
              break;
            }
          } catch (error) {
            if (error instanceof Error) {
              const errMsg = `Error at offset=${this.tokenizer.position}: ${error.message}`;
              this.addWarning(errMsg);
            } else {
              throw error;
            }
            break;
          }
          const atomsBeforeRoot = this.remainingAtoms;
          const rootAtom = await Atom.readAtom(this.tokenizer, (atom2, remaining) => this.handleAtom(atom2, remaining), null, remainingFileSize, () => this.reserveAtom());
          this.remainingAtoms = atomsBeforeRoot;
          if (rootAtom.header.name === "moov") {
            this.setTrackKinds();
          }
          remainingFileSize = rootAtom.header.length === 0n ? 0 : remainingFileSize - Number(rootAtom.header.length);
          if (rootAtom.header.name === "moof" && await this.skipIndexedFragments()) {
            remainingFileSize = this.tokenizer.fileInfo.size - this.tokenizer.position;
          }
          for (const tag of this.pendingTags) {
            let id = tag.id;
            if (tag.scope && id.length === 4 && id.charCodeAt(0) === 0) {
              const index = [...id].reduce((value, character) => value * 256 + character.charCodeAt(0), 0);
              const key = this.metadataKeys.get(tag.scope)?.[index - 1];
              if (key !== void 0) {
                id = key;
              } else {
                this.addWarning(`Unresolved MP4 metadata key index ${index}`);
              }
            }
            await this.metadata.addTag(tagFormat2, id, tag.value);
          }
          this.pendingTags = [];
          this.metadataKeys = /* @__PURE__ */ new WeakMap();
        }
      }
      /**
       * Use the fragment random access index (mfra), at the end of the file, to skip movie fragments.
       * Called after a movie fragment: the first fragment of each track gives the start of its timing.
       * Continues at the last indexed fragment, which is at or before the last fragment of each indexed track.
       * @returns true if fragments are skipped
       */
      async skipIndexedFragments() {
        const tokenizer = this.tokenizer;
        const size = tokenizer.fileInfo.size;
        if (!this.fragmentIndexUsable || size === void 0 || !supportsSeeking(tokenizer)) {
          return false;
        }
        const tracks = [...this.tracks.values()];
        if (this.options.includeChapters && tracks.some((track) => track.chapterList?.length)) {
          this.fragmentIndexUsable = false;
          return false;
        }
        if ([...this.trackDefaults.keys()].some((trackId) => !this.tracks.get(trackId)?.fragmentStatistics) || // A track without samples in the movie box has them in fragments, also without defaults (trex)
        tracks.some((track) => track.sampleCount === 0 && !track.fragmentStatistics)) {
          return false;
        }
        this.fragmentIndexUsable = false;
        const position = tokenizer.position;
        let target;
        try {
          target = await this.readLastIndexedFragmentOffset(position, size);
        } finally {
          tokenizer.setPosition(target ?? position);
        }
        if (target === void 0) {
          return false;
        }
        this.skippedFragments = { offset: position, end: target };
        this.statisticsBeforeSkipping = new Map(tracks.flatMap((track) => track.fragmentStatistics ? [[track.header.trackId, { ...track.fragmentStatistics }]] : []));
        this.fragmentTracks.clear();
        return true;
      }
      /**
       * @param position - Offset after the movie fragments read
       * @param size - File size
       * @returns Offset of the last movie fragment each indexed track has an entry for, if beyond the given position
       */
      async readLastIndexedFragmentOffset(position, size) {
        const tokenizer = this.tokenizer;
        const headerLength = Header3.len;
        const offsetBoxLength = 16;
        if (size - position < headerLength + offsetBoxLength) {
          return;
        }
        const buffer = new Uint8Array(24);
        const read2 = async (offset2, length) => {
          tokenizer.setPosition(offset2);
          return await tokenizer.readBuffer(buffer, { length, mayBeLess: true }) === length;
        };
        const boxName = () => textDecode(buffer.subarray(4, 8), "latin1");
        if (!await read2(size - offsetBoxLength, offsetBoxLength) || UINT32_BE.get(buffer, 0) !== offsetBoxLength || boxName() !== "mfro") {
          return;
        }
        const indexOffset = size - UINT32_BE.get(buffer, 12);
        const indexEnd = size - offsetBoxLength;
        if (indexOffset < position || indexOffset + headerLength > indexEnd || !await read2(indexOffset, headerLength) || UINT32_BE.get(buffer, 0) !== size - indexOffset || boxName() !== "mfra") {
          return;
        }
        let target;
        let offset = indexOffset + headerLength;
        for (let remainingBoxes = this.tracks.size + 1; offset + headerLength <= indexEnd; --remainingBoxes) {
          if (remainingBoxes === 0 || !await read2(offset, headerLength)) {
            return;
          }
          const length = UINT32_BE.get(buffer, 0);
          if (length < headerLength || offset + length > indexEnd) {
            return;
          }
          if (boxName() === "tfra") {
            const entriesOffset = offset + headerLength + 16;
            if (entriesOffset > offset + length || !await read2(offset + headerLength, 16)) {
              return;
            }
            const wide = buffer[0] === 1;
            const lengthSizes = UINT32_BE.get(buffer, 8);
            const entryCount = UINT32_BE.get(buffer, 12);
            const entryLength = (wide ? 16 : 8) + (lengthSizes >> 4 & 3) + (lengthSizes >> 2 & 3) + (lengthSizes & 3) + 3;
            if (entryCount > 0) {
              const lastEntry = entriesOffset + (entryCount - 1) * entryLength;
              if (lastEntry + entryLength > offset + length || !await read2(lastEntry, wide ? 16 : 8)) {
                return;
              }
              const fragmentOffset = wide ? Number(UINT64_BE.get(buffer, 8)) : UINT32_BE.get(buffer, 4);
              target = Math.min(target ?? fragmentOffset, fragmentOffset);
            }
          }
          offset += length;
        }
        if (target === void 0 || target <= position || target + headerLength > indexOffset || !await read2(target, headerLength) || boxName() !== "moof" || UINT32_BE.get(buffer, 0) < headerLength || target + UINT32_BE.get(buffer, 0) > indexOffset || !await read2(position, headerLength)) {
          return;
        }
        const nextBoxLength = UINT32_BE.get(buffer, 0);
        return nextBoxLength >= headerLength && nextBoxLength < target - position ? target : void 0;
      }
      /**
       * Read every movie fragment after all, if the durations do not follow from the fragments read
       */
      async parseSkippedFragments() {
        const skipped = this.skippedFragments;
        const tokenizer = this.tokenizer;
        if (!skipped || !supportsSeeking(tokenizer)) {
          return;
        }
        const before = this.statisticsBeforeSkipping;
        if (!this.skippedTimingNeeded && before.size === this.fragmentTracks.size && [...before.keys()].every((trackId) => this.fragmentTracks.has(trackId))) {
          return;
        }
        for (const track of this.tracks.values()) {
          track.fragmentStatistics = before.get(track.header.trackId);
        }
        this.skippedFragments = void 0;
        const end = tokenizer.position;
        tokenizer.setPosition(skipped.offset);
        try {
          await this.parseRootAtoms(skipped.end - skipped.offset);
          this.fragmentsOnly = true;
          tokenizer.setPosition(skipped.end);
          await this.parseRootAtoms(end - skipped.end);
        } finally {
          this.fragmentsOnly = false;
          tokenizer.setPosition(end);
        }
      }
      setTrackKinds() {
        this.metadata.setFormat("hasAudio", this.hasAudioTrack || [...this.tracks.values()].some(isAudioTrack));
        this.metadata.setFormat("hasVideo", this.hasVideoTrack);
      }
      async handleAtom(atom2, remaining) {
        if (this.fragmentsOnly && !atom2.atomPath.startsWith("moof")) {
          await this.tokenizer.ignore(remaining);
          return;
        }
        if (atom2.header.name === "keys" && atom2.parent?.header.name === "meta") {
          return this.parseMetadataKeys(atom2.parent, remaining);
        }
        if (atom2.parent) {
          switch (atom2.parent.header.name) {
            case "ilst":
            case "<id>":
              return this.parseMetadataItemData(atom2);
            case "moov":
              switch (atom2.header.name) {
                case "trak":
                  return this.parseTrackBox(atom2);
                case "udta":
                  return this.parseTrackBox(atom2);
              }
              break;
            case "moof":
              switch (atom2.header.name) {
                case "traf":
                  return this.parseTrackFragmentBox(atom2);
              }
          }
        }
        if (["chap", "stsd", "stsz"].includes(atom2.header.name)) {
          this.validatePayloadLength(remaining);
          if (atom2.header.name === "stsd") {
            await this.readToken(new StsdAtom(remaining, maxMp4StructureEntries));
          } else if (atom2.header.name === "stsz") {
            await this.readToken(new StszAtom(remaining));
          } else {
            await this.tokenizer.ignore(remaining);
          }
          this.addWarning(`Ignoring track-specific atom ${atom2.atomPath} outside a track`);
          return;
        }
        if (this.atomParsers[atom2.header.name]) {
          if (atom2.header.name !== "mdat") {
            this.validatePayloadLength(remaining);
          }
          return this.atomParsers[atom2.header.name](remaining);
        }
        await this.tokenizer.ignore(remaining);
      }
      reserveAtom() {
        if (this.remainingAtoms === 0) {
          throw new Mp4ContentError("MP4 atom count exceeds entry limit");
        }
        --this.remainingAtoms;
      }
      assertRetainedEntryCapacity(count, collection, limit2 = maxMp4StructureEntries) {
        if (count >= limit2) {
          throw new Mp4ContentError(`${collection} count exceeds entry limit ${limit2}`);
        }
      }
      async addTag(id, value, scope) {
        this.assertRetainedEntryCapacity(this.pendingTags.length, "MP4 metadata value", this.maxMetadataEntries);
        this.pendingTags.push({ id, value, scope });
      }
      async parseMetadataKeys(scope, length) {
        if (length < 8) {
          throw new Mp4ContentError("Truncated metadata keys header");
        }
        const data2 = await this.readToken(new Uint8ArrayType(length));
        if (UINT32_BE.get(data2, 0) !== 0) {
          throw new Mp4ContentError("Unsupported metadata keys version or flags");
        }
        const count = UINT32_BE.get(data2, 4);
        if (count > this.maxMetadataEntries || count > Math.floor((length - 8) / 8)) {
          throw new Mp4ContentError("Metadata keys count exceeds entry limit or payload bounds");
        }
        const keys = [];
        let offset = 8;
        for (let index = 0; index < count; ++index) {
          if (offset + 8 > length) {
            throw new Mp4ContentError("Truncated metadata key entry");
          }
          const size = UINT32_BE.get(data2, offset);
          if (size < 8 || size > length - offset) {
            throw new Mp4ContentError("Invalid metadata key entry size");
          }
          const namespace = new StringType(4, "latin1").get(data2, offset + 4);
          keys.push(`${namespace}:${textDecode(data2.subarray(offset + 8, offset + size))}`);
          offset += size;
        }
        if (offset !== length) {
          throw new Mp4ContentError("Unexpected bytes after metadata keys");
        }
        if (this.metadataKeys.has(scope)) {
          this.addWarning("Duplicate MP4 metadata keys table; keeping the first table");
        } else {
          this.metadataKeys.set(scope, keys);
        }
      }
      addWarning(message) {
        this.metadata.addWarning(message);
      }
      /**
       * Parse data of Meta-item-list-atom (item of 'ilst' atom)
       * @param metaAtom
       * Ref: https://developer.apple.com/library/content/documentation/QuickTime/QTFF/Metadata/Metadata.html#//apple_ref/doc/uid/TP40000939-CH1-SW8
       */
      parseMetadataItemData(metaAtom) {
        let tagKey = metaAtom.header.name;
        let scope = metaAtom.parent;
        while (scope && scope.header.name !== "meta") {
          scope = scope.parent;
        }
        const indexed = scope !== null && tagKey.charCodeAt(0) === 0;
        return metaAtom.readAtoms(this.tokenizer, async (child) => {
          const payLoadLength = child.getPayloadLength();
          switch (child.header.name) {
            case "data":
              return this.parseValueAtom(tagKey, child, scope ?? void 0);
            case "name":
            // name atom (optional)
            case "mean":
            case "rate": {
              const name = await this.readToken(new NameAtom(payLoadLength));
              if (!indexed) {
                tagKey += `:${name.name}`;
              }
              break;
            }
            default: {
              const uint8Array = await this.readToken(new Uint8ArrayType(payLoadLength));
              this.addWarning(`Unsupported meta-item: ${tagKey}[${child.header.name}] => value=${uint8ArrayToHex(uint8Array)} ascii=${textDecode(uint8Array, "ascii")}`);
            }
          }
        }, metaAtom.getPayloadLength());
      }
      async parseValueAtom(tagKey, metaAtom, scope) {
        const length = metaAtom.getPayloadLength();
        if (length < DataAtomHeader.len) {
          throw new Mp4ContentError("Truncated data atom header");
        }
        const header2 = await this.readToken(DataAtomHeader);
        if (header2.type.set !== 0) {
          throw new Mp4ContentError(`Unsupported type-set != 0: ${header2.type.set}`);
        }
        const bodyLength = length - DataAtomHeader.len;
        if (this.options.skipCovers && (header2.type.type === 13 || header2.type.type === 14)) {
          const body2 = createTokenizerView(this.tokenizer, bodyLength);
          try {
            await body2.consumeRemainder();
          } finally {
            await body2.close();
          }
          return;
        }
        this.validatePayloadLength(length);
        const dataAtom = { ...header2, value: await this.readToken(new Uint8ArrayType(bodyLength)) };
        switch (dataAtom.type.type) {
          case 0:
            switch (tagKey) {
              case "trkn":
              case "disk": {
                const { value } = dataAtom;
                if (value.length >= 4) {
                  const num = UINT16_BE.get(value, 2);
                  const tag = value.length >= 6 ? `${num}/${UINT16_BE.get(value, 4)}` : `${num}`;
                  await this.addTag(tagKey, tag, scope);
                }
                break;
              }
              case "gnre": {
                const genreInt = UINT8.get(dataAtom.value, 1);
                const genreStr = Genres[genreInt - 1];
                await this.addTag(tagKey, genreStr, scope);
                break;
              }
              case "rate": {
                const rate = textDecode(dataAtom.value, "ascii");
                await this.addTag(tagKey, rate, scope);
                break;
              }
              default:
            }
            break;
          case 1:
          // UTF-8: Without any count or NULL terminator
          case 18:
            await this.addTag(tagKey, textDecode(dataAtom.value), scope);
            break;
          case 13:
            await this.addTag(tagKey, {
              format: "image/jpeg",
              data: Uint8Array.from(dataAtom.value)
            }, scope);
            break;
          case 14:
            await this.addTag(tagKey, {
              format: "image/png",
              data: Uint8Array.from(dataAtom.value)
            }, scope);
            break;
          case 21:
            await this.addTag(tagKey, _MP4Parser.read_BE_Integer(dataAtom.value, true), scope);
            break;
          case 22:
            await this.addTag(tagKey, _MP4Parser.read_BE_Integer(dataAtom.value, false), scope);
            break;
          case 65:
            await this.addTag(tagKey, INT8.get(dataAtom.value, 0), scope);
            break;
          case 66:
            await this.addTag(tagKey, INT16_BE.get(dataAtom.value, 0), scope);
            break;
          case 67:
            await this.addTag(tagKey, INT32_BE.get(dataAtom.value, 0), scope);
            break;
          default:
            this.addWarning(`atom key=${tagKey}, has unknown well-known-type (data-type): ${dataAtom.type.type}`);
        }
      }
      getDuration(header2) {
        if (header2 && header2.timeScale > 0 && header2.duration > 0 && header2.duration !== 4294967295 && header2.duration !== Number(0xffffffffffffffffn)) {
          return header2.duration / header2.timeScale;
        }
        return void 0;
      }
      calculateTrackTiming(track) {
        const timeScale = track.media.header?.timeScale;
        track.duration = this.getDuration(track.media.header);
        track.endTime = track.duration;
        let sampleCount = track.timeToSampleTable.reduce((sum, entry) => sum + entry.count, 0);
        let timeUnits = track.timeToSampleTable.reduce((sum, entry) => sum + entry.count * entry.duration, 0);
        const fragments = track.fragmentStatistics;
        if (fragments) {
          const size = (track.sizeInBytes ?? 0) + fragments.size;
          const sizesComplete = (track.sampleCount === 0 || track.sizeInBytes !== void 0) && fragments.sizesComplete && !this.skippedFragments;
          sampleCount = this.skippedFragments ? 0 : sampleCount + fragments.sampleCount;
          if (sizesComplete && Number.isSafeInteger(size)) {
            track.sizeInBytes = size;
          } else {
            track.sizeInBytes = void 0;
          }
          if (fragments.timingComplete && timeScale && fragments.start !== void 0 && Number.isSafeInteger(fragments.end)) {
            timeUnits += fragments.end - fragments.start;
            track.duration = Math.max(track.duration ?? 0, timeUnits / timeScale);
            track.endTime = Math.max(fragments.end / timeScale, track.duration);
          } else {
            timeUnits = 0;
          }
        } else if (track.duration === void 0 && timeScale && timeUnits > 0) {
          track.duration = timeUnits / timeScale;
          track.endTime = track.duration;
        }
        if (timeScale && timeUnits > 0 && sampleCount > 0 && Number.isSafeInteger(sampleCount)) {
          track.frameRate = sampleCount * timeScale / timeUnits;
        }
        if (track.duration === void 0 && this.movieHeader && track.header.duration > 0 && track.header.duration !== 4294967295 && track.header.duration !== Number(0xffffffffffffffffn) && this.movieHeader.timeScale > 0) {
          track.duration = track.header.duration / this.movieHeader.timeScale;
          track.endTime = track.duration;
        }
      }
      aggregateFragment(track, header2, run, decodeTime) {
        if (run.sampleCount === 0) {
          return;
        }
        const defaults = this.trackDefaults.get(track.header.trackId);
        const fragments = track.fragmentStatistics ??= {
          cursor: track.timeToSampleTable.reduce((sum, entry) => sum + entry.count * entry.duration, 0),
          end: 0,
          sampleCount: 0,
          size: 0,
          timingComplete: true,
          sizesComplete: true
        };
        fragments.cursor = decodeTime ?? fragments.cursor;
        fragments.start = fragments.start === void 0 ? fragments.cursor : Math.min(fragments.start, fragments.cursor);
        const defaultDuration = header2.defaultSampleDuration ?? defaults?.duration;
        const defaultSize = header2.defaultSampleSize ?? defaults?.size;
        if (run.flags.sampleDurationPresent) {
          fragments.cursor += run.duration;
          fragments.timingComplete &&= run.timingComplete;
        } else if (defaultDuration !== void 0 && defaultDuration > 0) {
          fragments.cursor += defaultDuration * run.sampleCount;
        } else {
          fragments.timingComplete = false;
        }
        if (run.flags.sampleSizePresent) {
          fragments.size += run.size;
        } else if (defaultSize !== void 0) {
          fragments.size += defaultSize * run.sampleCount;
        } else {
          fragments.sizesComplete = false;
        }
        fragments.sampleCount += run.sampleCount;
        fragments.end = Math.max(fragments.end, fragments.cursor);
      }
      getTrackInfo(track) {
        const info = {
          id: track.header.trackId,
          flagEnabled: (track.header.flags & 1) !== 0
        };
        switch (track.handler?.handlerType) {
          case "soun":
          case "audi":
            info.type = TrackType.audio;
            break;
          case "vide":
            info.type = TrackType.video;
            break;
          case "text":
          case "sbtl":
          case "subt":
          case "clcp":
            info.type = TrackType.subtitle;
            break;
          case "meta":
          case "mdta":
            info.type = TrackType.metadata;
            break;
          default:
            if (isAudioTrack(track)) {
              info.type = TrackType.audio;
            }
        }
        const mediaHeader = track.media.header;
        if (mediaHeader) {
          if (mediaHeader.timeScale > 0) {
            info.timeBase = { numerator: 1, denominator: mediaHeader.timeScale };
          }
          const letters = [10, 5, 0].map((shift) => mediaHeader.language >> shift & 31);
          if (letters.every((letter) => letter >= 1 && letter <= 26)) {
            info.language = String.fromCharCode(...letters.map((letter) => letter + 96));
          }
        }
        if (track.duration !== void 0) {
          info.duration = track.duration;
        }
        const size = track.sizeInBytes;
        if (size !== void 0 && info.duration && info.duration > 0) {
          info.bitrate = 8 * size / info.duration;
        }
        const ssd = track.soundSampleDescription[0];
        if (ssd) {
          info.codecId = ssd.dataFormat;
          const encoder = ssd.encoder ?? encoderDict[ssd.dataFormat];
          info.codecName = encoder?.format ?? `<${ssd.dataFormat}>`;
          if (info.type === TrackType.audio) {
            if (encoder) {
              info.lossless = !encoder.lossy;
            }
            if (ssd.description) {
              info.audio = {};
              if (ssd.description.sampleRate > 0) {
                info.audio.samplingFrequency = ssd.description.sampleRate;
              }
              if (ssd.description.numAudioChannels > 0) {
                info.audio.channels = ssd.description.numAudioChannels;
              }
              if (ssd.description.sampleSize && ssd.description.sampleSize > 0) {
                info.audio.bitDepth = ssd.description.sampleSize;
              }
            }
          }
        }
        const description = track.sampleDescriptions?.[0]?.description;
        if (info.type === TrackType.video) {
          info.video = {};
          if (track.frameRate !== void 0) {
            info.video.frameRate = track.frameRate;
          }
          if (track.header.displayWidth && track.header.displayHeight) {
            info.video.displayWidth = track.header.displayWidth;
            info.video.displayHeight = track.header.displayHeight;
          }
          if (track.header.rotation) {
            info.video.rotation = track.header.rotation;
          }
        }
        if (info.video && description && description.length >= 20) {
          const pixelWidth = UINT16_BE.get(description, 16);
          const pixelHeight = UINT16_BE.get(description, 18);
          if (pixelWidth > 0 && pixelHeight > 0) {
            info.video.pixelWidth = pixelWidth;
            info.video.pixelHeight = pixelHeight;
          }
        }
        return info;
      }
      async parseTrackBox(trakBox) {
        const track = {
          media: {},
          soundSampleDescription: [],
          chunkOffsetTable: [],
          sampleSize: 0,
          sampleCount: 0,
          sampleSizeTable: [],
          sampleToChunkTable: [],
          timeToSampleTable: []
        };
        await trakBox.readAtoms(this.tokenizer, async (child) => {
          const payLoadLength = child.getPayloadLength();
          switch (child.header.name) {
            case "chap": {
              const chap = await this.readToken(new ChapterTrackReferenceBox(payLoadLength, maxMp4StructureEntries));
              track.chapterList = chap;
              break;
            }
            case "tkhd":
              track.header = await this.readToken(new TrackHeaderAtom(payLoadLength));
              break;
            case "edts": {
              if (child.parent !== trakBox || child.parent.header.name !== "trak") {
                await this.handleAtom(child, payLoadLength);
                break;
              }
              if (this.options.includeChapters) {
                const end = this.tokenizer.position + payLoadLength;
                try {
                  await child.readAtoms(this.tokenizer, async (edit) => {
                    const length = edit.getPayloadLength();
                    if (edit.header.name === "elst" && edit.parent === child) {
                      if (length <= 48 && track.chapterEdits === void 0) {
                        track.chapterEdits = await this.readToken(new Uint8ArrayType(length));
                        return;
                      }
                      track.chapterEdits = null;
                    }
                    await this.tokenizer.ignore(length);
                  }, payLoadLength);
                } catch (error) {
                  if (!(error instanceof Mp4ContentError) || this.tokenizer.position > end) {
                    throw error;
                  }
                  track.chapterEdits = null;
                  await this.tokenizer.ignore(end - this.tokenizer.position);
                }
              } else {
                await this.tokenizer.ignore(payLoadLength);
              }
              break;
            }
            case "hdlr":
              if (child.parent?.header.name !== "mdia" || child.parent.parent !== trakBox) {
                await this.tokenizer.ignore(payLoadLength);
                break;
              }
              track.handler = await this.readToken(new HandlerBox(payLoadLength));
              if (track.handler.handlerType === "audi" || track.handler.handlerType === "soun") {
                this.hasAudioTrack = true;
              } else if (track.handler.handlerType === "vide") {
                this.hasVideoTrack = true;
              }
              break;
            case "mdhd": {
              const mdhd_data = await this.readToken(new MdhdAtom(payLoadLength));
              track.media.header = mdhd_data;
              break;
            }
            case "stco":
            case "co64": {
              const token2 = child.header.name === "co64" ? new Co64Atom(payLoadLength, maxMp4StructureEntries) : new StcoAtom(payLoadLength, maxMp4StructureEntries);
              const stco = await this.readToken(token2);
              track.chunkOffsetTable = stco.entries;
              break;
            }
            case "stsc": {
              const stsc = await this.readToken(new StscAtom(payLoadLength, maxMp4StructureEntries));
              track.sampleToChunkTable = stsc.entries;
              break;
            }
            case "stsd": {
              const stsd = await this.readToken(new StsdAtom(payLoadLength, maxMp4StructureEntries));
              track.sampleDescriptions = stsd.table;
              track.soundSampleDescription = stsd.table.map((dfEntry) => this.parseSoundSampleDescription(dfEntry));
              break;
            }
            case "stts": {
              const stts = await this.readToken(new SttsAtom(payLoadLength, maxMp4StructureEntries));
              track.timeToSampleTable = stts.entries;
              break;
            }
            case "stsz": {
              const stsz = await this.readToken(new StszAtom(payLoadLength, this.options.includeChapters ? this.maxChapterCount : 0));
              track.sampleSize = stsz.sampleSize;
              track.sampleCount = stsz.numberOfEntries;
              track.sampleSizeTable = stsz.entries;
              track.sizeInBytes = stsz.totalSize;
              break;
            }
            case "dinf":
            case "vmhd":
            case "smhd":
              await this.tokenizer.ignore(payLoadLength);
              break;
            default: {
              if (child.parent?.header.name === "ilst" || child.parent?.header.name === "<id>" || child.header.name === "keys" && child.parent?.header.name === "meta") {
                await this.handleAtom(child, payLoadLength);
                break;
              }
              await this.tokenizer.ignore(payLoadLength);
            }
          }
        }, trakBox.getPayloadLength());
        if (track.header) {
          if (!this.tracks.has(track.header.trackId)) {
            this.assertRetainedEntryCapacity(this.tracks.size, "MP4 track");
          }
          this.tracks.set(track.header.trackId, { ...track, header: track.header });
        }
      }
      async parseTrackFragmentBox(trafBox) {
        let tfhd;
        let decodeTime;
        const runs = [];
        let remainingSamples = maxMp4StructureEntries;
        await trafBox.readAtoms(this.tokenizer, async (child) => {
          const length = child.getPayloadLength();
          switch (child.header.name) {
            case "tfhd":
              tfhd = await this.readToken(new TrackFragmentHeaderBox(length));
              break;
            case "tfdt": {
              const data2 = await this.readToken(new Uint8ArrayType(length));
              if (length < 4 || data2[0] === 0 && length < 8 || data2[0] === 1 && length < 12) {
                throw new Mp4ContentError("Truncated tfdt box");
              }
              if (data2[0] === 0) {
                decodeTime = UINT32_BE.get(data2, 4);
              } else if (data2[0] === 1) {
                decodeTime = Number(UINT64_BE.get(data2, 4));
              } else {
                throw new Mp4ContentError("Invalid tfdt version");
              }
              if (!Number.isSafeInteger(decodeTime)) {
                throw new Mp4ContentError("Unsafe tfdt decode time");
              }
              break;
            }
            case "trun": {
              const run = await this.readToken(new TrackRunBox(length, remainingSamples));
              remainingSamples -= run.explicitSampleCount;
              runs.push(run);
              break;
            }
            default:
              await this.tokenizer.ignore(length);
          }
        }, trafBox.getPayloadLength());
        if (tfhd) {
          const track = this.tracks.get(tfhd.trackId);
          if (track && decodeTime === void 0) {
            this.fragmentIndexUsable = false;
          }
          const untimed = decodeTime === void 0;
          if (runs.some((run) => run.sampleCount > 0)) {
            this.fragmentTracks.add(tfhd.trackId);
          }
          for (const run of runs) {
            if (track) {
              this.aggregateFragment(track, tfhd, run, decodeTime);
            }
            if (run.sampleCount > 0) {
              decodeTime = void 0;
            }
          }
          if (untimed && track && this.skippedFragments) {
            this.skippedTimingNeeded = true;
          }
        }
      }
      atomParsers = {
        /**
         * Parse movie header (mvhd) atom
         * Ref: https://developer.apple.com/library/archive/documentation/QuickTime/QTFF/QTFFChap2/qtff2.html#//apple_ref/doc/uid/TP40000939-CH204-56313
         */
        mvhd: async (len) => {
          const mvhd = await this.readToken(new MvhdAtom(len));
          this.movieHeader = mvhd;
          this.metadata.setFormat("creationTime", mvhd.creationTime);
          this.metadata.setFormat("modificationTime", mvhd.modificationTime);
        },
        chpl: async (len) => {
          if (this.options.includeChapters) {
            const token2 = new ChapterListAtom(len, this.maxChapterCount, () => {
              this.addWarning(`Chapter count exceeds the ${this.maxChapterCount} chapter limit`);
            });
            this.neroChapters = await this.readToken(token2);
            this.neroChaptersComplete = token2.isComplete;
          } else {
            await this.tokenizer.ignore(len);
          }
        },
        trex: async (len) => {
          const data2 = await this.readToken(new Uint8ArrayType(len));
          if (len < 24) {
            throw new Mp4ContentError("Truncated trex box");
          }
          const trackId = UINT32_BE.get(data2, 4);
          if (!this.trackDefaults.has(trackId)) {
            this.assertRetainedEntryCapacity(this.trackDefaults.size, "MP4 track-default");
          }
          this.trackDefaults.set(trackId, {
            duration: UINT32_BE.get(data2, 12),
            size: UINT32_BE.get(data2, 16)
          });
        },
        /**
         * Parse mdat atom.
         * Will scan for chapters
         */
        mdat: async (len) => {
          const range = { offset: this.tokenizer.position, end: this.tokenizer.position + len };
          if (this.options.includeChapters) {
            if (supportsSeeking(this.tokenizer)) {
              this.assertRetainedEntryCapacity(this.mediaDataRanges.length, "MP4 media-data range");
              this.mediaDataRanges.push(range);
            } else {
              await this.parseChapters([range], true);
            }
          }
          await this.tokenizer.ignore(range.end - this.tokenizer.position);
        },
        ftyp: async (len) => {
          if (len < 8 || len % ftyp.len !== 0) {
            throw new Mp4ContentError(`Invalid ftyp payload length: ${len}`);
          }
          const typeCount = len / ftyp.len;
          if (typeCount > maxMp4StructureEntries) {
            throw new Mp4ContentError(`ftyp entry count ${typeCount} exceeds entry limit ${maxMp4StructureEntries}`);
          }
          const types = [];
          while (len > 0) {
            const ftype = await this.readToken(ftyp);
            len -= ftyp.len;
            const value = ftype.type.replace(/\W/g, "");
            if (value.length > 0) {
              types.push(value);
            }
          }
          const x = [...new Set(types)].join("/");
          this.metadata.setFormat("container", x);
        },
        date: async (len) => {
          const date = await this.readToken(new StringType(len, "utf-8"));
          await this.addTag("date", date);
        }
      };
      /**
       * @param sampleDescription
       * Ref: https://developer.apple.com/library/archive/documentation/QuickTime/QTFF/QTFFChap3/qtff3.html#//apple_ref/doc/uid/TP40000939-CH205-128916
       */
      parseSoundSampleDescription(sampleDescription) {
        const ssd = {
          dataFormat: sampleDescription.dataFormat,
          dataReferenceIndex: sampleDescription.dataReferenceIndex
        };
        let offset = 0;
        const { description } = sampleDescription;
        if (description && description.length >= SoundSampleDescriptionVersion.len) {
          const version = SoundSampleDescriptionVersion.get(description, offset);
          offset += SoundSampleDescriptionVersion.len;
          if (version.version === 0 || version.version === 1) {
            if (description.length >= offset + SoundSampleDescriptionV0.len) {
              ssd.description = SoundSampleDescriptionV0.get(description, offset);
              if (ssd.dataFormat === "mp4a") {
                const childOffset = offset + SoundSampleDescriptionV0.len + (version.version === 1 ? 16 : 0);
                if (childOffset > description.length) {
                  throw new Mp4ContentError("Truncated mp4a sound sample description");
                }
                const audioConfig = this.readAudioConfig(description, childOffset);
                ssd.encoder = audioConfig?.encoder;
                if (audioConfig?.objectType === 36) {
                  ssd.encoder = { format: "MPEG-4/ALS", lossy: false };
                }
                if (audioConfig?.objectType === 42) {
                  ssd.codecProfile = "xHE-AAC";
                }
                if (audioConfig?.channels) {
                  ssd.description.numAudioChannels = audioConfig.channels;
                }
              }
            }
          }
        }
        return ssd;
      }
      /** Read codec configuration only inside the bounded AudioSampleEntry child boxes. */
      readAudioConfig(data2, offset) {
        while (offset < data2.length) {
          this.reserveAtom();
          if (data2.length - offset < 8) {
            throw new Mp4ContentError("Truncated mp4a child box header");
          }
          let size = UINT32_BE.get(data2, offset);
          const name = Header3.get(data2, offset).name;
          let headerSize = 8;
          if (size === 1) {
            if (data2.length - offset < 16) {
              throw new Mp4ContentError("Truncated mp4a extended child box header");
            }
            const extendedSize = UINT64_BE.get(data2, offset + 8);
            if (extendedSize > BigInt(data2.length - offset)) {
              throw new Mp4ContentError("mp4a child box exceeds sample entry");
            }
            size = Number(extendedSize);
            headerSize = 16;
          } else if (size === 0) {
            size = data2.length - offset;
          }
          if (size < headerSize || size > data2.length - offset) {
            throw new Mp4ContentError("Invalid mp4a child box size");
          }
          if (name === "esds") {
            return this.readEsdsAudioConfig(data2.subarray(offset + headerSize, offset + size));
          }
          offset += size;
        }
      }
      /** ISO/IEC 14496-1 descriptor sizes have at most four base-128 bytes. */
      *readDescriptors(data2, offset) {
        while (offset < data2.length) {
          this.reserveAtom();
          const tag = data2[offset++];
          let size = 0;
          for (let i = 0; ; i++) {
            if (offset >= data2.length || i === 4) {
              throw new Mp4ContentError("Truncated or invalid MPEG-4 descriptor length");
            }
            const byte = data2[offset++];
            size = size << 7 | byte & 127;
            if (!(byte & 128)) {
              break;
            }
          }
          if (size > data2.length - offset) {
            throw new Mp4ContentError("MPEG-4 descriptor exceeds its parent");
          }
          yield { tag, body: data2.subarray(offset, offset + size) };
          offset += size;
        }
      }
      readEsdsAudioConfig(data2) {
        if (data2.length < 4) {
          throw new Mp4ContentError("Truncated esds full-box header");
        }
        for (const es of this.readDescriptors(data2, 4)) {
          if (es.tag !== 3) {
            continue;
          }
          if (es.body.length < 3) {
            throw new Mp4ContentError("Truncated ES descriptor");
          }
          const flags = es.body[2];
          let offset = 3 + (flags & 128 ? 2 : 0);
          if (flags & 64) {
            if (offset >= es.body.length) {
              throw new Mp4ContentError("Truncated ES URL length");
            }
            offset += 1 + es.body[offset];
          }
          offset += flags & 32 ? 2 : 0;
          if (offset > es.body.length) {
            throw new Mp4ContentError("Truncated optional ES descriptor fields");
          }
          for (const decoder of this.readDescriptors(es.body, offset)) {
            if (decoder.tag !== 4) {
              continue;
            }
            if (decoder.body.length < 13) {
              throw new Mp4ContentError("Truncated decoder configuration");
            }
            const [objectTypeIndication, streamType] = decoder.body;
            if (streamType >>> 2 !== 5) {
              continue;
            }
            const encoder = mpegAudioEncoders[objectTypeIndication];
            if (encoder) {
              return { encoder };
            }
            if (objectTypeIndication !== 64) {
              continue;
            }
            for (const specific of this.readDescriptors(decoder.body, 13)) {
              if (specific.tag !== 5) {
                continue;
              }
              if (specific.body.length === 0 || specific.body[0] >>> 3 === 31 && specific.body.length < 2) {
                throw new Mp4ContentError("Truncated AudioSpecificConfig object type");
              }
              const type = specific.body[0] >>> 3;
              if (type === 31) {
                return { objectType: 32 + ((specific.body[0] & 7) << 3) + (specific.body[1] >>> 5) };
              }
              return { objectType: type, channels: readAacLcChannels(type, specific.body) };
            }
          }
        }
      }
      async parseChapters(mediaDataRanges, forwardOnly = false) {
        for (const track of this.tracks.values()) {
          for (const id of track.chapterList ?? []) {
            const chapterTrack = this.tracks.get(id);
            if (!chapterTrack || chapterTrack === track || chapterTrack.handler && !["text", "sbtl"].includes(chapterTrack.handler.handlerType)) {
              continue;
            }
            try {
              await this.parseChapterTrack(chapterTrack, mediaDataRanges, forwardOnly);
            } catch (error) {
              if (this.neroChapters.length === 0 || !(error instanceof Mp4ContentError)) {
                throw error;
              }
              this.streamedChapterCount = void 0;
              this.streamedChapters.clear();
              this.addWarning(`Cannot read chapter track: ${error.message}`);
            }
            return;
          }
        }
      }
      async parseChapterTrack(chapterTrack, mediaDataRanges, forwardOnly) {
        const timeScale = chapterTrack.media.header?.timeScale;
        if (timeScale === void 0 || timeScale <= 0) {
          throw new Mp4ContentError("Invalid chapter track timescale");
        }
        const sampleCount = Math.min(chapterTrack.sampleCount, this.maxChapterCount);
        if (chapterTrack.sampleCount > this.maxChapterCount) {
          this.addWarning(`Chapter count exceeds the ${this.maxChapterCount} chapter limit`);
        }
        const chapters = [];
        let selectedSampleCount = 0;
        let sampleIndex = 0;
        let timeRun = 0;
        let samplesInTimeRun = chapterTrack.timeToSampleTable[0]?.count ?? 0;
        let start = 0;
        const movieScale = this.movieHeader?.timeScale ?? 0;
        let editEndTick = Number.POSITIVE_INFINITY;
        let editEndRemainder = 0;
        let selectionEnd = Number.POSITIVE_INFINITY;
        if (chapterTrack.chapterEdits !== void 0) {
          try {
            const bounds = chapterEditBounds(chapterTrack.chapterEdits, movieScale, timeScale);
            start = bounds.start;
            editEndTick = bounds.endTick;
            editEndRemainder = bounds.endRemainder;
            selectionEnd = editEndTick + (editEndRemainder > 0 ? 1 : 0);
          } catch (error) {
            if (!(error instanceof Mp4ContentError)) {
              throw error;
            }
            this.addWarning(`Cannot map chapter edit list: ${error.message}; retaining unedited chapter timestamps`);
          }
        }
        let mediaStart = start;
        const chunkRuns = chapterTrack.sampleToChunkTable;
        for (let run = 0; run < chunkRuns.length && sampleIndex < sampleCount; ++run) {
          const { firstChunk, samplesPerChunk } = chunkRuns[run];
          const nextFirstChunk = chunkRuns[run + 1]?.firstChunk ?? chapterTrack.chunkOffsetTable.length + 1;
          if (run === 0 && firstChunk !== 1 || firstChunk < 1 || samplesPerChunk === 0 || nextFirstChunk <= firstChunk || nextFirstChunk > chapterTrack.chunkOffsetTable.length + 1) {
            throw new Mp4ContentError("Invalid chapter sample-to-chunk table");
          }
          for (let chunk = firstChunk - 1; chunk < nextFirstChunk - 1 && sampleIndex < sampleCount; ++chunk) {
            let offset = chapterTrack.chunkOffsetTable[chunk];
            for (let sample = 0; sample < samplesPerChunk && sampleIndex < sampleCount; ++sample) {
              while (samplesInTimeRun === 0 && timeRun < chapterTrack.timeToSampleTable.length) {
                samplesInTimeRun = chapterTrack.timeToSampleTable[++timeRun]?.count ?? 0;
              }
              const timing = chapterTrack.timeToSampleTable[timeRun];
              if (!timing) {
                throw new Mp4ContentError("Missing chapter sample timing");
              }
              const size = chapterTrack.sampleSize || chapterTrack.sampleSizeTable[sampleIndex];
              const selected = start < selectionEnd || timing.duration === 0 && editEndRemainder === 0 && mediaStart === editEndTick;
              const clipped = selected && timing.duration >= selectionEnd - start;
              let nextStart = start;
              if (selected) {
                ++selectedSampleCount;
                nextStart = clipped ? selectionEnd : start + timing.duration;
                if (!Number.isSafeInteger(nextStart)) {
                  throw new Mp4ContentError("Chapter end exceeds Number.MAX_SAFE_INTEGER");
                }
              }
              const deferred = forwardOnly && (this.streamedChapters.has(sampleIndex) || offset >= mediaDataRanges[0].end);
              if (selected && !deferred) {
                if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || size < 0 || !mediaDataRanges.some((range) => offset >= range.offset && size <= range.end - offset)) {
                  throw new Mp4ContentError("Chapter chunk exceeding media data bounds");
                }
                if (forwardOnly && offset < this.tokenizer.position) {
                  throw new Mp4ContentError("Chapter chunk exceeding media data bounds");
                }
                const title = size < 2 ? "" : await this.readToken(new ChapterText(Math.min(size, maxChapterTitleBytes)), offset);
                const chapter = { title, timeScale, start };
                if (clipped) {
                  const end = editEndTick + editEndRemainder / movieScale;
                  if (end > start) {
                    chapter.end = end;
                  }
                } else {
                  chapter.end = nextStart;
                }
                if (forwardOnly) {
                  this.streamedChapters.set(sampleIndex, chapter);
                } else {
                  chapters.push(chapter);
                }
              }
              offset += size;
              start = nextStart;
              mediaStart += timing.duration;
              --samplesInTimeRun;
              ++sampleIndex;
            }
          }
        }
        if (sampleIndex < sampleCount) {
          throw new Mp4ContentError("Missing chapter sample-to-chunk entries");
        }
        if (forwardOnly) {
          this.streamedChapterCount = selectedSampleCount;
        }
        if (!forwardOnly) {
          this.quickTimeChapters = chapters;
        } else if (this.streamedChapters.size === selectedSampleCount) {
          this.quickTimeChapters = [...this.streamedChapters].sort(([left], [right]) => left - right).map(([, chapter]) => chapter);
        }
      }
      /** Audio sample numbers follow the chapter timeline. */
      chapterSampleOffset(start, timeScale, sampleRate) {
        if (sampleRate === void 0 || !Number.isFinite(sampleRate) || sampleRate <= 0 || start < 0) {
          return void 0;
        }
        let rate = sampleRate;
        let denominator = 1n;
        for (let bits = 0; !Number.isInteger(rate) && bits < 64; ++bits) {
          rate *= 2;
          denominator *= 2n;
        }
        let sampleOffset;
        if (Number.isInteger(rate) && Number.isInteger(start) && Number.isInteger(timeScale)) {
          const divisor = BigInt(timeScale) * denominator;
          const numerator = BigInt(start) * BigInt(rate);
          sampleOffset = Number((2n * numerator + divisor) / (2n * divisor));
        } else {
          sampleOffset = Math.round(start / timeScale * sampleRate);
        }
        return Number.isSafeInteger(sampleOffset) ? sampleOffset : void 0;
      }
    };
  }
});

// node_modules/music-metadata/lib/mp4/Mp4Loader.js
var mp4Parser, mp4ParserLoader;
var init_Mp4Loader = __esm({
  "node_modules/music-metadata/lib/mp4/Mp4Loader.js"() {
    mp4ParserLoader = {
      parserType: "mp4",
      extensions: [".mp4", ".m4a", ".m4b", ".m4pa", ".m4v", ".m4r", ".3gp", ".mov", ".movie", ".qt"],
      mimeTypes: ["audio/mp4", "audio/m4a", "video/m4v", "video/mp4", "video/quicktime"],
      async load() {
        mp4Parser ??= (await Promise.resolve().then(() => (init_MP4Parser(), MP4Parser_exports))).MP4Parser;
        return mp4Parser;
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/AdtsFrameHeader.js
var AdtsFrameHeader;
var init_AdtsFrameHeader = __esm({
  "node_modules/music-metadata/lib/mpeg/AdtsFrameHeader.js"() {
    init_Util();
    AdtsFrameHeader = class _AdtsFrameHeader {
      static profiles = ["AAC Main", "AAC LC", "AAC SSR", "AAC LTP"];
      static samplingRates = [
        96e3,
        88200,
        64e3,
        48e3,
        44100,
        32e3,
        24e3,
        22050,
        16e3,
        12e3,
        11025,
        8e3,
        7350,
        null,
        // Reserved index 13
        null,
        // Reserved index 14
        null
        // Escape index 15
      ];
      static channelCounts = [void 0, 1, 2, 3, 4, 5, 6, 8];
      container;
      codec = "AAC";
      codecProfile;
      samplingRate;
      numberOfChannels;
      frameLength;
      headerLength;
      static matches(buf) {
        return (buf[1] & 22) === 16;
      }
      constructor(buf) {
        this.headerLength = (buf[1] & 1) === 0 ? 9 : 7;
        this.container = `ADTS/MPEG-${isBitSet(buf, 1, 4) ? 2 : 4}`;
        this.codecProfile = _AdtsFrameHeader.profiles[getBitAllignedNumber(buf, 2, 0, 2)];
        this.samplingRate = _AdtsFrameHeader.samplingRates[getBitAllignedNumber(buf, 2, 2, 4)];
        this.numberOfChannels = _AdtsFrameHeader.channelCounts[getBitAllignedNumber(buf, 2, 7, 3)];
        this.frameLength = getBitAllignedNumber(buf, 3, 6, 2) << 11;
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/MpegFrameHeader.js
var MpegContentError, MpegFrameHeader;
var init_MpegFrameHeader = __esm({
  "node_modules/music-metadata/lib/mpeg/MpegFrameHeader.js"() {
    init_Util();
    init_ParseError();
    MpegContentError = class extends makeUnexpectedFileContentError("MPEG") {
    };
    MpegFrameHeader = class _MpegFrameHeader {
      static len = 4;
      static versions = [2.5, null, 2, 1];
      static layers = [0, 3, 2, 1];
      static sideInfoLengths = [
        [17, 32],
        [9, 17]
      ];
      static bitrates = {
        1: { 11: 32, 12: 32, 13: 32, 21: 32, 22: 8, 23: 8 },
        2: { 11: 64, 12: 48, 13: 40, 21: 48, 22: 16, 23: 16 },
        3: { 11: 96, 12: 56, 13: 48, 21: 56, 22: 24, 23: 24 },
        4: { 11: 128, 12: 64, 13: 56, 21: 64, 22: 32, 23: 32 },
        5: { 11: 160, 12: 80, 13: 64, 21: 80, 22: 40, 23: 40 },
        6: { 11: 192, 12: 96, 13: 80, 21: 96, 22: 48, 23: 48 },
        7: { 11: 224, 12: 112, 13: 96, 21: 112, 22: 56, 23: 56 },
        8: { 11: 256, 12: 128, 13: 112, 21: 128, 22: 64, 23: 64 },
        9: { 11: 288, 12: 160, 13: 128, 21: 144, 22: 80, 23: 80 },
        10: { 11: 320, 12: 192, 13: 160, 21: 160, 22: 96, 23: 96 },
        11: { 11: 352, 12: 224, 13: 192, 21: 176, 22: 112, 23: 112 },
        12: { 11: 384, 12: 256, 13: 224, 21: 192, 22: 128, 23: 128 },
        13: { 11: 416, 12: 320, 13: 256, 21: 224, 22: 144, 23: 144 },
        14: { 11: 448, 12: 384, 13: 320, 21: 256, 22: 160, 23: 160 }
      };
      static samplingRates = {
        1: { 0: 44100, 1: 48e3, 2: 32e3 },
        2: { 0: 22050, 1: 24e3, 2: 16e3 },
        2.5: { 0: 11025, 1: 12e3, 2: 8e3 }
      };
      static samplesInFrameTable = [
        /* Layer   I    II   III */
        [0, 384, 1152, 1152],
        // MPEG-1
        [0, 384, 1152, 576]
        // MPEG-2/2.5
      ];
      container = "MPEG";
      codec;
      layer;
      isProtectedByCRC;
      bitrate;
      samplingRate;
      numberOfChannels;
      samplesPerFrame;
      frameSize;
      sideInfoLength;
      constructor(buf) {
        const version = _MpegFrameHeader.versions[getBitAllignedNumber(buf, 1, 3, 2)];
        if (version === null) {
          throw new MpegContentError("Cannot determine bit-rate");
        }
        this.layer = _MpegFrameHeader.layers[getBitAllignedNumber(buf, 1, 5, 2)];
        this.isProtectedByCRC = !isBitSet(buf, 1, 7);
        const bitrateIndex = getBitAllignedNumber(buf, 2, 0, 4);
        const samplingRateIndex = getBitAllignedNumber(buf, 2, 4, 2);
        const padding = isBitSet(buf, 2, 6);
        this.numberOfChannels = getBitAllignedNumber(buf, 3, 0, 2) === 3 ? 1 : 2;
        this.codec = `MPEG ${version} Layer ${this.layer}`;
        const bitrate = _MpegFrameHeader.bitrates[bitrateIndex]?.[10 * Math.floor(version) + this.layer];
        if (!bitrate) {
          throw new MpegContentError("Cannot determine bit-rate");
        }
        this.bitrate = bitrate * 1e3;
        const samplingRate = _MpegFrameHeader.samplingRates[version][samplingRateIndex];
        if (samplingRate == null) {
          throw new MpegContentError("Cannot determine sampling-rate");
        }
        this.samplingRate = samplingRate;
        this.samplesPerFrame = _MpegFrameHeader.samplesInFrameTable[version === 1 ? 0 : 1][this.layer];
        const slotSize = this.layer === 1 ? 4 : 1;
        this.frameSize = (Math.floor(this.samplesPerFrame / 8 * this.bitrate / (samplingRate * slotSize)) + (padding ? 1 : 0)) * slotSize;
        this.sideInfoLength = this.layer !== 3 ? 2 : _MpegFrameHeader.sideInfoLengths[version === 1 ? 0 : 1][this.numberOfChannels === 1 ? 0 : 1];
      }
    };
  }
});

// node_modules/music-metadata/lib/common/TokenizerCache.js
var randomAccessBufferSize, streamBufferSize, TokenizerCache;
var init_TokenizerCache = __esm({
  "node_modules/music-metadata/lib/common/TokenizerCache.js"() {
    init_lib();
    randomAccessBufferSize = 16384;
    streamBufferSize = 1024;
    TokenizerCache = class {
      tokenizer;
      buffer;
      length = 0;
      start = 0;
      validatedTokenLengths = /* @__PURE__ */ new Set();
      constructor(tokenizer) {
        this.tokenizer = tokenizer;
        this.buffer = new Uint8Array(isRandomAccessTokenizer(tokenizer) ? randomAccessBufferSize : streamBufferSize);
      }
      get fileInfo() {
        return this.tokenizer.fileInfo;
      }
      get position() {
        return this.tokenizer.position;
      }
      async refresh() {
        this.length = 0;
        this.start = this.tokenizer.position;
        this.length = await this.tokenizer.peekBuffer(this.buffer, { mayBeLess: true });
      }
      cachedOffset(length) {
        const offset = this.tokenizer.position - this.start;
        return Number.isSafeInteger(length) && length >= 0 && offset >= 0 && offset + length <= this.length ? offset : void 0;
      }
      async peekBuffer(buffer, options) {
        const length = options?.length ?? buffer.length;
        const offset = this.cachedOffset(length);
        if (offset === void 0 || options?.position !== void 0 && options.position !== this.tokenizer.position) {
          return this.tokenizer.peekBuffer(buffer, options);
        }
        buffer.set(this.buffer.subarray(offset, offset + length));
        return length;
      }
      async readBuffer(buffer, options) {
        const length = options?.length ?? buffer.length;
        const offset = this.cachedOffset(length);
        const size = this.tokenizer.fileInfo.size;
        if (offset === void 0 || options?.position !== void 0 && options.position !== this.tokenizer.position || size !== void 0 && this.tokenizer.position + length > size) {
          return this.tokenizer.readBuffer(buffer, options);
        }
        buffer.set(this.buffer.subarray(offset, offset + length));
        await this.consume(length);
        return length;
      }
      async peekToken(token2, position, _maybeless) {
        const offset = this.tokenOffset(token2.len);
        if (offset === void 0 || position != null && position !== this.tokenizer.position) {
          const value = await this.tokenizer.peekToken(token2, position);
          this.validatedTokenLengths.add(token2.len);
          return value;
        }
        return token2.get(this.buffer.slice(offset, offset + token2.len), 0);
      }
      async readToken(token2, position) {
        const offset = this.tokenOffset(token2.len);
        if (offset === void 0 || position !== void 0 && position !== this.tokenizer.position) {
          const value = await this.tokenizer.readToken(token2, position);
          this.validatedTokenLengths.add(token2.len);
          return value;
        }
        await this.consume(token2.len);
        return token2.get(this.buffer.slice(offset, offset + token2.len), 0);
      }
      peekNumber(token2) {
        return this.tokenizer.peekNumber(token2);
      }
      readNumber(token2) {
        return this.tokenizer.readNumber(token2);
      }
      tokenOffset(length) {
        if (!this.validatedTokenLengths.has(length)) {
          return void 0;
        }
        const size = this.tokenizer.fileInfo.size;
        return size !== void 0 && this.tokenizer.position + length > size ? void 0 : this.cachedOffset(length);
      }
      ignore(length) {
        return this.tokenizer.ignore(length);
      }
      setPosition(position) {
        const tokenizer = this.tokenizer;
        if (!isRandomAccessTokenizer(tokenizer)) {
          throw new Error("Tokenizer does not support random access");
        }
        tokenizer.setPosition(position);
      }
      supportsRandomAccess() {
        return this.tokenizer.supportsRandomAccess();
      }
      close() {
        return this.tokenizer.close();
      }
      abort() {
        return this.tokenizer.abort();
      }
      async consume(length) {
        if (await this.tokenizer.ignore(length) !== length) {
          throw new EndOfStreamError();
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/MpegFrameReader.js
var MpegFrameReader;
var init_MpegFrameReader = __esm({
  "node_modules/music-metadata/lib/mpeg/MpegFrameReader.js"() {
    init_TokenizerCache();
    MpegFrameReader = class extends TokenizerCache {
      /** The lookahead from `skip` bytes after the current position, empty when that is not in it. */
      ahead(skip) {
        const offset = this.cachedOffset(skip);
        return this.buffer.subarray(offset === void 0 ? this.length : offset + skip, this.length);
      }
      syncBuffer() {
        const offset = this.cachedOffset(164);
        if (offset !== void 0 && this.buffer[offset] === 255 && (this.buffer[offset + 1] & 224) === 224) {
          return this.buffer.subarray(offset, this.length);
        }
        return void 0;
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/ReplayGainDataFormat.js
var ReplayGain;
var init_ReplayGainDataFormat = __esm({
  "node_modules/music-metadata/lib/mpeg/ReplayGainDataFormat.js"() {
    init_Util();
    ReplayGain = {
      len: 2,
      get: (buf, off) => {
        const gain_type = getBitAllignedNumber(buf, off, 0, 3);
        const sign = getBitAllignedNumber(buf, off, 6, 1);
        const gain_adj = getBitAllignedNumber(buf, off, 7, 9) / 10;
        if (gain_type > 0) {
          return {
            type: getBitAllignedNumber(buf, off, 0, 3),
            origin: getBitAllignedNumber(buf, off, 3, 3),
            adjustment: sign ? -gain_adj : gain_adj
          };
        }
        return void 0;
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/ExtendedLameHeader.js
var ExtendedLameHeader;
var init_ExtendedLameHeader = __esm({
  "node_modules/music-metadata/lib/mpeg/ExtendedLameHeader.js"() {
    init_lib3();
    init_Util();
    init_ReplayGainDataFormat();
    ExtendedLameHeader = {
      len: 27,
      get: (buf, off) => {
        const track_peak = UINT32_BE.get(buf, off + 2);
        return {
          revision: getBitAllignedNumber(buf, off, 0, 4),
          vbr_method: getBitAllignedNumber(buf, off, 4, 4),
          lowpass_filter: 100 * UINT8.get(buf, off + 1),
          track_peak: track_peak === 0 ? null : track_peak / 2 ** 23,
          track_gain: ReplayGain.get(buf, 6),
          album_gain: ReplayGain.get(buf, 8),
          music_length: UINT32_BE.get(buf, off + 20),
          music_crc: UINT8.get(buf, off + 24),
          header_crc: UINT16_BE.get(buf, off + 24)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/XingTag.js
async function readXingHeader(tokenizer) {
  const flags = await tokenizer.readToken(XingHeaderFlags);
  const xingInfoTag = { numFrames: null, streamSize: null, vbrScale: null };
  if (flags.frames) {
    xingInfoTag.numFrames = await tokenizer.readToken(UINT32_BE);
  }
  if (flags.bytes) {
    xingInfoTag.streamSize = await tokenizer.readToken(UINT32_BE);
  }
  if (flags.toc) {
    xingInfoTag.toc = new Uint8Array(100);
    await tokenizer.readBuffer(xingInfoTag.toc);
  }
  if (flags.vbrScale) {
    xingInfoTag.vbrScale = await tokenizer.readToken(UINT32_BE);
  }
  const lameTag = await tokenizer.peekToken(new StringType(4, "ascii"));
  if (lameTag === "LAME") {
    await tokenizer.ignore(4);
    xingInfoTag.lame = {
      version: await tokenizer.readToken(new StringType(5, "ascii"))
    };
    const match = xingInfoTag.lame.version.match(/\d+.\d+/g);
    if (match !== null) {
      const majorMinorVersion = match[0];
      const version = majorMinorVersion.split(".").map((n) => Number.parseInt(n, 10));
      if (version[0] >= 3 && version[1] >= 90) {
        xingInfoTag.lame.extended = await tokenizer.readToken(ExtendedLameHeader);
      }
    }
  }
  return xingInfoTag;
}
var InfoTagHeaderTag, LameEncoderVersion, XingHeaderFlags;
var init_XingTag = __esm({
  "node_modules/music-metadata/lib/mpeg/XingTag.js"() {
    init_lib3();
    init_Util();
    init_ExtendedLameHeader();
    InfoTagHeaderTag = new StringType(4, "ascii");
    LameEncoderVersion = new StringType(6, "ascii");
    XingHeaderFlags = {
      len: 4,
      get: (buf, off) => {
        return {
          frames: isBitSet(buf, off, 31),
          bytes: isBitSet(buf, off, 30),
          toc: isBitSet(buf, off, 29),
          vbrScale: isBitSet(buf, off, 28)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/MpegParser.js
var MpegParser_exports = {};
__export(MpegParser_exports, {
  MpegContentError: () => MpegContentError,
  MpegParser: () => MpegParser
});
function getVbrCodecProfile(vbrScale) {
  return `V${Math.floor((100 - vbrScale) / 10)}`;
}
var countBufferSize, MpegParser;
var init_MpegParser = __esm({
  "node_modules/music-metadata/lib/mpeg/MpegParser.js"() {
    init_lib();
    init_Util();
    init_AbstractID3v1Parser();
    init_ID3v1Header();
    init_AdtsFrameHeader();
    init_MpegFrameHeader();
    init_MpegFrameReader();
    init_XingTag();
    init_MpegFrameHeader();
    countBufferSize = 65536;
    MpegParser = class extends AbstractID3v1Parser {
      frameCount = 0;
      /** Offset after the last frame counted */
      frameEnd = 0;
      /** Header of the frame before the last frame counted */
      priorFrameHeader;
      syncFrameCount = -1;
      totalDataLength = 0;
      audioFrameHeader;
      firstBitrate;
      constantBitrate = true;
      /** As `firstBitrate` and `constantBitrate`, but also of the frames before a re-sync */
      leadingBitrate;
      constantLeadingBitrate = true;
      /** Value of `constantBitrate` before the last frame counted */
      priorConstantBitrate = true;
      /** Bytes of the MPEG frames counted */
      frameBytes = 0;
      /** The duration is that of the frames counted, up to the end of the stream */
      durationOfFrames = false;
      offset = 0;
      frameSize = 0;
      audioEnd;
      calculateEofDuration = false;
      adts = false;
      /** The last frame is ADTS: the frames in a lookahead are counted as such */
      countAdts = false;
      /** The profile which is set by an ADTS frame */
      adtsProfile;
      countBuffer;
      countRetry = 0;
      samplesPerFrame = null;
      frameHeaderBuffer = new Uint8Array(MpegFrameHeader.len);
      frameHeaderTail = this.frameHeaderBuffer.subarray(1);
      adtsHeaderBuffer = new Uint8Array(3);
      sideInfoBuffer = new Uint8Array(32);
      // Maximum side information size (MPEG-1 stereo).
      /**
       * Number of bytes already parsed since beginning of stream / file
       */
      mpegOffset = null;
      frameReader = new MpegFrameReader(this.tokenizer);
      /**
       * Parse the audio payload.
       */
      async parseAudioData() {
        this.metadata.setFormat("lossless", false);
        this.metadata.setAudioOnly();
        if (this.options.duration && isRandomAccessTokenizer(this.tokenizer)) {
          const hasTrailer = this.options.hasID3v1 ?? await hasID3v1Header(this.tokenizer);
          this.audioEnd = this.tokenizer.fileInfo.size - (hasTrailer ? id3v1TagLength : 0);
        }
        try {
          let quit = false;
          while (!quit) {
            await this.sync();
            quit = await this.parseFrameHeader();
            if (!quit && this.calculateEofDuration && this.frameCount >= 4) {
              if (this.countRetry > 0) {
                --this.countRetry;
              } else if (!await this.countFrames()) {
                this.countRetry = 4;
              }
            }
          }
        } catch (err) {
          if (err instanceof EndOfStreamError) {
            if (this.frameCount > 0 && this.frameCount < 4 && !await this.endsInFile(this.frameEnd)) {
              --this.frameCount;
              this.frameBytes -= this.audioFrameHeader?.frameSize ?? 0;
              this.constantBitrate = this.priorConstantBitrate;
              this.audioFrameHeader = this.priorFrameHeader;
              if (this.priorFrameHeader) {
                this.applyMpegFormat(this.priorFrameHeader);
              }
            }
            const header2 = this.audioFrameHeader;
            const shortStream = this.frameCount > 0 && this.frameCount < 4 && header2 !== void 0 && !this.metadata.format.duration;
            if (shortStream) {
              this.samplesPerFrame = header2.samplesPerFrame;
              this.calculateEofDuration = true;
            }
            if (this.calculateEofDuration) {
              if (!this.adts && !this.constantBitrate && !this.metadata.format.codecProfile?.startsWith("V")) {
                this.metadata.setFormat("codecProfile", "VBR");
              }
              if (this.samplesPerFrame !== null) {
                const numberOfSamples = this.frameCount * this.samplesPerFrame;
                this.metadata.setFormat("numberOfSamples", numberOfSamples);
                if (this.metadata.format.sampleRate) {
                  const duration = numberOfSamples / this.metadata.format.sampleRate;
                  this.metadata.setFormat("duration", duration);
                  this.durationOfFrames = true;
                }
              }
            }
          } else {
            throw err;
          }
        }
        if (this.metadata.format.codec === void 0) {
          this.metadata.setFormat("hasAudio", false);
          this.metadata.addWarning("No MPEG audio frame found");
        }
      }
      /**
       * Called after file has been fully parsed, this allows, if present, to exclude the ID3v1.1 header length
       */
      finalize() {
        const format = this.metadata.format;
        if (this.adtsProfile !== void 0 && format.codecProfile === this.adtsProfile && format.codec?.startsWith("MPEG ") && this.audioFrameHeader) {
          this.metadata.setFormat("codecProfile", void 0);
        }
        const hasID3v1 = !!this.metadata.native.ID3v1;
        if (this.durationOfFrames && format.duration && !this.adts && !this.constantBitrate) {
          this.metadata.setFormat("bitrate", this.frameBytes * 8 / format.duration);
        } else if (this.mpegOffset !== null) {
          if (format.duration && this.tokenizer.fileInfo.size) {
            const mpegSize = this.tokenizer.fileInfo.size - this.mpegOffset - (hasID3v1 ? id3v1TagLength : 0);
            if (format.codecProfile && format.codecProfile[0] === "V") {
              this.metadata.setFormat("bitrate", mpegSize * 8 / format.duration);
            }
          }
          if (this.tokenizer.fileInfo.size && format.codecProfile === "CBR" && !this.calculateEofDuration) {
            const mpegSize = this.tokenizer.fileInfo.size - this.mpegOffset - (hasID3v1 ? id3v1TagLength : 0);
            if (this.samplesPerFrame !== null && format.bitrate && format.sampleRate) {
              const frameCount = Math.round(mpegSize * 8 * format.sampleRate / (format.bitrate * this.samplesPerFrame));
              const numberOfSamples = frameCount * this.samplesPerFrame;
              this.metadata.setFormat("numberOfSamples", numberOfSamples);
              if (!format.duration) {
                const duration = numberOfSamples / format.sampleRate;
                this.metadata.setFormat("duration", duration);
              }
            }
          }
        }
      }
      /**
       * Count the frames which are completely within a lookahead, without waiting on the source for each of them.
       * Anything else, like junk between frames or the tail of the file, is left to the frame by frame parsing.
       * @return Whether a frame was counted
       */
      async countFrames() {
        this.countBuffer ??= new Uint8Array(isRandomAccessTokenizer(this.tokenizer) ? countBufferSize : this.frameReader.buffer.length);
        const buffer = this.countBuffer;
        let counted = false;
        while (true) {
          const peeked = await this.tokenizer.peekBuffer(buffer, { mayBeLess: true });
          let length = peeked;
          if (peeked < buffer.length) {
            this.findTrailer(buffer, peeked);
          } else {
            length -= id3v1TagLength;
          }
          if (this.audioEnd !== void 0) {
            length = Math.min(length, this.audioEnd - this.tokenizer.position);
          }
          if (this.countAdts) {
            const counts = await this.countAdtsFrames(buffer, length);
            counted ||= counts;
            if (!counts) {
              return counted;
            }
            continue;
          }
          let batch = this.walkFrames(buffer, length);
          if (!batch.header) {
            return counted;
          }
          const consumed = await this.tokenizer.ignore(batch.offset);
          const short = consumed !== batch.offset;
          if (short) {
            batch = this.walkFrames(buffer, consumed);
          }
          if (batch.header) {
            counted = true;
            this.frameCount += batch.frames;
            this.frameBytes += batch.offset;
            this.constantBitrate = batch.constantBitrate;
            this.frameSize = batch.header.frameSize;
            this.audioFrameHeader = batch.header;
            this.applyMpegFormat(batch.header);
            if (!this.constantBitrate && this.metadata.format.codecProfile === "CBR") {
              this.metadata.setFormat("codecProfile", "VBR");
            }
          }
          if (short) {
            throw new EndOfStreamError();
          }
        }
      }
      /**
       * Walk the consecutive frames which are completely within the first `length` bytes of the buffer.
       * With `compareCutOff`, the bitrate of a following frame of which only the header is within those bytes counts as well.
       */
      walkFrames(buffer, length, compareCutOff = false) {
        let offset = 0;
        let frames = 0;
        let constantBitrate = this.constantBitrate;
        let header2;
        while (offset + MpegFrameHeader.len <= length && buffer[offset] === 255 && (buffer[offset + 1] & 224) === 224) {
          let next;
          try {
            next = new MpegFrameHeader(buffer.subarray(offset, offset + MpegFrameHeader.len));
          } catch {
            break;
          }
          if (offset + next.frameSize > length) {
            constantBitrate &&= !compareCutOff || next.bitrate === this.firstBitrate;
            break;
          }
          header2 = next;
          offset += next.frameSize;
          ++frames;
          constantBitrate &&= next.bitrate === this.firstBitrate;
        }
        return { offset, frames, constantBitrate, header: header2 };
      }
      /**
       * Count the ADTS frames which are completely within the first `length` bytes of the lookahead.
       * @return Whether a frame was counted
       */
      async countAdtsFrames(buffer, length) {
        let batch = this.walkAdtsFrames(buffer, length);
        if (batch.frames === 0) {
          return false;
        }
        const consumed = await this.tokenizer.ignore(batch.offset);
        const short = consumed !== batch.offset;
        if (short) {
          batch = this.walkAdtsFrames(buffer, consumed);
        }
        this.frameCount += batch.frames;
        this.totalDataLength += batch.offset;
        const sampleRate = this.metadata.format.sampleRate;
        if (batch.frames > 0 && sampleRate !== void 0 && this.samplesPerFrame !== null) {
          const bytesPerFrame = this.totalDataLength / this.frameCount;
          this.metadata.setFormat("bitrate", 8 * bytesPerFrame * (sampleRate / this.samplesPerFrame) + 0.5);
        }
        if (short) {
          throw new EndOfStreamError();
        }
        return batch.frames > 0;
      }
      /**
       * Walk the consecutive ADTS frames which are completely within the first `length` bytes of the buffer.
       * A frame with another sampling rate, or an invalid length, is left to the frame by frame parsing.
       */
      walkAdtsFrames(buffer, length) {
        const sampleRate = this.metadata.format.sampleRate;
        let offset = 0;
        let frames = 0;
        while (offset + 7 <= length && buffer[offset] === 255 && (buffer[offset + 1] & 224) === 224 && AdtsFrameHeader.matches(buffer.subarray(offset, offset + 4))) {
          const header2 = new AdtsFrameHeader(buffer.subarray(offset, offset + 4));
          if ((header2.samplingRate ?? void 0) !== sampleRate) {
            break;
          }
          const frameLength = header2.frameLength + getBitAllignedNumber(buffer, offset + 4, 0, 11);
          if (frameLength <= header2.headerLength || offset + frameLength > length) {
            break;
          }
          offset += frameLength;
          ++frames;
        }
        return { offset, frames };
      }
      /** A lookahead which ends at the end of the source shows whether an ID3v1 tag follows the audio. */
      findTrailer(buffer, length) {
        const end = this.tokenizer.position + length;
        if (length >= id3v1TagLength && (this.tokenizer.fileInfo.size === void 0 || this.tokenizer.fileInfo.size === end) && isID3v1Header(buffer, length - id3v1TagLength)) {
          this.audioEnd = end - id3v1TagLength;
        }
      }
      async sync() {
        let gotFirstSync = false;
        while (true) {
          let bo = 0;
          const cached = this.frameReader.syncBuffer();
          if (!cached) {
            await this.frameReader.refresh();
          }
          const buffer = cached ?? this.frameReader.buffer.subarray(0, this.frameReader.length);
          const length = buffer.length;
          const shortPeek = !cached && length < this.frameReader.buffer.length;
          if (shortPeek) {
            this.findTrailer(buffer, length);
          }
          const audioEndReached = this.audioEnd !== void 0 && this.tokenizer.position >= this.audioEnd;
          const fullMpegScan = this.frameCount < 4 || this.calculateEofDuration && this.audioFrameHeader !== void 0;
          const id3v1Tail = isID3v1Header(buffer, 0);
          if (length < 2 || audioEndReached || length <= 163 && this.audioFrameHeader !== void 0 && (!fullMpegScan || id3v1Tail)) {
            throw new EndOfStreamError();
          }
          while (true) {
            if (gotFirstSync && bo === length) {
              await this.tokenizer.ignore(bo - 1);
              gotFirstSync = false;
              break;
            }
            if (gotFirstSync && (buffer[bo] & 224) === 224) {
              this.frameHeaderBuffer[0] = 255;
              this.frameHeaderBuffer[1] = buffer[bo];
              if (length <= 163 && !AdtsFrameHeader.matches(this.frameHeaderBuffer) && (!fullMpegScan || id3v1Tail)) {
                throw new EndOfStreamError();
              }
              await this.tokenizer.ignore(bo);
              if (this.syncFrameCount === this.frameCount) {
                this.frameCount = 0;
                this.frameSize = 0;
                this.frameBytes = 0;
                this.firstBitrate = void 0;
                this.constantBitrate = true;
              }
              this.syncFrameCount = this.frameCount;
              return;
            }
            gotFirstSync = false;
            bo = buffer.indexOf(255, bo);
            if (bo === -1) {
              if (shortPeek) {
                throw new EndOfStreamError();
              }
              await this.tokenizer.ignore(length);
              break;
            }
            ++bo;
            gotFirstSync = true;
          }
        }
      }
      /**
       * Read the shared four-byte prefix, then dispatch to ADTS or MPEG audio.
       * @return {Promise<boolean>} true if parser should quit
       */
      async parseFrameHeader() {
        if (this.frameCount === 0) {
          this.mpegOffset = this.tokenizer.position - 1;
        }
        await this.frameReader.peekBuffer(this.frameHeaderTail);
        let header2;
        try {
          header2 = AdtsFrameHeader.matches(this.frameHeaderBuffer) ? new AdtsFrameHeader(this.frameHeaderBuffer) : new MpegFrameHeader(this.frameHeaderBuffer);
        } catch (err) {
          await this.tokenizer.ignore(1);
          if (err instanceof Error) {
            this.metadata.addWarning(`Parse error: ${err.message}`);
            return false;
          }
          throw err;
        }
        if (header2 instanceof MpegFrameHeader && this.options.duration && this.audioEnd !== void 0 && this.tokenizer.position - 1 + header2.frameSize > this.audioEnd) {
          throw new EndOfStreamError();
        }
        await this.tokenizer.ignore(3);
        if (header2 instanceof AdtsFrameHeader) {
          this.metadata.setFormat("container", header2.container);
          this.metadata.setFormat("codec", header2.codec);
          this.metadata.setFormat("lossless", false);
          return this.parseAdts(header2);
        }
        this.metadata.setFormat("container", header2.container);
        this.metadata.setFormat("codec", header2.codec);
        this.metadata.setFormat("lossless", false);
        this.countAdts = false;
        this.frameCount++;
        this.frameBytes += header2.frameSize;
        this.priorConstantBitrate = this.constantBitrate;
        const previousHeader = this.audioFrameHeader;
        this.priorFrameHeader = previousHeader;
        try {
          return await this.parseMpegFrame(header2);
        } catch (error) {
          if (error instanceof EndOfStreamError) {
            --this.frameCount;
            this.frameBytes -= header2.frameSize;
            this.constantBitrate = this.priorConstantBitrate;
            this.audioFrameHeader = previousHeader;
            if (previousHeader) {
              this.metadata.setFormat("codec", previousHeader.codec);
            }
          }
          throw error;
        }
      }
      /**
       * @return {Promise<boolean>} true if parser should quit
       */
      async parseMpegFrame(header2) {
        this.frameSize = header2.frameSize;
        this.audioFrameHeader = header2;
        if (this.frameCount === 1) {
          this.offset = MpegFrameHeader.len;
          await this.readVbriHeader(header2);
          await this.skipSideInformation();
          this.applyMpegFormat(header2);
          return false;
        }
        if (this.frameCount === 4) {
          this.samplesPerFrame = header2.samplesPerFrame;
          if (this.metadata.format.duration) {
            this.applyMpegFormat(header2);
            return true;
          }
          if (!this.options.duration) {
            this.applyMpegFormat(header2);
          }
          if (this.options.duration ? this.constantBitrate : this.constantLeadingBitrate) {
            this.samplesPerFrame = header2.samplesPerFrame;
            const ahead = this.frameReader.ahead(header2.frameSize - MpegFrameHeader.len);
            const filled = this.frameReader.length === this.frameReader.buffer.length;
            const estimateDuration = this.options.duration && this.options.estimateCbrDuration && this.tokenizer.fileInfo.size !== void 0;
            const estimate = !this.options.duration || estimateDuration;
            const constant = !estimate || header2.bitrate === this.firstBitrate && this.walkFrames(ahead, ahead.length, filled).constantBitrate;
            this.metadata.setFormat("codecProfile", constant ? "CBR" : "VBR");
            if (estimateDuration && constant) {
              this.calculateEofDuration = false;
              this.applyMpegFormat(header2);
              return true;
            }
          }
          if (!this.options.duration) {
            return true;
          }
        }
        if (this.options.duration && this.frameCount === 4) {
          this.samplesPerFrame = header2.samplesPerFrame;
          this.calculateEofDuration = true;
        }
        this.offset = MpegFrameHeader.len;
        if (header2.isProtectedByCRC) {
          await this.tokenizer.ignore(2);
          this.offset += 2;
        }
        await this.skipSideInformation();
        this.applyMpegFormat(header2);
        if (this.calculateEofDuration && !this.constantBitrate && this.metadata.format.codecProfile === "CBR") {
          this.metadata.setFormat("codecProfile", "VBR");
        }
        return false;
      }
      async readVbriHeader(header2) {
        if (header2.layer !== 3 || header2.frameSize < 62) {
          return;
        }
        const buffer = new Uint8Array(58);
        if (await this.frameReader.peekBuffer(buffer, { mayBeLess: true }) < buffer.length) {
          return;
        }
        const view = new DataView(buffer.buffer);
        if (view.getUint32(32) !== 1447187017 || view.getUint16(36) !== 1) {
          return;
        }
        const bytes = view.getUint32(42);
        const frames = view.getUint32(46);
        if (bytes < header2.frameSize || frames === 0) {
          return;
        }
        const samples = frames * header2.samplesPerFrame;
        this.metadata.setFormat("numberOfSamples", samples);
        this.metadata.setFormat("duration", samples / header2.samplingRate);
        this.metadata.setFormat("codecProfile", "VBR");
      }
      applyMpegFormat(header2) {
        this.metadata.setFormat("container", header2.container);
        this.metadata.setFormat("codec", header2.codec);
        this.metadata.setFormat("lossless", false);
        this.metadata.setFormat("sampleRate", header2.samplingRate);
        this.metadata.setFormat("numberOfChannels", header2.numberOfChannels);
        this.metadata.setFormat("bitrate", header2.bitrate);
        this.firstBitrate ??= header2.bitrate;
        this.constantBitrate &&= header2.bitrate === this.firstBitrate;
        this.leadingBitrate ??= header2.bitrate;
        this.constantLeadingBitrate &&= header2.bitrate === this.leadingBitrate;
      }
      async parseAdts(header2) {
        await this.frameReader.readBuffer(this.adtsHeaderBuffer);
        const frameLength = header2.frameLength + getBitAllignedNumber(this.adtsHeaderBuffer, 0, 0, 11);
        if (frameLength <= header2.headerLength) {
          throw new MpegContentError(`Invalid ADTS frame length: ${frameLength}`);
        }
        const remaining = frameLength - 7;
        if (isRandomAccessTokenizer(this.tokenizer)) {
          const count = await this.tokenizer.readBuffer(this.adtsHeaderBuffer, {
            position: this.tokenizer.position + remaining - 1,
            length: 1
          });
          if (count !== 1) {
            throw new EndOfStreamError();
          }
        } else if (await this.tokenizer.ignore(remaining) !== remaining) {
          throw new EndOfStreamError();
        }
        this.metadata.setFormat("sampleRate", header2.samplingRate ?? void 0);
        this.adts = true;
        this.countAdts = true;
        this.frameCount++;
        this.totalDataLength += frameLength;
        this.samplesPerFrame = 1024;
        this.calculateEofDuration = this.options.duration ?? false;
        if (header2.samplingRate !== null) {
          const framesPerSec = header2.samplingRate / this.samplesPerFrame;
          const bytesPerFrame = this.totalDataLength / this.frameCount;
          const bitrate = 8 * bytesPerFrame * framesPerSec + 0.5;
          this.metadata.setFormat("bitrate", bitrate);
        }
        if (this.frameCount === 1) {
          this.adtsProfile = header2.codecProfile;
          this.metadata.setFormat("codecProfile", header2.codecProfile);
          if (header2.numberOfChannels) {
            this.metadata.setFormat("numberOfChannels", header2.numberOfChannels);
          }
        }
        return this.frameCount === 3 && !this.options.duration;
      }
      async skipSideInformation() {
        if (this.audioFrameHeader) {
          const sideInfoLength = this.audioFrameHeader.sideInfoLength;
          await this.frameReader.readBuffer(this.sideInfoBuffer, { length: sideInfoLength });
          this.offset += sideInfoLength;
          await this.readXtraInfoHeader();
        }
      }
      async readXtraInfoHeader() {
        const headerTag = await this.frameReader.readToken(InfoTagHeaderTag);
        this.offset += InfoTagHeaderTag.len;
        switch (headerTag) {
          case "Info":
            this.metadata.setFormat("codecProfile", "CBR");
            return this.readXingInfoHeader();
          case "Xing": {
            const infoTag = await this.readXingInfoHeader();
            if (infoTag.vbrScale !== null) {
              const codecProfile = getVbrCodecProfile(infoTag.vbrScale);
              this.metadata.setFormat("codecProfile", codecProfile);
            }
            return null;
          }
          case "Xtra":
            break;
          case "LAME": {
            const version = await this.frameReader.readToken(LameEncoderVersion);
            if (this.frameSize >= this.offset + LameEncoderVersion.len) {
              this.offset += LameEncoderVersion.len;
              this.metadata.setFormat("tool", `LAME ${version}`);
              await this.skipFrameData(this.frameSize - this.offset);
              return null;
            }
            this.metadata.addWarning("Corrupt LAME header");
            break;
          }
        }
        const frameDataLeft = this.frameSize - this.offset;
        if (frameDataLeft < 0) {
          this.metadata.addWarning(`Frame ${this.frameCount}corrupt: negative frameDataLeft`);
        } else {
          await this.skipFrameData(frameDataLeft);
        }
        return null;
      }
      /**
       * Ref: http://gabriel.mp3-tech.org/mp3infotag.html
       */
      async readXingInfoHeader() {
        const offset = this.tokenizer.position;
        const infoTag = await readXingHeader(this.frameReader);
        this.offset += this.tokenizer.position - offset;
        if (infoTag.lame) {
          this.metadata.setFormat("tool", `LAME ${stripNulls(infoTag.lame.version)}`);
          if (infoTag.lame.extended) {
            this.metadata.setFormat("trackPeakLevel", infoTag.lame.extended.track_peak ?? void 0);
            if (infoTag.lame.extended.track_gain) {
              this.metadata.setFormat("trackGain", infoTag.lame.extended.track_gain.adjustment);
            }
            if (infoTag.lame.extended.album_gain) {
              this.metadata.setFormat("albumGain", infoTag.lame.extended.album_gain.adjustment);
            }
            this.metadata.setFormat("duration", infoTag.lame.extended.music_length / 1e3);
          }
        }
        if (infoTag.streamSize && this.audioFrameHeader && infoTag.numFrames !== null) {
          const duration = infoTag.numFrames * this.audioFrameHeader.samplesPerFrame / this.audioFrameHeader.samplingRate;
          this.metadata.setFormat("duration", duration);
        }
        const frameDataLeft = this.frameSize - this.offset;
        if (frameDataLeft < 0) {
          this.metadata.addWarning(`Frame ${this.frameCount} corrupt: negative frameDataLeft`);
        } else {
          await this.skipFrameData(frameDataLeft);
        }
        return infoTag;
      }
      async skipFrameData(frameDataLeft) {
        if (frameDataLeft < 0) {
          throw new MpegContentError("frame-data-left cannot be negative");
        }
        if (frameDataLeft > 0 && this.calculateEofDuration && isRandomAccessTokenizer(this.tokenizer)) {
          const count = await this.tokenizer.readBuffer(this.sideInfoBuffer, {
            position: this.tokenizer.position + frameDataLeft - 1,
            length: 1
          });
          if (count !== 1) {
            throw new EndOfStreamError();
          }
        } else if (await this.tokenizer.ignore(frameDataLeft) !== frameDataLeft) {
          throw new EndOfStreamError();
        }
        this.frameEnd = this.tokenizer.position;
      }
      /**
       * Whether the physical input holds the bytes up to an offset; a stream is read up to it.
       * @param end Offset
       */
      async endsInFile(end) {
        if (end === 0 || !isRandomAccessTokenizer(this.tokenizer)) {
          return true;
        }
        const count = await this.tokenizer.readBuffer(this.sideInfoBuffer, {
          position: end - 1,
          length: 1,
          mayBeLess: true
        });
        return count === 1;
      }
    };
  }
});

// node_modules/music-metadata/lib/mpeg/MpegLoader.js
var mpegParser, mpegParserLoader;
var init_MpegLoader = __esm({
  "node_modules/music-metadata/lib/mpeg/MpegLoader.js"() {
    mpegParserLoader = {
      parserType: "mpeg",
      extensions: [".mp1", ".mp2", ".mp3", ".m2a", ".aac", ".aacp"],
      mimeTypes: ["audio/mpeg", "audio/mp3", "audio/aac", "audio/aacs", "audio/aacp"],
      async load() {
        mpegParser ??= (await Promise.resolve().then(() => (init_MpegParser(), MpegParser_exports))).MpegParser;
        return mpegParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/MusepackConentError.js
var MusepackContentError;
var init_MusepackConentError = __esm({
  "node_modules/music-metadata/lib/musepack/MusepackConentError.js"() {
    init_ParseError();
    MusepackContentError = class extends makeUnexpectedFileContentError("Musepack") {
    };
  }
});

// node_modules/music-metadata/lib/musepack/sv7/BitReader.js
var BitReader;
var init_BitReader = __esm({
  "node_modules/music-metadata/lib/musepack/sv7/BitReader.js"() {
    init_lib3();
    BitReader = class {
      pos = 0;
      dword = null;
      tokenizer;
      constructor(tokenizer) {
        this.tokenizer = tokenizer;
      }
      /**
       *
       * @param bits 1..30 bits
       */
      async read(bits) {
        while (this.dword === null) {
          this.dword = await this.tokenizer.readToken(UINT32_LE);
        }
        let out = this.dword;
        this.pos += bits;
        if (this.pos < 32) {
          out >>>= 32 - this.pos;
          return out & (1 << bits) - 1;
        }
        this.pos -= 32;
        if (this.pos === 0) {
          this.dword = null;
          return out & (1 << bits) - 1;
        }
        this.dword = await this.tokenizer.readToken(UINT32_LE);
        if (this.pos) {
          out <<= this.pos;
          out |= this.dword >>> 32 - this.pos;
        }
        return out & (1 << bits) - 1;
      }
      async ignore(bits) {
        if (this.pos > 0) {
          const remaining = 32 - this.pos;
          this.dword = null;
          bits -= remaining;
          this.pos = 0;
        }
        const remainder = bits % 32;
        const numOfWords = (bits - remainder) / 32;
        await this.tokenizer.ignore(numOfWords * 4);
        return this.read(remainder);
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/sv7/StreamVersion7.js
var Header4;
var init_StreamVersion7 = __esm({
  "node_modules/music-metadata/lib/musepack/sv7/StreamVersion7.js"() {
    init_lib2();
    init_lib3();
    init_Util();
    Header4 = {
      len: 6 * 4,
      get: (buf, off) => {
        const header2 = {
          // word 0
          signature: textDecode(buf.subarray(off, off + 3), "latin1"),
          // versionIndex number * 1000 (3.81 = 3810) (remember that 4-byte alignment causes this to take 4-bytes)
          streamMinorVersion: getBitAllignedNumber(buf, off + 3, 0, 4),
          streamMajorVersion: getBitAllignedNumber(buf, off + 3, 4, 4),
          // word 1
          frameCount: UINT32_LE.get(buf, off + 4),
          // word 2
          maxLevel: UINT16_LE.get(buf, off + 8),
          sampleFrequency: [44100, 48e3, 37800, 32e3][getBitAllignedNumber(buf, off + 10, 0, 2)],
          link: getBitAllignedNumber(buf, off + 10, 2, 2),
          profile: getBitAllignedNumber(buf, off + 10, 4, 4),
          maxBand: getBitAllignedNumber(buf, off + 11, 0, 6),
          intensityStereo: isBitSet(buf, off + 11, 6),
          midSideStereo: isBitSet(buf, off + 11, 7),
          // word 3
          titlePeak: UINT16_LE.get(buf, off + 12),
          titleGain: UINT16_LE.get(buf, off + 14),
          // word 4
          albumPeak: UINT16_LE.get(buf, off + 16),
          albumGain: UINT16_LE.get(buf, off + 18),
          // word
          lastFrameLength: UINT32_LE.get(buf, off + 20) >>> 20 & 2047,
          trueGapless: isBitSet(buf, off + 23, 0)
        };
        header2.lastFrameLength = header2.trueGapless ? UINT32_LE.get(buf, 20) >>> 20 & 2047 : 0;
        return header2;
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/sv7/MpcSv7Parser.js
var MpcSv7Parser;
var init_MpcSv7Parser = __esm({
  "node_modules/music-metadata/lib/musepack/sv7/MpcSv7Parser.js"() {
    init_APEv2Parser();
    init_BasicParser();
    init_MusepackConentError();
    init_BitReader();
    init_StreamVersion7();
    MpcSv7Parser = class extends BasicParser {
      bitreader = null;
      audioLength = 0;
      duration = null;
      async parse() {
        const header2 = await this.tokenizer.readToken(Header4);
        if (header2.signature !== "MP+") {
          throw new MusepackContentError("Unexpected magic number");
        }
        this.metadata.setFormat("container", "Musepack, SV7");
        this.metadata.setFormat("sampleRate", header2.sampleFrequency);
        const numberOfSamples = 1152 * (header2.frameCount - 1) + header2.lastFrameLength;
        this.metadata.setFormat("numberOfSamples", numberOfSamples);
        this.duration = numberOfSamples / header2.sampleFrequency;
        this.metadata.setFormat("duration", this.duration);
        this.bitreader = new BitReader(this.tokenizer);
        this.metadata.setFormat("numberOfChannels", header2.midSideStereo || header2.intensityStereo ? 2 : 1);
        const version = await this.bitreader.read(8);
        this.metadata.setFormat("codec", (version / 100).toFixed(2));
        await this.skipAudioData(header2.frameCount);
        return tryParseApeHeader(this.metadata, this.tokenizer, this.options);
      }
      async skipAudioData(frameCount) {
        while (frameCount-- > 0) {
          const frameLength = await this.bitreader.read(20);
          this.audioLength += 20 + frameLength;
          await this.bitreader.ignore(frameLength);
        }
        const lastFrameLength = await this.bitreader.read(11);
        this.audioLength += lastFrameLength;
        if (this.duration !== null) {
          this.metadata.setFormat("bitrate", this.audioLength / this.duration);
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/sv8/StreamVersion8.js
var PacketKey, SH_part1, SH_part3, StreamReader2;
var init_StreamVersion8 = __esm({
  "node_modules/music-metadata/lib/musepack/sv8/StreamVersion8.js"() {
    init_lib3();
    init_Util();
    init_MusepackConentError();
    PacketKey = new StringType(2, "latin1");
    SH_part1 = {
      len: 5,
      get: (buf, off) => {
        return {
          crc: UINT32_LE.get(buf, off),
          streamVersion: UINT8.get(buf, off + 4)
        };
      }
    };
    SH_part3 = {
      len: 2,
      get: (buf, off) => {
        return {
          sampleFrequency: [44100, 48e3, 37800, 32e3][getBitAllignedNumber(buf, off, 0, 3)],
          maxUsedBands: getBitAllignedNumber(buf, off, 3, 5),
          channelCount: getBitAllignedNumber(buf, off + 1, 0, 4) + 1,
          msUsed: isBitSet(buf, off + 1, 4),
          audioBlockFrames: getBitAllignedNumber(buf, off + 1, 5, 3)
        };
      }
    };
    StreamReader2 = class {
      _tokenizer;
      get tokenizer() {
        return this._tokenizer;
      }
      set tokenizer(value) {
        this._tokenizer = value;
      }
      constructor(_tokenizer) {
        this._tokenizer = _tokenizer;
      }
      async readPacketHeader() {
        const key = await this.tokenizer.readToken(PacketKey);
        const size = await this.readVariableSizeField();
        const headerLength = PacketKey.len + size.len;
        if (size.value < headerLength) {
          throw new MusepackContentError(`Invalid packet size: ${size.value}`);
        }
        return {
          key,
          payloadLength: size.value - headerLength
        };
      }
      async readStreamHeader(size) {
        const streamHeader = {};
        const part1 = await this.tokenizer.readToken(SH_part1);
        size -= SH_part1.len;
        Object.assign(streamHeader, part1);
        const sampleCount = await this.readVariableSizeField();
        size -= sampleCount.len;
        streamHeader.sampleCount = sampleCount.value;
        const bs = await this.readVariableSizeField();
        size -= bs.len;
        streamHeader.beginningOfSilence = bs.value;
        const part3 = await this.tokenizer.readToken(SH_part3);
        size -= SH_part3.len;
        Object.assign(streamHeader, part3);
        await this.tokenizer.ignore(size);
        return streamHeader;
      }
      async readVariableSizeField() {
        let value = 0;
        for (let len = 1; len <= 9; ++len) {
          const byte = await this.tokenizer.readNumber(UINT8);
          const digit = byte & 127;
          if (value > (Number.MAX_SAFE_INTEGER - digit) / 128) {
            throw new MusepackContentError("Variable-size integer exceeds JavaScript safe integer range");
          }
          value = value * 128 + digit;
          if ((byte & 128) === 0) {
            return { len, value };
          }
        }
        throw new MusepackContentError("Variable-size integer exceeds 9 bytes");
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/sv8/MpcSv8Parser.js
var MpcSv8Parser;
var init_MpcSv8Parser = __esm({
  "node_modules/music-metadata/lib/musepack/sv8/MpcSv8Parser.js"() {
    init_APEv2Parser();
    init_BasicParser();
    init_FourCC();
    init_MusepackConentError();
    init_StreamVersion8();
    MpcSv8Parser = class extends BasicParser {
      audioLength = 0;
      async parse() {
        const signature = await this.tokenizer.readToken(FourCcToken);
        if (signature !== "MPCK") {
          throw new MusepackContentError("Invalid Magic number");
        }
        this.metadata.setFormat("container", "Musepack, SV8");
        return this.parsePacket();
      }
      async parsePacket() {
        const sv8reader = new StreamReader2(this.tokenizer);
        do {
          const header2 = await sv8reader.readPacketHeader();
          switch (header2.key) {
            case "SH": {
              const sh = await sv8reader.readStreamHeader(header2.payloadLength);
              this.metadata.setFormat("numberOfSamples", sh.sampleCount);
              this.metadata.setFormat("sampleRate", sh.sampleFrequency);
              this.metadata.setFormat("duration", sh.sampleCount / sh.sampleFrequency);
              this.metadata.setFormat("numberOfChannels", sh.channelCount);
              break;
            }
            case "AP":
              this.audioLength += header2.payloadLength;
              await this.tokenizer.ignore(header2.payloadLength);
              break;
            case "RG":
            // Replaygain
            case "EI":
            // Encoder Info
            case "SO":
            // Seek Table Offset
            case "ST":
            // Seek Table
            case "CT":
              await this.tokenizer.ignore(header2.payloadLength);
              break;
            case "SE":
              if (this.metadata.format.duration) {
                this.metadata.setFormat("bitrate", this.audioLength * 8 / this.metadata.format.duration);
              }
              return tryParseApeHeader(this.metadata, this.tokenizer, this.options);
            default:
              throw new MusepackContentError(`Unexpected header: ${header2.key}`);
          }
        } while (true);
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/MusepackParser.js
var MusepackParser_exports = {};
__export(MusepackParser_exports, {
  MusepackParser: () => MusepackParser
});
var MusepackParser;
var init_MusepackParser = __esm({
  "node_modules/music-metadata/lib/musepack/MusepackParser.js"() {
    init_lib3();
    init_AbstractID3v1Parser();
    init_MusepackConentError();
    init_MpcSv7Parser();
    init_MpcSv8Parser();
    MusepackParser = class extends AbstractID3v1Parser {
      async parseAudioData() {
        const signature = await this.tokenizer.peekToken(new StringType(3, "latin1"));
        let mpcParser;
        switch (signature) {
          case "MP+": {
            mpcParser = new MpcSv7Parser(this.metadata, this.tokenizer, this.options);
            break;
          }
          case "MPC": {
            mpcParser = new MpcSv8Parser(this.metadata, this.tokenizer, this.options);
            break;
          }
          default: {
            throw new MusepackContentError("Invalid signature prefix");
          }
        }
        this.metadata.setAudioOnly();
        return mpcParser.parse();
      }
    };
  }
});

// node_modules/music-metadata/lib/musepack/MusepackLoader.js
var musepackParser, musepackParserLoader;
var init_MusepackLoader = __esm({
  "node_modules/music-metadata/lib/musepack/MusepackLoader.js"() {
    musepackParserLoader = {
      parserType: "musepack",
      extensions: [".mpc"],
      mimeTypes: ["audio/musepack"],
      async load() {
        musepackParser ??= (await Promise.resolve().then(() => (init_MusepackParser(), MusepackParser_exports))).MusepackParser;
        return musepackParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/OggStreamMetadata.js
var OggStreamMetadata;
var init_OggStreamMetadata = __esm({
  "node_modules/music-metadata/lib/ogg/OggStreamMetadata.js"() {
    init_MetadataCollector();
    OggStreamMetadata = class extends MetadataCollector {
      parent;
      constructor(parent) {
        super();
        this.parent = parent;
        this.native = parent.native;
        this.quality = parent.quality;
      }
      setFormat(key, value) {
        super.setFormat(key, value);
        if (key !== "hasAudio" && key !== "hasVideo" || value === true) {
          this.parent.setFormat(key, value);
        }
      }
      registerTagType(tagType2) {
        this.parent.registerTagType(tagType2);
      }
      addTag(tagType2, tagId, value) {
        return this.parent.addTag(tagType2, tagId, value);
      }
      addNativeTag(tagType2, tagId, value) {
        this.parent.addNativeTag(tagType2, tagId, value);
      }
      addWarning(warning) {
        this.parent.addWarning(warning);
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/OggToken.js
var PageHeader, SegmentTable;
var init_OggToken = __esm({
  "node_modules/music-metadata/lib/ogg/OggToken.js"() {
    init_lib3();
    init_lib3();
    init_Util();
    PageHeader = {
      len: 27,
      get: (buf, off) => {
        const granulePosition = UINT64_LE.get(buf, off + 6);
        return {
          capturePattern: new StringType(4, "latin1").get(buf, off),
          version: UINT8.get(buf, off + 4),
          headerType: {
            continued: getBit(buf, off + 5, 0),
            firstPage: getBit(buf, off + 5, 1),
            lastPage: getBit(buf, off + 5, 2)
          },
          // packet_flag: Token.UINT8.get(buf, off + 5),
          absoluteGranulePosition: granulePosition === 0xffffffffffffffffn ? -1 : Number(granulePosition),
          streamSerialNumber: UINT32_LE.get(buf, off + 14),
          pageSequenceNo: UINT32_LE.get(buf, off + 18),
          pageChecksum: UINT32_LE.get(buf, off + 22),
          page_segments: UINT8.get(buf, off + 26)
        };
      }
    };
    SegmentTable = class {
      len;
      constructor(header2) {
        this.len = header2.page_segments;
      }
      get(buf, off) {
        const lacingValues = Uint8Array.from(buf.subarray(off, off + this.len));
        return {
          totalPageSize: lacingValues.reduce((sum, length) => sum + length, 0),
          lacingValues
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/vorbis/VorbisStream.js
var VorbisContentError, VorbisStream;
var init_VorbisStream = __esm({
  "node_modules/music-metadata/lib/ogg/vorbis/VorbisStream.js"() {
    init_Allocation();
    init_ParseError();
    init_Vorbis();
    init_VorbisDecoder();
    init_VorbisTag();
    VorbisContentError = class extends makeUnexpectedFileContentError("Vorbis") {
    };
    VorbisStream = class {
      pageSegments = [];
      bufferedPageLength = 0;
      metadata;
      options;
      lastPageHeader;
      parsePacketsOnPageEnd = false;
      maxBufferedSegments;
      durationOnLastPage = true;
      isMetadataComplete = false;
      constructor(metadata, options) {
        this.metadata = metadata;
        this.options = options;
        this.maxBufferedSegments = getMaxMetadataEntries(options);
      }
      /**
       * Vorbis 1 parser
       * @param header Ogg Page Header
       * @param pageData Page data
       */
      async parsePage(header2, pageData, lacingValues) {
        this.lastPageHeader = header2;
        if (header2.headerType.firstPage) {
          this.parseFirstPage(header2, pageData);
        } else {
          const eager = this.parsePacketsOnPageEnd && lacingValues !== void 0;
          if (header2.headerType.continued && this.pageSegments.length === 0) {
            throw new VorbisContentError("Cannot continue on previous page");
          }
          if (!header2.headerType.continued) {
            await this.flush();
          }
          if (!header2.headerType.lastPage || header2.headerType.continued || eager) {
            validateAllocation(this.bufferedPageLength + pageData.length, this.options);
            if (header2.headerType.continued && this.pageSegments.length >= this.maxBufferedSegments) {
              throw new VorbisContentError("Buffered Ogg page count exceeds entry limit");
            }
            this.pageSegments.push(pageData);
            this.bufferedPageLength += pageData.length;
          }
          if (header2.headerType.lastPage || eager && lacingValues.length > 0 && lacingValues[lacingValues.length - 1] < 255) {
            await this.flush();
          }
        }
      }
      mergeUint8Arrays(arrays) {
        if (arrays.length === 1) {
          return arrays[0];
        }
        const totalSize = arrays.reduce((acc, e) => acc + e.length, 0);
        validateAllocation(totalSize, this.options);
        const merged = new Uint8Array(totalSize);
        let offset = 0;
        for (const array of arrays) {
          merged.set(array, offset);
          offset += array.length;
        }
        return merged;
      }
      async flush() {
        if (this.pageSegments.length === 0) {
          return;
        }
        await this.parseFullPage(this.mergeUint8Arrays(this.pageSegments));
        this.pageSegments = [];
        this.bufferedPageLength = 0;
      }
      async parseUserComment(pageData, offset) {
        const decoder = new VorbisDecoder2(pageData, offset);
        const tag = decoder.parseUserComment();
        await this.addTag(tag.key, tag.value);
        return tag.len;
      }
      addTag(id, value) {
        return addVorbisTag(this.metadata, this.options, id, value);
      }
      /**
       * @param endOfStream True if the end of the source was reached
       * @param lastPageHeader Header of the final page, if it was not the last page parsed
       */
      calculateDuration(endOfStream, lastPageHeader = this.lastPageHeader) {
        if (lastPageHeader && (endOfStream || lastPageHeader.headerType.lastPage) && this.metadata.format.sampleRate && lastPageHeader.absoluteGranulePosition >= 0) {
          this.metadata.setFormat("numberOfSamples", lastPageHeader.absoluteGranulePosition);
          this.metadata.setFormat("duration", lastPageHeader.absoluteGranulePosition / this.metadata.format.sampleRate);
        }
      }
      /**
       * Parse first Ogg/Vorbis page
       * @param _header
       * @param pageData
       */
      parseFirstPage(_header, pageData) {
        this.metadata.setFormat("codec", "Vorbis I");
        this.metadata.setFormat("lossless", false);
        this.metadata.setFormat("hasAudio", true);
        if (pageData.length < CommonHeader.len) {
          throw new VorbisContentError("Truncated Vorbis packet header");
        }
        const commonHeader = CommonHeader.get(pageData, 0);
        if (commonHeader.vorbis !== "vorbis") {
          throw new VorbisContentError("Metadata does not look like Vorbis");
        }
        if (commonHeader.packetType === 1) {
          if (pageData.length < CommonHeader.len + IdentificationHeader.len) {
            throw new VorbisContentError("Truncated Vorbis identification header");
          }
          const idHeader = IdentificationHeader.get(pageData, CommonHeader.len);
          this.metadata.setFormat("sampleRate", idHeader.sampleRate);
          this.metadata.setFormat("bitrate", idHeader.bitrateNominal);
          this.metadata.setFormat("numberOfChannels", idHeader.channelMode);
        } else {
          throw new VorbisContentError("First Ogg page should be type 1: the identification header");
        }
      }
      async parseFullPage(pageData) {
        if (pageData.length > 0 && (pageData[0] & 1) === 0) {
          return;
        }
        if (pageData.length < CommonHeader.len) {
          throw new VorbisContentError("Truncated Vorbis packet header");
        }
        const commonHeader = CommonHeader.get(pageData, 0);
        switch (commonHeader.packetType) {
          case 3:
            return this.parseUserCommentList(pageData, CommonHeader.len);
          case 1:
          // type 1: the identification header
          case 5:
            break;
        }
      }
      /**
       * Ref: https://xiph.org/vorbis/doc/Vorbis_I_spec.html#x1-840005.2
       */
      async parseUserCommentList(pageData, offset) {
        const { comments } = new VorbisDecoder2(pageData, offset).parseCommentList((message) => new VorbisContentError(message), getMaxMetadataEntries(this.options));
        for (const tag of comments) {
          await this.addTag(tag.key, tag.value);
        }
        this.isMetadataComplete = true;
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/opus/Opus.js
var OpusContentError, IdHeader;
var init_Opus = __esm({
  "node_modules/music-metadata/lib/ogg/opus/Opus.js"() {
    init_lib3();
    init_ParseError();
    OpusContentError = class extends makeUnexpectedFileContentError("Opus") {
    };
    IdHeader = class {
      len;
      constructor(len) {
        if (len < 19) {
          throw new OpusContentError("ID-header-page 0 should be at least 19 bytes long");
        }
        this.len = len;
      }
      get(buf, off) {
        return {
          magicSignature: new StringType(8, "ascii").get(buf, off + 0),
          version: UINT8.get(buf, off + 8),
          channelCount: UINT8.get(buf, off + 9),
          preSkip: UINT16_LE.get(buf, off + 10),
          inputSampleRate: UINT32_LE.get(buf, off + 12),
          outputGain: UINT16_LE.get(buf, off + 16),
          channelMapping: UINT8.get(buf, off + 18)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/opus/OpusStream.js
var OpusStream;
var init_OpusStream = __esm({
  "node_modules/music-metadata/lib/ogg/opus/OpusStream.js"() {
    init_lib3();
    init_VorbisStream();
    init_Opus();
    init_Opus();
    OpusStream = class extends VorbisStream {
      idHeader = null;
      audioOffset = -1;
      tokenizer;
      constructor(metadata, options, tokenizer) {
        super(metadata, options);
        this.tokenizer = tokenizer;
        this.durationOnLastPage = true;
        this.parsePacketsOnPageEnd = true;
      }
      /**
       * Parse first Opus Ogg page
       * @param {IPageHeader} header
       * @param {Uint8Array} pageData
       */
      parseFirstPage(_header, pageData) {
        this.metadata.setFormat("codec", "Opus");
        this.metadata.setFormat("lossless", false);
        this.idHeader = new IdHeader(pageData.length).get(pageData, 0);
        if (this.idHeader.magicSignature !== "OpusHead") {
          throw new OpusContentError("Illegal ogg/Opus magic-signature");
        }
        this.metadata.setFormat("sampleRate", this.idHeader.inputSampleRate);
        this.metadata.setFormat("numberOfChannels", this.idHeader.channelCount);
        this.metadata.setAudioOnly();
      }
      async parseFullPage(pageData) {
        const magicSignature = new StringType(8, "ascii").get(pageData, 0);
        switch (magicSignature) {
          case "OpusTags":
            await this.parseUserCommentList(pageData, 8);
            this.audioOffset = this.tokenizer.position;
            break;
          default:
            break;
        }
      }
      calculateDuration(endOfStream, lastPageHeader = this.lastPageHeader) {
        if (lastPageHeader && (endOfStream || lastPageHeader.headerType.lastPage) && this.metadata.format.sampleRate && lastPageHeader.absoluteGranulePosition >= 0) {
          const pos_48bit = Math.max(0, lastPageHeader.absoluteGranulePosition - this.idHeader.preSkip);
          this.metadata.setFormat("numberOfSamples", pos_48bit);
          this.metadata.setFormat("duration", pos_48bit / 48e3);
          if (this.audioOffset !== -1 && this.tokenizer.fileInfo.size && this.metadata.format.duration) {
            const dataSize = this.tokenizer.fileInfo.size - this.audioOffset;
            this.metadata.setFormat("bitrate", 8 * dataSize / this.metadata.format.duration);
          }
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/speex/Speex.js
var Header5;
var init_Speex = __esm({
  "node_modules/music-metadata/lib/ogg/speex/Speex.js"() {
    init_lib3();
    init_Util();
    Header5 = {
      len: 80,
      get: (buf, off) => {
        return {
          speex: new StringType(8, "ascii").get(buf, off + 0),
          version: trimRightNull(new StringType(20, "ascii").get(buf, off + 8)),
          version_id: INT32_LE.get(buf, off + 28),
          header_size: INT32_LE.get(buf, off + 32),
          rate: INT32_LE.get(buf, off + 36),
          mode: INT32_LE.get(buf, off + 40),
          mode_bitstream_version: INT32_LE.get(buf, off + 44),
          nb_channels: INT32_LE.get(buf, off + 48),
          bitrate: INT32_LE.get(buf, off + 52),
          frame_size: INT32_LE.get(buf, off + 56),
          vbr: INT32_LE.get(buf, off + 60),
          frames_per_packet: INT32_LE.get(buf, off + 64),
          extra_headers: INT32_LE.get(buf, off + 68),
          reserved1: INT32_LE.get(buf, off + 72),
          reserved2: INT32_LE.get(buf, off + 76)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/speex/SpeexStream.js
var SpeexContentError, SpeexStream;
var init_SpeexStream = __esm({
  "node_modules/music-metadata/lib/ogg/speex/SpeexStream.js"() {
    init_ParseError();
    init_VorbisStream();
    init_Speex();
    SpeexContentError = class extends makeUnexpectedFileContentError("Speex") {
    };
    SpeexStream = class extends VorbisStream {
      commentHeaderParsed = false;
      constructor(metadata, options, _tokenizer) {
        super(metadata, options);
      }
      /**
       * Parse first Speex Ogg page
       * @param {IPageHeader} header
       * @param {Uint8Array} pageData
       */
      parseFirstPage(_header, pageData) {
        if (pageData.length < Header5.len) {
          throw new SpeexContentError("Truncated Speex identification header");
        }
        const speexHeader = Header5.get(pageData, 0);
        this.metadata.setFormat("codec", `Speex ${speexHeader.version}`);
        this.metadata.setFormat("lossless", false);
        this.metadata.setFormat("numberOfChannels", speexHeader.nb_channels);
        this.metadata.setFormat("sampleRate", speexHeader.rate);
        if (speexHeader.bitrate !== -1) {
          this.metadata.setFormat("bitrate", speexHeader.bitrate);
        }
        this.metadata.setAudioOnly();
      }
      /**
       * The packet following the identification header is the comment header, in
       * Vorbis comment format but without a packet type or magic signature.
       * Ref: https://tools.ietf.org/html/rfc5574#section-3
       */
      async parseFullPage(pageData) {
        if (this.commentHeaderParsed) {
          return;
        }
        this.commentHeaderParsed = true;
        await this.parseUserCommentList(pageData, 0);
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/theora/Theora.js
var IdentificationHeader2;
var init_Theora = __esm({
  "node_modules/music-metadata/lib/ogg/theora/Theora.js"() {
    init_lib3();
    IdentificationHeader2 = {
      len: 42,
      get: (buf, off) => {
        return {
          id: new StringType(7, "ascii").get(buf, off),
          vmaj: UINT8.get(buf, off + 7),
          vmin: UINT8.get(buf, off + 8),
          vrev: UINT8.get(buf, off + 9),
          vmbw: UINT16_BE.get(buf, off + 10),
          vmbh: UINT16_BE.get(buf, off + 12),
          picw: UINT24_BE.get(buf, off + 14),
          pich: UINT24_BE.get(buf, off + 17),
          frn: UINT32_BE.get(buf, off + 22),
          frd: UINT32_BE.get(buf, off + 26),
          nombr: UINT24_BE.get(buf, off + 37),
          nqual: UINT16_BE.get(buf, off + 40) >> 10,
          keyframeGranuleShift: UINT16_BE.get(buf, off + 40) >> 5 & 31
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/theora/TheoraStream.js
var TheoraContentError, TheoraStream;
var init_TheoraStream = __esm({
  "node_modules/music-metadata/lib/ogg/theora/TheoraStream.js"() {
    init_ParseError();
    init_type();
    init_Theora();
    TheoraContentError = class extends makeUnexpectedFileContentError("Theora") {
    };
    TheoraStream = class {
      metadata;
      durationOnLastPage = true;
      identification;
      lastPageHeader;
      lastGranulePosition;
      constructor(metadata, _options, _tokenizer) {
        this.metadata = metadata;
      }
      /**
       * Vorbis 1 parser
       * @param header Ogg Page Header
       * @param pageData Page data
       */
      async parsePage(header2, pageData) {
        this.lastPageHeader = header2;
        if (Number.isSafeInteger(header2.absoluteGranulePosition) && header2.absoluteGranulePosition >= 0) {
          this.lastGranulePosition = header2.absoluteGranulePosition;
        }
        if (header2.headerType.firstPage) {
          await this.parseFirstPage(header2, pageData);
        }
      }
      calculateDuration(endOfStream) {
        const info = this.identification;
        const granule = this.lastGranulePosition;
        if (!info || !this.lastPageHeader || !(endOfStream || this.lastPageHeader.headerType.lastPage) || granule === void 0 || info.frn <= 0 || info.frd <= 0) {
          return;
        }
        const scale = 2 ** info.keyframeGranuleShift;
        const legacy = info.vmaj * 65536 + info.vmin * 256 + info.vrev < 197121;
        const frames = Math.floor(granule / scale) + granule % scale + Number(legacy);
        if (frames > 0) {
          const duration = frames * info.frd / info.frn;
          this.metadata.format.trackInfo[0].duration = duration;
        }
      }
      /**
       * Parse first Theora Ogg page. the initial identification header packet
       */
      async parseFirstPage(_header, pageData) {
        this.metadata.setFormat("codec", "Theora");
        if (pageData.length < IdentificationHeader2.len) {
          throw new TheoraContentError("Truncated Theora identification header");
        }
        const idHeader = IdentificationHeader2.get(pageData, 0);
        this.identification = idHeader;
        this.metadata.setFormat("bitrate", idHeader.nombr);
        this.metadata.setFormat("hasVideo", true);
        this.metadata.addStreamInfo({
          type: TrackType.video,
          codecName: "Theora",
          ...idHeader.nombr > 0 ? { bitrate: idHeader.nombr } : {},
          video: {
            pixelWidth: idHeader.vmbw * 16,
            pixelHeight: idHeader.vmbh * 16,
            displayWidth: idHeader.picw,
            displayHeight: idHeader.pich,
            ...idHeader.frd > 0 && idHeader.frn > 0 ? { frameRate: idHeader.frn / idHeader.frd } : {}
          }
        });
      }
      flush() {
        return Promise.resolve();
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/flac/FlacStream.js
var FlacStream_exports = {};
__export(FlacStream_exports, {
  FlacStream: () => FlacStream
});
var FlacContentError3, FlacStream;
var init_FlacStream = __esm({
  "node_modules/music-metadata/lib/ogg/flac/FlacStream.js"() {
    init_Allocation();
    init_FourCC();
    init_FlacParser();
    init_FlacToken();
    init_ParseError();
    init_Vorbis();
    FlacContentError3 = class extends makeUnexpectedFileContentError("FLAC") {
    };
    FlacStream = class {
      metadata;
      options;
      flacParser;
      lastPageHeader;
      lastGranulePosition;
      durationOnLastPage = true;
      isMetadataComplete = false;
      identified = false;
      packetParts = [];
      packetLength = 0;
      constructor(metadata, options, tokenizer) {
        this.metadata = metadata;
        this.options = options;
        this.flacParser = new FlacParser(this.metadata, tokenizer, options);
      }
      /** Assemble metadata packets using the page lacing table. */
      async parsePage(header2, pageData, lacingValues = new Uint8Array()) {
        this.lastPageHeader = header2;
        if (header2.absoluteGranulePosition >= 0) {
          this.lastGranulePosition = header2.absoluteGranulePosition;
        }
        if (this.isMetadataComplete) {
          return;
        }
        if (header2.headerType.continued !== this.packetLength > 0) {
          throw new FlacContentError3("Invalid Ogg/FLAC packet continuation");
        }
        if (lacingValues.reduce((sum, length) => sum + length, 0) !== pageData.length) {
          throw new FlacContentError3("Ogg/FLAC lacing does not match page data");
        }
        let offset = 0;
        for (const length of lacingValues) {
          validateAllocation(this.packetLength + length, this.options);
          if (length > 0) {
            if (this.packetParts.length >= getMaxMetadataEntries(this.options)) {
              throw new FlacContentError3("Buffered Ogg/FLAC segment count exceeds entry limit");
            }
            this.packetParts.push(pageData.subarray(offset, offset + length));
            this.packetLength += length;
          }
          offset += length;
          if (length < 255) {
            const packet = new Uint8Array(this.packetLength);
            let position = 0;
            for (const part of this.packetParts) {
              packet.set(part, position);
              position += part.length;
            }
            this.packetParts = [];
            this.packetLength = 0;
            await this.parsePacket(packet);
            if (this.isMetadataComplete) {
              break;
            }
          }
        }
        if (header2.headerType.lastPage) {
          await this.flush();
        }
      }
      async parsePacket(packet) {
        if (!this.identified) {
          await this.parseFirstPage(packet);
          this.identified = true;
          return;
        }
        if (packet.length < BlockHeader.len) {
          throw new FlacContentError3("Truncated Ogg/FLAC metadata header");
        }
        const header2 = BlockHeader.get(packet, 0);
        if (header2.type === BlockType.STREAMINFO) {
          throw new FlacContentError3("Unexpected repeated Ogg/FLAC STREAMINFO");
        }
        if (header2.length !== packet.length - BlockHeader.len) {
          throw new FlacContentError3("Ogg/FLAC metadata block length does not match packet");
        }
        await this.parseDataBlock(header2, packet.subarray(BlockHeader.len));
        this.isMetadataComplete = header2.lastBlock;
      }
      calculateDuration(enfOfStream) {
        if (this.lastPageHeader && (enfOfStream || this.lastPageHeader.headerType.lastPage) && this.metadata.format.sampleRate && this.lastGranulePosition !== void 0) {
          this.metadata.setFormat("numberOfSamples", this.lastGranulePosition);
          this.metadata.setFormat("duration", this.lastGranulePosition / this.metadata.format.sampleRate);
        }
      }
      async parseFirstPage(packet) {
        if (packet.length !== 13 + BlockHeader.len + BlockStreamInfo.len) {
          throw new FlacContentError3("Invalid Ogg/FLAC identification packet length");
        }
        if (packet[0] !== 127 || FourCcToken.get(packet, 1) !== "FLAC" || packet[5] !== 1 || FourCcToken.get(packet, 9) !== "fLaC") {
          throw new FlacContentError3("Invalid Ogg/FLAC preamble or mapping version");
        }
        const header2 = BlockHeader.get(packet, 13);
        if (header2.type !== BlockType.STREAMINFO || header2.length !== BlockStreamInfo.len) {
          throw new FlacContentError3("Invalid Ogg/FLAC STREAMINFO header");
        }
        await this.parseDataBlock(header2, packet.subarray(17));
        this.isMetadataComplete = header2.lastBlock;
      }
      async parseDataBlock(blockHeader, pageData) {
        switch (blockHeader.type) {
          case BlockType.STREAMINFO: {
            const streamInfo = BlockStreamInfo.get(pageData, 0);
            return this.flacParser.processsStreamInfo(streamInfo);
          }
          case BlockType.PADDING:
            break;
          case BlockType.APPLICATION:
            break;
          case BlockType.SEEKTABLE:
          case BlockType.CUESHEET:
            break;
          case BlockType.VORBIS_COMMENT:
            return this.flacParser.parseComment(pageData);
          case BlockType.PICTURE:
            if (!this.options.skipCovers) {
              const token2 = new VorbisPictureToken(pageData.length, {
                createError: malformedPicture,
                requireExactData: true
              });
              return this.flacParser.addPicture(() => token2.get(pageData, 0));
            }
            break;
          default:
            this.metadata.addWarning(`Unknown block type: ${blockHeader.type}`);
        }
      }
      async flush() {
        if (this.packetLength > 0 || this.identified && !this.isMetadataComplete) {
          throw new FlacContentError3("Truncated Ogg/FLAC metadata packet");
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/OggParser.js
var OggParser_exports = {};
__export(OggParser_exports, {
  OggContentError: () => OggContentError,
  OggParser: () => OggParser
});
function supportsTailLookup(consumer) {
  return consumer instanceof OpusStream || consumer?.constructor === VorbisStream;
}
var OggContentError, maxPageSize, OggStream, OggParser;
var init_OggParser = __esm({
  "node_modules/music-metadata/lib/ogg/OggParser.js"() {
    init_lib();
    init_lib3();
    init_Allocation();
    init_BasicParser();
    init_MetadataCollector();
    init_TrackInfo();
    init_ParseError();
    init_type();
    init_OggStreamMetadata();
    init_OggToken();
    init_OpusStream();
    init_SpeexStream();
    init_TheoraStream();
    init_VorbisChapters();
    init_VorbisStream();
    OggContentError = class extends makeUnexpectedFileContentError("Ogg") {
    };
    maxPageSize = PageHeader.len + 255 + 255 * 255;
    OggStream = class {
      metadata;
      streamSerial;
      lastPageHeader;
      payloadBytes = 0;
      /** Bytes of the pages of this stream, including their headers and lacing tables */
      pageBytes = 0;
      /** Bytes of the pages up to the first audio page */
      headerBytes = 0;
      closed = false;
      options;
      pageConsumer;
      isSkeleton = false;
      constructor(metadata, streamSerial, options) {
        this.metadata = new OggStreamMetadata(metadata);
        this.streamSerial = streamSerial;
        this.options = options;
      }
      /** Bytes of the audio pages */
      get audioBytes() {
        return this.pageBytes - this.headerBytes;
      }
      async parsePage(tokenizer, header2, segmentTable) {
        if (segmentTable) {
          if (await tokenizer.ignore(header2.page_segments) !== header2.page_segments) {
            throw new EndOfStreamError();
          }
        } else {
          segmentTable = await tokenizer.readToken(new SegmentTable(header2));
        }
        if (!header2.headerType.firstPage && this.pageConsumer instanceof OpusStream && this.pageConsumer.isMetadataComplete) {
          if (tokenizer.fileInfo.size !== void 0 && segmentTable.totalPageSize > tokenizer.fileInfo.size - tokenizer.position) {
            throw new EndOfStreamError();
          }
          if (segmentTable.totalPageSize > 0) {
            if (await tokenizer.ignore(segmentTable.totalPageSize - 1) !== segmentTable.totalPageSize - 1) {
              throw new EndOfStreamError();
            }
            await tokenizer.readNumber(UINT8);
          }
          this.payloadBytes += segmentTable.totalPageSize;
          this.pageBytes += PageHeader.len + header2.page_segments + segmentTable.totalPageSize;
          this.lastPageHeader = header2;
          this.closed ||= header2.headerType.lastPage;
          return;
        }
        const pageData = await readToken(tokenizer, new Uint8ArrayType(segmentTable.totalPageSize), this.options);
        this.payloadBytes += pageData.length;
        this.pageBytes += PageHeader.len + header2.page_segments + pageData.length;
        if (header2.absoluteGranulePosition === 0) {
          this.headerBytes = this.pageBytes;
        }
        this.lastPageHeader = header2;
        if (header2.headerType.firstPage) {
          this.metadata.setFormat("container", "Ogg");
          const idData = pageData.subarray(0, 7);
          const asciiId = Array.from(idData).filter((b) => b >= 32 && b <= 126).map((b) => String.fromCharCode(b)).join("");
          switch (asciiId) {
            case "vorbis":
              this.pageConsumer = new VorbisStream(this.metadata, this.options);
              break;
            case "OpusHea":
              this.pageConsumer = new OpusStream(this.metadata, this.options, tokenizer);
              break;
            case "Speex  ":
              this.pageConsumer = new SpeexStream(this.metadata, this.options, tokenizer);
              break;
            case "fishead":
              this.isSkeleton = true;
              break;
            case "theora":
              this.pageConsumer = new TheoraStream(this.metadata, this.options, tokenizer);
              break;
            case "FLAC": {
              const { FlacStream: FlacStream2 } = await Promise.resolve().then(() => (init_FlacStream(), FlacStream_exports));
              this.pageConsumer = new FlacStream2(this.metadata, this.options, tokenizer);
              break;
            }
            default:
              throw new OggContentError(`Ogg codec not recognized (id=${asciiId}`);
          }
        }
        if (header2.headerType.lastPage) {
          this.closed = true;
        }
        if (this.isSkeleton) {
          return;
        }
        if (this.pageConsumer) {
          await this.pageConsumer.parsePage(header2, pageData, segmentTable.lacingValues);
        } else {
          throw new UnexpectedFileContentError("Ogg", "pageConsumer should be initialized");
        }
      }
    };
    OggParser = class _OggParser extends BasicParser {
      streams = /* @__PURE__ */ new Map();
      /** Whether the last page of the file was looked up, so no other link follows */
      lastPageFound = false;
      async parse() {
        await this.parseLink();
        mapVorbisChapters(this.metadata, this.options);
        await this.parseFollowingLinks();
      }
      /**
       * Parse the links which follow the first one in a chained file, for the duration and the bitrate.
       * The tags and the other format properties are those of the first link.
       * Ref: https://xiph.org/ogg/doc/oggstream.html
       */
      async parseFollowingLinks() {
        if (!await this.atNextLink()) {
          return;
        }
        if (!this.options.duration) {
          this.metadata.addWarning("Chained Ogg file: without the duration option, only the first part is read");
          return;
        }
        const [track] = this.metadata.format.trackInfo;
        const first = this.getLinkAudio();
        if (this.metadata.format.trackInfo.length !== 1 || !first) {
          this.metadata.addWarning("Chained Ogg file: only the first part is read");
          return;
        }
        const total = { ...first };
        do {
          const options = { ...this.options, skipCovers: true, observer: void 0 };
          const parser = new _OggParser(new MetadataCollector(options), this.tokenizer, options);
          let link;
          try {
            await parser.parseLink();
            link = parser.getLinkAudio();
          } catch (error) {
            if (!(error instanceof UnexpectedFileContentError || error instanceof FieldDecodingError)) {
              throw error;
            }
          }
          for (const { message } of parser.metadata.quality.warnings) {
            this.metadata.addWarning(message);
          }
          if (!link) {
            this.metadata.addWarning("Chained Ogg file: the duration is incomplete, as a part could not be read");
            break;
          }
          total.duration += link.duration;
          total.bytes += link.bytes;
          total.trackBytes += link.trackBytes;
          total.numberOfSamples = link.codec === first.codec && // Opus counts its samples at 48 kHz, whatever its sample rate
          (link.codec === "Opus" || link.sampleRate === first.sampleRate) && link.numberOfSamples !== void 0 && total.numberOfSamples !== void 0 ? total.numberOfSamples + link.numberOfSamples : void 0;
        } while (await this.atNextLink());
        const bitrate = normalizeBitrate(total.bytes * 8 / total.duration);
        this.metadata.setFormat("numberOfSamples", total.numberOfSamples);
        this.metadata.setFormat("duration", total.duration);
        this.metadata.setFormat("bitrate", bitrate);
        track.duration = total.duration;
        track.bitrate = normalizeBitrate(total.trackBytes * 8 / total.duration);
        if (track.audio) {
          track.audio.numberOfSamples = total.numberOfSamples;
        }
      }
      /** Whether another link follows the one which was parsed until its end */
      async atNextLink() {
        const { size } = this.tokenizer.fileInfo;
        if (this.lastPageFound || ![...this.streams.values()].every((stream) => stream.closed) || // Do not wait for more of a live stream, unless the duration is asked for
        (size === void 0 ? !this.options.duration : size - this.tokenizer.position < PageHeader.len)) {
          return false;
        }
        try {
          const header2 = await this.tokenizer.peekToken(PageHeader);
          return header2.capturePattern === "OggS" && header2.headerType.firstPage;
        } catch (error) {
          if (error instanceof EndOfStreamError) {
            return false;
          }
          throw error;
        }
      }
      /** Timing and size of the audio, if the link holds a single audio stream and nothing else */
      getLinkAudio() {
        const [stream, ...others] = this.streams.values();
        const { duration, numberOfSamples, sampleRate, codec, hasAudio } = stream?.metadata.format ?? {};
        if (others.length > 0 || !hasAudio || duration === void 0) {
          return void 0;
        }
        const bytes = stream.audioBytes;
        return {
          duration,
          numberOfSamples,
          sampleRate,
          codec,
          bytes,
          trackBytes: codec === "Opus" ? stream.pageBytes : bytes
        };
      }
      /**
       * Parse the pages of one link: a physical bitstream, with one or more logical streams
       */
      async parseLink() {
        this.streams = /* @__PURE__ */ new Map();
        const maxLogicalStreams = getMaxMetadataEntries(this.options);
        let endOfStream = false;
        let stoppedEarly = false;
        let tailLookupAttempted = false;
        let trackKindsSet = false;
        let tail;
        const headerBuffer = getMaxMemoryAllocation(this.options) >= PageHeader.len + 255 ? new Uint8Array(PageHeader.len + 255) : void 0;
        try {
          do {
            const { header: header2, segmentTable } = await this.readPageHeader(headerBuffer);
            let stream = this.streams.get(header2.streamSerialNumber);
            if (!stream) {
              if (this.streams.size >= maxLogicalStreams) {
                throw new OggContentError("Logical stream count exceeds entry limit");
              }
              stream = new OggStream(this.metadata, header2.streamSerialNumber, this.options);
              this.streams.set(header2.streamSerialNumber, stream);
            }
            if (!header2.headerType.firstPage && !trackKindsSet) {
              trackKindsSet = true;
              this.setTrackKinds();
            }
            const metadataWasComplete = stream.pageConsumer?.isMetadataComplete;
            await stream.parsePage(this.tokenizer, header2, segmentTable);
            if (this.options.duration && !tailLookupAttempted && // The remaining pages belong to this stream once every other logical stream ended.
            [...this.streams.values()].every((other) => other === stream || other.closed) && !stream.closed && supportsTailLookup(stream.pageConsumer) && stream.pageConsumer.isMetadataComplete && // The setup header of Vorbis follows its comments, and does not count for the bitrate
            (stream.pageConsumer instanceof OpusStream || header2.absoluteGranulePosition > 0)) {
              tailLookupAttempted = true;
              const final = await this.peekTail(header2);
              if (final) {
                tail = { stream, header: final.header };
                stream.pageBytes += final.pageBytes;
                stream.closed = true;
                this.lastPageFound = true;
                stoppedEarly = true;
                break;
              }
            }
            if (header2.pageSequenceNo > 12 && !(stream.pageConsumer instanceof OpusStream && metadataWasComplete === false) && // A comment (including its cover art) may span more than 13 pages.
            [...this.streams.values()].every((stream2) => stream2.pageConsumer?.isMetadataComplete !== false) && // Without a validated tail, duration requires reaching the last page.
            !(this.options.duration && [...this.streams.values()].some((stream2) => stream2.pageConsumer?.durationOnLastPage))) {
              stoppedEarly = true;
              break;
            }
          } while (![...this.streams.values()].every((item2) => item2.closed));
        } catch (err) {
          if (err instanceof EndOfStreamError) {
            endOfStream = true;
          } else if (err instanceof OggContentError) {
            this.metadata.addWarning(`Corrupt Ogg content at ${this.tokenizer.position}`);
          } else {
            throw err;
          }
        }
        for (const stream of this.streams.values()) {
          if (!stream.closed) {
            if (!stoppedEarly) {
              this.metadata.addWarning(`End-of-stream reached before reaching last page in Ogg stream serial=${stream.streamSerial}`);
            }
            await stream.pageConsumer?.flush();
          }
          const tailHeader = tail?.stream === stream ? tail.header : void 0;
          if (stream.pageConsumer instanceof OpusStream) {
            stream.pageConsumer.calculateDuration(endOfStream, tailHeader ?? stream.lastPageHeader);
          } else if (stream.pageConsumer instanceof VorbisStream && tailHeader) {
            stream.pageConsumer.calculateDuration(endOfStream, tailHeader);
          } else {
            stream.pageConsumer?.calculateDuration(endOfStream);
          }
          const { duration } = stream.metadata.format;
          if (this.options.duration && duration && duration > 0 && stream.pageConsumer?.constructor === VorbisStream) {
            stream.metadata.setFormat("bitrate", stream.audioBytes * 8 / duration);
          }
          const format = stream.metadata.format;
          if (format.hasAudio) {
            const track = createAudioTrackInfo(format);
            track.id = stream.streamSerial;
            if (format.codec === "Opus") {
              delete track.bitrate;
              if (track.duration && track.duration > 0 && stream.closed) {
                track.bitrate = stream.pageBytes * 8 / track.duration;
              }
            }
            if (format.codec === "Opus" && track.audio) {
              track.audio.outputSamplingFrequency = 48e3;
            }
            this.metadata.addStreamInfo(track);
          } else if (format.hasVideo) {
            const track = format.trackInfo[0] ?? { type: TrackType.video, codecName: format.codec };
            track.id = stream.streamSerial;
            if (track.duration && track.duration > 0 && (stream.closed || endOfStream)) {
              track.bitrate = stream.payloadBytes * 8 / track.duration;
            }
            this.metadata.addStreamInfo(track);
          }
        }
        this.setTrackKinds();
      }
      /** Absence can only be determined after discovering the logical streams. */
      setTrackKinds() {
        for (const flag of ["hasAudio", "hasVideo"]) {
          const present = [...this.streams.values()].some((stream) => stream.metadata.format[flag] === true);
          if (this.metadata.format[flag] !== present) {
            this.metadata.setFormat(flag, present);
          }
        }
      }
      async readPageHeader(buffer) {
        if (!isRandomAccessTokenizer(this.tokenizer)) {
          buffer = void 0;
        }
        const bytesRead = buffer ? await this.tokenizer.peekBuffer(buffer, { mayBeLess: true }) : 0;
        if (buffer && bytesRead < PageHeader.len) {
          throw new EndOfStreamError();
        }
        const header2 = buffer ? PageHeader.get(buffer, 0) : await this.tokenizer.readToken(PageHeader);
        if (buffer) {
          if (await this.tokenizer.ignore(PageHeader.len) !== PageHeader.len) {
            throw new EndOfStreamError();
          }
        }
        if (header2.capturePattern !== "OggS") {
          throw new OggContentError("Invalid Ogg capture pattern");
        }
        if (!buffer) {
          return { header: header2 };
        }
        const table2 = new SegmentTable(header2);
        if (bytesRead < PageHeader.len + table2.len) {
          return { header: header2 };
        }
        return { header: header2, segmentTable: table2.get(buffer, PageHeader.len) };
      }
      /**
       * Look up the final page at the end of the file, without reading the pages in between.
       * Peek without committing the cursor, so an invalid tail can fall back to page scanning.
       */
      async peekTail(currentHeader) {
        const fileSize = this.tokenizer.fileInfo.size;
        const scanSize = maxPageSize;
        if (fileSize === void 0 || fileSize - this.tokenizer.position <= scanSize || scanSize > getMaxMemoryAllocation(this.options) || !isRandomAccessTokenizer(this.tokenizer)) {
          return;
        }
        const buffer = new Uint8Array(scanSize);
        try {
          if (await this.tokenizer.peekBuffer(buffer, { position: fileSize - scanSize, mayBeLess: true }) !== scanSize) {
            return;
          }
        } catch (error) {
          if (error instanceof EndOfStreamError) {
            return;
          }
          throw error;
        }
        for (let offset = buffer.indexOf(79); offset >= 0 && offset <= buffer.length - PageHeader.len; offset = buffer.indexOf(79, offset + 1)) {
          if (buffer[offset + 1] !== 103 || buffer[offset + 2] !== 103 || buffer[offset + 3] !== 83) {
            continue;
          }
          const header2 = PageHeader.get(buffer, offset);
          const payloadOffset = offset + PageHeader.len + header2.page_segments;
          if (payloadOffset > buffer.length) {
            continue;
          }
          let pageEnd = payloadOffset;
          for (let index = offset + PageHeader.len; index < payloadOffset; ++index) {
            pageEnd += buffer[index];
          }
          if (pageEnd !== buffer.length) {
            continue;
          }
          if (header2.version !== 0 || (buffer[offset + 5] & ~1) !== 4 || header2.streamSerialNumber !== currentHeader.streamSerialNumber || header2.pageSequenceNo <= currentHeader.pageSequenceNo || !Number.isSafeInteger(header2.absoluteGranulePosition) || header2.absoluteGranulePosition < Math.max(0, currentHeader.absoluteGranulePosition)) {
            return;
          }
          return { header: header2, pageBytes: fileSize - this.tokenizer.position };
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/ogg/OggLoader.js
var oggParser, oggParserLoader;
var init_OggLoader = __esm({
  "node_modules/music-metadata/lib/ogg/OggLoader.js"() {
    oggParserLoader = {
      parserType: "ogg",
      extensions: [".ogg", ".ogv", ".oga", ".ogm", ".ogx", ".opus", ".spx"],
      mimeTypes: ["application/ogg", "audio/ogg", "audio/opus", "audio/speex", "video/ogg"],
      // RFC 5334, RFC 7845, RFC 6716, RFC 5574
      async load() {
        oggParser ??= (await Promise.resolve().then(() => (init_OggParser(), OggParser_exports))).OggParser;
        return oggParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/wav/WaveChunk.js
function hasStandardSubFormatGuid(buf, off) {
  for (let i = 0; i < WaveFormatExtensibleSubFormatSuffix.length; i++) {
    if (buf[off + i] !== WaveFormatExtensibleSubFormatSuffix[i]) {
      return false;
    }
  }
  return true;
}
function isLosslessWaveFormat(wFormatTag) {
  return wFormatTag === WaveFormat.PCM || wFormatTag === WaveFormat.IEEE_FLOAT || wFormatTag === WaveFormat.FLAC;
}
function getBitsPerSample(format) {
  if (format.wFormatTag === WaveFormat.PCM && format.wValidBitsPerSample !== void 0 && format.wValidBitsPerSample > 0 && format.wValidBitsPerSample <= format.wBitsPerSample) {
    return format.wValidBitsPerSample;
  }
  return format.wBitsPerSample;
}
var WaveContentError, WaveFormat, WaveFormatNameMap, WaveFormatExtensibleSubFormatSuffix, Format, FactChunk, size64, DataSize64Chunk;
var init_WaveChunk = __esm({
  "node_modules/music-metadata/lib/wav/WaveChunk.js"() {
    init_lib3();
    init_ParseError();
    WaveContentError = class extends makeUnexpectedFileContentError("Wave") {
    };
    WaveFormat = {
      PCM: 1,
      ADPCM: 2,
      IEEE_FLOAT: 3,
      ALAW: 6,
      MULAW: 7,
      DVI_ADPCM: 17,
      GSM610: 49,
      // MPEG-4 and AAC Audio Types
      MPEG_ADTS_AAC: 5632,
      MPEG_LOAS: 5634,
      RAW_AAC1: 255,
      // Dolby Audio Types
      DOLBY_AC3_SPDIF: 146,
      DVM: 8192,
      RAW_SPORT: 576,
      ESST_AC3: 577,
      DRM: 9,
      DTS2: 8193,
      MPEG: 80,
      MPEGLAYER3: 85,
      FLAC: 61868,
      // The actual format is identified by the SubFormat GUID
      EXTENSIBLE: 65534
    };
    WaveFormatNameMap = {
      [WaveFormat.PCM]: "PCM",
      [WaveFormat.ADPCM]: "ADPCM",
      [WaveFormat.IEEE_FLOAT]: "IEEE_FLOAT",
      [WaveFormat.ALAW]: "ALAW",
      [WaveFormat.MULAW]: "MULAW",
      [WaveFormat.DVI_ADPCM]: "DVI_ADPCM",
      [WaveFormat.GSM610]: "GSM610",
      [WaveFormat.MPEG_ADTS_AAC]: "MPEG_ADTS_AAC",
      [WaveFormat.MPEG_LOAS]: "MPEG_LOAS",
      [WaveFormat.RAW_AAC1]: "RAW_AAC1",
      [WaveFormat.DOLBY_AC3_SPDIF]: "DOLBY_AC3_SPDIF",
      [WaveFormat.DVM]: "DVM",
      [WaveFormat.RAW_SPORT]: "RAW_SPORT",
      [WaveFormat.ESST_AC3]: "ESST_AC3",
      [WaveFormat.DRM]: "DRM",
      [WaveFormat.DTS2]: "DTS2",
      [WaveFormat.MPEG]: "MPEG",
      [WaveFormat.MPEGLAYER3]: "MPEGLAYER3",
      [WaveFormat.FLAC]: "FLAC"
    };
    WaveFormatExtensibleSubFormatSuffix = new Uint8Array([
      0,
      0,
      0,
      0,
      16,
      0,
      128,
      0,
      0,
      170,
      0,
      56,
      155,
      113
    ]);
    Format = class {
      len;
      constructor(header2) {
        if (header2.chunkSize < 16) {
          throw new WaveContentError("Invalid chunk size");
        }
        this.len = header2.chunkSize;
      }
      get(buf, off) {
        let wFormatTag = UINT16_LE.get(buf, off);
        let wValidBitsPerSample;
        if (wFormatTag === WaveFormat.EXTENSIBLE && this.len >= 40 && off + 40 <= buf.length) {
          const cbSize = UINT16_LE.get(buf, off + 16);
          if (cbSize >= 22) {
            wValidBitsPerSample = UINT16_LE.get(buf, off + 18);
            if (hasStandardSubFormatGuid(buf, off + 26)) {
              wFormatTag = UINT16_LE.get(buf, off + 24);
            }
          }
        }
        return {
          wFormatTag,
          nChannels: UINT16_LE.get(buf, off + 2),
          nSamplesPerSec: UINT32_LE.get(buf, off + 4),
          nAvgBytesPerSec: UINT32_LE.get(buf, off + 8),
          nBlockAlign: UINT16_LE.get(buf, off + 12),
          wBitsPerSample: UINT16_LE.get(buf, off + 14),
          wValidBitsPerSample
        };
      }
    };
    FactChunk = class {
      len;
      constructor(header2) {
        if (header2.chunkSize < 4) {
          throw new WaveContentError("Invalid fact chunk size.");
        }
        this.len = header2.chunkSize;
      }
      get(buf, off) {
        return {
          dwSampleLength: UINT32_LE.get(buf, off)
        };
      }
    };
    size64 = 4294967295;
    DataSize64Chunk = class {
      len;
      constructor(header2) {
        if (header2.chunkSize < 24) {
          throw new WaveContentError("Invalid ds64 chunk size.");
        }
        this.len = header2.chunkSize;
      }
      get(buf, off) {
        const readSize2 = (offset) => Number(UINT64_LE.get(buf, off + offset));
        const chunkSizes = /* @__PURE__ */ new Map();
        const entries = this.len < 28 ? 0 : Math.min(UINT32_LE.get(buf, off + 24), Math.floor((this.len - 28) / 12));
        for (let offset = 28; offset < 28 + entries * 12; offset += 12) {
          chunkSizes.set(new StringType(4, "latin1").get(buf, off + offset), readSize2(offset + 4));
        }
        chunkSizes.set("data", readSize2(8));
        return { riffSize: readSize2(0), sampleCount: readSize2(16), chunkSizes };
      }
    };
  }
});

// node_modules/music-metadata/lib/avi/AviHeader.js
function* readChunks(data2, offset, end) {
  while (offset + chunkHeaderLength <= end) {
    const size = UINT32_LE.get(data2, offset + 4);
    const chunk = { id: fourCc.get(data2, offset), offset: offset + chunkHeaderLength, size };
    offset = chunk.offset + size + (size & 1);
    if (chunk.offset + size > end) {
      return;
    }
    yield chunk;
  }
}
function positive(value) {
  return Number.isFinite(value) && value > 0 ? value : void 0;
}
function parseStream(data2, list2) {
  let track;
  let end;
  for (const chunk of readChunks(data2, list2.offset + 4, list2.offset + list2.size)) {
    const { offset, size } = chunk;
    switch (chunk.id) {
      case "strh": {
        if (size < streamHeaderLength) {
          return;
        }
        const streamType = fourCc.get(data2, offset);
        const type = streamType === "vids" ? TrackType.video : streamType === "auds" ? TrackType.audio : void 0;
        if (type === void 0) {
          return;
        }
        track = { type };
        const scale = UINT32_LE.get(data2, offset + 20);
        const rate = UINT32_LE.get(data2, offset + 24);
        const length = UINT32_LE.get(data2, offset + 32);
        const duration = positive(length * scale / rate);
        if (duration !== void 0) {
          track.duration = duration;
          end = (UINT32_LE.get(data2, offset + 28) + length) * scale / rate;
        }
        if (type === TrackType.video) {
          track.video = {};
          const frameRate = positive(rate / scale);
          if (frameRate !== void 0) {
            track.video.frameRate = frameRate;
          }
        }
        break;
      }
      case "strf":
        if (track?.video && size >= bitmapInfoHeaderLength) {
          track.video.pixelWidth = Math.abs(INT32_LE.get(data2, offset + 4));
          track.video.pixelHeight = Math.abs(INT32_LE.get(data2, offset + 8));
          const compression = fourCc.get(data2, offset + 16);
          if (/^[\x20-\x7e]{4}$/.test(compression)) {
            track.codecId = compression;
            track.codecName = compression.trim();
          }
        } else if (track?.type === TrackType.audio && size >= waveFormatLength) {
          const format = new Format({ chunkID: chunk.id, chunkSize: size }).get(data2, offset);
          track.codecId = `0x${format.wFormatTag.toString(16).padStart(4, "0")}`;
          track.codecName = WaveFormatNameMap[format.wFormatTag] ?? `non-PCM (${format.wFormatTag})`;
          track.lossless = isLosslessWaveFormat(format.wFormatTag);
          track.bitrate = format.nAvgBytesPerSec * 8;
          track.audio = { samplingFrequency: format.nSamplesPerSec, channels: format.nChannels };
          const bitDepth = getBitsPerSample(format);
          if (bitDepth > 0) {
            track.audio.bitDepth = bitDepth;
          }
        }
        break;
      case "strn":
        if (track) {
          const name = new StringType(size, "latin1").get(data2, offset).split("\0", 1)[0];
          if (name) {
            track.name = name;
          }
        }
        break;
    }
  }
  return track && { track, end };
}
function parseAviHeader(data2) {
  const tracks = [];
  let microSecPerFrame = 0;
  let totalFrames = 0;
  let streamNumber = 0;
  let streamEnd = 0;
  for (const chunk of readChunks(data2, 0, data2.length)) {
    if (chunk.id === "avih" && chunk.size >= 20) {
      microSecPerFrame = UINT32_LE.get(data2, chunk.offset);
      totalFrames = Math.max(totalFrames, UINT32_LE.get(data2, chunk.offset + 16));
    } else if (isList(data2, chunk, "strl")) {
      const stream = parseStream(data2, chunk);
      if (stream) {
        stream.track.id = streamNumber;
        tracks.push(stream.track);
        streamEnd = Math.max(streamEnd, stream.end ?? 0);
      }
      ++streamNumber;
    } else if (isList(data2, chunk, "odml")) {
      for (const extended of readChunks(data2, chunk.offset + 4, chunk.offset + chunk.size)) {
        if (extended.id === "dmlh" && extended.size >= 4) {
          totalFrames = Math.max(totalFrames, UINT32_LE.get(data2, extended.offset));
        }
      }
    }
  }
  const header2 = { tracks };
  const duration = positive(Math.max(totalFrames * microSecPerFrame / 1e6, streamEnd));
  if (duration !== void 0) {
    header2.duration = duration;
  }
  return header2;
}
var chunkHeaderLength, streamHeaderLength, bitmapInfoHeaderLength, waveFormatLength, fourCc, isList;
var init_AviHeader = __esm({
  "node_modules/music-metadata/lib/avi/AviHeader.js"() {
    init_lib3();
    init_type();
    init_WaveChunk();
    chunkHeaderLength = 8;
    streamHeaderLength = 36;
    bitmapInfoHeaderLength = 20;
    waveFormatLength = 16;
    fourCc = new StringType(4, "latin1");
    isList = (data2, chunk, type) => chunk.id === "LIST" && chunk.size >= 4 && fourCc.get(data2, chunk.offset) === type;
  }
});

// node_modules/music-metadata/lib/riff/RiffChunk.js
var Header6, ListInfoTagValue;
var init_RiffChunk = __esm({
  "node_modules/music-metadata/lib/riff/RiffChunk.js"() {
    init_lib3();
    Header6 = {
      len: 8,
      get: (buf, off) => {
        return {
          // Group-ID
          chunkID: new StringType(4, "latin1").get(buf, off),
          // Size
          chunkSize: UINT32_LE.get(buf, off + 4)
        };
      }
    };
    ListInfoTagValue = class {
      encoding;
      len;
      tagHeader;
      constructor(tagHeader, encoding = "latin1") {
        this.encoding = encoding;
        this.tagHeader = tagHeader;
        this.len = tagHeader.chunkSize;
        this.len += this.len & 1;
      }
      get(buf, off) {
        return new StringType(this.tagHeader.chunkSize, this.encoding).get(buf, off).split("\0", 1)[0];
      }
    };
  }
});

// node_modules/music-metadata/lib/wav/BwfChunk.js
var BroadcastAudioExtensionChunk;
var init_BwfChunk = __esm({
  "node_modules/music-metadata/lib/wav/BwfChunk.js"() {
    init_lib3();
    init_Util();
    init_WaveChunk();
    BroadcastAudioExtensionChunk = class {
      len;
      constructor(length) {
        if (length < 348) {
          throw new WaveContentError("BWF extension is shorter than its 348-byte base header");
        }
        this.len = Math.min(length, 422);
      }
      get(uint8array, off) {
        const version = UINT16_LE.get(uint8array, off + 346);
        if (version >= 2 && this.len < 422) {
          throw new WaveContentError("BWF v2 extension is missing loudness fields");
        }
        const result = {
          description: stripNulls(new StringType(256, "ascii").get(uint8array, off)).trim(),
          originator: stripNulls(new StringType(32, "ascii").get(uint8array, off + 256)).trim(),
          originatorReference: stripNulls(new StringType(32, "ascii").get(uint8array, off + 288)).trim(),
          originationDate: stripNulls(new StringType(10, "ascii").get(uint8array, off + 320)).trim(),
          originationTime: stripNulls(new StringType(8, "ascii").get(uint8array, off + 330)).trim(),
          timeReferenceLow: UINT32_LE.get(uint8array, off + 338),
          timeReferenceHigh: UINT32_LE.get(uint8array, off + 342),
          version
        };
        if (version >= 1 && this.len >= 412) {
          result.umid = new Uint8ArrayType(64).get(uint8array, off + 348);
        }
        if (version >= 2) {
          const fields = [
            "loudnessValue",
            "loudnessRange",
            "maxTruePeakLevel",
            "maxMomentaryLoudness",
            "maxShortTermLoudness"
          ];
          for (const [index, field] of fields.entries()) {
            const value = INT16_LE.get(uint8array, off + 412 + index * 2);
            if (value >= (field === "loudnessRange" ? 0 : -9999) && value <= 9999) {
              result[field] = value;
            }
          }
        }
        return result;
      }
    };
  }
});

// node_modules/music-metadata/lib/wav/WaveParser.js
var WaveParser_exports = {};
__export(WaveParser_exports, {
  WaveParser: () => WaveParser
});
var WaveParser;
var init_WaveParser = __esm({
  "node_modules/music-metadata/lib/wav/WaveParser.js"() {
    init_lib();
    init_lib3();
    init_AviHeader();
    init_Allocation();
    init_BasicParser();
    init_FourCC();
    init_EmbeddedID3v2();
    init_FrameParser();
    init_ID3v2Token();
    init_ParseError();
    init_RiffChunk();
    init_BwfChunk();
    init_WaveChunk();
    init_WaveChunk();
    WaveParser = class extends BasicParser {
      // CSET applies to the whole file, including INFO chunks preceding it.
      codePage;
      pendingInfoTags = [];
      /** RF64 or BW64: WAVE with 64-bit sizes */
      is64Bit = false;
      ds64;
      fact;
      blockAlign = 0;
      avgBytesPerSec = 0;
      async parse() {
        const riffHeader = await this.readToken(Header6).catch((err) => {
          if (!(err instanceof EndOfStreamError)) {
            throw err;
          }
          return void 0;
        });
        this.is64Bit = riffHeader?.chunkID === "RF64" || riffHeader?.chunkID === "BW64";
        if (!riffHeader || riffHeader.chunkID !== "RIFF" && !this.is64Bit) {
          this.metadata.addWarning("Not a RIFF file");
          return;
        }
        await this.parseRiffChunk(riffHeader.chunkSize).catch((err) => {
          if (!(err instanceof EndOfStreamError)) {
            throw err;
          }
        });
        await this.flushInfoTags();
      }
      async parseRiffChunk(chunkSize) {
        const type = await this.readToken(FourCcToken);
        this.metadata.setFormat("container", type);
        switch (type) {
          case "WAVE":
            this.metadata.setAudioOnly();
            return this.readWaveChunk(chunkSize - FourCcToken.len);
          case "AVI ":
            this.metadata.setFormat("container", "AVI");
            return this.readAviChunk(chunkSize - FourCcToken.len);
          default:
            throw new WaveContentError(`Unsupported RIFF format: RIFF/${type}`);
        }
      }
      async readWaveChunk(remaining) {
        const size = remaining + FourCcToken.len;
        while (remaining >= Header6.len) {
          const header2 = await this.readToken(Header6);
          remaining -= Header6.len;
          if (header2.chunkSize === size64 && this.ds64) {
            const chunkSize = this.ds64.chunkSizes.get(header2.chunkID);
            if (chunkSize || chunkSize === 0 && this.ds64.riffSize) {
              header2.chunkSize = chunkSize;
            }
          }
          if (header2.chunkSize > remaining) {
            this.metadata.addWarning("Data chunk size exceeds file size");
            const required = ["fact", "fmt "];
            if (required.includes(header2.chunkID) || header2.chunkID === "ds64" && this.is64Bit) {
              throw new WaveContentError(`Chunk ${header2.chunkID} size ${header2.chunkSize} exceeds remaining RIFF data ${remaining}`);
            }
          }
          if (["LIST", "id3 ", "ID3 "].includes(header2.chunkID)) {
            this.limitChunkSize(header2, remaining);
          }
          if (["CSET", "bext"].includes(header2.chunkID) && header2.chunkSize > remaining) {
            await this.tokenizer.ignore(remaining);
            return;
          }
          remaining -= header2.chunkSize + (header2.chunkSize & 1);
          switch (header2.chunkID) {
            case "CSET":
              await this.readCharacterSet(header2);
              break;
            case "LIST":
              await this.parseListTag(header2);
              break;
            case "ds64": {
              if (!this.is64Bit) {
                await this.tokenizer.ignore(header2.chunkSize);
                break;
              }
              this.ds64 = await this.readToken(new DataSize64Chunk(header2));
              if (size === size64 && this.ds64.riffSize) {
                remaining += this.ds64.riffSize - size;
              }
              break;
            }
            case "fact":
              this.fact = await this.readToken(new FactChunk(header2));
              break;
            case "fmt ": {
              const fmt = await this.readToken(new Format(header2));
              let subFormat = WaveFormatNameMap[fmt.wFormatTag];
              if (!subFormat) {
                subFormat = `non-PCM (${fmt.wFormatTag})`;
              }
              this.metadata.setFormat("codec", subFormat);
              this.metadata.setFormat("lossless", isLosslessWaveFormat(fmt.wFormatTag));
              this.metadata.setFormat("bitsPerSample", getBitsPerSample(fmt));
              this.metadata.setFormat("sampleRate", fmt.nSamplesPerSec);
              this.metadata.setFormat("numberOfChannels", fmt.nChannels);
              this.blockAlign = fmt.nBlockAlign;
              this.avgBytesPerSec = fmt.nAvgBytesPerSec;
              break;
            }
            case "id3 ":
            // The way Picard, FooBar currently stores, ID3 meta-data
            case "ID3 ": {
              await this.readId3Chunk(header2);
              break;
            }
            case "data": {
              let chunkSize = header2.chunkSize;
              if (this.tokenizer.fileInfo.size) {
                const calcRemaining = this.tokenizer.fileInfo.size - this.tokenizer.position;
                if (calcRemaining < chunkSize) {
                  this.metadata.addWarning("data chunk length exceeding file length");
                  chunkSize = calcRemaining;
                }
              }
              const factSamples = this.is64Bit && this.fact?.dwSampleLength === size64 ? this.ds64?.sampleCount : this.fact?.dwSampleLength;
              const numberOfSamples = this.fact ? factSamples : chunkSize === 4294967295 ? void 0 : chunkSize / this.blockAlign;
              if (numberOfSamples) {
                this.metadata.setFormat("numberOfSamples", numberOfSamples);
                if (this.metadata.format.sampleRate) {
                  this.metadata.setFormat("duration", numberOfSamples / this.metadata.format.sampleRate);
                }
              }
              if (this.avgBytesPerSec > 0) {
                this.metadata.setFormat("bitrate", this.avgBytesPerSec * 8);
              } else if (this.metadata.format.duration) {
                this.metadata.setFormat("bitrate", chunkSize * 8 / this.metadata.format.duration);
              }
              await this.tokenizer.ignore(header2.chunkSize);
              break;
            }
            case "bext": {
              const token2 = new BroadcastAudioExtensionChunk(header2.chunkSize);
              const bext = await this.readToken(token2);
              for (const key of Object.keys(bext)) {
                await this.metadata.addTag("exif", `bext.${key}`, bext[key]);
              }
              const bextRemaining = header2.chunkSize - token2.len;
              await this.tokenizer.ignore(bextRemaining);
              break;
            }
            case "\0\0\0\0":
              this.metadata.addWarning(`Ignore chunk: RIFF/${header2.chunkID}`);
              await this.tokenizer.ignore(header2.chunkSize);
              if (header2.chunkSize === 0) {
                const skipped = await this.skipZeroChunkHeaders(remaining);
                if (skipped > 0) {
                  remaining -= skipped;
                  this.metadata.addWarning(`Ignore ${skipped / Header6.len} more empty chunks: RIFF/${header2.chunkID}`);
                }
              }
              break;
            default:
              this.metadata.addWarning(`Ignore chunk: RIFF/${header2.chunkID}`);
              await this.tokenizer.ignore(header2.chunkSize);
          }
          if (header2.chunkSize % 2 === 1 && remaining >= 0) {
            await this.tokenizer.ignore(1);
          }
        }
      }
      /**
       * Limit a metadata chunk to the bytes which are there, so that the part which is present can be read
       * @param remaining Bytes left in the RIFF chunk
       */
      limitChunkSize(header2, remaining) {
        const { size } = this.tokenizer.fileInfo;
        const available = size === void 0 ? remaining : Math.min(remaining, size - this.tokenizer.position);
        if (header2.chunkSize > available) {
          this.metadata.addWarning(`Chunk ${header2.chunkID} size ${header2.chunkSize} exceeds the ${available} bytes available`);
          header2.chunkSize = Math.max(0, available);
        }
      }
      /** Read an ID3v2 tag; a malformed tag is skipped, as it does not affect the audio or the other tags */
      async readId3Chunk(header2) {
        if (header2.chunkSize < ID3v2Header.len) {
          this.metadata.addWarning(`Ignore malformed chunk: RIFF/${header2.chunkID}: too short to hold an ID3v2 header`);
          await this.tokenizer.ignore(header2.chunkSize);
          return;
        }
        const end = this.tokenizer.position + header2.chunkSize;
        try {
          await parseEmbeddedID3v2(this.metadata, this.tokenizer, this.options, header2.chunkSize);
        } catch (error) {
          const malformed = error instanceof Id3v2ContentError || error instanceof FieldDecodingError;
          if (!malformed || error instanceof Id3v2LimitError) {
            throw error;
          }
          this.metadata.addWarning(`Ignore malformed chunk: RIFF/${header2.chunkID}: ${error.message}`);
          await this.tokenizer.ignore(end - this.tokenizer.position);
        }
      }
      /**
       * Skip the empty chunk headers of zero padding at once, instead of reading them one by one.
       * @param remaining Bytes left in the RIFF chunk
       * @returns Number of bytes skipped: whole 8-byte headers of zeros only
       */
      async skipZeroChunkHeaders(remaining) {
        let skipped = 0;
        let probe = new Uint8Array(Math.min(4096, getMaxMemoryAllocation(this.options)));
        while (remaining - skipped >= Header6.len) {
          let length;
          try {
            length = await this.tokenizer.peekBuffer(probe, {
              length: Math.min(probe.length, remaining - skipped),
              mayBeLess: true
            });
          } catch (error) {
            if (!(error instanceof BufferSizeError) || error.maxBufferSize >= probe.length) {
              throw error;
            }
            probe = probe.subarray(0, error.maxBufferSize);
            continue;
          }
          const zeros2 = probe.subarray(0, length).findIndex((byte) => byte !== 0);
          const headers = Math.floor((zeros2 < 0 ? length : zeros2) / Header6.len) * Header6.len;
          await this.tokenizer.ignore(headers);
          skipped += headers;
          if (zeros2 >= 0 || headers === 0) {
            break;
          }
        }
        return skipped;
      }
      /**
       * Reads the stream headers and the INFO tags of the first RIFF chunk; the media data is skipped
       */
      async readAviChunk(remaining) {
        while (remaining >= Header6.len) {
          const header2 = await this.readToken(Header6);
          remaining -= Header6.len + header2.chunkSize + (header2.chunkSize & 1);
          let unread = header2.chunkSize + (header2.chunkSize & 1);
          if (header2.chunkID === "CSET" && remaining >= 0) {
            await this.readCharacterSet(header2);
            unread -= header2.chunkSize;
          } else if (header2.chunkID === "LIST" && header2.chunkSize >= FourCcToken.len && remaining >= 0) {
            const listType = await this.readToken(FourCcToken);
            const listSize = header2.chunkSize - FourCcToken.len;
            unread -= FourCcToken.len;
            if (listType === "hdrl") {
              this.addAviHeader(await readBuffer(this.tokenizer, listSize, this.options));
              unread -= listSize;
            } else if (listType === "INFO") {
              await this.parseRiffInfoTags(listSize);
              unread -= listSize;
            }
          }
          await this.tokenizer.ignore(unread);
        }
      }
      /** CSET declares the code page of the INFO tags of the file */
      async readCharacterSet(header2) {
        if (header2.chunkSize < 8) {
          throw new WaveContentError("CSET chunk must contain at least 8 bytes");
        }
        const cset = await this.readToken(new Uint8ArrayType(header2.chunkSize));
        this.codePage = UINT16_LE.get(cset, 0);
        if (!this.getInfoEncoding()) {
          this.metadata.addWarning(`Unsupported RIFF CSET code page: ${this.codePage}; LIST/INFO tags will be omitted`);
        }
        await this.flushInfoTags();
      }
      addAviHeader(data2) {
        const { duration, tracks } = parseAviHeader(data2);
        for (const track of tracks) {
          this.metadata.addStreamInfo(track);
        }
        if (duration !== void 0) {
          this.metadata.setFormat("containerDuration", duration);
        }
        const audioTrack = tracks.find((track) => track.audio);
        if (audioTrack?.audio) {
          this.metadata.setFormat("codec", audioTrack.codecName);
          this.metadata.setFormat("lossless", audioTrack.lossless);
          this.metadata.setFormat("sampleRate", audioTrack.audio.samplingFrequency);
          this.metadata.setFormat("numberOfChannels", audioTrack.audio.channels);
          if (audioTrack.audio.bitDepth !== void 0) {
            this.metadata.setFormat("bitsPerSample", audioTrack.audio.bitDepth);
          }
          if (audioTrack.bitrate) {
            this.metadata.setFormat("bitrate", audioTrack.bitrate);
          }
          if (audioTrack.duration !== void 0) {
            this.metadata.setFormat("duration", audioTrack.duration);
          }
        }
      }
      async parseListTag(listHeader) {
        if (listHeader.chunkSize < FourCcToken.len) {
          this.metadata.addWarning("LIST chunk is too short to hold a list type");
          await this.tokenizer.ignore(listHeader.chunkSize);
          return;
        }
        const listType = await this.readToken(new StringType(4, "latin1"));
        switch (listType) {
          case "INFO":
            return this.parseRiffInfoTags(listHeader.chunkSize - 4);
          default:
            this.metadata.addWarning(`Ignore chunk: RIFF/WAVE/LIST/${listType}`);
            return this.tokenizer.ignore(listHeader.chunkSize - 4).then();
        }
      }
      async parseRiffInfoTags(chunkSize) {
        while (chunkSize >= 8) {
          const header2 = await this.readToken(Header6);
          const valueToken = new ListInfoTagValue(header2);
          if (this.codePage === void 0 && this.pendingInfoTags.length >= getMaxMetadataEntries(this.options)) {
            throw new WaveContentError("Pending RIFF INFO tag count exceeds entry limit");
          }
          if (header2.chunkSize > chunkSize - 8) {
            this.metadata.addWarning(`RIFF INFO tag ${header2.chunkID} size exceeds remaining LIST data`);
            await this.tokenizer.ignore(chunkSize - 8);
            return;
          }
          const length = Math.min(valueToken.len, chunkSize - 8);
          const bytes = await this.readToken(new Uint8ArrayType(length));
          if (this.codePage === void 0) {
            this.metadata.registerTagType("exif");
            this.pendingInfoTags.push({ header: header2, bytes });
          } else {
            await this.addInfoTag(header2, bytes);
          }
          chunkSize -= 8 + length;
        }
        if (chunkSize > 0) {
          this.metadata.addWarning(`Ignore ${chunkSize} bytes after the last RIFF INFO tag`);
          await this.tokenizer.ignore(chunkSize);
        }
      }
      async addInfoTag(header2, bytes) {
        const encoding = this.getInfoEncoding();
        if (encoding) {
          const value = new ListInfoTagValue(header2, encoding).get(bytes, 0);
          await this.metadata.addTag("exif", header2.chunkID, value);
        }
      }
      async flushInfoTags() {
        for (const { header: header2, bytes } of this.pendingInfoTags.splice(0)) {
          await this.addInfoTag(header2, bytes);
        }
      }
      getInfoEncoding() {
        switch (this.codePage) {
          case void 0:
          case 0:
          case 28591:
            return "latin1";
          case 1252:
            return "windows-1252";
          case 65001:
            return "utf-8";
          default:
            return void 0;
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/wav/WaveLoader.js
var waveParser, riffParserLoader;
var init_WaveLoader = __esm({
  "node_modules/music-metadata/lib/wav/WaveLoader.js"() {
    riffParserLoader = {
      parserType: "riff",
      extensions: [".wav", ".wave", ".bwf", ".avi"],
      mimeTypes: ["audio/vnd.wave", "audio/wav", "audio/wave", "video/vnd.avi", "video/avi", "video/msvideo"],
      async load() {
        waveParser ??= (await Promise.resolve().then(() => (init_WaveParser(), WaveParser_exports))).WaveParser;
        return waveParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/wavpack/WavPackToken.js
function isBitSet3(flags, bitOffset) {
  return getBitAllignedNumber2(flags, bitOffset, 1) === 1;
}
function getBitAllignedNumber2(flags, bitOffset, len) {
  return flags >>> bitOffset & 4294967295 >>> 32 - len;
}
var SampleRates, BlockHeaderToken, MetadataIdToken;
var init_WavPackToken = __esm({
  "node_modules/music-metadata/lib/wavpack/WavPackToken.js"() {
    init_lib3();
    init_FourCC();
    SampleRates = [
      6e3,
      8e3,
      9600,
      11025,
      12e3,
      16e3,
      22050,
      24e3,
      32e3,
      44100,
      48e3,
      64e3,
      88200,
      96e3,
      192e3,
      -1
    ];
    BlockHeaderToken = {
      len: 32,
      get: (buf, off) => {
        const flags = UINT32_LE.get(buf, off + 24);
        const totalSamples = UINT32_LE.get(buf, off + 12);
        const res = {
          // should equal 'wvpk'
          BlockID: FourCcToken.get(buf, off),
          //  0x402 to 0x410 are valid for decode
          blockSize: UINT32_LE.get(buf, off + 4),
          //  0x402 (1026) to 0x410 are valid for decode
          version: UINT16_LE.get(buf, off + 8),
          //  40-bit total samples for entire file (if block_index == 0 and a value of -1 indicates an unknown length)
          // The low-word sentinel is unknown regardless of the high byte; the total uses radix 0xffffffff.
          totalSamples: totalSamples === 4294967295 ? -1 : totalSamples + buf[off + 11] * 4294967295,
          // 40-bit block_index
          blockIndex: UINT32_LE.get(buf, off + 16) + buf[off + 10] * 4294967296,
          // 40-bit total samples for entire file (if block_index == 0 and a value of -1 indicates an unknown length)
          blockSamples: UINT32_LE.get(buf, off + 20),
          // various flags for id and decoding
          flags: {
            bitsPerSample: (1 + getBitAllignedNumber2(flags, 0, 2)) * 8,
            isMono: isBitSet3(flags, 2),
            isHybrid: isBitSet3(flags, 3),
            isJointStereo: isBitSet3(flags, 4),
            crossChannel: isBitSet3(flags, 5),
            hybridNoiseShaping: isBitSet3(flags, 6),
            floatingPoint: isBitSet3(flags, 7),
            samplingRate: SampleRates[getBitAllignedNumber2(flags, 23, 4)],
            isDSD: isBitSet3(flags, 31),
            isInitialBlock: isBitSet3(flags, 11),
            isFinalBlock: isBitSet3(flags, 12)
          },
          // crc for actual decoded data
          crc: new Uint8ArrayType(4).get(buf, off + 28)
        };
        if (res.flags.isDSD && res.totalSamples >= 0) {
          res.totalSamples *= 8;
        }
        return res;
      }
    };
    MetadataIdToken = {
      len: 1,
      get: (buf, off) => {
        return {
          functionId: getBitAllignedNumber2(buf[off], 0, 6),
          // functionId overlaps with isOptional flag
          isOptional: isBitSet3(buf[off], 5),
          isOddSize: isBitSet3(buf[off], 6),
          largeBlock: isBitSet3(buf[off], 7)
        };
      }
    };
  }
});

// node_modules/music-metadata/lib/wavpack/WavPackParser.js
var WavPackParser_exports = {};
__export(WavPackParser_exports, {
  WavPackContentError: () => WavPackContentError,
  WavPackParser: () => WavPackParser
});
var WavPackContentError, WavPackParser;
var init_WavPackParser = __esm({
  "node_modules/music-metadata/lib/wavpack/WavPackParser.js"() {
    init_lib();
    init_lib3();
    init_APEv2Parser();
    init_BasicParser();
    init_FourCC();
    init_ParseError();
    init_WavPackToken();
    WavPackContentError = class extends makeUnexpectedFileContentError("WavPack") {
    };
    WavPackParser = class extends BasicParser {
      audioDataSize = 0;
      sampleRate = 0;
      dsdMultiplier = 1;
      physicalEof = false;
      async parse() {
        this.metadata.setAudioOnly();
        this.audioDataSize = 0;
        await this.parseWavPackBlocks();
        if (this.physicalEof) {
          return;
        }
        return tryParseApeHeader(this.metadata, this.tokenizer, this.options);
      }
      async parseWavPackBlocks() {
        let totalSamples;
        let sampleExtent = 0;
        let groupIndex;
        let groupSamples = 0;
        let complete = true;
        let isDsd = false;
        const preamble = new Uint8Array(4);
        while (true) {
          if (await this.tokenizer.peekBuffer(preamble, { mayBeLess: true }) < 4) {
            this.physicalEof = true;
            break;
          }
          const blockId = FourCcToken.get(preamble, 0);
          if (blockId !== "wvpk") {
            break;
          }
          const header2 = await this.tokenizer.readToken(BlockHeaderToken);
          if (header2.BlockID !== "wvpk") {
            throw new WavPackContentError("Invalid WavPack Block-ID");
          }
          if (header2.blockIndex === 0 && !this.metadata.format.container) {
            this.metadata.setFormat("container", "WavPack");
            this.metadata.setFormat("lossless", !header2.flags.isHybrid);
            this.metadata.setFormat("bitsPerSample", header2.flags.bitsPerSample);
            this.sampleRate = header2.flags.samplingRate;
            isDsd = header2.flags.isDSD;
            totalSamples = header2.totalSamples > 0 ? header2.totalSamples : void 0;
            this.metadata.setFormat("numberOfChannels", header2.flags.isMono ? 1 : 2);
            this.metadata.setFormat("codec", header2.flags.isDSD ? "DSD" : "PCM");
          }
          const ignoreBytes = header2.blockSize - (BlockHeaderToken.len - 8);
          if (ignoreBytes < 0 || this.tokenizer.fileInfo.size !== void 0 && ignoreBytes > this.tokenizer.fileInfo.size - this.tokenizer.position) {
            throw new WavPackContentError("WavPack block exceeds available input");
          }
          if (header2.blockIndex === 0) {
            await this.parseMetadataSubBlock(header2, ignoreBytes);
          } else if (await this.tokenizer.ignore(ignoreBytes) !== ignoreBytes) {
            throw new EndOfStreamError();
          }
          if (header2.blockSamples > 0) {
            if (header2.flags.isInitialBlock) {
              complete &&= groupIndex === void 0 && header2.blockIndex === sampleExtent;
              groupIndex = header2.blockIndex;
              groupSamples = header2.blockSamples;
            }
            complete &&= groupIndex === header2.blockIndex && groupSamples === header2.blockSamples && isDsd === header2.flags.isDSD;
            if (header2.flags.isFinalBlock) {
              sampleExtent = header2.blockIndex + header2.blockSamples;
              groupIndex = void 0;
            }
            this.audioDataSize += header2.blockSize;
          }
        }
        if (totalSamples === void 0 && complete && groupIndex === void 0 && sampleExtent > 0) {
          totalSamples = sampleExtent * (isDsd ? 8 : 1);
        } else if (totalSamples === void 0 && (!complete || groupIndex !== void 0)) {
          this.metadata.addWarning("Cannot determine WavPack duration from incomplete or non-contiguous blocks");
        }
        const samplingRate = this.sampleRate * this.dsdMultiplier;
        if (samplingRate > 0 && Number.isSafeInteger(samplingRate)) {
          this.metadata.setFormat("sampleRate", samplingRate);
        }
        if (totalSamples !== void 0) {
          this.metadata.setFormat("numberOfSamples", totalSamples);
          const rate = this.metadata.format.sampleRate;
          if (rate && rate > 0) {
            this.metadata.setFormat("duration", totalSamples / rate);
          }
        }
        if (this.metadata.format.duration) {
          this.metadata.setFormat("bitrate", this.audioDataSize * 8 / this.metadata.format.duration);
        }
      }
      /**
       * Ref: http://www.wavpack.com/WavPack5FileFormat.pdf, 3.0 Metadata Sub-blocks
       * @param header Header
       * @param remainingLength Remaining length
       */
      async parseMetadataSubBlock(header2, remainingLength) {
        let remaining = remainingLength;
        while (remaining > MetadataIdToken.len) {
          const id = await this.tokenizer.readToken(MetadataIdToken);
          const dataSizeInWords = await this.tokenizer.readNumber(id.largeBlock ? UINT24_LE : UINT8);
          const headerSize = MetadataIdToken.len + (id.largeBlock ? UINT24_LE.len : UINT8.len);
          if (dataSizeInWords * 2 > remaining - headerSize) {
            throw new WavPackContentError("Metadata sub-block exceeds its enclosing block");
          }
          const data2 = await this.readToken(new Uint8ArrayType(dataSizeInWords * 2 - (id.isOddSize ? 1 : 0)));
          switch (id.functionId) {
            case 0:
              break;
            case 14: {
              if (data2.length < 1) {
                throw new WavPackContentError("Truncated WavPack DSD metadata");
              }
              const mp = 2 ** UINT8.get(data2, 0);
              this.dsdMultiplier = mp * 8;
              if (!header2.flags.isDSD) {
                throw new WavPackContentError("Only expect DSD block if DSD-flag is set");
              }
              break;
            }
            case 39:
              if (data2.length < 3) {
                throw new WavPackContentError("Truncated WavPack sample rate");
              }
              this.sampleRate = UINT24_LE.get(data2, 0);
              break;
            case 36:
              break;
            case 38:
              this.metadata.setFormat("audioMD5", data2);
              break;
            case 47:
              break;
            default:
              break;
          }
          remaining -= MetadataIdToken.len + (id.largeBlock ? UINT24_LE.len : UINT8.len) + dataSizeInWords * 2;
          if (id.isOddSize) {
            await this.tokenizer.ignore(1);
          }
        }
        if (remaining !== 0) {
          throw new WavPackContentError("metadata-sub-block should fit it remaining length");
        }
      }
    };
  }
});

// node_modules/music-metadata/lib/wavpack/WavPackLoader.js
var wavPackParser, wavpackParserLoader;
var init_WavPackLoader = __esm({
  "node_modules/music-metadata/lib/wavpack/WavPackLoader.js"() {
    wavpackParserLoader = {
      parserType: "wavpack",
      extensions: [".wv", ".wvp"],
      mimeTypes: ["audio/wavpack"],
      async load() {
        wavPackParser ??= (await Promise.resolve().then(() => (init_WavPackParser(), WavPackParser_exports))).WavPackParser;
        return wavPackParser;
      }
    };
  }
});

// node_modules/music-metadata/lib/ParserFactory.js
function parseHttpContentType(contentType) {
  const separator = contentType.indexOf(";");
  const mime = parse((separator < 0 ? contentType : contentType.slice(0, separator)).trim());
  const parameters = /* @__PURE__ */ Object.create(null);
  let rest = separator < 0 ? "" : contentType.slice(separator).trimEnd();
  while (rest.length > 0) {
    const match = parameterRegex.exec(rest);
    if (!match) {
      throw new TypeError("invalid parameter format");
    }
    const [, name, value] = match;
    if (name !== void 0) {
      parameters[name.toLowerCase()] = value.startsWith('"') ? value.slice(1, -1).replace(/\\(.)/g, "$1") : value;
    }
    rest = rest.slice(match[0].length);
  }
  return {
    type: mime.type,
    subtype: mime.subtype,
    suffix: mime.suffix,
    parameters
  };
}
function getExtension(fname) {
  const i = fname.lastIndexOf(".");
  return i === -1 ? "" : fname.substring(i);
}
var token, quotedString, parameterRegex, ParserFactory;
var init_ParserFactory = __esm({
  "node_modules/music-metadata/lib/ParserFactory.js"() {
    init_dist();
    init_lib();
    init_AiffLoader();
    init_AmrLoader();
    init_Apev2Loader();
    init_AsfLoader();
    init_CafLoader();
    init_Allocation();
    init_MediaFileType();
    init_MetadataCollector();
    init_TrackInfo();
    init_DsdiffLoader();
    init_DsfLoader();
    init_FlacLoader();
    init_ID3v2Loader();
    init_MatroskaLoader();
    init_Mp4Loader();
    init_MpegLoader();
    init_MusepackLoader();
    init_OggLoader();
    init_ParseError();
    init_type();
    init_WaveLoader();
    init_WavPackLoader();
    token = "[!#$%&'*+.^_`|~0-9A-Za-z-]+";
    quotedString = '"(?:[\\t !#-\\[\\]-~\\x80-\\xff]|\\\\[\\t -~\\x80-\\xff])*"';
    parameterRegex = new RegExp(`^[ \\t]*;[ \\t]*(?:(${token})=(${token}|${quotedString}))?`);
    ParserFactory = class {
      parsers = [];
      constructor() {
        [
          id3v2TagLoader,
          apeTagLoader,
          flacParserLoader,
          mpegParserLoader,
          apeParserLoader,
          mp4ParserLoader,
          matroskaParserLoader,
          riffParserLoader,
          oggParserLoader,
          asfParserLoader,
          aiffParserLoader,
          wavpackParserLoader,
          musepackParserLoader,
          dsfParserLoader,
          dsdiffParserLoader,
          cafParserLoader,
          amrParserLoader
        ].forEach((parser) => {
          this.registerParser(parser);
        });
      }
      registerParser(parser) {
        this.parsers.push(parser);
      }
      async parse(tokenizer, options = {}) {
        const { signal } = options;
        if (!signal) {
          return this.parseMetadata(tokenizer, options);
        }
        signal.throwIfAborted();
        const onAbort = () => {
          tokenizer.abort().catch(() => void 0);
        };
        signal.addEventListener("abort", onAbort, { once: true });
        try {
          return await this.parseMetadata(tokenizer, options);
        } finally {
          signal.removeEventListener("abort", onAbort);
          signal.throwIfAborted();
        }
      }
      async parseMetadata(tokenizer, options) {
        const opts = { ...options };
        const maxBufferSize = getMaxMemoryAllocation(opts);
        getMaxMetadataEntries(opts);
        getMaxChapterCount(opts);
        getMaxWarnings(opts);
        const metadata = new MetadataCollector(opts);
        let parsedHeader = false;
        let parsedId3 = false;
        let id3v2Parser2;
        const addId3v2Tags = async () => {
          await id3v2Parser2?.addTags();
          id3v2Parser2 = void 0;
        };
        let detected = await detectMediaType(tokenizer, maxBufferSize);
        while (true) {
          if (!detected && parsedHeader) {
            break;
          }
          const loader = detected?.type ? this.findLoaderForParserType(detected.type) : this.findFallbackLoader(tokenizer, detected?.fallbackType ?? (parsedId3 ? "mpeg" : void 0));
          if (!loader) {
            throw new CouldNotDetermineFileTypeError("Failed to determine audio format");
          }
          if (loader.parserType === "id3v2") {
            id3v2Parser2 ??= new (await id3v2TagLoader.load())(metadata, tokenizer, opts);
            try {
              await id3v2Parser2.readTag();
            } catch (error) {
              if (error instanceof EndOfStreamError) {
                break;
              }
              throw error;
            }
          } else {
            await addId3v2Tags();
            const Parser = await loader.load();
            await new Parser(metadata, tokenizer, opts).parse();
          }
          if (!loader.leadingHeader) {
            break;
          }
          parsedHeader = true;
          detected = await detectMediaType(tokenizer, maxBufferSize);
          if (loader.parserType === "id3v2") {
            parsedId3 = true;
            if (detected && !detected.type) {
              const position = tokenizer.position;
              await skipPostId3Zeros(tokenizer);
              if (tokenizer.position !== position) {
                detected = await detectMediaType(tokenizer, maxBufferSize);
              }
            }
          }
        }
        await addId3v2Tags();
        if (metadata.format.trackInfo.length === 0 && metadata.format.hasAudio === true) {
          metadata.addStreamInfo(createAudioTrackInfo(metadata.format));
        }
        if (metadata.format.trackInfo) {
          if (metadata.format.hasAudio === void 0) {
            metadata.setFormat("hasAudio", !!metadata.format.trackInfo.find((track) => track.type === TrackType.audio));
          }
          if (metadata.format.hasVideo === void 0) {
            metadata.setFormat("hasVideo", !!metadata.format.trackInfo.find((track) => track.type === TrackType.video));
          }
        }
        finalizeContainerInfo(metadata, tokenizer.fileInfo.size);
        return metadata.toCommonMetadata();
      }
      findFallbackLoader(tokenizer, fallbackType) {
        const { mimeType, path: path2 } = tokenizer.fileInfo;
        const hint = mimeType && this.findLoaderForContentType(mimeType) || this.findLoaderForExtension(path2);
        if (hint) {
          return hint;
        }
        return fallbackType && this.findLoaderForParserType(fallbackType);
      }
      findLoaderForParserType(type) {
        const parserType = type === "adts" ? "mpeg" : type;
        return this.parsers.find((loader) => loader.parserType === parserType);
      }
      /**
       * @param filePath - Path, filename or extension to audio file
       * @return Parser submodule name
       */
      findLoaderForExtension(filePath) {
        if (!filePath) {
          return;
        }
        const extension = (getExtension(filePath) || `.${filePath}`).toLowerCase();
        return this.parsers.find((parser) => parser.extensions.includes(extension));
      }
      findLoaderForContentType(httpContentType) {
        let mime;
        if (!httpContentType) {
          return;
        }
        try {
          mime = parseHttpContentType(httpContentType);
        } catch (_err) {
          return;
        }
        const subType = mime.subtype.replace(/^x-/, "");
        const mediaType = `${mime.type}/${subType}${mime.suffix ? `+${mime.suffix}` : ""}`;
        return this.parsers.find((parser) => parser.mimeTypes.includes(mediaType));
      }
      getSupportedMimeTypes() {
        const mimeTypeSet = /* @__PURE__ */ new Set();
        this.parsers.forEach((loader) => {
          loader.mimeTypes.forEach((mimeType) => {
            mimeTypeSet.add(mimeType);
            mimeTypeSet.add(mimeType.replace("/", "/x-"));
          });
        });
        return Array.from(mimeTypeSet);
      }
    };
  }
});

// node_modules/music-metadata/lib/write/core/errors.js
var MetadataEditorError, UnsupportedFormatError, InvalidFileError, InvalidPatchError, UnsupportedFeatureError, WriteError;
var init_errors = __esm({
  "node_modules/music-metadata/lib/write/core/errors.js"() {
    MetadataEditorError = class extends Error {
      constructor(message, options) {
        super(message, options);
        this.name = "MetadataEditorError";
      }
    };
    UnsupportedFormatError = class extends MetadataEditorError {
      constructor(message, options) {
        super(message, options);
        this.name = "UnsupportedFormatError";
      }
    };
    InvalidFileError = class extends MetadataEditorError {
      constructor(message, options) {
        super(message, options);
        this.name = "InvalidFileError";
      }
    };
    InvalidPatchError = class extends MetadataEditorError {
      constructor(message, options) {
        super(message, options);
        this.name = "InvalidPatchError";
      }
    };
    UnsupportedFeatureError = class extends MetadataEditorError {
      constructor(message, options) {
        super(message, options);
        this.name = "UnsupportedFeatureError";
      }
    };
    WriteError = class extends MetadataEditorError {
      constructor(message, options) {
        super(message, options);
        this.name = "WriteError";
      }
    };
  }
});

// node_modules/music-metadata/lib/write/mapping/common.js
function decimalText(value) {
  const text = String(value);
  const match = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (!match) {
    return text;
  }
  const [, sign, integer, fraction = "", exponentText] = match;
  const digits = integer + fraction;
  const exponent = Number(exponentText);
  return exponent < 0 ? `${sign}0.${"0".repeat(-exponent - 1)}${digits}` : sign + digits.padEnd(exponent + 1, "0");
}
function withDecimals(value, decimals) {
  const [integer, fraction = ""] = decimalText(value).split(".");
  return `${integer}.${fraction.padEnd(decimals, "0")}`;
}
function normalizeCommonPatch(input) {
  const patch = { ...input };
  const text = patch;
  for (const key of ["replayGainTrackRange", "replayGainAlbumRange", "replayGainReferenceLoudness"]) {
    const value = patch[key];
    if (value != null && (typeof value !== "number" || !Number.isFinite(value) || key !== "replayGainReferenceLoudness" && value < 0)) {
      throw new InvalidPatchError(`Invalid ${key}`);
    }
    if (typeof value === "number") {
      text[key] = decibelText(value);
    }
  }
  for (const key of [
    "replayGainTrackGain",
    "replayGainTrackPeak",
    "replayGainAlbumGain",
    "replayGainAlbumPeak"
  ]) {
    const value = patch[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const ratio = value;
      const isGain = /gain$/i.test(key);
      const number = isGain ? ratio.dB : ratio.ratio;
      if (!Number.isFinite(number)) {
        throw new InvalidPatchError(`Invalid ${key}`);
      }
      patch[key] = isGain ? decibelText(number) : peakText(number);
    }
  }
  if (patch.publishers !== void 0) {
    if (patch.labels === void 0) {
      patch.labels = patch.publishers;
    }
    delete patch.publishers;
  }
  if (patch.year !== void 0 && patch.date === void 0) {
    patch.date = patch.year === null ? null : String(patch.year);
  }
  if (patch.movement === null && patch.movementIndex === void 0 && patch.movementNumber === void 0 && patch.movementTotal === void 0) {
    patch.movementIndex = null;
  }
  for (const [number, total, pair] of [
    ["trackNumber", "trackTotal", "track"],
    ["discNumber", "discTotal", "disk"],
    ["movementNumber", "movementTotal", "movementIndex"]
  ]) {
    const no = patch[number];
    const of = patch[total];
    if (patch[pair] === null) {
      delete patch[number];
      delete patch[total];
      continue;
    }
    if (no === void 0 && of === void 0) {
      continue;
    }
    const merged = patch[pair] ?? {};
    const target = { ...merged };
    if (no !== void 0) {
      target.no = no;
    }
    if (of !== void 0) {
      target.of = of;
    }
    if (pair !== "movementIndex" && no === null && target.of === void 0) {
      (patch[canonicalNumberClears] ??= /* @__PURE__ */ new Set()).add(pair);
    }
    patch[pair] = target;
    delete patch[number];
    delete patch[total];
  }
  if (patch.replayGainTrackGainRatio !== void 0 && patch.replayGainTrackGain === void 0) {
    const ratio = patch.replayGainTrackGainRatio;
    if (ratio !== null && !(typeof ratio === "number" && Number.isFinite(ratio) && ratio > 0)) {
      throw new InvalidPatchError("Invalid replaygain_track_gain_ratio");
    }
    patch.replayGainTrackGain = ratio === null ? null : decibelText(ratioToDb(ratio));
  }
  if (patch.replayGainTrackPeakRatio !== void 0 && patch.replayGainTrackPeak === void 0) {
    const ratio = patch.replayGainTrackPeakRatio;
    if (ratio !== null && !(typeof ratio === "number" && Number.isFinite(ratio) && ratio >= 0)) {
      throw new InvalidPatchError("Invalid replaygain_track_peak_ratio");
    }
    patch.replayGainTrackPeak = ratio === null ? null : peakText(ratio);
  }
  return patch;
}
function commonText(value, field) {
  if (value === null) {
    return null;
  }
  const values2 = Array.isArray(value) ? value : [value];
  return values2.map((entry) => {
    if (typeof entry === "string") {
      return entry;
    }
    if (typeof entry === "boolean") {
      return entry ? "1" : "0";
    }
    if (typeof entry === "number" && Number.isFinite(entry)) {
      return String(entry);
    }
    throw new InvalidPatchError(`Invalid common field ${field}`);
  });
}
function structuredText(patch, format) {
  const fields = {};
  for (const key of ["replayGainTrackMinMax", "replayGainAlbumMinMax"]) {
    const value = patch[key];
    if (value !== void 0) {
      if (value !== null && (value.length !== 2 || value.some((n) => !Number.isSafeInteger(n)))) {
        throw new InvalidPatchError(`Invalid ${key}`);
      }
      fields[key] = value === null ? null : value.map(format === "mp3gain" ? unsigned : String).join(",");
    }
  }
  if (patch.replayGainUndo !== void 0) {
    const value = patch.replayGainUndo;
    if (value !== null && (!Number.isSafeInteger(value.leftChannel) || !Number.isSafeInteger(value.rightChannel) || value.wrap !== void 0 && typeof value.wrap !== "boolean")) {
      throw new InvalidPatchError("Invalid replaygain_undo");
    }
    fields.replayGainUndo = value === null ? null : format === "mp3gain" ? `${signed(value.leftChannel)},${signed(value.rightChannel)},${value.wrap ? "W" : "N"}` : `${value.leftChannel},${value.rightChannel}`;
  }
  return fields;
}
var canonicalNumberClears, decibelText, peakText, signed, unsigned;
var init_common = __esm({
  "node_modules/music-metadata/lib/write/mapping/common.js"() {
    init_Util();
    init_errors();
    canonicalNumberClears = /* @__PURE__ */ Symbol("canonicalNumberClears");
    decibelText = (dB) => `${withDecimals(dB, 2)} dB`;
    peakText = (ratio) => withDecimals(ratio, 6);
    signed = (n) => `${n < 0 ? "-" : "+"}${String(Math.abs(n)).padStart(3, "0")}`;
    unsigned = (n) => n < 0 ? `-${String(-n).padStart(2, "0")}` : String(n).padStart(3, "0");
  }
});

// node_modules/music-metadata/lib/write/core/bytes.js
function readUInt32LE(data2, offset) {
  ensureAvailable3(data2, offset, 4);
  return UINT32_LE.get(data2, offset);
}
function decodeUtf8(data2) {
  return textDecode(data2, "utf-8");
}
function decodeAscii(data2) {
  return textDecode(data2, "latin1");
}
function encodeUtf8(value) {
  return textEncode(value, "utf-8");
}
function concatBytes(...chunks) {
  let length = 0;
  for (const chunk of chunks) {
    length += chunk.length;
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
function ensureAvailable3(data2, offset, length) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0) {
    throw new InvalidFileError(`Invalid read range: offset=${offset}, length=${length}`);
  }
  if (offset + length > data2.length) {
    throw new InvalidFileError(`Unexpected end of data: need ${length} byte(s) at offset ${offset}, but only ${data2.length - offset} available`);
  }
}
var init_bytes = __esm({
  "node_modules/music-metadata/lib/write/core/bytes.js"() {
    init_lib2();
    init_lib3();
    init_errors();
  }
});

// node_modules/music-metadata/lib/write/core/chunks.js
async function writeBuffer(chunks, options = {}) {
  const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (options.dryRun) {
    return new Uint8Array(totalBytes);
  }
  const output = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    if (chunk instanceof Uint8Array) {
      output.set(chunk, offset);
    } else {
      const destination = output.subarray(offset, offset + chunk.length);
      const bytes = await chunk.source.read(chunk.offset, chunk.length, destination);
      if (bytes.length !== chunk.length) {
        throw new InvalidFileError(`Unexpected end of file: need ${chunk.length} byte(s) at offset ${chunk.offset}, but read ${bytes.length}`);
      }
      if (bytes.buffer !== output.buffer || bytes.byteOffset !== destination.byteOffset) {
        output.set(bytes, offset);
      }
    }
    offset += chunk.length;
  }
  return output;
}
var init_chunks = __esm({
  "node_modules/music-metadata/lib/write/core/chunks.js"() {
    init_errors();
  }
});

// node_modules/music-metadata/lib/lrc/LrcText.js
function lrcLine(ms, text) {
  return `[${lrcTime(ms)}]${text}`;
}
function lrcTime(ms) {
  const seconds = (ms % 6e4 / 1e3).toFixed(3).padStart(6, "0");
  return `${String(Math.floor(ms / 6e4)).padStart(2, "0")}:${seconds}`;
}
function combinedLrc(entry) {
  const { text, syncText } = entry;
  if (text === void 0 || syncText.length === 0 || (entry.timeStampFormat ?? 2) !== 2 || (entry.contentType ?? 1) !== 1) {
    return;
  }
  const lines = [];
  let index = 0;
  for (const line of text.split("\n")) {
    const timed = syncText[index];
    if (timed?.timestamp !== void 0 && timed.text === line) {
      lines.push(lrcLine(timed.timestamp, line));
      index++;
    } else {
      lines.push(line);
    }
  }
  if (index !== syncText.length) {
    return;
  }
  const lrc = lines.join("\n");
  let parsed;
  try {
    parsed = parseLrc(lrc);
  } catch {
    return;
  }
  const same = parsed.text === text && parsed.syncText.length === syncText.length && parsed.syncText.every((line, i) => line.text === syncText[i].text && line.timestamp === syncText[i].timestamp);
  return same ? lrc : void 0;
}
function entriesArePartsOfLines({ text: lyricsText2, syncText }) {
  if (!syncText.some((entry) => LINE_BREAK_AT_EDGE.test(entry.text))) {
    return false;
  }
  const lines = new Set(lyricsText2?.split(LINE_BREAK));
  const joined = syncText.map((entry) => entry.text).join("");
  if (joined.split(LINE_BREAK).every((line) => line === "" || lines.has(line))) {
    return true;
  }
  const severalWords = /\S[^\S\r\n]+\S/;
  const texts = [];
  for (const { text } of syncText) {
    if (text.trim() !== "") {
      texts.push(text);
    } else if (texts.length > 0) {
      texts[texts.length - 1] += text;
    }
  }
  return texts.filter((text) => severalWords.test(text)).length * 2 <= texts.length || texts.some((text, i) => i > 0 && (/^[^\S\r\n]/.test(text) || /[^\S\r\n]$/.test(texts[i - 1])));
}
function lyricsToLrc(lyrics, options = {}) {
  const { syncText } = lyrics;
  if (lyrics.timeStampFormat !== TimestampFormat.milliseconds || syncText.length === 0) {
    return;
  }
  const lines = [];
  const joinEntries = entriesArePartsOfLines(lyrics);
  let startsLine = true;
  for (const line of syncText) {
    const text = line.text.replace(/^(?:\r\n?|\n)/, "").replace(/(?:\r\n?|\n)$/, "").replace(/\r\n?|\n/g, " ");
    const time = line.timestamp;
    if (time === void 0 || !Number.isInteger(time) || time < 0 || time > maxLrcTime) {
      if (line.text.trim() === "") {
        if (/[\r\n]/.test(line.text)) {
          startsLine = true;
        } else if (joinEntries && !startsLine) {
          const last = lines[lines.length - 1];
          last.text += text;
          last.plain += text;
        }
        continue;
      }
      return;
    }
    if (options.wordTimes && WORD_TIME_TAG.test(text)) {
      return;
    }
    if (joinEntries && !startsLine && !/^[\r\n]/.test(line.text)) {
      const last = lines[lines.length - 1];
      if (options.wordTimes) {
        if (last.text === last.plain) {
          last.text = `<${lrcTime(last.time)}>${last.text}`;
        }
        last.text += `<${lrcTime(time)}>${text}`;
      } else {
        last.text += text;
      }
      last.plain += text;
    } else {
      lines.push({ time, text, plain: text });
    }
    startsLine = /[\r\n]$/.test(line.text);
  }
  if (lines.length === 0) {
    return;
  }
  const untimed = lyrics.text?.split(/\r\n?|\n/) ?? [];
  if (lines.some((line) => LEADING_TIME_TAG.test(line.plain)) || untimed.some((line) => LEADING_TIME_TAG.test(line.trim()))) {
    return;
  }
  const lrc = combinedLrc(lyrics);
  if (lrc !== void 0) {
    return lrc;
  }
  const output = [];
  let index = 0;
  for (const plain of untimed) {
    if (lines[index]?.plain === plain) {
      const line = lines[index++];
      output.push(lrcLine(line.time, line.text));
    } else {
      output.push(plain);
    }
  }
  return index === lines.length && index > 0 ? output.join("\n") : lines.map((line) => lrcLine(line.time, line.text)).join("\n");
}
function lrcToLyrics(lrc, options = {}) {
  return isLrc(lrc) ? parseLrc(lrc, void 0, void 0, options.wordTimes) : void 0;
}
var maxLrcTime, LEADING_TIME_TAG, WORD_TIME_TAG, LINE_BREAK, LINE_BREAK_AT_EDGE;
var init_LrcText = __esm({
  "node_modules/music-metadata/lib/lrc/LrcText.js"() {
    init_ID3v2Token();
    init_LyricsParser();
    maxLrcTime = 999 * 6e4 + 59999;
    LEADING_TIME_TAG = /^\uFEFF?[ \t]*\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?]/;
    WORD_TIME_TAG = /<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/;
    LINE_BREAK = /\r\n?|\n/;
    LINE_BREAK_AT_EDGE = /^[\r\n]|[\r\n]$/;
  }
});

// node_modules/music-metadata/lib/write/core/lyrics.js
function normalizeLyrics(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return value.length === 0 ? null : [{ text: value, syncText: [] }];
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? null : value.map((entry, index) => normalizeEntry(entry, index));
  }
  if (typeof value === "object") {
    return [normalizeEntry(value, 0)];
  }
  throw new InvalidPatchError("lyrics must be a string, a lyrics entry, an array of lyrics entries, or null");
}
function lyricsText(entry) {
  if (entry.text !== void 0) {
    return entry.text;
  }
  return entry.syncText.map((line) => line.text).join("\n");
}
function vorbisLrc(entry) {
  if (entry.timeStampFormat !== 2) {
    throw new InvalidPatchError("Vorbis synchronized lyrics require millisecond timestamps");
  }
  const lines = entry.syncText.map((line) => {
    if (line.timestamp === void 0) {
      throw new InvalidPatchError("Vorbis synchronized lyrics require millisecond timestamps");
    }
    if (/[\r\n]/.test(line.text)) {
      throw new InvalidPatchError("Vorbis synchronized lyrics line text must not contain CR or LF");
    }
    return lrcLine(line.timestamp, line.text);
  });
  return combinedLrc(entry) ?? lines.join("\n");
}
function storedLrc(entry, sources) {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    return;
  }
  const { text, syncText, timeStampFormat, contentType } = entry;
  if (typeof text !== "string" || !Array.isArray(syncText) || syncText.length === 0 || (timeStampFormat ?? 2) !== 2 || (contentType ?? 1) !== 1) {
    return;
  }
  return sources.find((source) => {
    let parsed;
    try {
      parsed = parseLrc(source);
    } catch {
      return false;
    }
    return parsed.text === text && parsed.syncText.length === syncText.length && parsed.syncText.every((line, i) => line.text === syncText[i]?.text && line.timestamp === syncText[i]?.timestamp);
  });
}
function matchSources(entries, lrcSources) {
  const sources = [...lrcSources];
  const matched = /* @__PURE__ */ new Map();
  const claim = (index, source) => {
    if (source) {
      matched.set(index, source);
      sources.splice(sources.indexOf(source), 1);
    }
  };
  const lyricsEntries = entries.map((entry) => typeof entry === "object" && entry !== null && !Array.isArray(entry) ? entry : void 0);
  lyricsEntries.forEach((entry, index) => {
    if (entry && !matched.has(index)) {
      const same = sources.filter((source) => (source.language ?? "") === (entry.language ?? "") && (source.descriptor ?? "") === (entry.descriptor ?? ""));
      const text = storedLrc(entry, same.map((source) => source.text));
      claim(index, same.find((source) => text !== void 0 && source.text === text));
    }
  });
  for (const entry of lyricsEntries) {
    const index = entry?.syncText?.length ? -1 : sources.findIndex((source) => source.text === entry?.text);
    if (index >= 0) {
      sources.splice(index, 1);
    }
  }
  lyricsEntries.forEach((entry, index) => {
    if (entry && !matched.has(index)) {
      const matches2 = sources.filter((source) => storedLrc(entry, [source.text]) !== void 0);
      claim(index, matches2.length === 1 ? matches2[0] : void 0);
    }
  });
  return matched;
}
function normalizeEntry(entry, index) {
  if (typeof entry === "string") {
    return { text: entry, syncText: [] };
  }
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    throw new InvalidPatchError(`lyrics[${index}] must be a string or a lyrics entry`);
  }
  const text = optionalString(entry.text, `lyrics[${index}].text`);
  const language = optionalString(entry.language, `lyrics[${index}].language`);
  const descriptor = optionalString(entry.descriptor, `lyrics[${index}].descriptor`);
  if (entry.contentType !== void 0 && !Number.isInteger(entry.contentType)) {
    throw new InvalidPatchError(`lyrics[${index}].contentType must be an integer`);
  }
  if (entry.timeStampFormat !== void 0 && !Number.isInteger(entry.timeStampFormat)) {
    throw new InvalidPatchError(`lyrics[${index}].timeStampFormat must be an integer`);
  }
  return {
    text,
    language,
    descriptor,
    contentType: entry.contentType,
    timeStampFormat: entry.timeStampFormat,
    syncText: normalizeSyncText(entry.syncText, index)
  };
}
function normalizeSyncText(value, index) {
  if (value === void 0) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new InvalidPatchError(`lyrics[${index}].syncText must be an array`);
  }
  return value.map((line, lineIndex) => {
    if (typeof line !== "object" || line === null || Array.isArray(line) || typeof line.text !== "string") {
      throw new InvalidPatchError(`lyrics[${index}].syncText[${lineIndex}] must have a text property`);
    }
    if (line.timestamp !== void 0 && (!Number.isInteger(line.timestamp) || line.timestamp < 0)) {
      throw new InvalidPatchError(`lyrics[${index}].syncText[${lineIndex}].timestamp must be a non-negative integer`);
    }
    return { text: line.text, timestamp: line.timestamp ?? void 0 };
  });
}
function optionalString(value, label) {
  if (value === void 0) {
    return void 0;
  }
  if (typeof value !== "string") {
    throw new InvalidPatchError(`${label} must be a string`);
  }
  return value;
}
var init_lyrics = __esm({
  "node_modules/music-metadata/lib/write/core/lyrics.js"() {
    init_LrcText();
    init_LyricsParser();
    init_errors();
  }
});

// node_modules/music-metadata/lib/write/core/patch.js
function textValues(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return [value];
  }
  if (!Array.isArray(value)) {
    throw new InvalidPatchError(`Expected a string, an array of strings, or null; got ${typeof value}`);
  }
  for (const entry of value) {
    if (typeof entry !== "string") {
      throw new InvalidPatchError(`Expected an array of strings; got ${typeof entry}`);
    }
  }
  return [...value];
}
function numberValue(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value === null) {
    return null;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new InvalidPatchError(`Expected a finite number; got '${String(value)}'`);
  }
  return parsed;
}
function normalizeComments(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return [{ text: value }];
  }
  const entries = Array.isArray(value) ? value : [value];
  return entries.map((entry) => {
    if (typeof entry === "string") {
      return { text: entry };
    }
    if (typeof entry !== "object" || entry === null || entry.text !== void 0 && typeof entry.text !== "string") {
      throw new InvalidPatchError("Each comment must be a string or an object with a text property");
    }
    return { ...entry, text: entry.text ?? "" };
  });
}
function groupCustomTags(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value !== null && !Array.isArray(value)) {
    throw new InvalidPatchError("customTags must be an array or null");
  }
  const tags = /* @__PURE__ */ new Map();
  for (const tag of value ?? []) {
    if (typeof tag?.name !== "string" || typeof tag.value !== "string") {
      throw new InvalidPatchError("Each custom tag requires a name and a value of type string");
    }
    if (tag.name.includes("\0") || tag.value.includes("\0")) {
      throw new InvalidPatchError("A custom tag cannot contain a null character");
    }
    const values2 = tags.get(tag.name);
    if (values2) {
      values2.push(tag.value);
    } else {
      tags.set(tag.name, [tag.value]);
    }
  }
  return tags;
}
function validateUrls(value) {
  if (value === void 0 || value === null) {
    return value;
  }
  if (!Array.isArray(value)) {
    throw new InvalidPatchError("urls must be an array or null");
  }
  const seen = /* @__PURE__ */ new Set();
  const links = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      throw new InvalidPatchError(`Each URL requires a type of ${[...urlTypeNames].join(", ")}`);
    }
    const link = { type: entry.type, url: entry.url, description: entry.description };
    if (!urlTypeNames.has(link.type)) {
      throw new InvalidPatchError(`Each URL requires a type of ${[...urlTypeNames].join(", ")}`);
    }
    if (typeof link.url !== "string" || link.url.includes("\0") || /[^\u0000-\u00ff]/.test(link.url)) {
      throw new InvalidPatchError("A URL must be a string of Latin-1 characters without a null character");
    }
    const { description } = link;
    if (description !== void 0 && (typeof description !== "string" || description.includes("\0"))) {
      throw new InvalidPatchError("A URL description must be a string without a null character");
    }
    if (link.type !== "user" && description) {
      throw new InvalidPatchError("Only a URL of type user has a description");
    }
    if (link.type !== "user" && link.url === "") {
      throw new InvalidPatchError(`A URL of type ${link.type} cannot be empty`);
    }
    const key = singleUrlTypes.has(link.type) ? link.type : link.type === "user" ? `user:${description ?? ""}` : `${link.type}:${link.url}`;
    if (seen.has(key)) {
      throw new InvalidPatchError(link.type === "user" ? "Each URL of type user requires a different description" : `Duplicate URL of type ${link.type}`);
    }
    seen.add(key);
    links.push(link);
  }
  return links;
}
function validatePictures(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value === null) {
    return null;
  }
  if (!Array.isArray(value)) {
    throw new InvalidPatchError("picture must be an array of pictures or null");
  }
  return Array.from(value, (picture, index) => {
    if (typeof picture !== "object" || picture === null) {
      throw new InvalidPatchError(`picture[${index}] must be an object`);
    }
    const format = picture.format;
    if (typeof format !== "string" || format.length === 0) {
      throw new InvalidPatchError(`picture[${index}].format must be a non-empty string`);
    }
    const data2 = picture.data;
    if (!(data2 instanceof Uint8Array)) {
      throw new InvalidPatchError(`picture[${index}].data must be a Uint8Array`);
    }
    return { ...picture, format, data: data2 };
  });
}
function normalizeNumberPair(value, label) {
  if (value === void 0 || value === null) {
    return value;
  }
  if (typeof value !== "object") {
    throw new InvalidPatchError(`${label} must be an object with no/of properties, or null`);
  }
  const result = {};
  if (value.no !== void 0) {
    result.no = requireNonNegativeIntegerOrNull(value.no, `${label}.no`);
  }
  if (value.of !== void 0) {
    result.of = requireNonNegativeIntegerOrNull(value.of, `${label}.of`);
  }
  return result;
}
function requireNonNegativeIntegerOrNull(value, label) {
  if (value === null) {
    return null;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new InvalidPatchError(`${label} must be a non-negative integer or null`);
  }
  return value;
}
var singleUrlTypes, urlTypeNames;
var init_patch = __esm({
  "node_modules/music-metadata/lib/write/core/patch.js"() {
    init_errors();
    singleUrlTypes = /* @__PURE__ */ new Set(["audioFile", "audioSource", "radioStation", "payment", "publisher"]);
    urlTypeNames = /* @__PURE__ */ new Set([
      "commercial",
      "audioFile",
      "audioSource",
      "radioStation",
      "payment",
      "publisher",
      "user"
    ]);
  }
});

// node_modules/music-metadata/lib/write/id3v2/frames.js
function fromV23Flags(flags) {
  return v23Flags.reduce((result, [v23, v24]) => flags & v23 ? result | v24 : result, 0);
}
function toV23Flags(flags) {
  return v23Flags.reduce((result, [v23, v24]) => flags & v24 ? result | v23 : result, 0);
}
function syncSafe(data2, offset) {
  if (offset + 4 > data2.length || data2.subarray(offset, offset + 4).some((byte) => byte > 127)) {
    throw new InvalidFileError("Invalid ID3 sync-safe integer");
  }
  return UINT32SYNCSAFE.get(data2, offset);
}
function encodeFrame(frame, version = 4) {
  const writer = new TokenWriter(10 + frame.data.length);
  writer.writeBuffer(textEncode(frame.id, "latin1"));
  writer.writeToken(version === 3 ? UINT32_BE : UINT32SYNCSAFE, frame.data.length);
  writer.writeToken(UINT16_BE, version === 3 ? toV23Flags(frame.flags) : frame.flags);
  writer.writeBuffer(frame.data);
  return writer.toUint8Array();
}
function decodeFrameData(frame) {
  if (frame.flags & 76) {
    throw new UnsupportedFeatureError(`Cannot identify flagged ${frame.id} frames safely`);
  }
  const data2 = frame.flags & 2 ? ID3v2Parser.removeUnsyncBytes(Uint8Array.from(frame.data)) : frame.data;
  if (frame.flags & 1) {
    syncSafe(data2, 0);
    return data2.subarray(4);
  }
  return data2;
}
function decodeText(data2) {
  const encoding = data2[0];
  const bytes = data2.subarray(1);
  switch (encoding) {
    case 0:
      return textDecode(bytes, "latin1");
    case 1:
      return decodeUtf16Strings(bytes, "utf-16le", false);
    case 2:
      return decodeUtf16Strings(bytes, "utf-16be", false);
    case 3:
      return textDecode(bytes, "utf-8");
    default:
      throw new InvalidFileError("Invalid ID3 text encoding");
  }
}
function toV23Body(id, data2) {
  if (v24Frames.has(id)) {
    return;
  }
  const isText = id.startsWith("T");
  if (!(isText || ["WXXX", "GEOB", "USER", "OWNE", "COMR"].includes(id)) || data2[0] < 2) {
    return data2;
  }
  const utf16 = (text) => join(Uint8Array.of(255, 254), textEncode(text, "utf-16le"));
  if (isText) {
    return join(Uint8Array.of(1), utf16(decodeText(data2)));
  }
  if (id !== "GEOB") {
    return;
  }
  const encoding = data2[0] === 2 ? "utf-16be" : "utf8";
  const mimeEnd = findZero(data2.subarray(1), "latin1") + 2;
  const parts = [Uint8Array.of(1), data2.subarray(1, mimeEnd)];
  let rest = data2.subarray(mimeEnd);
  for (let n = 0; n < 2; n++) {
    const end = findZero(rest, encoding);
    parts.push(utf16(decodeText(join(data2.subarray(0, 1), rest.subarray(0, end)))), Uint8Array.of(0, 0));
    rest = rest.subarray(end + (encoding === "utf8" ? 1 : 2));
  }
  return join(...parts, rest);
}
function utf8(value) {
  if (typeof value !== "string" || value.includes("\0")) {
    throw new InvalidPatchError("ID3 text must be a string without NUL characters");
  }
  return textEncode(value, "utf-8");
}
function latin(value) {
  if (typeof value !== "string" || value.includes("\0") || [...value].some((c) => c.charCodeAt(0) > 255)) {
    throw new InvalidPatchError("ID3 identifier must be Latin-1 without NUL characters");
  }
  return textEncode(value, "latin1");
}
function join(...parts) {
  const writer = new TokenWriter();
  for (const part of parts) {
    writer.writeBuffer(part);
  }
  return writer.toUint8Array();
}
function makeFrames(key, value, textEncoding = "utf-8", version = 4, separator) {
  if (!codecs[textEncoding]) {
    throw new InvalidPatchError(`Unsupported ID3 text encoding: ${textEncoding}`);
  }
  const codec = codecs[version === 3 ? "utf-16" : textEncoding];
  const { encoding, text, terminator } = codec;
  const [id, ...descriptionParts] = key.split(":");
  if (!id || !/^[A-Z0-9]{4}$/.test(id)) {
    throw new InvalidPatchError(`Invalid ID3 frame ID: ${key}`);
  }
  if (descriptionParts.length && id !== "TXXX" && id !== "WXXX") {
    throw new InvalidPatchError("Only TXXX and WXXX accept a description in the frame key");
  }
  const description = descriptionParts.join(":");
  if (value === null || Array.isArray(value) && value.length === 0) {
    return [];
  }
  if (value instanceof Uint8Array) {
    return [{ id, flags: 0, data: value }];
  }
  if (version === 3 && v24Frames.has(id)) {
    throw new UnsupportedFeatureError(`${id} requires ID3v2.4; use a v2.3 frame ID or a raw body`);
  }
  const values2 = Array.isArray(value) ? value : [value];
  if (id.startsWith("T") && id !== "TIPL" && id !== "TMCL") {
    const strings = values2.map(text);
    const joinWith = isSeparatedList(id, description) ? separator : "\0";
    if (version === 3 && values2.length > 1) {
      if (!joinWith) {
        throw new InvalidPatchError(`Writing several ${key} values to ID3v2.3 requires id3v23Separator`);
      }
      const read2 = values2.join(joinWith).split(joinWith);
      if (read2.length !== values2.length || read2.some((value2, index) => value2 !== values2[index])) {
        throw new InvalidPatchError(`ID3v2.3 ${key} values cannot contain the separator '${joinWith}'`);
      }
    }
    const payload = version === 3 ? join(Uint8Array.of(255, 254), textEncode(values2.join(joinWith), "utf-16le")) : join(...strings.flatMap((s, i) => i ? [terminator, s] : [s]));
    return [
      {
        id,
        flags: 0,
        data: id === "TXXX" ? join(encoding, text(description), terminator, payload) : join(encoding, payload)
      }
    ];
  }
  return values2.map((value2) => {
    if (value2 instanceof Uint8Array) {
      return { id, flags: 0, data: value2 };
    }
    let data2;
    if (["APIC", "COMM", "USLT", "SYLT", "UFID", "POPM", "TIPL", "TMCL", "IPLS"].includes(id) && (typeof value2 !== "object" || value2 === null || Array.isArray(value2))) {
      throw new InvalidPatchError(`${id} requires a structured native value`);
    }
    const object = value2;
    switch (id) {
      case "APIC": {
        if (!object || !(object.data instanceof Uint8Array)) {
          throw new InvalidPatchError("APIC requires picture data");
        }
        const format = normalizePictureMimeType(String(object.format));
        const empty = utf8(object.description ?? "").length === 0;
        data2 = join(empty ? zero : encoding, latin(format), zero, Uint8Array.of(pictureTypeToNumber(object.type)), empty ? zero : join(text(object.description), terminator), object.data);
        break;
      }
      case "COMM":
      case "USLT": {
        if (!object) {
          throw new InvalidPatchError(`${id} requires text`);
        }
        const language = object.language ?? "XXX";
        if (typeof language !== "string" || !/^[a-zA-Z]{3}$/.test(language)) {
          throw new InvalidPatchError("Invalid ID3 language");
        }
        data2 = join(encoding, latin(language), text(object.descriptor ?? ""), terminator, text(object.text));
        break;
      }
      case "SYLT": {
        const language = object.language ?? "XXX";
        const format = object.timeStampFormat;
        const contentType = object.contentType;
        if (typeof language !== "string" || !/^[a-zA-Z]{3}$/.test(language) || ![1, 2].includes(Number(format)) || !Number.isInteger(contentType) || Number(contentType) < 0 || Number(contentType) > (version === 3 ? 6 : 8) || !Array.isArray(object.syncText)) {
          throw new InvalidPatchError("Invalid synchronized lyrics");
        }
        const parts = [
          encoding,
          latin(language),
          Uint8Array.of(Number(format), Number(contentType)),
          text(object.descriptor ?? ""),
          terminator
        ];
        for (const line of object.syncText) {
          if (!Number.isInteger(line.timestamp) || line.timestamp < 0 || line.timestamp > 4294967295) {
            throw new InvalidPatchError("Invalid lyric timestamp");
          }
          const timestamp = new Uint8Array(4);
          UINT32_BE.put(timestamp, 0, line.timestamp);
          parts.push(text(line.text), terminator, timestamp);
        }
        data2 = join(...parts);
        break;
      }
      case "PCNT": {
        const counter = Number(value2);
        if (!Number.isSafeInteger(counter) || counter < 0) {
          throw new InvalidPatchError("Invalid play counter");
        }
        let n = BigInt(counter);
        const bytes = [];
        do {
          bytes.unshift(Number(n & 255n));
          n >>= 8n;
        } while (n || bytes.length < 4);
        data2 = Uint8Array.from(bytes);
        break;
      }
      case "PCST":
        data2 = Uint8Array.of(0, ...String(value2) === "1" ? [] : [48]);
        break;
      case "MVNM":
      case "MVIN":
        data2 = join(encoding, text(value2));
        break;
      case "UFID": {
        if (!object || !(object.identifier instanceof Uint8Array) || object.identifier.length > 64) {
          throw new InvalidPatchError("UFID requires at most 64 identifier bytes");
        }
        data2 = join(latin(object.owner_identifier), zero, object.identifier);
        break;
      }
      case "POPM": {
        if (!object || !Number.isInteger(object.rating) || Number(object.rating) < 0 || Number(object.rating) > 255) {
          throw new InvalidPatchError("POPM rating must be between 0 and 255");
        }
        const counter = object.counter ?? 0;
        if (!Number.isSafeInteger(counter) || Number(counter) < 0 || Number(counter) > 4294967295) {
          throw new InvalidPatchError("POPM counter must be an unsigned 32-bit integer");
        }
        const bytes = new Uint8Array(4);
        UINT32_BE.put(bytes, 0, Number(counter));
        data2 = join(latin(object.email ?? ""), zero, Uint8Array.of(Number(object.rating)), bytes);
        break;
      }
      case "TIPL":
      case "TMCL":
      case "IPLS": {
        if (!object || typeof object !== "object") {
          throw new InvalidPatchError(`${id} requires a role map`);
        }
        const pairs = [];
        const legacyPairs = [];
        for (const [role, people] of Object.entries(object)) {
          if (!Array.isArray(people)) {
            throw new InvalidPatchError("ID3 role values must be arrays");
          }
          for (const person of people) {
            utf8(person);
            legacyPairs.push(role, person);
            pairs.push(text(role), terminator, text(person), terminator);
          }
        }
        data2 = version === 3 ? join(encoding, Uint8Array.of(255, 254), textEncode(legacyPairs.join("\0"), "utf-16le"), terminator) : join(encoding, ...pairs);
        break;
      }
      default:
        if (!id.startsWith("W")) {
          throw new UnsupportedFeatureError(`Writing ${id} requires a raw Uint8Array body`);
        }
        data2 = id === "WXXX" ? join(encoding, text(description), terminator, latin(value2)) : latin(value2);
    }
    return { id, flags: 0, data: data2 };
  });
}
var v23Flags, v24Frames, zero, codecs;
var init_frames = __esm({
  "node_modules/music-metadata/lib/write/id3v2/frames.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_Util();
    init_FrameParser();
    init_ID3v2Parser();
    init_flac();
    init_id3v2();
    init_errors();
    v23Flags = [
      [32768, 16384],
      [16384, 8192],
      [8192, 4096],
      [128, 8],
      [64, 4],
      [32, 64]
    ];
    v24Frames = /* @__PURE__ */ new Set([
      "ASPI",
      "EQU2",
      "RVA2",
      "SEEK",
      "SIGN",
      "TDEN",
      "TDOR",
      "TDRC",
      "TDRL",
      "TDTG",
      "TIPL",
      "TMCL",
      "TMOO",
      "TPRO"
    ]);
    zero = Uint8Array.of(0);
    codecs = {
      "utf-8": { encoding: Uint8Array.of(3), text: utf8, terminator: zero },
      // Each string starts with a byte order mark, as ID3v2.4 requires for encoding 1
      "utf-16": {
        encoding: Uint8Array.of(1),
        text: (value) => {
          utf8(value);
          return join(Uint8Array.of(255, 254), textEncode(value, "utf-16le"));
        },
        terminator: Uint8Array.of(0, 0)
      }
    };
  }
});

// node_modules/music-metadata/lib/write/id3v2/chapters.js
function milliseconds(value, timeScale) {
  const time = typeof value === "number" ? Math.round(value * 1e3 / timeScale) : Number.NaN;
  if (!Number.isInteger(time) || time < 0 || time > 4294967295) {
    throw new InvalidPatchError("ID3 chapter times must be between 0 and 4294967295 milliseconds");
  }
  return time;
}
function elementId2(id) {
  if (id === "" || id.includes("\0") || [...id].some((char) => char.charCodeAt(0) > 255)) {
    throw new InvalidPatchError("An ID3 chapter id must be Latin-1 text without NUL characters");
  }
  return textEncode(`${id}\0`, "latin1");
}
function body(...parts) {
  const writer = new TokenWriter();
  for (const part of parts) {
    writer.writeBuffer(part);
  }
  return writer.toUint8Array();
}
function makeChapterFrames(chapters, textEncoding, version = 4) {
  if (!Array.isArray(chapters) || chapters.length > maxChapters) {
    throw new InvalidPatchError("ID3 chapters must be an array of at most 255 chapters");
  }
  const used = /* @__PURE__ */ new Set();
  for (const chapter of chapters) {
    if (chapter === null || typeof chapter !== "object") {
      throw new InvalidPatchError("Invalid ID3 chapter");
    }
    if (chapter.id !== void 0) {
      if (typeof chapter.id !== "string" || used.has(chapter.id)) {
        throw new InvalidPatchError("ID3 chapter ids must be unique strings");
      }
      used.add(chapter.id);
    }
  }
  const unusedId = (prefix, start) => {
    let id = prefix;
    for (let number = start; used.has(id); ++number) {
      id = `${prefix}${number}`;
    }
    used.add(id);
    return id;
  };
  const ids = [];
  const frames = chapters.map((chapter, index) => {
    const timeScale = chapter.timeScale ?? 1;
    if (typeof timeScale !== "number" || !(timeScale > 0) || !Number.isFinite(timeScale)) {
      throw new InvalidPatchError("Invalid chapter time scale");
    }
    const start = milliseconds(chapter.start, timeScale);
    const next = chapters[index + 1];
    if (chapter.end === void 0 && !next) {
      throw new InvalidPatchError("The last ID3 chapter requires an end");
    }
    const end = chapter.end === void 0 ? milliseconds(next.start, next.timeScale ?? 1) : milliseconds(chapter.end, timeScale);
    if (end < start) {
      throw new InvalidPatchError("An ID3 chapter cannot end before it starts");
    }
    if (typeof chapter.title !== "string") {
      throw new InvalidPatchError("An ID3 chapter title must be a string");
    }
    const id = chapter.id ?? unusedId(`chp${index}`, 1);
    ids.push(id);
    const times = new Uint8Array(16);
    UINT32_BE.put(times, 0, start);
    UINT32_BE.put(times, 4, end);
    UINT32_BE.put(times, 8, noOffset);
    UINT32_BE.put(times, 12, noOffset);
    const embedded = [
      ...chapter.title === "" ? [] : makeFrames("TIT2", chapter.title, textEncoding, version),
      ...chapter.url ? makeFrames(`WXXX:${chapter.url.description ?? ""}`, chapter.url.url, textEncoding, version) : [],
      ...chapter.image ? makeFrames("APIC", chapter.image, textEncoding, version) : []
    ];
    const encoded = embedded.map((frame) => encodeFrame(frame, version));
    return { id: "CHAP", flags: 0, data: body(elementId2(id), times, ...encoded) };
  });
  if (frames.length === 0) {
    return [];
  }
  const contents = {
    id: "CTOC",
    flags: 0,
    // Top-level and ordered
    data: body(elementId2(unusedId("toc", 1)), Uint8Array.of(3, ids.length), ...ids.map(elementId2))
  };
  return [contents, ...frames];
}
var maxChapters, noOffset;
var init_chapters = __esm({
  "node_modules/music-metadata/lib/write/id3v2/chapters.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_errors();
    init_frames();
    maxChapters = 255;
    noOffset = 4294967295;
  }
});

// node_modules/music-metadata/lib/write/mapping/fields.js
function nativeAliases(tagMap2) {
  const aliases3 = /* @__PURE__ */ new Map();
  for (const [key, field] of Object.entries(tagMap2)) {
    if (field !== void 0) {
      aliases3.set(field, [...aliases3.get(field) ?? [], key]);
    }
  }
  return aliases3;
}
function textFieldName(tagMap2, preferred) {
  const aliases3 = nativeAliases(tagMap2);
  return (field) => {
    const names = aliases3.get(field);
    const name = preferred[field] ?? (names?.length === 1 ? names[0] : void 0);
    if (!name) {
      throw new Error(`Missing canonical text field for ${field}`);
    }
    return name;
  };
}
var EXTRA_COMMON_FIELDS;
var init_fields = __esm({
  "node_modules/music-metadata/lib/write/mapping/fields.js"() {
    EXTRA_COMMON_FIELDS = [
      "mbComposerId",
      "mbOriginalArtistId",
      "mbOriginalReleaseId",
      "directors",
      "originalFilename",
      "itunesCddb1",
      "replayGainAlbumRange",
      "replayGainTrackRange",
      "replayGainReferenceLoudness",
      "albumSort",
      "titleSort",
      "work",
      "composerSort",
      "djMixers",
      "description",
      "longDescription",
      "discSubtitle",
      "compilation",
      "tvShow",
      "tvShowSort",
      "tvSeason",
      "tvEpisode",
      "tvEpisodeId",
      "tvNetwork",
      "podcast",
      "podcastUrl",
      "language",
      "license",
      "encodedBy",
      "encoderSettings",
      "gapless",
      "mbTrmId",
      "mbDiscId",
      "acoustIdFingerprint",
      "musicIpPuid",
      "musicIpFingerprint",
      "averageLevel",
      "peakLevel",
      "originalAlbum",
      "originalArtist",
      "discogsArtistId",
      "discogsReleaseId",
      "discogsLabelId",
      "discogsMasterReleaseId",
      "discogsVotes",
      "discogsRating",
      "key",
      "categories",
      "hdVideo",
      "keywords",
      "movement",
      "podcastId",
      "showMovement",
      "stik",
      "playCounter"
    ];
  }
});

// node_modules/music-metadata/lib/write/mapping/id3v2.js
function previousNumberPair(frames, id) {
  let no;
  let of;
  for (const frame of frames) {
    if (frame.id === id) {
      const [number, total] = decodeText(decodeFrameData(frame)).split("\0")[0].split("/");
      no = Number.parseInt(number, 10) ? number : no;
      of ||= Number.parseInt(total, 10) ? total : void 0;
    }
  }
  return [no, of];
}
function ratingFrames(frames, ratings) {
  const existing = /* @__PURE__ */ new Map();
  for (const frame of frames) {
    if (frame.id !== "POPM") {
      continue;
    }
    if (frame.flags & 79) {
      throw new UnsupportedFeatureError("Cannot edit flagged POPM frames");
    }
    const end = frame.data.indexOf(0);
    if (end < 0 || end + 1 >= frame.data.length) {
      throw new InvalidFileError("Malformed POPM frame");
    }
    existing.set(textDecode(frame.data.subarray(0, end), "latin1"), frame.data);
  }
  return ratings.map(({ source = "", rating }) => {
    if (rating !== void 0 && (!Number.isFinite(rating) || rating < 0 || rating > 1)) {
      throw new InvalidPatchError("rating must be between 0 and 1");
    }
    const score = rating === void 0 ? 0 : Math.round(rating * 254) + 1;
    const body2 = existing.get(source)?.slice();
    if (!body2) {
      return { email: source, rating: score, counter: 0 };
    }
    body2[body2.indexOf(0) + 1] = score;
    return body2;
  });
}
function userTextId(description) {
  return description ? `TXXX:${description}` : "TXXX";
}
function isCustomFrame(frame) {
  if (frame.id !== "TXXX") {
    return false;
  }
  try {
    return isCustomTextFrame(userTextId(decodeText(decodeFrameData(frame)).split("\0")[0]));
  } catch {
    return false;
  }
}
function replaceUrls(frames, urls, textEncoding, version) {
  const replacement = urls.flatMap((link) => makeFrames(link.type === "user" ? `WXXX:${link.description ?? ""}` : urlFrameIds[link.type], link.url, textEncoding, version));
  const isUrlFrame = (frame) => urlFrames.has(frame.id);
  const retained = frames.filter((frame) => !isUrlFrame(frame));
  const index = frames.findIndex(isUrlFrame);
  retained.splice(index < 0 ? retained.length : index, 0, ...replacement);
  frames.splice(0, frames.length, ...retained);
}
function replaceCustomTags(frames, tags, textEncoding, version) {
  const replacement = [];
  for (const [name, values2] of tags) {
    if (!isCustomTextFrame(userTextId(name))) {
      throw new InvalidPatchError(`Custom tag ${name} is read as another common tag`);
    }
    replacement.push(...makeFrames(`TXXX:${name}`, values2, textEncoding, version));
  }
  const retained = frames.filter((frame) => !isCustomFrame(frame));
  const index = frames.findIndex(isCustomFrame);
  retained.splice(index < 0 ? retained.length : index, 0, ...replacement);
  frames.splice(0, frames.length, ...retained);
}
function writeV23Date(key, values2, replace, withYear = true) {
  if (values2 && values2.length !== 1) {
    throw new InvalidPatchError(`ID3v2.3 ${key} holds one value`);
  }
  const date = values2?.[0];
  if (date) {
    const match = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01])(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?)?)?)?$/.exec(date);
    const year = Number(match?.[1]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (!match || match[3] && Number(match[3]) > days[Number(match[2]) - 1]) {
      throw new InvalidPatchError(`Invalid ID3v2.3 ${key}; expected an ISO date`);
    }
  }
  if (key === "date") {
    replace("TYER", date ? date.slice(0, 4) : null);
    replace("TDAT", date && date.length >= 10 ? date.slice(8, 10) + date.slice(5, 7) : null);
    replace("TIME", date && date.length >= 16 ? date.slice(11, 13) + date.slice(14, 16) : null);
    replace("TXXX:DISCOGS_RELEASED", date && date.length !== 4 && date.length !== 10 && date.length !== 16 ? date : null);
    replace("TDRC", null);
  } else {
    if (withYear) {
      replace("TORY", date ? date.slice(0, 4) : null);
    }
    replace("TXXX:DISCOGS_DATE", date ?? null);
    replace("TDOR", null);
  }
}
function applyId3Patch(frames, patch, replace, textEncoding, version = 4, separator, replacedLyrics = []) {
  const replaceText = (key, value) => {
    const textFrame = version === 3 ? v23TextFrames[key] : void 0;
    if (textFrame) {
      replace(key, null);
    }
    replace(textFrame ?? key, value);
  };
  const peopleId = version === 3 ? "IPLS" : "TIPL";
  const make = (key, value) => makeFrames(key, value, textEncoding, version);
  let originalYearOfDate = true;
  if (version === 3 && patch.originalDate !== void 0 && patch.originalYear === void 0) {
    const [year] = frameValues(frames, "TORY");
    originalYearOfDate = userText(frames, "ORIGINALYEAR") === void 0 && (year === void 0 || year === userText(frames, "DISCOGS_DATE")?.slice(0, 4));
  }
  for (const [key, aliases3] of Object.entries(readAliases)) {
    if (patch[key] !== void 0) {
      for (const alias of aliases3) {
        replace(alias, null);
      }
    }
  }
  if (patch.chapters !== void 0) {
    for (let i = frames.length - 1; i >= 0; i--) {
      if (frames[i].id === "CHAP" || frames[i].id === "CTOC") {
        frames.splice(i, 1);
      }
    }
    frames.push(...makeChapterFrames(patch.chapters ?? [], textEncoding, version));
  }
  for (const key of EXTRA_COMMON_FIELDS) {
    if (patch[key] !== void 0) {
      if (key === "djMixers" || key === "gapless") {
        continue;
      }
      if (key === "averageLevel" || key === "peakLevel") {
        const value = patch[key];
        const owner = key === "averageLevel" ? "AverageLevel" : "PeakLevel";
        const prefix = textEncode(`${owner}\0`, "latin1");
        const prefixes = key === "peakLevel" ? [prefix, textEncode("PeakValue\0", "latin1")] : [prefix];
        if (value !== null && (!Number.isInteger(value) || value < 0 || value > 4294967295)) {
          throw new InvalidPatchError(`Invalid ${key}`);
        }
        for (let i = frames.length - 1; i >= 0; i--) {
          const frame = frames[i];
          if (frame.id === "PRIV" && prefixes.some((owner2) => owner2.every((byte, index) => frame.data[index] === byte))) {
            frames.splice(i, 1);
          }
        }
        if (value !== null) {
          const data2 = new Uint8Array(prefix.length + 4);
          data2.set(prefix);
          new DataView(data2.buffer).setUint32(prefix.length, value, true);
          frames.push({ id: "PRIV", flags: 0, data: data2 });
        }
        continue;
      }
      if (key === "license") {
        replace("TXXX:LICENSE", null);
      }
      const values2 = commonText(patch[key], key);
      replaceText(frameName(key), values2);
    }
  }
  if (patch.artists !== void 0) {
    replace("TXXX:DISCOGS_ARTISTS", null);
    replace("TXXX:DISCOGS_ARTIST_NAME", null);
  }
  if (patch.albumArtists !== void 0) {
    replace("TXXX:DISCOGS_ALBUM_ARTISTS", null);
  }
  if (patch.date !== void 0) {
    for (const id of ["TYER", "TDAT", "TIME", "TRDA"]) {
      replace(id, null);
    }
  }
  for (const role of artistRoles) {
    if (patch[role.singular] !== void 0 || patch[role.plural] !== void 0) {
      writeArtists(frames, patch, replace, role, version, separator);
    }
  }
  for (const key of textFields) {
    const value = patch[key];
    if (value !== void 0) {
      const values2 = textValues(value);
      if (version === 3 && (key === "date" || key === "originalDate")) {
        writeV23Date(key, values2 ?? null, replace, originalYearOfDate);
      } else {
        replaceText(frameName(key), values2);
      }
    }
  }
  if (patch["performer:instrument"] !== void 0) {
    replace("TXXX:PERFORMER", null);
    replace("TXXX:PERFORMER:INSTRUMENT", null);
    const performers = commonText(patch["performer:instrument"], "performer:instrument") ?? [];
    if (version === 3) {
      const people = involvedPeople(frames, peopleId, version, separator);
      const production = /* @__PURE__ */ Object.create(null);
      for (const [name, values2] of people) {
        if (productionRoles.has(name.toLowerCase())) {
          production[name] = values2;
        }
      }
      if (Object.keys(production).length < people.size) {
        replace(peopleId, Object.keys(production).length ? production : null);
      }
      replace("TXXX:PERFORMER:INSTRUMENT", performers.length ? performers : null);
    } else {
      replace("TMCL", musicianCredits(performers));
    }
  }
  for (const [key, value] of Object.entries(structuredText(patch, "mp3gain"))) {
    replaceText(frameName(key), value);
  }
  if (patch.movementIndex !== void 0) {
    const pair = normalizeNumberPair(patch.movementIndex, "movementIndex");
    const previous = pair === null || pair?.no !== void 0 && pair.of !== void 0 ? [] : previousNumberPair(frames, "MVIN");
    replace("MVIN", pair === null ? null : `${pair?.no === void 0 ? previous[0] ?? "" : pair.no ?? ""}/${pair?.of === void 0 ? previous[1] ?? "" : pair.of ?? ""}`);
  }
  for (const [key, frame] of [
    ["bpm", "TBPM"],
    ["originalYear", "TXXX:originalyear"]
  ]) {
    const value = patch[key];
    if (value !== void 0) {
      if (value !== null && !Number.isFinite(Number(value))) {
        throw new InvalidPatchError(`Invalid ${key}`);
      }
      if (version === 3 && key === "originalYear") {
        if (value !== null && (!Number.isInteger(value) || value < 0 || value > 9999)) {
          throw new InvalidPatchError("ID3v2.3 originalYear must be a four-digit year");
        }
        replace(frame, null);
        replace("TORY", value === null ? null : String(value).padStart(4, "0"));
        continue;
      }
      replace(frame, value === null ? null : String(value));
    }
  }
  for (const [key, id] of [
    ["track", "TRCK"],
    ["disk", "TPOS"]
  ]) {
    const pair = normalizeNumberPair(patch[key], key);
    if (pair === void 0) {
      continue;
    }
    if (pair === null) {
      replace(id, null);
      continue;
    }
    if (frames.some((frame) => frame.id === id && frame.flags & 79)) {
      throw new UnsupportedFeatureError(`Cannot edit flagged ${id}`);
    }
    const previous = pair.no !== void 0 && pair.of !== void 0 ? [] : previousNumberPair(frames, id);
    const no = pair.no === void 0 ? previous[0] : pair.no;
    const of = pair.of === void 0 ? previous[1] : pair.of;
    replace(id, no == null && of == null ? null : `${no ?? ""}${of == null ? "" : `/${of}`}`);
  }
  const customTags = groupCustomTags(patch.customTags);
  if (customTags) {
    replaceCustomTags(frames, customTags, textEncoding, version);
  }
  const urls = validateUrls(patch.urls);
  if (urls !== void 0) {
    replaceUrls(frames, urls ?? [], textEncoding, version);
  }
  if (patch.comments !== void 0) {
    const comments = normalizeComments(patch.comments);
    const cddbComment = comments?.findLast((comment) => comment.descriptor === "iTunes_CDDB_1");
    const retainCddb = patch.itunesCddb1 === void 0 && !cddbComment;
    const retainGapless = patch.gapless === void 0 && !comments?.some((comment) => comment.descriptor === "iTunPGAP");
    if (patch.itunesCddb1 === void 0 && cddbComment) {
      replace("TXXX:iTunes_CDDB_1", cddbComment.text ?? "");
    }
    const retainedComments = frames.filter((frame) => {
      if (frame.id !== "COMM") {
        return false;
      }
      try {
        return retainCddb && isCddbComment(frame) || retainGapless && commentDescriptor(frame) === "iTunPGAP";
      } catch (error) {
        if (!(error instanceof InvalidFileError || error instanceof UnsupportedFeatureError)) {
          throw error;
        }
        return true;
      }
    });
    replace("COMM", comments);
    frames.push(...retainedComments);
  }
  if (patch.gapless !== void 0) {
    replace("TXXX:GAPLESS", null);
    for (let i = frames.length - 1; i >= 0; i--) {
      if (hasCommentDescriptor(frames[i], "iTunPGAP")) {
        frames.splice(i, 1);
      }
    }
    const gapless = commonText(patch.gapless, "gapless");
    if (gapless) {
      frames.push(...make("COMM", { language: "eng", descriptor: "iTunPGAP", text: gapless[0] }));
    }
  }
  if (patch.itunesCddb1 !== void 0) {
    const values2 = commonText(patch.itunesCddb1, "itunesCddb1");
    for (let i = frames.length - 1; i >= 0; i--) {
      const frame = frames[i];
      if (frame.id !== "COMM") {
        continue;
      }
      if (isCddbComment(frame)) {
        const comments = values2?.length ? make("COMM", {
          language: textDecode(decodeFrameData(frame).subarray(1, 4), "latin1"),
          descriptor: "iTunes_CDDB_1",
          text: values2[0]
        }) : [];
        frames.splice(i, 1, ...comments);
      }
    }
  }
  if (patch.lyrics !== void 0) {
    const lyrics = normalizeLyrics(patch.lyrics) ?? [];
    const replacementFrames = [];
    const stored = matchSources(lyrics, storedLrcTexts([frames, ...replacedLyrics]));
    for (const [index2, entry] of lyrics.entries()) {
      const lrc = stored.get(index2)?.text ?? combinedLrc(entry);
      if (lrc !== void 0) {
        replacementFrames.push(...make("USLT", { language: entry.language, descriptor: entry.descriptor, text: lrc }));
        continue;
      }
      const synchronized = entry.syncText.length > 0 || entry.timeStampFormat === 1 || entry.timeStampFormat === 2;
      if (entry.text !== void 0 || !synchronized) {
        replacementFrames.push(...make("USLT", {
          language: entry.language,
          descriptor: entry.descriptor,
          text: entry.text ?? ""
        }));
      }
      if (synchronized) {
        replacementFrames.push(...make("SYLT", {
          language: entry.language,
          descriptor: entry.descriptor,
          contentType: entry.contentType ?? 1,
          timeStampFormat: entry.timeStampFormat ?? 2,
          syncText: entry.syncText
        }));
      }
    }
    const index = frames.findIndex((frame) => frame.id === "USLT" || frame.id === "SYLT");
    replace("USLT", null);
    replace("SYLT", null);
    frames.splice(index < 0 ? frames.length : index, 0, ...replacementFrames);
  }
  if (patch.picture !== void 0) {
    replace("APIC", validatePictures(patch.picture));
  }
  if (patch.mbRecordingId !== void 0) {
    const values2 = textValues(patch.mbRecordingId);
    if (values2 && values2.length !== 1) {
      throw new InvalidPatchError("musicbrainz_recordingid requires one value");
    }
    for (let i = frames.length - 1; i >= 0; i--) {
      const frame = frames[i];
      if (frame.id !== "UFID") {
        continue;
      }
      if (frame.flags & 79) {
        throw new UnsupportedFeatureError("Cannot edit flagged UFID");
      }
      const end = frame.data.indexOf(0);
      const owner = String.fromCharCode(...frame.data.subarray(0, end < 0 ? frame.data.length : end));
      if (owner === "http://musicbrainz.org") {
        frames.splice(i, 1);
      }
    }
    if (values2) {
      const owner = textEncode("http://musicbrainz.org\0", "latin1");
      const identifier = textEncode(values2[0], "latin1");
      if (identifier.length > 64) {
        throw new InvalidPatchError("MusicBrainz identifier exceeds 64 bytes");
      }
      const data2 = new Uint8Array(owner.length + identifier.length);
      data2.set(owner);
      data2.set(identifier, owner.length);
      frames.push({ id: "UFID", flags: 0, data: data2 });
    }
  }
  if (patch.rating !== void 0) {
    replace("POPM", patch.rating?.length ? ratingFrames(frames, patch.rating) : null);
  }
  const roles = ["producers", "engineers", "arrangers", "mixers", "djMixers"];
  if (roles.some((role) => patch[role] !== void 0)) {
    const stored = involvedPeople(frames, peopleId, version, separator);
    const written = /* @__PURE__ */ new Map();
    for (const role of roles) {
      if (patch[role] !== void 0) {
        const name = role === "mixers" ? "mix" : role === "djMixers" ? "DJ-mix" : role.slice(0, -1);
        written.set(name.toUpperCase(), { name, values: textValues(patch[role]) ?? [] });
      }
    }
    const people = /* @__PURE__ */ Object.create(null);
    for (const [name, values2] of stored) {
      const role = written.get(name.toUpperCase());
      if (!role) {
        people[name] = values2;
      } else if (!(role.name in people)) {
        people[role.name] = role.values;
      }
    }
    for (const { name, values: values2 } of written.values()) {
      if (!(name in people)) {
        people[name] = values2;
      }
    }
    for (const [name, values2] of Object.entries(people)) {
      if (values2.length === 0) {
        delete people[name];
      }
    }
    replace(peopleId, Object.keys(people).length ? people : null);
  }
}
function involvedPeople(frames, id, version, separator) {
  const people = /* @__PURE__ */ new Map();
  for (const frame of frames) {
    if (frame.id !== id) {
      continue;
    }
    if (frame.flags & 79) {
      throw new UnsupportedFeatureError(`Cannot edit flagged ${id}`);
    }
    const text = decodeText(frame.data);
    let pairs = text.split("\0").map((value) => value.trim());
    const listSeparator = version === 3 ? getListSeparator(id, "", separator) : "";
    if (listSeparator && !text.replace(/\0+$/, "").includes("\0")) {
      pairs = text.replace(/\0+$/, "").split(listSeparator).map((value) => value.trim());
    }
    for (let i = 0; i + 1 < pairs.length; i += 2) {
      const values2 = people.get(pairs[i]);
      if (values2) {
        values2.push(pairs[i + 1]);
      } else {
        people.set(pairs[i], [pairs[i + 1]]);
      }
    }
  }
  return people;
}
function isCddbComment(frame) {
  return commentDescriptor(frame) === "iTunes_CDDB_1";
}
function commentDescriptor(frame) {
  const data2 = decodeFrameData(frame);
  if (data2.length < 4) {
    throw new InvalidFileError("Malformed COMM frame");
  }
  const text = new Uint8Array(data2.length - 3);
  text[0] = data2[0];
  text.set(data2.subarray(4), 1);
  return decodeText(text).split("\0")[0];
}
function storedLrcTexts(tags) {
  const sources = [];
  const replaced = /* @__PURE__ */ new Set();
  for (const frames of tags.toReversed()) {
    const found = [];
    const keys = [];
    for (const frame of frames) {
      if (frame.id !== "USLT") {
        continue;
      }
      try {
        const data2 = decodeFrameData(frame);
        const body2 = new Uint8Array(Math.max(1, data2.length - 3));
        body2[0] = data2[0];
        body2.set(data2.subarray(4), 1);
        const [descriptor, text] = decodeText(body2).split("\0");
        const code = textDecode(data2.subarray(1, 4), "latin1");
        const language = /^[a-zA-Z]{3}$/.test(code) && code.toUpperCase() !== "XXX" ? code : void 0;
        const key = `${language}\0${descriptor}`;
        if (text && !replaced.has(key)) {
          keys.push(key);
          if (isLrc(text)) {
            found.push({ text, language, descriptor });
          }
        }
      } catch (error) {
        if (!(error instanceof InvalidFileError || error instanceof UnsupportedFeatureError)) {
          throw error;
        }
      }
    }
    sources.unshift(...found);
    for (const key of keys) {
      replaced.add(key);
    }
  }
  return sources;
}
function frameValues(frames, id, separator) {
  return frames.filter((frame) => frame.id === id).flatMap((frame) => {
    const values2 = decodeText(decodeFrameData(frame)).split("\0").filter((value) => value !== "");
    return separator && values2.length === 1 ? values2[0].split(separator).map((value) => value.trim()) : values2;
  });
}
function hasCommentDescriptor(frame, descriptor) {
  try {
    return frame.id === "COMM" && commentDescriptor(frame) === descriptor;
  } catch (error) {
    if (!(error instanceof InvalidFileError || error instanceof UnsupportedFeatureError)) {
      throw error;
    }
    return false;
  }
}
function userText(frames, description) {
  return frames.filter((frame) => frame.id === "TXXX").map((frame) => decodeText(decodeFrameData(frame)).split("\0")).find(([name]) => name.toUpperCase() === description)?.[1];
}
function writeArtists(frames, patch, replace, role, version, separator) {
  const { frame, userFrame } = role;
  const listSeparator = version === 3 ? getListSeparator(frame, "", separator) : "";
  const singular = patch[role.singular];
  const plural = patch[role.plural];
  const stored = singular === void 0 || plural === void 0 ? frameValues(frames, frame, listSeparator) : [];
  const artist = singular === void 0 ? stored.slice(0, 1) : textValues(singular) ?? [];
  let artists;
  if (plural !== void 0) {
    artists = textValues(plural) ?? [];
  } else if (stored.length > 1 && !frames.some((f) => isUserArtists(f, role))) {
    const whole = stored.join(listSeparator);
    if (version === 3 && !separator && listSeparator && !stored.some((value) => value.includes(listSeparator))) {
      artists = artist.length === 1 && artist[0] === whole ? void 0 : [whole];
    } else {
      artists = stored;
    }
  }
  if (artists === void 0) {
    replace(frame, artist.length ? artist : null);
    return;
  }
  replace(userFrame, null);
  const inFrame = singular !== null && (artist.length === 0 || artist.every((value, index) => value === artists[index]));
  if (artists.length > 1 && inFrame) {
    replace(frame, artists);
  } else {
    replace(frame, artist.length ? artist : null);
    replace(userFrame, artists.length ? artists : null);
  }
}
function isUserArtists(frame, role) {
  return frame.id === "TXXX" && role.userDescriptions.has(decodeText(decodeFrameData(frame)).split("\0")[0].toLowerCase());
}
function musicianCredits(performers) {
  const credits = /* @__PURE__ */ Object.create(null);
  for (const performer of performers) {
    const match = /^(.+) \(([^()]+)\)$/.exec(performer);
    const [name, role] = match ? [match[1], match[2]] : [performer, "performer"];
    (credits[role] ??= []).push(name);
  }
  return Object.keys(credits).length ? credits : null;
}
var frameName, textFields, urlFrameIds, urlFrames, readAliases, v23TextFrames, productionRoles, artistRoles;
var init_id3v22 = __esm({
  "node_modules/music-metadata/lib/write/mapping/id3v2.js"() {
    init_lib2();
    init_FrameParser();
    init_ID3v24TagMapper();
    init_LyricsParser();
    init_errors();
    init_lyrics();
    init_patch();
    init_chapters();
    init_frames();
    init_common();
    init_fields();
    frameName = textFieldName(id3v24TagMap, {
      date: "TDRC",
      originalDate: "TDOR",
      releaseDate: "TDRL",
      genres: "TCON",
      labels: "TPUB",
      catalogNumber: "TXXX:CATALOGNUMBER",
      isrcs: "TSRC",
      mood: "TMOO",
      grouping: "TIT1",
      releaseCountry: "TXXX:MusicBrainz Album Release Country",
      acoustId: "TXXX:Acoustid Id",
      license: "WCOP"
    });
    textFields = [
      "title",
      "album",
      "date",
      "originalDate",
      "releaseDate",
      "recordingDate",
      "genres",
      "composers",
      "lyricists",
      "writers",
      "conductors",
      "remixers",
      "labels",
      "catalogNumber",
      "isrcs",
      "copyright",
      "media",
      "mood",
      "grouping",
      "subtitles",
      "website",
      "barcode",
      "asin",
      "script",
      "releaseStatus",
      "releaseType",
      "releaseCountry",
      "acoustId",
      "artistSort",
      "albumArtistSort",
      "mbReleaseTrackId",
      "mbReleaseId",
      "mbArtistId",
      "mbAlbumArtistId",
      "mbReleaseGroupId",
      "mbWorkId",
      "replayGainTrackGain",
      "replayGainTrackPeak",
      "replayGainAlbumGain",
      "replayGainAlbumPeak",
      "notes",
      "technicians"
    ];
    urlFrameIds = {
      commercial: "WCOM",
      audioFile: "WOAF",
      audioSource: "WOAS",
      radioStation: "WORS",
      payment: "WPAY",
      publisher: "WPUB",
      user: "WXXX"
    };
    urlFrames = new Set(Object.values(urlFrameIds));
    readAliases = {
      date: ["TDRV", "TXXX:DISCOGS_RELEASED"],
      originalDate: ["TXXX:DISCOGS_DATE"],
      originalYear: ["TORY"],
      releaseDate: ["TXXX:RELEASEDATE"],
      genres: ["TXXX:STYLE"],
      grouping: ["GRP1"],
      labels: ["TXXX:DISCOGS_LABEL"],
      catalogNumber: ["TXXX:DISCOGS_CATALOG", "TXXX:CATALOGID"],
      releaseCountry: ["TXXX:RELEASECOUNTRY", "TXXX:DISCOGS_COUNTRY"],
      isrcs: ["TXXX:ISRC"],
      mood: ["TXXX:MOOD"],
      acoustId: ["TXXX:ACOUSTID_ID"]
    };
    v23TextFrames = {
      TMOO: "TXXX:MOOD",
      TDRL: "TXXX:RELEASEDATE"
    };
    productionRoles = /* @__PURE__ */ new Set(["arranger", "engineer", "producer", "dj-mix", "mix"]);
    artistRoles = [
      {
        singular: "artist",
        plural: "artists",
        frame: "TPE1",
        userFrame: "TXXX:ARTISTS",
        userDescriptions: /* @__PURE__ */ new Set(["artists", "discogs_artists", "discogs_artist_name"])
      },
      {
        singular: "albumArtist",
        plural: "albumArtists",
        frame: "TPE2",
        userFrame: "TXXX:ALBUMARTISTS",
        userDescriptions: /* @__PURE__ */ new Set(["albumartists", "discogs_album_artists"])
      }
    ];
  }
});

// node_modules/music-metadata/lib/write/id3v2/id3v2.js
var id3v2_exports = {};
__export(id3v2_exports, {
  buildId3Update: () => buildId3Update,
  findUntaggedAudio: () => findUntaggedAudio
});
function ratingBody(data2, unsynchronised, hasLengthIndicator) {
  const body2 = unsynchronised ? ID3v2Parser.removeUnsyncBytes(data2) : data2;
  return hasLengthIndicator ? body2.subarray(4) : body2;
}
function isNotCarried(frameId, data2, major) {
  let warned = false;
  const warnings = {
    addWarning: () => {
      warned = true;
    }
  };
  const value = new FrameParser(major, warnings, 1e5).readData(data2, frameId, true);
  const values2 = [value].flat();
  if (warned && values2.length === 0) {
    return true;
  }
  const tagMapper2 = major === 2 ? legacyMapper : mapper;
  return values2.some((item2) => tagMapper2.mapGenericTag({ id: frameId, value: item2 }, ignoreWarnings) !== null);
}
function extendedHeaderSize(body2) {
  const size = body2.length >= 4 ? syncSafe(body2, 0) : 0;
  if (size < 6 || size > body2.length) {
    throw new InvalidFileError("Invalid ID3 extended header size");
  }
  return size;
}
function v23ExtendedHeaderSize(body2) {
  const size = body2.length >= 4 ? UINT32_BE.get(body2, 0) + 4 : 0;
  if (size !== 10 && size !== 14 || size > body2.length) {
    throw new InvalidFileError("Invalid ID3 extended header size");
  }
  return size;
}
async function checkFooter(source, offset, header2) {
  const footer = await source.read(offset, 10);
  if (footer[0] !== 51 || footer[1] !== 68 || footer[2] !== 73 || !footer.subarray(3).every((value, index) => value === header2[index + 3])) {
    throw new InvalidFileError("Invalid ID3 footer");
  }
}
function collectReplacedFrames(frames, header2, body2, ratings, version, lyrics) {
  const tag = ID3v2Header.get(header2, 0);
  const major = tag.version.major;
  const warnings = {
    addWarning(message, recovery) {
      if (ratings && recovery !== "plain-frame-length") {
        throw new InvalidFileError(message);
      }
    }
  };
  const collect = ({ frameHeader, frameDataBytes }) => {
    const flags = frameHeader.flags?.format;
    const encoded = flags?.compression || flags?.encryption || flags?.grouping_identity;
    const plain = () => ratingBody(frameDataBytes, !!flags?.unsynchronisation || major === 4 && tag.flags.unsynchronisation, !!flags?.data_length_indicator);
    if (frameHeader.id === "POPM" || frameHeader.id === "POP") {
      if (!ratings) {
        return;
      }
      if (frameDataBytes.length !== frameHeader.length) {
        throw new InvalidFileError("Truncated POPM frame");
      }
      if (encoded) {
        throw new UnsupportedFeatureError("Cannot edit encoded POPM frames");
      }
      frames.push({ id: "POPM", flags: 0, data: plain() });
      return;
    }
    const id = major === 2 ? ID3V22_FRAME_IDS[frameHeader.id] : frameHeader.id;
    if (!id || !/^[A-Z0-9]{4}$/.test(id) || NOT_CARRIED.has(id) || encoded || frameDataBytes.length === 0 || frameDataBytes.length !== frameHeader.length) {
      return;
    }
    const body3 = plain();
    if (body3.length === 0) {
      return;
    }
    if (id === "USLT") {
      lyrics.push({ id, flags: 0, data: Uint8Array.from(body3) });
    }
    if (id === "WXXX" && body3[0] > 3) {
      return;
    }
    let data2 = Uint8Array.from(body3);
    try {
      if (isNotCarried(frameHeader.id, body3, major)) {
        return;
      }
      if (version === 3 && major === 4) {
        data2 = toV23Body(id, data2);
      }
    } catch {
      return;
    }
    if (data2) {
      frames.push({ id, flags: 0, data: data2 });
    }
  };
  try {
    for (const frame of ID3v2Parser.frames(body2, tag, warnings, 1e5)) {
      collect(frame);
    }
  } catch (error) {
    if (ratings) {
      throw error;
    }
  }
}
async function readFrameBody({ flags, data: data2 }, version, budget) {
  if (flags & 4) {
    return;
  }
  const unsynchronised = flags & 2 ? ID3v2Parser.removeUnsyncBytes(Uint8Array.from(data2)) : data2;
  const hasLength = flags & (version === 3 ? 8 : 1);
  const body2 = unsynchronised.subarray((flags & 64 ? 1 : 0) + (hasLength ? 4 : 0));
  return flags & 8 ? inflate(body2, budget) : Uint8Array.from(body2);
}
async function mergeChainedFrames(tags, version, separator) {
  if (tags.length === 1) {
    return tags[0];
  }
  let warned = false;
  const warnings = {
    addWarning: () => {
      warned = true;
    }
  };
  const parser = new FrameParser(version, warnings, 1e5, separator);
  const decode = async (frame, budget) => {
    const { id } = frame;
    let value;
    warned = false;
    try {
      const body2 = await readFrameBody(frame, version, budget);
      value = body2 && parser.readData(body2, id, true);
    } catch {
    }
    const empty = Array.isArray(value) && value.length === 0;
    const skipped = value === void 0 || value === null || empty && warned;
    const unknown = empty && !id.startsWith("T");
    return { id, value: skipped || unknown ? void 0 : value, skipped, frame };
  };
  const decoded = [];
  for (const frames of tags) {
    const budget = { left: MAX_TAG_SIZE };
    const tag = [];
    for (const frame of frames) {
      tag.push(await decode(frame, budget));
    }
    decoded.push(tag);
  }
  return mergeChainedTags(decoded).map(({ frame }) => frame);
}
function validateAudioHeader(audio, audioLength) {
  if (audio.length >= 2 && audio[0] === 255 && (audio[1] & 246) === 240) {
    if (audio.length < 7) {
      throw new InvalidFileError("Truncated ADTS header");
    }
    const header2 = new AdtsFrameHeader(audio);
    if (header2.samplingRate === null) {
      throw new InvalidFileError("Invalid ADTS sampling-frequency index");
    }
    const frameLength = header2.frameLength | audio[4] << 3 | audio[5] >> 5;
    if (frameLength <= header2.headerLength) {
      throw new InvalidFileError("Invalid ADTS frame length");
    }
    if (frameLength > audioLength) {
      throw new InvalidFileError("ADTS frame exceeds file size");
    }
    return "aac";
  }
  if (!isMpegHeader(audio)) {
    throw new UnsupportedFormatError("ID3 tag is not followed by MPEG audio or ADTS AAC");
  }
  return "mp3";
}
function isMpegHeader(header2) {
  return header2.length >= 4 && header2[0] === 255 && (header2[1] & 224) === 224 && (header2[1] & 24) !== 8 && (header2[1] & 6) !== 0 && (header2[2] & 240) !== 240 && (header2[2] & 12) !== 12;
}
function describeFrame(header2) {
  if (header2.length >= 7 && header2[0] === 255 && (header2[1] & 246) === 240 && (header2[2] & 60) < 52) {
    const length = (header2[3] & 3) << 11 | header2[4] << 3 | header2[5] >> 5;
    return length > (header2[1] & 1 ? 7 : 9) ? { format: "aac", length, shared: [255, 252] } : void 0;
  }
  if (!isMpegHeader(header2) || (header2[2] & 240) === 0) {
    return;
  }
  return { format: "mp3", length: new MpegFrameHeader(header2).frameSize, shared: [254, 12] };
}
async function frameChain(source, header2, offset, end, count) {
  const first = describeFrame(header2);
  if (!first) {
    return;
  }
  for (let n = 1, at = offset, frame = first; n < count; n++) {
    at += frame.length;
    if (at + 4 > end) {
      return;
    }
    const following = await source.read(at, Math.min(7, end - at));
    const next = describeFrame(following);
    if (next?.format !== first.format || ((following[1] ^ header2[1]) & first.shared[0]) !== 0 || ((following[2] ^ header2[2]) & first.shared[1]) !== 0) {
      return;
    }
    frame = next;
  }
  return first.format;
}
async function searchAudio(source, start, end, window = MAX_AUDIO_SEARCH, frames = 2) {
  const limit2 = Math.min(end, start + window + 1);
  for (let base = start; base < limit2; base += SEARCH_BLOCK) {
    const block = await source.read(base, Math.min(SEARCH_BLOCK + 6, end - base));
    const stop = Math.min(SEARCH_BLOCK, limit2 - base);
    for (let index = block.indexOf(255); index >= 0 && index < stop; index = block.indexOf(255, index + 1)) {
      const format = await frameChain(source, block.subarray(index, index + 7), base + index, end, frames);
      if (format) {
        return { format, offset: base + index };
      }
    }
  }
}
async function findUntaggedAudio(source) {
  return (await searchAudio(source, 0, source.size, MAX_UNTAGGED_SEARCH, UNTAGGED_FRAMES))?.format;
}
async function findNextTag(source, offset, end) {
  const limit2 = Math.min(end, offset + MAX_AUDIO_SEARCH + 1);
  for (let base = offset, size = 16; base < limit2; base += size, size = SEARCH_BLOCK) {
    const block = await source.read(base, Math.min(size, limit2 - base));
    const index = block.findIndex((byte) => byte !== 0);
    if (index >= 0) {
      const id = await source.read(base + index, Math.min(3, end - base - index));
      return id[0] === 73 && id[1] === 68 && id[2] === 51 ? base + index : void 0;
    }
  }
}
async function detectAudio(source, offset, end) {
  try {
    return { format: validateAudioHeader(await source.read(offset, Math.min(7, end - offset)), end - offset), offset };
  } catch (error) {
    const found = error instanceof UnsupportedFormatError ? offset === 0 ? await searchAudio(source, 0, end, MAX_UNTAGGED_SEARCH, UNTAGGED_FRAMES) : await searchAudio(source, offset, end) : void 0;
    if (!found) {
      throw error;
    }
    return found;
  }
}
async function buildId3Update(source, patch, options, embedded = false) {
  if (options.id3TextEncoding !== void 0 && !["utf-8", "utf-16"].includes(options.id3TextEncoding)) {
    throw new InvalidPatchError("id3TextEncoding must be utf-8 or utf-16");
  }
  if (options.id3Version !== void 0 && options.id3Version !== 3 && options.id3Version !== 4) {
    throw new InvalidPatchError("id3Version must be 3 or 4");
  }
  const separator = options.id3v23Separator;
  if (separator !== void 0 && (typeof separator !== "string" || separator.includes("\0"))) {
    throw new InvalidPatchError("id3v23Separator must be a string without NUL characters");
  }
  const version = options.id3Version ?? 4;
  let audioOffset = 0;
  let oldLength = 0;
  const replacedLyrics = [];
  const tags = /* @__PURE__ */ new Map();
  let audioEnd = source.size;
  if (!embedded && options.replaceId3 && source.size >= 128) {
    const tail = await source.read(source.size - 128, 128);
    if (isID3v1Header(tail, 0) && decodeAscii(tail.subarray(96, 104)) !== apeTagPreamble) {
      audioEnd -= 128;
    }
  }
  for (let tagOffset = 0; tagOffset !== void 0; ) {
    const header2 = await source.read(tagOffset, Math.min(10, source.size - tagOffset));
    if (header2[0] !== 73 || header2[1] !== 68 || header2[2] !== 51) {
      break;
    }
    if (header2.length < 10) {
      throw new InvalidFileError("Truncated ID3 header");
    }
    const frames2 = [];
    if (options.replaceId3) {
      if (![2, 3, 4].includes(header2[3])) {
        throw new UnsupportedFeatureError("Unsupported ID3 version");
      }
      const allowedFlags = header2[3] === 2 ? 192 : header2[3] === 3 ? 224 : 240;
      if (header2[4] === 255 || (header2[5] & ~allowedFlags) !== 0) {
        throw new InvalidFileError("Invalid ID3 header");
      }
      const length2 = syncSafe(header2, 6);
      if (length2 > MAX_TAG_SIZE) {
        throw new InvalidFileError("ID3 tag exceeds 64 MiB");
      }
      const hasFooter = header2[3] === 4 && (header2[5] & 16) !== 0;
      audioOffset = tagOffset + 10 + length2 + (hasFooter ? 10 : 0);
      if (audioOffset > audioEnd) {
        throw new InvalidFileError("ID3 tag exceeds file size");
      }
      if (hasFooter) {
        await checkFooter(source, audioOffset - 10, header2);
      }
      const body2 = await source.read(tagOffset + 10, length2);
      const lyrics = [];
      replacedLyrics.push(lyrics);
      collectReplacedFrames(frames2, header2, body2, !!patch.rating?.length, version, lyrics);
    } else {
      if (header2[3] !== version) {
        throw new UnsupportedFeatureError(version === 3 ? "Changing id3Version requires replaceId3: true" : "Only ID3v2.4 tags are writable");
      }
      if (header2[4] !== 0) {
        throw new UnsupportedFeatureError(`Unsupported ID3v2.${version} revision`);
      }
      if ((header2[5] & (version === 3 ? 31 : 15)) !== 0) {
        throw new InvalidFileError("Invalid ID3 header");
      }
      if (version === 3 && (header2[5] & 128) !== 0) {
        throw new UnsupportedFeatureError("Cannot edit an unsynchronised ID3v2.3 tag");
      }
      const hasFooter = (header2[5] & 16) !== 0;
      const length2 = syncSafe(header2, 6);
      if (length2 > MAX_TAG_SIZE) {
        throw new InvalidFileError("ID3 tag exceeds 64 MiB");
      }
      audioOffset = tagOffset + 10 + length2 + (hasFooter ? 10 : 0);
      if (audioOffset > source.size) {
        throw new InvalidFileError("ID3 tag exceeds file size");
      }
      if (hasFooter) {
        await checkFooter(source, audioOffset - 10, header2);
      }
      oldLength = audioOffset - 10;
      const data2 = await source.read(tagOffset + 10, length2);
      let offset = (header2[5] & 64) === 0 ? 0 : version === 3 ? v23ExtendedHeaderSize(data2) : extendedHeaderSize(data2);
      while (offset < data2.length) {
        if (data2[offset] === 0) {
          if (data2.subarray(offset).some((byte) => byte !== 0)) {
            throw new InvalidFileError("Nonzero ID3 padding");
          }
          break;
        }
        if (offset + 10 > data2.length) {
          throw new InvalidFileError("Truncated ID3 frame header");
        }
        const id = String.fromCharCode(...data2.subarray(offset, offset + 4));
        if (!/^[A-Z0-9]{4}$/.test(id)) {
          throw new InvalidFileError("Invalid ID3 frame ID");
        }
        const size = version === 3 ? UINT32_BE.get(data2, offset + 4) : syncSafe(data2, offset + 4);
        if (size === 0) {
          throw new InvalidFileError("Empty ID3 frame");
        }
        const rawFlags = data2[offset + 8] << 8 | data2[offset + 9];
        if ((rawFlags & ~(version === 3 ? 57568 : 28751)) !== 0) {
          throw new InvalidFileError("Reserved ID3 frame flags");
        }
        const flags = version === 3 ? fromV23Flags(rawFlags) : rawFlags;
        if (offset + 10 + size > data2.length) {
          throw new InvalidFileError("ID3 frame exceeds tag size");
        }
        const frame = { id, flags, data: data2.slice(offset + 10, offset + 10 + size) };
        if (id === "POPM" && patch.rating?.length && !(flags & 76)) {
          frame.data = ratingBody(frame.data, !!(flags & 2), !!(flags & 1));
          frame.flags &= ~3;
        }
        frames2.push(frame);
        offset += 10 + size;
        if (frames2.length > 1e5) {
          throw new InvalidFileError("Too many ID3 frames");
        }
      }
    }
    const earlier = tags.get(header2[3]);
    if (earlier) {
      earlier.push(frames2);
    } else {
      tags.set(header2[3], [frames2]);
    }
    tagOffset = embedded ? void 0 : await findNextTag(source, audioOffset, audioEnd);
  }
  const frames = [];
  for (const chain of tags.values()) {
    for (const frame of await mergeChainedFrames(chain, version, options.id3v23Separator)) {
      frames.push(frame);
    }
  }
  let format = "wav";
  if (!embedded) {
    const audio = await detectAudio(source, audioOffset, audioEnd);
    format = audio.format;
    if (audioOffset === 0) {
      audioOffset = audio.offset;
    }
  }
  const descriptions = /* @__PURE__ */ new WeakMap();
  const descriptionOf = (frame) => {
    if (!descriptions.has(frame.data)) {
      descriptions.set(frame.data, decodeText(decodeFrameData(frame)).split("\0")[0]?.toLowerCase());
    }
    return descriptions.get(frame.data);
  };
  const makeNew = (key, value) => makeFrames(key, value, options.id3TextEncoding, version, options.id3v23Separator);
  const replace = (key, value) => {
    const [id, ...parts] = key.split(":");
    const description = parts.length === 0 ? void 0 : parts.join(":").toLowerCase();
    const matches2 = (frame) => frame.id === id && (description === void 0 || descriptionOf(frame) === description);
    const index = frames.findIndex(matches2);
    if (index < 0) {
      frames.push(...makeNew(key, value));
      return;
    }
    const retained = frames.filter((frame) => !matches2(frame));
    retained.splice(Math.min(index, retained.length), 0, ...makeNew(key, value));
    frames.splice(0, frames.length, ...retained);
  };
  applyId3Patch(frames, patch, replace, options.id3TextEncoding, version, options.id3v23Separator, replacedLyrics);
  for (const [key, value] of Object.entries(patch.native ?? {})) {
    replace(key, value);
  }
  const encoded = frames.map((frame) => encodeFrame(frame, version));
  const length = encoded.reduce((sum, frame) => sum + frame.length, 0);
  const padding = options.padding ?? 0;
  if (!Number.isSafeInteger(padding) || padding < 0) {
    throw new InvalidPatchError("padding must be a non-negative integer");
  }
  const bodyLength = padding === 0 ? length : Math.max(oldLength, length + padding);
  if (bodyLength > MAX_TAG_SIZE) {
    throw new InvalidPatchError("ID3 tag exceeds 64 MiB");
  }
  const writer = new TokenWriter(bodyLength + 10);
  writer.writeBuffer(Uint8Array.of(73, 68, 51, version, 0));
  writer.writeToken(UINT8, 0);
  writer.writeToken(UINT32SYNCSAFE, bodyLength);
  for (const frame of encoded) {
    writer.writeBuffer(frame);
  }
  writer.writeZeros(bodyLength - length);
  return {
    format,
    metadata: writer.toUint8Array(),
    audioOffset,
    audioLength: audioEnd - audioOffset,
    paddingBytes: bodyLength - length
  };
}
var MAX_TAG_SIZE, MAX_AUDIO_SEARCH, MAX_UNTAGGED_SEARCH, UNTAGGED_FRAMES, SEARCH_BLOCK, ID3V22_FRAME_IDS, NOT_CARRIED, legacyMapper, mapper, ignoreWarnings;
var init_id3v23 = __esm({
  "node_modules/music-metadata/lib/write/id3v2/id3v2.js"() {
    init_lib();
    init_lib3();
    init_Inflate();
    init_MediaFileType();
    init_ID3v1Header();
    init_ChainedTags();
    init_FrameParser();
    init_ID3v2Parser();
    init_ID3v2Token();
    init_ID3v22TagMapper();
    init_ID3v24TagMapper();
    init_AdtsFrameHeader();
    init_MpegFrameHeader();
    init_id3v2();
    init_bytes();
    init_errors();
    init_id3v22();
    init_frames();
    MAX_TAG_SIZE = 64 * 1024 * 1024;
    MAX_AUDIO_SEARCH = 1024 * 1024;
    MAX_UNTAGGED_SEARCH = 4096;
    UNTAGGED_FRAMES = 3;
    SEARCH_BLOCK = 64 * 1024;
    ID3V22_FRAME_IDS = {
      BUF: "RBUF",
      CNT: "PCNT",
      CRA: "AENC",
      ETC: "ETCO",
      GEO: "GEOB",
      MCI: "MCDI",
      MLL: "MLLT",
      REV: "RVRB",
      SLT: "SYLT",
      STC: "SYTC",
      TBP: "TBPM",
      TDY: "TDLY",
      TFT: "TFLT",
      TKE: "TKEY",
      TLE: "TLEN",
      TMT: "TMED",
      TOA: "TOPE",
      TOF: "TOFN",
      TOL: "TOLY",
      TP4: "TPE4",
      TRC: "TSRC",
      TXX: "TXXX",
      UFI: "UFID",
      WAF: "WOAF",
      WAS: "WOAS",
      WCM: "WCOM",
      WPB: "WPUB",
      WXX: "WXXX"
    };
    NOT_CARRIED = /* @__PURE__ */ new Set([
      "ASPI",
      "CHAP",
      "CTOC",
      "EQUA",
      "IPLS",
      "RVAD",
      "TDAT",
      "TIME",
      "TIPL",
      "TMCL",
      "TORY",
      "TRDA",
      "TSIZ",
      "TXXX",
      "TYER"
    ]);
    legacyMapper = new ID3v22TagMapper();
    mapper = new ID3v24TagMapper();
    ignoreWarnings = { addWarning: () => void 0 };
  }
});

// node_modules/music-metadata/lib/write/core/detect.js
async function detectFormat(source) {
  let offset = 0;
  let hasId3 = false;
  while (offset < source.size) {
    const remaining = source.size - offset;
    let header2 = await source.read(offset, Math.min(16, remaining));
    const boxLength = Math.min(getFileTypeBoxSize(header2), remaining, maxFileTypeBoxProbeLength);
    if (boxLength > header2.length) {
      header2 = await source.read(offset, boxLength);
    }
    if (detectImageType(header2)) {
      return "unknown";
    }
    const parserType = detectMediaSignature(header2);
    if (parserType === "id3v2") {
      hasId3 = true;
      if (header2.length < ID3v2Header.len || header2.subarray(6, 10).some((byte) => byte & 128)) {
        return "id3";
      }
      const tag = ID3v2Header.get(header2, 0);
      const footerLength = tag.version.major === 4 && tag.flags.footer ? ID3v2Header.len : 0;
      const length = ID3v2Header.len + tag.size + footerLength;
      if (tag.version.major < 2 || tag.version.major > 4 || length >= source.size - offset) {
        return "id3";
      }
      offset += length;
      continue;
    }
    switch (parserType) {
      case "mpeg":
        return "mp3";
      case "adts":
        return "aac";
      case "riff":
        return "wav";
      case "apev2":
        return "ape";
      case "wavpack":
        return "wv";
      case "musepack":
        return "mpc";
      case "mp4":
      case "flac":
      case "ogg":
      case "asf":
        return parserType;
      default: {
        if (hasId3 || parserType !== void 0 || hasFileTypeBox(header2)) {
          return hasId3 ? "id3" : "unknown";
        }
        const { findUntaggedAudio: findUntaggedAudio2 } = await Promise.resolve().then(() => (init_id3v23(), id3v2_exports));
        return await findUntaggedAudio2(source) ?? "unknown";
      }
    }
  }
  return "unknown";
}
var maxFileTypeBoxProbeLength;
var init_detect = __esm({
  "node_modules/music-metadata/lib/write/core/detect.js"() {
    init_MediaFileType();
    init_ID3v2Token();
    maxFileTypeBoxProbeLength = 4100;
  }
});

// node_modules/music-metadata/lib/write/apev2/apev2.js
var apev2_exports = {};
__export(apev2_exports, {
  buildApeUpdate: () => buildApeUpdate,
  buildShadowedApeUpdate: () => buildShadowedApeUpdate
});
async function buildApeUpdate(source, patch, options, format) {
  if (options.padding !== void 0 || options.replaceId3) {
    throw new UnsupportedFeatureError("APEv2 does not support padding or ID3 options");
  }
  if (decodeAscii(await source.read(0, 3)) === "ID3") {
    throw new UnsupportedFeatureError("APEv2 writing does not support a leading ID3 tag");
  }
  const tag = await readTag(source);
  await validateAudioBoundary(source, tag.start, format);
  const changed = applyPatch(tag.items, patch);
  if (changed && tag.readOnly) {
    throw new UnsupportedFeatureError("Cannot modify a read-only APEv2 tag");
  }
  if (!changed) {
    return { chunks: [{ source, offset: 0, length: source.size }], paddingBytes: 0 };
  }
  const metadata = serializeTag(tag.items);
  return {
    chunks: [
      { source, offset: 0, length: tag.start },
      metadata,
      { source, offset: tag.end, length: source.size - tag.end }
    ],
    paddingBytes: 0
  };
}
async function buildShadowedApeUpdate(source, patch) {
  let tag;
  try {
    tag = await readTag(source, true);
  } catch (error) {
    if (error instanceof InvalidFileError || error instanceof UnsupportedFeatureError) {
      return;
    }
    throw error;
  }
  const completed = { ...patch };
  const untouched = /* @__PURE__ */ new Set();
  for (const field of ["track", "disk", "movementIndex"]) {
    const pair = normalizeNumberPair(patch[field], field);
    if (!pair) {
      continue;
    }
    if (pair.no === void 0 && pair.of === void 0) {
      untouched.add(field);
      continue;
    }
    if (pair.no !== void 0 && pair.of !== void 0) {
      continue;
    }
    const existing = existingNumberPair(tag.items, field);
    completed[field] = {
      no: pair.no === void 0 ? existing?.no ?? void 0 : pair.no,
      of: pair.of === void 0 ? existing?.of ?? void 0 : pair.of
    };
  }
  let changed = false;
  for (const [field, value] of Object.entries(patch)) {
    if (field === "native" || value === void 0 || untouched.has(field)) {
      continue;
    }
    const keys = field === "movementIndex" ? ["movementNumber", "movementTotal"].flatMap(aliasesOf) : field === "rating" ? ratingKeys(tag.items) : field === "comments" ? commentKeys(tag.items) : aliasesOf(field);
    for (const key of keys) {
      const item2 = tag.items.get(key.toUpperCase());
      if (!item2) {
        continue;
      }
      if (tag.readOnly || item2.flags & 1) {
        throw new UnsupportedFeatureError(`Cannot remove read-only APEv2 item which overrides the ID3 tag: ${item2.key}`);
      }
      tag.items.delete(key.toUpperCase());
      changed = true;
    }
  }
  return changed ? { start: tag.start, end: tag.end, metadata: serializeTag(tag.items), patch: completed } : void 0;
}
function existingNumberPair(items, field) {
  const keys = aliasesOf(field === "movementIndex" ? "movementNumber" : field).map((key) => key.toUpperCase());
  const total = field === "movementIndex" ? items.get("MOVEMENTTOTAL") : void 0;
  const found = [...items.values()].filter((item2) => (item2 === total || keys.includes(item2.key.toUpperCase())) && (item2.flags & 6) === 0);
  if (found.length === 0) {
    return;
  }
  const existing = { no: null, of: null };
  for (const item2 of found) {
    const bytes = itemBytes(item2);
    let separators = 0;
    for (const byte of bytes) {
      if (byte === 0 && ++separators >= MAX_NUMBER_VALUES) {
        throw new UnsupportedFeatureError(`Too many values in APEv2 item: ${item2.key}`);
      }
    }
    for (const value of decodeUtf8(bytes).split("\0")) {
      if (item2 === total) {
        existing.of = CommonTagMapper.toIntOrNull(value) ?? existing.of;
      } else {
        const pair = CommonTagMapper.normalizeTrack(value);
        existing.no = pair.no ?? existing.no;
        existing.of ??= pair.of;
      }
    }
  }
  return existing;
}
function aliasesOf(field) {
  return aliases.get(field) ?? [];
}
async function readTag(source, lenient = false) {
  let end = source.size;
  if (end >= 128 && decodeAscii(await source.read(end - 128, 3)) === "TAG" && !await endsInApeTag(source, 128, lenient)) {
    end -= 128;
  }
  const tag = { start: end, end, readOnly: false, items: /* @__PURE__ */ new Map() };
  if (end < 32) {
    return tag;
  }
  const footer = await source.read(end - 32, 32);
  if (decodeAscii(footer.subarray(0, 8)) !== "APETAGEX") {
    return tag;
  }
  const { size, count, flags } = validateFooter(footer, false, lenient);
  if (size > end) {
    throw new InvalidFileError("APEv2 tag extends before the file");
  }
  const itemStart = end - size;
  tag.start = itemStart - (flags & HAS_HEADER ? 32 : 0);
  tag.readOnly = Boolean(flags & 1);
  if (tag.start < 0) {
    throw new InvalidFileError("APEv2 header extends before the file");
  }
  if (flags & HAS_HEADER) {
    const header2 = await source.read(tag.start, 32);
    if (lenient) {
      if (decodeAscii(header2.subarray(0, 8)) !== "APETAGEX") {
        throw new InvalidFileError("Missing APEv2 header");
      }
    } else {
      const parsed = validateFooter(header2, true);
      if (parsed.size !== size || parsed.count !== count || parsed.flags !== (flags | IS_HEADER) >>> 0) {
        throw new InvalidFileError("APEv2 header and footer disagree");
      }
    }
  }
  const payload = await source.read(itemStart, size - 32);
  let offset = 0;
  for (let index = 0; index < count; index++) {
    const start = offset;
    if (lenient && offset === payload.length) {
      break;
    }
    if (offset + 11 > payload.length) {
      throw new InvalidFileError("Truncated APEv2 item");
    }
    const length = readUInt32LE(payload, offset);
    const itemFlags = readUInt32LE(payload, offset + 4);
    if (itemFlags & ~7 && !lenient) {
      throw new InvalidFileError("Invalid APEv2 item flags");
    }
    offset += 8;
    const terminator = payload.subarray(offset, offset + 256).indexOf(0);
    const keyEnd = terminator < 0 ? -1 : offset + terminator;
    if (keyEnd < 0 || keyEnd - offset > 255) {
      throw new InvalidFileError("Invalid APEv2 item key terminator");
    }
    const key = decodeAscii(payload.subarray(offset, keyEnd));
    if (!validKey(key)) {
      throw new InvalidFileError("Invalid APEv2 item key");
    }
    offset = keyEnd + 1;
    if (length > payload.length - offset) {
      throw new InvalidFileError("APEv2 item value exceeds tag boundary");
    }
    const id = key.toUpperCase();
    if (tag.items.has(id)) {
      throw new InvalidFileError(`Duplicate APEv2 item: ${key}`);
    }
    tag.items.set(id, {
      key,
      flags: itemFlags,
      length,
      value: payload.subarray(offset, offset + length),
      raw: payload.subarray(start, offset + length)
    });
    offset += length;
  }
  if (offset !== payload.length) {
    throw new InvalidFileError("APEv2 item count does not consume the tag");
  }
  return tag;
}
async function endsInApeTag(source, length, lenient = false) {
  const footer = await source.read(source.size - 32, 32);
  if (decodeAscii(footer.subarray(0, 8)) !== "APETAGEX") {
    return false;
  }
  try {
    const { size, flags } = validateFooter(footer, false, lenient);
    return size + (flags & HAS_HEADER ? 32 : 0) >= length;
  } catch {
    return false;
  }
}
function validateFooter(bytes, header2, lenient = false) {
  if (decodeAscii(bytes.subarray(0, 8)) !== "APETAGEX") {
    throw new InvalidFileError("Missing APEv2 header");
  }
  const version = readUInt32LE(bytes, 8);
  if (version !== 2e3 && !(lenient && version === 1e3)) {
    throw new UnsupportedFeatureError("Only APEv2 version 2000 can be written");
  }
  const size = readUInt32LE(bytes, 12);
  const count = readUInt32LE(bytes, 16);
  const flags = readUInt32LE(bytes, 20);
  if (Boolean(flags & IS_HEADER) !== header2 || (flags & ~(HAS_HEADER | IS_HEADER | 1)) !== 0 || !lenient && bytes.subarray(24).some((byte) => byte !== 0)) {
    throw new InvalidFileError("Invalid APEv2 header/footer flags or reserved bytes");
  }
  if (size < 32 || !lenient && count > Math.floor((size - 32) / 11)) {
    throw new InvalidFileError("Invalid APEv2 tag size or item count");
  }
  if (size + (flags & HAS_HEADER ? 32 : 0) > MAX_TAG_BYTES || count > MAX_ITEMS) {
    throw new UnsupportedFeatureError("APEv2 tag exceeds 64 MiB or 100000 items");
  }
  return { size, count, flags };
}
async function validateAudioBoundary(source, end, format) {
  if (format === "ape") {
    const bytes = await source.read(0, DescriptorParser.len);
    const descriptor = DescriptorParser.get(bytes, 0);
    if (descriptor.version < 3.98) {
      throw new UnsupportedFeatureError("Monkey\u2019s Audio before version 3.98 is not supported for writing");
    }
    const audioEnd = descriptor.descriptorBytes + descriptor.headerBytes + descriptor.seekTableBytes + descriptor.headerDataBytes + descriptor.apeFrameDataBytes + descriptor.apeFrameDataBytesHigh * 2 ** 32 + descriptor.terminatingDataBytes;
    if (descriptor.descriptorBytes < 52 || descriptor.headerBytes < 24 || !Number.isSafeInteger(audioEnd) || audioEnd > end) {
      throw new InvalidFileError("APEv2 tag overlaps Monkey\u2019s Audio data or the audio is truncated");
    }
    if (audioEnd + 8 <= end && decodeAscii(await source.read(audioEnd, 8)) === "APETAGEX") {
      throw new UnsupportedFeatureError("APEv2 writing requires a single footer-delimited tail tag");
    }
  } else if (format === "wv") {
    const header2 = await source.read(0, 32);
    const size = readUInt32LE(header2, 4) + 8;
    if (size < 32 || size > end) {
      throw new InvalidFileError("APEv2 tag overlaps the WavPack block or the block is truncated");
    }
  } else if (end < 24) {
    throw new InvalidFileError("APEv2 tag overlaps the Musepack header");
  }
}
function validKey(key) {
  return /^[\x20-\x7e]{2,255}$/.test(key) && !["OGGS", "TAG", "ID3", "MP+"].includes(key.toUpperCase());
}
function applyPatch(items, patch) {
  let changed = false;
  const replace = (keys, item2) => {
    for (const key of keys) {
      const previous = items.get(key.toUpperCase());
      if (previous?.flags && previous.flags & 1) {
        throw new UnsupportedFeatureError(`Cannot modify read-only APEv2 item: ${key}`);
      }
    }
    for (const key of keys) {
      const id = key.toUpperCase();
      changed = items.delete(id) || changed;
    }
    if (item2) {
      items.set(item2.key.toUpperCase(), item2);
      changed = true;
    }
  };
  if (patch.movementIndex !== void 0) {
    const pair = normalizeNumberPair(patch.movementIndex, "movementIndex");
    if (pair !== void 0 && (pair === null || pair.no !== void 0 || pair.of !== void 0)) {
      const keys = aliases.get("movementNumber") ?? ["MOVEMENT", "MOVEMENTNUMBER"];
      const previous = [...items.values()].filter((item2) => keys.includes(item2.key.toUpperCase()));
      const total = items.get("MOVEMENTTOTAL");
      if (pair && (pair.no === void 0 || pair.of === void 0) && [...previous, total].some((item2) => item2 && (item2.flags & 6) !== 0)) {
        throw new UnsupportedFeatureError("Cannot merge movementIndex with a non-text APEv2 item");
      }
      let existing = { no: null, of: null };
      for (const item2 of previous) {
        const pair2 = CommonTagMapper.normalizeTrack(decodeUtf8(itemBytes(item2)).split("\0")[0]);
        existing = { no: pair2.no, of: existing.of ?? pair2.of };
      }
      const embeddedTotal = existing.of;
      if (total) {
        existing.of = CommonTagMapper.toIntOrNull(decodeUtf8(itemBytes(total)));
      }
      const no = pair?.no !== void 0 ? pair.no : existing.no;
      const of = pair?.of !== void 0 ? pair.of : existing.of;
      if (pair === null || pair.no !== void 0 || pair.of === null && embeddedTotal !== null) {
        replace(keys, textItem("MOVEMENT", pair === null || no === null ? null : [String(no)]));
      }
      if (pair === null || pair.of !== void 0 || !total && embeddedTotal !== null && pair.no !== void 0) {
        replace(["MOVEMENTTOTAL"], textItem("MOVEMENTTOTAL", pair === null || of === null ? null : [String(of)]));
      }
    }
  }
  const structured = structuredText(patch, "mp3gain");
  for (const [field, value] of Object.entries(patch)) {
    if (field === "native" || normalizedAliases.has(field)) {
      continue;
    }
    if (field === "movementIndex" || value === void 0) {
      continue;
    }
    if (field === "rating") {
      replace(ratingKeys(items));
      for (const item2 of ratingItems(patch.rating)) {
        replace([item2.key], item2);
      }
      continue;
    }
    if (field === "comments") {
      replace(commentKeys(items));
      for (const item2 of commentItems(patch.comments)) {
        replace([item2.key], item2);
      }
      continue;
    }
    const keys = aliases.get(field);
    if (!keys) {
      throw new UnsupportedFeatureError(`APEv2 does not support common field: ${field}; use native for unmapped items`);
    }
    const key = field === "disk" || field === "discNumber" ? "Disc" : keys[keys.length - 1];
    if (field === "picture") {
      const pictures = validatePictures(patch.picture);
      const covers = /* @__PURE__ */ new Map();
      for (const picture of pictures ?? []) {
        const role = picture.type ?? "Cover (front)";
        const coverKey = role === "Cover (front)" ? FRONT : role === "Cover (back)" ? BACK : void 0;
        if (!coverKey) {
          throw new UnsupportedFeatureError("APEv2 supports only front and back cover picture");
        }
        if (covers.has(coverKey)) {
          throw new InvalidPatchError(`Duplicate APEv2 picture role: ${role}`);
        }
        const name = picture.name ?? picture.description ?? "";
        const prefixLength = textSize([name], coverKey);
        const length = prefixLength + 1 + picture.data.length;
        if (length > MAX_TAG_BYTES - 64) {
          throw new UnsupportedFeatureError("APEv2 picture exceeds 64 MiB");
        }
        covers.set(coverKey, {
          key: coverKey,
          flags: 2,
          length,
          value: () => concatBytes(encodeUtf8(name), new Uint8Array(1), picture.data)
        });
      }
      replace(keys);
      for (const cover of covers.values()) {
        replace([cover.key], cover);
      }
      continue;
    }
    let values2;
    if (field === "track" || field === "disk") {
      const value2 = patch[field];
      const pair = typeof value2 === "number" ? { no: value2 } : normalizeNumberPair(value2, field);
      if (pair && pair.no === void 0 && pair.of === void 0) {
        continue;
      }
      const previous = keys.map((alias) => items.get(alias.toUpperCase())).find((item2) => item2 !== void 0);
      if (pair && (pair.no === void 0 || pair.of === void 0) && previous && (previous.flags & 6) !== 0) {
        throw new UnsupportedFeatureError(`Cannot merge ${field} with a non-text APEv2 item`);
      }
      const existing = previous ? CommonTagMapper.normalizeTrack(decodeUtf8(itemBytes(previous)).split("\0")[0]) : { no: null, of: null };
      const no = pair?.no !== void 0 ? pair.no : existing.no;
      const of = pair?.of !== void 0 ? pair.of : existing.of;
      values2 = pair === null || no === null && of === null ? null : [of === null ? String(no) : `${no ?? ""}/${of}`];
    } else if (field === "lyrics") {
      values2 = normalizeLyrics(patch.lyrics)?.map(lyricsText) ?? null;
    } else {
      values2 = commonText(Object.hasOwn(structured, field) ? structured[field] : value, field);
    }
    replace(keys, textItem(key, values2));
  }
  if (patch.native !== void 0 && patch.native !== null) {
    if (typeof patch.native !== "object" || Array.isArray(patch.native)) {
      throw new InvalidPatchError("native must be an object or null");
    }
    const seen = /* @__PURE__ */ new Set();
    for (const [key, value] of Object.entries(patch.native)) {
      if (value === void 0) {
        continue;
      }
      if (!validKey(key)) {
        throw new InvalidPatchError(`Invalid APEv2 item key: ${key}`);
      }
      if (seen.has(key.toUpperCase())) {
        throw new InvalidPatchError(`Duplicate APEv2 native key: ${key}`);
      }
      seen.add(key.toUpperCase());
      replace([key], value instanceof Uint8Array ? { key, flags: 2, length: value.length, value } : textItem(key, textValues(value)));
    }
  }
  return changed;
}
function ratingKeys(items) {
  return [...items.values()].map((item2) => item2.key).filter((key) => /^RATING(:|$)/i.test(key));
}
function commentKeys(items) {
  return [...items.values()].map((item2) => item2.key).filter((key) => /^COMMENT( |$)/i.test(key) && !apev2ReservedCommentDescriptors.has(key.slice("COMMENT ".length).toUpperCase()));
}
function commentItems(value) {
  const groups = /* @__PURE__ */ new Map();
  for (const comment of normalizeComments(value) ?? []) {
    const descriptor = typeof comment.descriptor === "string" ? comment.descriptor : "";
    const key = descriptor && validKey(`COMMENT ${descriptor}`) && !apev2ReservedCommentDescriptors.has(descriptor.toUpperCase()) ? `COMMENT ${descriptor}` : "Comment";
    const group = groups.get(key.toUpperCase()) ?? { key, values: [] };
    group.values.push(comment.text ?? "");
    groups.set(key.toUpperCase(), group);
  }
  return [...groups.values()].flatMap((group) => textItem(group.key, group.values) ?? []);
}
function ratingItems(value) {
  if (value !== null && !Array.isArray(value)) {
    throw new InvalidPatchError("rating must be an array or null");
  }
  const items = /* @__PURE__ */ new Map();
  for (const entry of value ?? []) {
    if (typeof entry !== "object" || entry === null) {
      throw new InvalidPatchError("Each rating must be an object");
    }
    const { rating, source } = entry;
    if (rating === void 0) {
      continue;
    }
    if (typeof rating !== "number" || !Number.isFinite(rating) || rating < 0 || rating > 1) {
      throw new InvalidPatchError("rating must be a number between 0 and 1");
    }
    if (source !== void 0 && typeof source !== "string") {
      throw new InvalidPatchError("rating source must be a string");
    }
    const key = source ? `RATING:${source}` : "RATING";
    if (!validKey(key)) {
      throw new InvalidPatchError(`Invalid APEv2 rating source: ${source}`);
    }
    if (items.has(key.toUpperCase())) {
      throw new InvalidPatchError(`Duplicate rating source: ${source ?? "(none)"}`);
    }
    const item2 = textItem(key, [String(source ? rating : rating * 100)]);
    if (item2) {
      items.set(key.toUpperCase(), item2);
    }
  }
  return [...items.values()];
}
function textItem(key, values2) {
  return values2?.length ? { key, flags: 0, length: textSize(values2, key), value: () => encodeUtf8(values2.join("\0")) } : void 0;
}
function textSize(values2, key) {
  let size = Math.max(0, values2.length - 1);
  for (const value of values2) {
    for (const char of value) {
      const point = char.charCodeAt(0);
      if (point === 0) {
        throw new InvalidPatchError(`APEv2 text must not contain NUL: ${key}`);
      }
      size += char.length === 2 ? 4 : point < 128 ? 1 : point < 2048 ? 2 : 3;
      if (size > MAX_TAG_BYTES - 64) {
        throw new UnsupportedFeatureError("APEv2 text exceeds 64 MiB");
      }
    }
  }
  if (size > MAX_TAG_BYTES - 64) {
    throw new UnsupportedFeatureError("APEv2 text exceeds 64 MiB");
  }
  return size;
}
function serializeTag(items) {
  if (items.size === 0) {
    return new Uint8Array(0);
  }
  if (items.size > MAX_ITEMS) {
    throw new UnsupportedFeatureError("APEv2 tag exceeds 100000 items");
  }
  let size = 64;
  for (const item2 of items.values()) {
    size += itemSize(item2);
    if (size > MAX_TAG_BYTES) {
      throw new UnsupportedFeatureError("APEv2 tag exceeds 64 MiB");
    }
  }
  const result = new Uint8Array(size);
  const envelope = (offset2, flags) => {
    result.set(encodeUtf8("APETAGEX"), offset2);
    UINT32_LE.put(result, offset2 + 8, 2e3);
    UINT32_LE.put(result, offset2 + 12, size - 32);
    UINT32_LE.put(result, offset2 + 16, items.size);
    UINT32_LE.put(result, offset2 + 20, flags);
  };
  envelope(0, HAS_HEADER | IS_HEADER);
  let offset = 32;
  for (const item2 of items.values()) {
    if (item2.raw) {
      result.set(item2.raw, offset);
      offset += item2.raw.length;
    } else {
      UINT32_LE.put(result, offset, item2.length);
      UINT32_LE.put(result, offset + 4, item2.flags);
      result.set(encodeUtf8(item2.key), offset + 8);
      offset += 9 + item2.key.length;
      result.set(itemBytes(item2), offset);
      offset += item2.length;
    }
  }
  envelope(offset, HAS_HEADER);
  return result;
}
function itemSize(item2) {
  return item2.raw?.length ?? 9 + item2.key.length + item2.length;
}
function itemBytes(item2) {
  return typeof item2.value === "function" ? item2.value() : item2.value;
}
var MAX_TAG_BYTES, MAX_ITEMS, MAX_NUMBER_VALUES, HAS_HEADER, IS_HEADER, FRONT, BACK, aliases, normalizedAliases;
var init_apev2 = __esm({
  "node_modules/music-metadata/lib/write/apev2/apev2.js"() {
    init_lib3();
    init_APEv2TagMapper();
    init_APEv2Token();
    init_GenericTagMapper();
    init_bytes();
    init_errors();
    init_lyrics();
    init_patch();
    init_common();
    init_fields();
    MAX_TAG_BYTES = 64 * 1024 * 1024;
    MAX_ITEMS = 1e5;
    MAX_NUMBER_VALUES = 1e3;
    HAS_HEADER = 2147483648;
    IS_HEADER = 536870912;
    FRONT = "Cover Art (Front)";
    BACK = "Cover Art (Back)";
    aliases = nativeAliases(apev2TagMap);
    aliases.set("track", aliases.get("trackNumber") ?? ["Track"]);
    aliases.set("disk", aliases.get("discNumber") ?? ["Disc"]);
    normalizedAliases = /* @__PURE__ */ new Set([
      "year",
      "movementTotal",
      "trackTotal",
      "discTotal",
      "replayGainTrackGainRatio",
      "replayGainTrackPeakRatio"
    ]);
  }
});

// node_modules/music-metadata/lib/write/asf/objects.js
function parseObjects(bytes, start, count) {
  const budget = { objects: 0, records: 0 };
  const parse2 = (data2, offset, expected, nested = false) => {
    const objects = [];
    while (offset < data2.length && (expected === void 0 || objects.length < expected)) {
      if (++budget.objects > MAX_OBJECTS) {
        throw new UnsupportedFeatureError("ASF header exceeds 10000 objects");
      }
      ensureAvailable3(data2, offset, 24);
      const size = safeSize(data2, offset + 16);
      if (size < 24) {
        throw new InvalidFileError("Invalid ASF object size");
      }
      ensureAvailable3(data2, offset, size);
      const raw = data2.subarray(offset, offset + size);
      const guid = AsfGuid.decode(raw);
      if (protectedObjects.has(guid)) {
        throw new UnsupportedFeatureError("ASF encryption, signatures, markers and complex indexes cannot be rewritten");
      }
      const object = { guid, raw };
      const body2 = raw.subarray(24);
      if (guid === AsfGuid.ASF_Index_Placeholder_Object.str && body2.some((byte) => byte !== 0)) {
        throw new UnsupportedFeatureError("ASF populated index placeholders cannot be rewritten");
      }
      if (guid === AsfGuid.HeaderExtensionObject.str) {
        if (nested) {
          throw new InvalidFileError("Nested ASF Header Extension Object");
        }
        ensureAvailable3(body2, 0, 22);
        if (AsfGuid.decode(body2) !== EXTENSION_RESERVED.str || UINT16_LE.get(body2, 16) !== 6 || UINT32_LE.get(body2, 18) !== body2.length - 22) {
          throw new InvalidFileError("Invalid ASF Header Extension Object");
        }
        object.children = parse2(body2, 22, void 0, true);
      } else if (guid === AsfGuid.ContentDescriptionObject.str) {
        if (nested) {
          throw new InvalidFileError("ASF Content Description Object must be in the main header");
        }
        ensureAvailable3(body2, 0, 10);
        let position = 10;
        object.content = CONTENT_NAMES.map((_, index) => {
          const length = UINT16_LE.get(body2, index * 2);
          ensureAvailable3(body2, position, length);
          const value = body2.subarray(position, position + length);
          unicode(value);
          position += length;
          return value;
        });
        if (position !== body2.length) {
          throw new InvalidFileError("ASF content lengths do not consume the object");
        }
      } else if (guid === AsfGuid.ExtendedContentDescriptionObject.str || guid === AsfGuid.MetadataObject.str || guid === AsfGuid.MetadataLibraryObject.str) {
        const extended = guid === AsfGuid.ExtendedContentDescriptionObject.str;
        if (extended === nested) {
          throw new InvalidFileError("ASF metadata object is in the wrong header");
        }
        object.attributes = parseAttributes(body2, extended);
        budget.records += object.attributes.length;
        if (budget.records > 1e5) {
          throw new UnsupportedFeatureError("ASF header exceeds 100000 metadata records");
        }
      } else if (nested && (guid === AsfGuid.FilePropertiesObject.str || guid === AsfGuid.StreamPropertiesObject.str)) {
        throw new UnsupportedFeatureError("ASF nested file/stream properties cannot be rewritten");
      }
      objects.push(object);
      offset += size;
    }
    if (offset !== data2.length || expected !== void 0 && objects.length !== expected) {
      throw new InvalidFileError("ASF object count does not consume the header");
    }
    return objects;
  };
  return parse2(bytes, start, count);
}
function parseAttributes(bytes, extended) {
  ensureAvailable3(bytes, 0, 2);
  const count = UINT16_LE.get(bytes, 0);
  const attributes = [];
  let offset = 2;
  for (let index = 0; index < count; index++) {
    const start = offset;
    ensureAvailable3(bytes, offset, extended ? 2 : 12);
    const language = extended ? 0 : UINT16_LE.get(bytes, offset);
    const stream = extended ? 0 : UINT16_LE.get(bytes, offset + 2);
    const nameLength = UINT16_LE.get(bytes, offset + (extended ? 0 : 4));
    let type;
    let length;
    let key;
    if (extended) {
      offset += 2;
      ensureAvailable3(bytes, offset, nameLength + 4);
      key = unicode(bytes.subarray(offset, offset + nameLength));
      offset += nameLength;
      type = UINT16_LE.get(bytes, offset);
      length = UINT16_LE.get(bytes, offset + 2);
      offset += 4;
    } else {
      type = UINT16_LE.get(bytes, offset + 6);
      length = UINT32_LE.get(bytes, offset + 8);
      offset += 12;
      ensureAvailable3(bytes, offset, nameLength);
      key = unicode(bytes.subarray(offset, offset + nameLength));
      offset += nameLength;
    }
    ensureAvailable3(bytes, offset, length);
    const value = bytes.subarray(offset, offset + length);
    if (type === 0 && length % 2 !== 0 || type === 2 && length !== 2 && length !== 4 || type === 3 && length !== 4 || type === 4 && length !== 8 || type === 5 && length !== 2 || type === 6 && length !== 16) {
      throw new InvalidFileError("Invalid ASF attribute value length");
    }
    offset += length;
    attributes.push({ key, type, language, stream, length, value, raw: bytes.subarray(start, offset) });
  }
  if (offset !== bytes.length) {
    throw new InvalidFileError("ASF attribute count does not consume the object");
  }
  return attributes;
}
function safeSize(bytes, offset) {
  ensureAvailable3(bytes, offset, 8);
  const value = UINT64_LE.get(bytes, offset);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new InvalidFileError("ASF size exceeds the safe integer range");
  }
  return Number(value);
}
function unicode(bytes) {
  if (bytes.length % 2 !== 0) {
    throw new InvalidFileError("ASF Unicode text has an odd byte length");
  }
  return textDecode(bytes, "utf-16le").replace(/^\0+|\0+$/g, "");
}
function textLength(value) {
  if (typeof value !== "string") {
    throw new InvalidPatchError("ASF text must be a string");
  }
  if (value.includes("\0") || /[\uD800-\uDFFF]/u.test(value)) {
    throw new InvalidPatchError("ASF text must not contain NUL or unpaired UTF-16 surrogates");
  }
  const length = (value.length + 1) * 2;
  if (length > MAX_HEADER_BYTES) {
    throw new UnsupportedFeatureError("ASF text exceeds 64 MiB");
  }
  return length;
}
function encodeUnicode(value) {
  return textEncode(`${value}\0`, "utf-16le");
}
function objectBytes(guid, body2) {
  const head = new Uint8Array(24);
  head.set(AsfGuid.encode(guid));
  UINT64_LE.put(head, 16, BigInt(24 + body2.length));
  return concatBytes(head, body2);
}
function attributeBytes(attribute2) {
  return typeof attribute2.value === "function" ? attribute2.value() : attribute2.value;
}
function objectSize(object) {
  if (object.children) {
    return 46 + object.children.reduce((sum, child) => sum + objectSize(child), 0);
  }
  if (!object.dirty) {
    return object.raw.length;
  }
  if (object.content) {
    return 34 + object.content.reduce((sum, value) => sum + value.length, 0);
  }
  const extended = object.guid === AsfGuid.ExtendedContentDescriptionObject.str;
  if ((object.attributes?.length ?? 0) > 65535) {
    throw new UnsupportedFeatureError("ASF metadata object exceeds 65535 attributes");
  }
  return 26 + (object.attributes ?? []).reduce((sum, attr) => sum + attributeSize(attr, extended), 0);
}
function attributeSize(attribute2, extended) {
  if (attribute2.raw) {
    return attribute2.raw.length;
  }
  return (extended ? 6 : 12) + textLength(attribute2.key) + attribute2.length + (extended && attribute2.type === 2 ? 2 : 0);
}
function renderObject(object) {
  if (object.children) {
    const children = object.children.map(renderObject);
    const head = new Uint8Array(22);
    head.set(EXTENSION_RESERVED.toBin());
    UINT16_LE.put(head, 16, 6);
    UINT32_LE.put(head, 18, children.reduce((sum, child) => sum + child.length, 0));
    return objectBytes(object.guid, concatBytes(head, ...children));
  }
  if (!object.dirty) {
    return object.raw;
  }
  if (object.content) {
    const lengths = new Uint8Array(10);
    object.content.forEach((value, index) => {
      UINT16_LE.put(lengths, index * 2, value.length);
    });
    return objectBytes(object.guid, concatBytes(lengths, ...object.content));
  }
  const extended = object.guid === AsfGuid.ExtendedContentDescriptionObject.str;
  const attributes = object.attributes ?? [];
  const body2 = new Uint8Array(objectSize(object) - 24);
  UINT16_LE.put(body2, 0, attributes.length);
  let offset = 2;
  for (const attribute2 of attributes) {
    if (attribute2.raw) {
      body2.set(attribute2.raw, offset);
      offset += attribute2.raw.length;
      continue;
    }
    const name = encodeUnicode(attribute2.key);
    let value = attributeBytes(attribute2);
    if (extended && attribute2.type === 2) {
      value = concatBytes(value, new Uint8Array(2));
    }
    if (extended) {
      UINT16_LE.put(body2, offset, name.length);
      body2.set(name, offset + 2);
      offset += 2 + name.length;
      UINT16_LE.put(body2, offset, attribute2.type);
      UINT16_LE.put(body2, offset + 2, value.length);
      offset += 4;
    } else {
      UINT16_LE.put(body2, offset, attribute2.language);
      UINT16_LE.put(body2, offset + 2, attribute2.stream);
      UINT16_LE.put(body2, offset + 4, name.length);
      UINT16_LE.put(body2, offset + 6, attribute2.type);
      UINT32_LE.put(body2, offset + 8, value.length);
      offset += 12;
      body2.set(name, offset);
      offset += name.length;
    }
    body2.set(value, offset);
    offset += value.length;
  }
  return objectBytes(object.guid, body2);
}
var MAX_HEADER_BYTES, MAX_OBJECTS, CONTENT_NAMES, EXTENSION_RESERVED, protectedObjects;
var init_objects = __esm({
  "node_modules/music-metadata/lib/write/asf/objects.js"() {
    init_lib2();
    init_lib3();
    init_AsfGuid();
    init_bytes();
    init_errors();
    MAX_HEADER_BYTES = 64 * 1024 * 1024;
    MAX_OBJECTS = 1e4;
    CONTENT_NAMES = ["Title", "Author", "Copyright", "Description", "Rating"];
    EXTENSION_RESERVED = new AsfGuid("ABD3D211-A9BA-11CF-8EE6-00C00C205365");
    protectedObjects = /* @__PURE__ */ new Set([
      AsfGuid.ContentEncryptionObject.str,
      AsfGuid.ExtendedContentEncryptionObject.str,
      AsfGuid.AdvancedContentEncryptionObject.str,
      AsfGuid.DigitalSignatureObject.str,
      AsfGuid.MarkerObject.str,
      AsfGuid.IndexObject.str,
      AsfGuid.MediaObjectIndexObject.str,
      AsfGuid.TimecodeIndexObject.str
    ]);
  }
});

// node_modules/music-metadata/lib/write/asf/tags.js
function applyPatch2(objects, patch, streams, languages) {
  const all = () => objects.flatMap((object) => [object, ...object.children ?? []]);
  const byGuid = /* @__PURE__ */ new Map();
  for (const object of all()) {
    if (!byGuid.has(object.guid)) {
      byGuid.set(object.guid, object);
    }
  }
  const remember = (object) => {
    if (!byGuid.has(object.guid)) {
      byGuid.set(object.guid, object);
    }
  };
  let changed = false;
  const remove = (keys) => {
    const names = new Set(keys);
    for (const object of all()) {
      const content = object.content;
      if (content) {
        CONTENT_NAMES.forEach((key, index) => {
          if (names.has(key) && content[index].length !== 0) {
            content[index] = new Uint8Array(0);
            object.dirty = changed = true;
          }
        });
      }
      if (object.attributes) {
        const retained = object.attributes.filter((attribute2) => !names.has(attribute2.key));
        if (retained.length !== object.attributes.length) {
          object.attributes = retained;
          object.dirty = changed = true;
        }
      }
    }
  };
  const target = (guid) => {
    const existing = byGuid.get(guid);
    if (existing) {
      return existing;
    }
    const object = { guid, raw: new Uint8Array(0), dirty: true };
    if (guid === AsfGuid.ContentDescriptionObject.str) {
      object.content = CONTENT_NAMES.map(() => new Uint8Array(0));
    } else {
      object.attributes = [];
    }
    remember(object);
    if (guid === AsfGuid.MetadataLibraryObject.str) {
      let extension = objects.find((obj) => obj.guid === AsfGuid.HeaderExtensionObject.str);
      if (!extension) {
        extension = { guid: AsfGuid.HeaderExtensionObject.str, raw: new Uint8Array(0), children: [] };
        objects.push(extension);
        remember(extension);
      }
      (extension.children ??= []).push(object);
    } else {
      objects.push(object);
    }
    return object;
  };
  const append = (attributes) => {
    for (const attribute2 of attributes) {
      checkKey(attribute2.key);
      if (attribute2.stream !== 0 && !streams.has(attribute2.stream)) {
        throw new InvalidPatchError("ASF native stream must identify an existing audio stream");
      }
      if (attribute2.language !== 0 && attribute2.language >= languages) {
        throw new InvalidPatchError("ASF native language must identify an existing Language List entry");
      }
      const fixed = CONTENT_NAMES.indexOf(attribute2.key);
      const scoped = attribute2.stream !== 0 || attribute2.language !== 0;
      if (fixed >= 0 && attribute2.type === 0 && attribute2.length <= 65535 && attributes.length === 1 && !scoped) {
        const object = target(AsfGuid.ContentDescriptionObject.str);
        (object.content ??= CONTENT_NAMES.map(() => new Uint8Array(0)))[fixed] = attributeBytes(attribute2);
        object.dirty = true;
      } else {
        const library = fixed >= 0 || scoped || attribute2.type === 6 || attribute2.length > 65535 || attributes.length > 1;
        const object = target(library ? AsfGuid.MetadataLibraryObject.str : AsfGuid.ExtendedContentDescriptionObject.str);
        (object.attributes ??= []).push(attribute2);
        object.dirty = true;
      }
      changed = true;
    }
  };
  const replace = (keys, attributes) => {
    remove(keys);
    append(attributes);
  };
  const previous = (keys, totalKey) => {
    let pair = { no: null, of: null };
    for (const object of all()) {
      for (const attribute2 of object.attributes ?? []) {
        if (!keys.includes(attribute2.key) && attribute2.key !== totalKey) {
          continue;
        }
        const bytes = attributeBytes(attribute2);
        let value;
        switch (attribute2.type) {
          case 0:
            value = unicode(bytes);
            break;
          case 3:
            value = String(UINT32_LE.get(bytes, 0));
            break;
          case 4:
            value = String(UINT64_LE.get(bytes, 0));
            break;
          case 5:
            value = String(UINT16_LE.get(bytes, 0));
            break;
          default:
            throw new UnsupportedFeatureError("Cannot merge ASF track/disc numbers with non-text/non-integer metadata");
        }
        if (attribute2.key === totalKey) {
          pair.of = CommonTagMapper.toIntOrNull(value);
        } else {
          const next = CommonTagMapper.normalizeTrack(value);
          pair = { no: next.no, of: pair.of ?? next.of };
        }
      }
    }
    return pair;
  };
  for (const [field, value] of Object.entries(patch)) {
    if (field === "native" || normalizedAliases2.has(field)) {
      continue;
    }
    if (value === void 0) {
      continue;
    }
    const keys = aliases2.get(field);
    if (!keys) {
      throw new UnsupportedFeatureError(`ASF does not support common field: ${field}; use native for unmapped attributes`);
    }
    const key = field === "discNumber" ? "WM/PartOfSet" : keys[0];
    if (field === "track" || field === "disk" || field === "trackNumber" || field === "discNumber") {
      const value2 = patch[field];
      const requested = typeof value2 === "number" ? { no: value2 } : normalizeNumberPair(value2, field);
      const pair = patch[canonicalNumberClears]?.has(field) ? null : requested;
      if (pair && pair.no === void 0 && pair.of === void 0) {
        continue;
      }
      const existing = pair && (pair.no === void 0 || pair.of === void 0) ? previous(keys, field !== "disk" && field !== "discNumber" && pair.of === void 0 ? "TotalTracks" : void 0) : { no: null, of: null };
      const no = pair?.no !== void 0 ? pair.no : existing.no;
      const of = pair?.of !== void 0 ? pair.of : existing.of;
      if (field !== "disk" && field !== "discNumber") {
        replace(keys, stringAttributes(key, pair === null || no === null ? null : [String(no)]));
        replace(["TotalTracks"], stringAttributes("TotalTracks", pair === null || of === null ? null : [String(of)]));
      } else {
        replace(keys, stringAttributes(key, pair === null || no === null && of === null ? null : [of === null ? String(no) : `${no ?? ""}/${of}`]));
      }
    } else if (field === "picture") {
      const attributes = (validatePictures(patch.picture) ?? []).map((picture) => {
        const role = picture.type ?? "Cover (front)";
        const type = PICTURE_TYPES.indexOf(role);
        if (type < 0) {
          throw new InvalidPatchError(`Invalid ASF picture type: ${role}`);
        }
        const mime = normalizePictureMimeType(picture.format);
        const description = picture.description ?? picture.name ?? "";
        const length = 5 + textLength(mime) + textLength(description) + picture.data.length;
        if (length > MAX_HEADER_BYTES - 64) {
          throw new UnsupportedFeatureError("ASF picture exceeds 64 MiB");
        }
        return attribute(key, 1, length, () => {
          const prefix = new Uint8Array(5);
          prefix[0] = type;
          UINT32_LE.put(prefix, 1, picture.data.length);
          return concatBytes(prefix, encodeUnicode(mime), encodeUnicode(description), picture.data);
        });
      });
      replace(keys, attributes);
    } else if (field === "compilation") {
      if (value !== null && typeof value !== "boolean") {
        throw new InvalidPatchError("compilation must be a boolean or null");
      }
      replace(keys, value === null ? [] : [typedAttribute(key, { type: "bool", value })]);
    } else if (field === "rating") {
      if (value !== null && !Array.isArray(value)) {
        throw new InvalidPatchError("rating must be an array or null");
      }
      const ratings = (patch.rating ?? []).flatMap((entry) => {
        if (!entry || typeof entry !== "object") {
          throw new InvalidPatchError("Invalid ASF rating");
        }
        if (entry.rating === void 0) {
          return [];
        }
        if (typeof entry.rating !== "number" || !Number.isFinite(entry.rating) || entry.rating < 0 || entry.rating > 1) {
          throw new InvalidPatchError("ASF rating must be between 0 and 1");
        }
        if (entry.source !== void 0 && (typeof entry.source !== "string" || entry.source.includes("|"))) {
          throw new InvalidPatchError("Invalid ASF rating source");
        }
        const sharedRating = Math.round(entry.rating * 99);
        const popularimeterRating = entry.rating === 0 ? 1 : Math.max(2, 1 + Math.round(entry.rating * 254));
        return entry.source !== void 0 || sharedRating === 0 ? stringAttributes("POPULARIMETER", [`${entry.source ?? ""}|${popularimeterRating}|0`]) : [typedAttribute("WM/SharedUserRating", { type: "dword", value: sharedRating })];
      });
      replace(keys, ratings);
    } else {
      const values2 = field === "comments" ? normalizeComments(patch.comments)?.map((comment) => comment.text ?? "") ?? null : field === "lyrics" ? normalizeLyrics(patch.lyrics)?.map(lyricsText) ?? null : commonText(value, field);
      replace(keys, stringAttributes(key, values2));
    }
  }
  if (patch.native !== void 0 && patch.native !== null) {
    if (typeof patch.native !== "object" || Array.isArray(patch.native)) {
      throw new InvalidPatchError("native must be an object or null");
    }
    const entries = Object.entries(patch.native).filter(([, value]) => value !== void 0);
    remove(entries.map(([key]) => key));
    for (const [key, value] of entries) {
      checkKey(key);
      let attributes;
      if (value instanceof Uint8Array) {
        attributes = [attribute(key, 1, value.length, value)];
      } else if (value !== null && typeof value === "object" && (!Array.isArray(value) || value.some((v) => typeof v !== "string"))) {
        attributes = (Array.isArray(value) ? value : [value]).map((entry) => typedAttribute(key, entry));
      } else {
        attributes = stringAttributes(key, textValues(value));
      }
      append(attributes);
    }
  }
  return changed;
}
function checkKey(key) {
  if (!key || textLength(key) > 65535) {
    throw new InvalidPatchError("ASF attribute names must contain 1\u201332766 UTF-16 code units");
  }
}
function attribute(key, type, length, value) {
  if (length > MAX_HEADER_BYTES - 64) {
    throw new UnsupportedFeatureError("ASF attribute exceeds 64 MiB");
  }
  return { key, type, length, value, language: 0, stream: 0 };
}
function stringAttributes(key, values2) {
  return (values2 ?? []).map((value) => attribute(key, 0, textLength(value), () => encodeUnicode(value)));
}
function typedAttribute(key, entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    throw new InvalidPatchError("ASF typed native attributes must be objects with type and value");
  }
  for (const property of Object.keys(entry)) {
    if (!["type", "value", "language", "stream"].includes(property)) {
      throw new InvalidPatchError(`Unknown ASF native attribute property: ${property}`);
    }
  }
  const { type, value } = entry;
  let result;
  if (type === "unicode" && typeof value === "string") {
    result = stringAttributes(key, [value])[0];
  } else if (type === "binary" && value instanceof Uint8Array) {
    result = attribute(key, 1, value.length, value);
  } else if (type === "guid" && typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)) {
    result = attribute(key, 6, 16, AsfGuid.encode(value));
  } else if (type === "bool" && typeof value === "boolean") {
    const bytes = new Uint8Array(2);
    UINT16_LE.put(bytes, 0, value ? 1 : 0);
    result = attribute(key, 2, 2, bytes);
  } else if ((type === "word" || type === "dword") && typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= (type === "word" ? 65535 : 4294967295)) {
    const bytes = new Uint8Array(type === "word" ? 2 : 4);
    (type === "word" ? UINT16_LE : UINT32_LE).put(bytes, 0, value);
    result = attribute(key, type === "word" ? 5 : 3, bytes.length, bytes);
  } else if (type === "qword" && (typeof value === "bigint" || typeof value === "number" && Number.isSafeInteger(value)) && BigInt(value) >= 0n && BigInt(value) <= 0xffffffffffffffffn) {
    const bytes = new Uint8Array(8);
    UINT64_LE.put(bytes, 0, BigInt(value));
    result = attribute(key, 4, 8, bytes);
  } else {
    throw new InvalidPatchError(`Invalid ASF native attribute type/value for ${key}`);
  }
  for (const scope of ["language", "stream"]) {
    const index = entry[scope] === void 0 ? 0 : entry[scope];
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index > (scope === "stream" ? 127 : 65535)) {
      throw new InvalidPatchError(`Invalid ASF native ${scope}`);
    }
    result[scope] = index;
  }
  return result;
}
var aliases2, normalizedAliases2;
var init_tags = __esm({
  "node_modules/music-metadata/lib/write/asf/tags.js"() {
    init_lib3();
    init_AsfGuid();
    init_AsfTagMapper();
    init_GenericTagMapper();
    init_flac();
    init_bytes();
    init_errors();
    init_lyrics();
    init_patch();
    init_common();
    init_fields();
    init_objects();
    aliases2 = nativeAliases(asfTagMap);
    aliases2.set("track", ["WM/TrackNumber"]);
    aliases2.set("disk", ["WM/PartOfSet"]);
    normalizedAliases2 = /* @__PURE__ */ new Set([
      "year",
      "trackTotal",
      "discTotal",
      "replayGainTrackGainRatio",
      "replayGainTrackPeakRatio"
    ]);
  }
});

// node_modules/music-metadata/lib/write/asf/asf.js
var asf_exports = {};
__export(asf_exports, {
  buildAsfUpdate: () => buildAsfUpdate
});
async function buildAsfUpdate(source, patch, options) {
  if (options.replaceId3) {
    throw new UnsupportedFeatureError("ASF does not support ID3 options");
  }
  if (options.padding !== void 0 && (!Number.isSafeInteger(options.padding) || options.padding < 0)) {
    throw new InvalidPatchError("ASF padding must be a non-negative safe integer");
  }
  const head = await source.read(0, 30);
  const oldSize = safeSize(head, 16);
  const count = UINT32_LE.get(head, 24);
  if (oldSize < 30 || oldSize > source.size || count === 0 || head[28] !== 1 || head[29] !== 2) {
    throw new InvalidFileError("Invalid ASF Header Object");
  }
  if (oldSize > MAX_HEADER_BYTES || count > MAX_OBJECTS) {
    throw new UnsupportedFeatureError("ASF header exceeds 64 MiB or 10000 objects");
  }
  const objects = parseObjects(await source.read(0, oldSize), 30, count);
  const singletons = /* @__PURE__ */ new Set([
    AsfGuid.FilePropertiesObject.str,
    AsfGuid.HeaderExtensionObject.str,
    AsfGuid.ContentDescriptionObject.str,
    AsfGuid.ExtendedContentDescriptionObject.str,
    AsfGuid.MetadataObject.str,
    AsfGuid.MetadataLibraryObject.str,
    AsfGuid.LanguageListObject.str
  ]);
  const seen = /* @__PURE__ */ new Set();
  let languages = 0;
  const streams = /* @__PURE__ */ new Set();
  for (const object of objects.flatMap((obj) => [obj, ...obj.children ?? []])) {
    if (singletons.has(object.guid)) {
      if (seen.has(object.guid)) {
        throw new InvalidFileError("Duplicate ASF singleton header object");
      }
      seen.add(object.guid);
    }
    if (object.guid === AsfGuid.StreamPropertiesObject.str) {
      const body3 = object.raw.subarray(24);
      ensureAvailable3(body3, 0, 54);
      const flags = UINT16_LE.get(body3, 48);
      if (AsfGuid.decode(body3) !== AsfGuid.AudioMedia.str || flags & 32768) {
        throw new UnsupportedFeatureError("ASF writing supports unencrypted audio-only streams");
      }
      const stream = flags & 127;
      const audioLength = UINT32_LE.get(body3, 40);
      if (!stream || streams.has(stream) || audioLength < 16 || 54 + audioLength + UINT32_LE.get(body3, 44) !== body3.length) {
        throw new InvalidFileError("Invalid ASF audio Stream Properties Object");
      }
      streams.add(stream);
    }
    if (object.guid === AsfGuid.LanguageListObject.str) {
      const body3 = object.raw.subarray(24);
      ensureAvailable3(body3, 0, 2);
      languages = UINT16_LE.get(body3, 0);
      let offset2 = 2;
      for (let i = 0; i < languages; i++) {
        ensureAvailable3(body3, offset2, 1);
        const length = body3[offset2++];
        ensureAvailable3(body3, offset2, length);
        if (length % 2 !== 0) {
          throw new InvalidFileError("Invalid ASF Language List string length");
        }
        offset2 += length;
      }
      if (offset2 !== body3.length) {
        throw new InvalidFileError("ASF Language List count does not consume the object");
      }
    }
  }
  for (const object of objects.flatMap((obj) => [obj, ...obj.children ?? []])) {
    if (object.guid === AsfGuid.ExtendedStreamPropertiesObject.str) {
      validateExtendedStream(object.raw.subarray(24), streams);
    }
  }
  const properties = objects.find((object) => object.guid === AsfGuid.FilePropertiesObject.str);
  if (!properties || streams.size === 0) {
    throw new InvalidFileError("ASF writing requires File Properties and audio Stream Properties objects");
  }
  const body2 = properties.raw.subarray(24);
  if (body2.length !== 80) {
    throw new InvalidFileError("Invalid ASF File Properties Object size");
  }
  if (UINT32_LE.get(body2, 64) & 1) {
    throw new UnsupportedFeatureError("Broadcast ASF files cannot be rewritten");
  }
  const data2 = await source.read(oldSize, 50);
  const dataSize = safeSize(data2, 16);
  if (AsfGuid.decode(data2) !== AsfGuid.DataObject.str || dataSize < 50 || dataSize > source.size - oldSize || AsfGuid.decode(data2, 24) !== AsfGuid.decode(body2) || UINT16_LE.get(data2, 48) !== 257 || UINT64_LE.get(data2, 40) !== UINT64_LE.get(body2, 32)) {
    throw new InvalidFileError("Invalid ASF Data Object size, file identifier, packet count or reserved bytes");
  }
  const minPacket = UINT32_LE.get(body2, 68);
  const maxPacket = UINT32_LE.get(body2, 72);
  if (minPacket === 0 || maxPacket < minPacket) {
    throw new InvalidFileError("Invalid ASF packet size");
  }
  const packetCount = UINT64_LE.get(data2, 40);
  const packetBytes = BigInt(dataSize - 50);
  if (packetBytes < packetCount * BigInt(minPacket) || packetBytes > packetCount * BigInt(maxPacket)) {
    throw new InvalidFileError("ASF packet count and data size disagree");
  }
  let offset = oldSize + dataSize;
  let indexes = 0;
  while (offset < source.size) {
    if (++indexes > MAX_OBJECTS) {
      throw new UnsupportedFeatureError("ASF file exceeds 10000 trailing indexes");
    }
    const index = await source.read(offset, 24);
    const size2 = safeSize(index, 16);
    if (size2 < 24 || size2 > source.size - offset) {
      throw new InvalidFileError("Invalid ASF trailing object size");
    }
    if (AsfGuid.decode(index) !== AsfGuid.SimpleIndexObject.str) {
      throw new UnsupportedFeatureError("ASF writing supports only trailing Simple Index objects");
    }
    if (size2 < 56) {
      throw new InvalidFileError("Truncated ASF Simple Index Object");
    }
    const info = await source.read(offset + 24, 32);
    if (AsfGuid.decode(info) !== AsfGuid.decode(body2) || 56 + UINT32_LE.get(info, 28) * 6 !== size2) {
      throw new InvalidFileError("Invalid ASF Simple Index Object");
    }
    offset += size2;
  }
  let paddingBytes = objects.flatMap((object) => [object, ...object.children ?? []]).filter((obj) => obj.guid === AsfGuid.PaddingObject.str).reduce((sum, obj) => sum + obj.raw.length - 24, 0);
  const changed = applyPatch2(objects, patch, streams, languages);
  if (!changed && options.padding === void 0) {
    return { chunks: [{ source, offset: 0, length: source.size }], paddingBytes };
  }
  const retained = objects.filter((obj) => obj.guid !== AsfGuid.PaddingObject.str);
  for (const object of retained) {
    if (object.children) {
      object.children = object.children.filter((child) => child.guid !== AsfGuid.PaddingObject.str);
    }
  }
  const needed = 30 + retained.reduce((sum, obj) => sum + objectSize(obj), 0);
  paddingBytes = options.padding ?? 0;
  const size = needed + (paddingBytes ? 24 + paddingBytes : 0);
  const objectCount = retained.length + (paddingBytes ? 1 : 0);
  const totalObjects = objectCount + retained.reduce((sum, object) => sum + (object.children?.length ?? 0), 0);
  const totalRecords = retained.flatMap((object) => [object, ...object.children ?? []]).reduce((sum, object) => sum + (object.attributes?.length ?? 0), 0);
  if (size > MAX_HEADER_BYTES || totalObjects > MAX_OBJECTS || totalRecords > 1e5) {
    throw new UnsupportedFeatureError("ASF output header exceeds 64 MiB, 10000 objects or 100000 metadata records");
  }
  const newFileSize = source.size - oldSize + size;
  if (!Number.isSafeInteger(newFileSize)) {
    throw new UnsupportedFeatureError("ASF output file size exceeds the safe integer range");
  }
  UINT64_LE.put(properties.raw, 40, BigInt(newFileSize));
  UINT64_LE.put(head, 16, BigInt(size));
  UINT32_LE.put(head, 24, objectCount);
  const rendered = retained.map(renderObject);
  if (paddingBytes) {
    rendered.push(objectBytes(AsfGuid.PaddingObject.str, new Uint8Array(paddingBytes)));
  }
  return {
    chunks: [concatBytes(head, ...rendered), { source, offset: oldSize, length: source.size - oldSize }],
    paddingBytes
  };
}
function validateExtendedStream(bytes, streams) {
  ensureAvailable3(bytes, 0, 64);
  if (!streams.has(UINT16_LE.get(bytes, 48) & 127)) {
    throw new UnsupportedFeatureError("ASF extended streams must refer to audio streams defined in the main header");
  }
  let offset = 64;
  for (let index = 0; index < UINT16_LE.get(bytes, 60); index++) {
    ensureAvailable3(bytes, offset, 4);
    const length = UINT16_LE.get(bytes, offset + 2);
    ensureAvailable3(bytes, offset + 4, length);
    if (length % 2 !== 0) {
      throw new InvalidFileError("Invalid ASF extended stream name length");
    }
    offset += 4 + length;
  }
  for (let index = 0; index < UINT16_LE.get(bytes, 62); index++) {
    ensureAvailable3(bytes, offset, 22);
    const length = UINT32_LE.get(bytes, offset + 18);
    ensureAvailable3(bytes, offset + 22, length);
    offset += 22 + length;
  }
  if (offset !== bytes.length) {
    throw new UnsupportedFeatureError("ASF embedded stream definitions cannot be rewritten");
  }
}
var init_asf = __esm({
  "node_modules/music-metadata/lib/write/asf/asf.js"() {
    init_lib3();
    init_AsfGuid();
    init_bytes();
    init_errors();
    init_objects();
    init_tags();
  }
});

// node_modules/music-metadata/lib/write/core/source.shared.js
function isUint8Array(value) {
  return ArrayBuffer.isView(value) && Object.prototype.toString.call(value) === "[object Uint8Array]";
}
var TokenizerSource;
var init_source_shared = __esm({
  "node_modules/music-metadata/lib/write/core/source.shared.js"() {
    init_errors();
    TokenizerSource = class {
      tokenizer;
      constructor(tokenizer) {
        this.tokenizer = tokenizer;
      }
      get size() {
        return this.tokenizer.fileInfo.size;
      }
      async read(offset, length, target) {
        if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length) || length < 0) {
          throw new InvalidFileError(`Invalid read range: offset=${offset}, length=${length}`);
        }
        if (offset + length > this.size) {
          throw new InvalidFileError(`Unexpected end of file: need ${length} byte(s) at offset ${offset}, but only ${this.size - offset} available`);
        }
        if (target !== void 0 && target.length < length) {
          throw new RangeError(`Read target of ${target.length} byte(s) is smaller than the ${length} byte(s) to read`);
        }
        if (length === 0) {
          return target === void 0 ? new Uint8Array(0) : target.subarray(0, 0);
        }
        const result = target === void 0 ? new Uint8Array(length) : target.subarray(0, length);
        const bytesRead = await this.tokenizer.readBuffer(result, {
          position: offset,
          length,
          mayBeLess: true
        });
        if (bytesRead !== length) {
          throw new InvalidFileError(`Unexpected end of file while reading at offset ${offset + bytesRead}`);
        }
        return result;
      }
      async close() {
        await this.tokenizer.close();
      }
    };
  }
});

// node_modules/music-metadata/lib/write/core/source.browser.js
function isBlob(input) {
  if (typeof input !== "object" || input === null) {
    return false;
  }
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    return true;
  }
  const candidate = input;
  return typeof candidate.size === "number" && typeof candidate.slice === "function";
}
async function openSource(input) {
  if (isUint8Array(input)) {
    return new TokenizerSource(fromBuffer(input));
  }
  if (isBlob(input)) {
    return new TokenizerSource(fromBlob(input));
  }
  throw new TypeError("data must be a Uint8Array or a Blob");
}
var init_source_browser = __esm({
  "node_modules/music-metadata/lib/write/core/source.browser.js"() {
    init_lib();
    init_source_shared();
  }
});

// node_modules/music-metadata/lib/write/wav/wav.js
var wav_exports = {};
__export(wav_exports, {
  buildWavUpdate: () => buildWavUpdate
});
async function buildWavUpdate(source, patch, options) {
  const header2 = await source.read(0, 12);
  if (String.fromCharCode(...header2.subarray(0, 4)) !== "RIFF" || String.fromCharCode(...header2.subarray(8, 12)) !== "WAVE") {
    throw new UnsupportedFeatureError("Only RIFF/WAVE containers are supported");
  }
  const view = new DataView(header2.buffer, header2.byteOffset, header2.byteLength);
  const end = view.getUint32(4, true) + 8;
  if (end < 12 || end > source.size) {
    throw new InvalidFileError("Invalid RIFF size");
  }
  const chunks = [];
  const info = [];
  let tag = new Uint8Array(0);
  let hasTag = false;
  let hasFormat = false;
  let hasData = false;
  let count = 0;
  for (let offset = 12; offset < end; ) {
    if (++count > MAX_CHUNKS) {
      throw new InvalidFileError("Too many RIFF chunks");
    }
    if (offset + 8 > end) {
      throw new InvalidFileError("Truncated RIFF chunk header");
    }
    const chunk = await source.read(offset, 8);
    const id = String.fromCharCode(...chunk.subarray(0, 4));
    const size = new DataView(chunk.buffer, chunk.byteOffset, 8).getUint32(4, true);
    const length = 8 + size + size % 2;
    if (offset + length > end) {
      throw new InvalidFileError("RIFF chunk exceeds container size");
    }
    if (id === "id3 " || id === "ID3 ") {
      if (hasTag) {
        throw new UnsupportedFeatureError("Multiple WAV ID3 chunks are not supported");
      }
      if (size > 64 * 1024 * 1024 + 20) {
        throw new InvalidFileError("WAV ID3 chunk exceeds 64 MiB");
      }
      tag = await source.read(offset + 8, size);
      if (size < 10 || String.fromCharCode(...tag.subarray(0, 3)) !== "ID3") {
        throw new InvalidFileError("Invalid WAV ID3 chunk");
      }
      hasTag = true;
    } else {
      if (id === "fmt ") {
        if (size < 16) {
          throw new InvalidFileError("Truncated WAV format chunk");
        }
        hasFormat = true;
      }
      if (id === "data") {
        hasData = true;
      }
      if (id === "LIST" && size >= 4 && decodeAscii(await source.read(offset + 8, 4)) === "INFO") {
        info.push({ index: chunks.length, offset: offset + 8, size });
      }
      const bextDate = offset + 8 + originationDate.offset;
      if (id === "bext" && patch.recordingDate !== void 0 && size >= originationDate.offset + originationDate.length) {
        const date = updateOriginationDate(await source.read(bextDate, originationDate.length), patch.recordingDate);
        const dateEnd = bextDate + originationDate.length;
        chunks.push({ source, offset, length: bextDate - offset }, date, {
          source,
          offset: dateEnd,
          length: offset + length - dateEnd
        });
      } else {
        chunks.push({ source, offset, length });
      }
    }
    offset += length;
  }
  if (!hasFormat || !hasData) {
    throw new InvalidFileError("WAV requires fmt and data chunks");
  }
  patch = await removeInfoFields(source, chunks, info, patch);
  const tagSource = await openSource(tag);
  let update;
  try {
    update = await buildId3Update(tagSource, patch, options, true);
    if (tag.subarray(tag.length - update.audioLength).some((byte) => byte !== 0)) {
      throw new InvalidFileError("Unexpected bytes after WAV ID3 tag");
    }
  } finally {
    await tagSource.close();
  }
  const id3Header = new Uint8Array(8);
  id3Header.set([105, 100, 51, 32]);
  new DataView(id3Header.buffer).setUint32(4, update.metadata.length, true);
  chunks.push(id3Header, update.metadata);
  if (update.metadata.length % 2) {
    chunks.push(new Uint8Array(1));
  }
  const riffSize = 4 + chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (riffSize > 4294967295) {
    throw new UnsupportedFeatureError("WAV exceeds RIFF 32-bit size limit");
  }
  view.setUint32(4, riffSize, true);
  if (end < source.size) {
    chunks.push({ source, offset: end, length: source.size - end });
  }
  return { chunks: [header2, ...chunks], paddingBytes: update.paddingBytes };
}
function updateOriginationDate(stored, patch) {
  const date = parseOriginationDate(textValues(patch)?.at(-1) ?? "");
  if (date !== void 0 && date === parseOriginationDate(decodeAscii(stored))) {
    return stored;
  }
  return date === void 0 ? new Uint8Array(originationDate.length) : textEncode(date, "ascii");
}
async function hasInfoField(source, start, listSize, ids) {
  const end = start + listSize;
  let count = 0;
  for (let offset = start + 4; offset + 8 <= end; ) {
    if (++count > MAX_CHUNKS) {
      throw new InvalidFileError("Too many RIFF INFO fields");
    }
    const header2 = await source.read(offset, 8);
    const size = new DataView(header2.buffer, header2.byteOffset, 8).getUint32(4, true);
    if (size > end - offset - 8) {
      return false;
    }
    if (ids.has(String.fromCharCode(...header2.subarray(0, 4)))) {
      return true;
    }
    offset += 8 + size + size % 2;
  }
  return false;
}
async function removeInfoFields(source, chunks, info, patch) {
  const fields = /* @__PURE__ */ new Set();
  for (const [field, value] of Object.entries(patch)) {
    if (field !== "native" && value !== void 0) {
      fields.add(field);
    }
  }
  const track = normalizeNumberPair(patch.track, "track");
  const partial = !!track && track.no === void 0 !== (track.of === void 0);
  if (track === null || track && (track.no === null || track.of === null || track.no !== void 0 && track.of !== void 0)) {
    fields.add("trackNumber");
  }
  for (const [field, alias] of [
    ["date", "year"],
    ["year", "date"]
  ]) {
    if (fields.has(field)) {
      fields.add(alias);
    }
  }
  const ids = new Set([...fields].flatMap((field) => infoFields.get(field) ?? []));
  let trackRemoved = false;
  for (const { index, offset: start, size: listSize } of ids.size > 0 ? info : []) {
    if (listSize > MAX_INFO_BYTES) {
      if (await hasInfoField(source, start, listSize, ids)) {
        throw new InvalidFileError("RIFF INFO list exceeds 16 MiB");
      }
      continue;
    }
    const data2 = await source.read(start, listSize);
    const kept = [];
    let removed = false;
    let removedTrack = false;
    let offset = 4;
    while (offset + 8 <= data2.length) {
      const id = String.fromCharCode(...data2.subarray(offset, offset + 4));
      const size = new DataView(data2.buffer, data2.byteOffset + offset + 4, 4).getUint32(0, true);
      if (size > data2.length - offset - 8) {
        break;
      }
      const end = Math.min(data2.length, offset + 8 + size + size % 2);
      if (ids.has(id)) {
        removed = true;
        removedTrack ||= riffInfoTagMap[id] === "trackNumber";
      } else {
        kept.push(data2.subarray(offset, end));
      }
      offset = end;
    }
    if (!removed) {
      continue;
    }
    if (offset < data2.length) {
      kept.push(data2.subarray(offset));
    }
    trackRemoved ||= removedTrack;
    const length = kept.reduce((sum, field) => sum + field.length, 0);
    const list2 = new Uint8Array(length === 0 ? 0 : 12 + length + length % 2);
    if (length > 0) {
      list2.set([76, 73, 83, 84]);
      new DataView(list2.buffer).setUint32(4, 4 + length, true);
      list2.set([73, 78, 70, 79], 8);
      let position = 12;
      for (const field of kept) {
        list2.set(field, position);
        position += field.length;
      }
    }
    chunks[index] = list2;
  }
  if (!trackRemoved || !track || !partial) {
    return patch;
  }
  const { parseFromTokenizer: parseFromTokenizer2 } = await Promise.resolve().then(() => (init_core2(), core_exports));
  source.tokenizer.setPosition(0);
  try {
    const { common } = await parseFromTokenizer2(source.tokenizer, { skipCovers: true });
    const kept = track.no === void 0 ? { no: common.trackNumber } : { of: common.trackTotal };
    return { ...patch, track: { ...track, ...normalizeNumberPair(kept, "track") } };
  } catch {
    return patch;
  }
}
var MAX_INFO_BYTES, MAX_CHUNKS, infoFields;
var init_wav = __esm({
  "node_modules/music-metadata/lib/write/wav/wav.js"() {
    init_lib2();
    init_RiffInfoTagMap();
    init_OriginationDate();
    init_bytes();
    init_errors();
    init_patch();
    init_source_browser();
    init_id3v23();
    MAX_INFO_BYTES = 16 * 1024 * 1024;
    MAX_CHUNKS = 1e5;
    infoFields = /* @__PURE__ */ new Map();
    for (const [id, field] of Object.entries(riffInfoTagMap)) {
      infoFields.set(field, [...infoFields.get(field) ?? [], id]);
    }
  }
});

// node_modules/music-metadata/lib/write/mp4/atoms.js
function atom(type, ...parts) {
  if (parts.reduce((sum, part) => sum + part.length, 8) > limit) {
    throw new UnsupportedFeatureError("MP4 metadata atom exceeds 64 MiB");
  }
  const body2 = concatBytes(...parts);
  if (type.length !== 4 || body2.length > 4294967287) {
    throw new InvalidPatchError("Invalid MP4 atom");
  }
  return concatBytes(u32(body2.length + 8), Uint8Array.from(type, (c) => c.charCodeAt(0)), body2);
}
function header(bytes, start, end) {
  if (end - start < 8) {
    throw new InvalidFileError("Truncated MP4 atom header");
  }
  let size = UINT32_BE.get(bytes, start);
  let length = 8;
  if (size === 1) {
    if (end - start < 16) {
      throw new InvalidFileError("Truncated MP4 extended size");
    }
    const big = UINT64_BE.get(bytes, start + 8);
    if (big > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new InvalidFileError("MP4 atom exceeds safe offset range");
    }
    size = Number(big);
    length = 16;
  } else if (size === 0) {
    size = end - start;
  }
  if (size < length || size > end - start) {
    throw new InvalidFileError("Invalid MP4 atom size");
  }
  return { type: fourcc(bytes, start + 4), start, end: start + size, header: length };
}
function boxes(bytes, start = 0, end = bytes.length, budget = { remaining: maxAtoms }) {
  const result = [];
  while (start < end) {
    if (--budget.remaining < 0) {
      throw new UnsupportedFeatureError("MP4 atom count exceeds limit");
    }
    const box = header(bytes, start, end);
    result.push(box);
    start = box.end;
  }
  return result;
}
function copyBox(bytes, box) {
  return UINT32_BE.get(bytes, box.start) === 0 ? atom(box.type, bytes.subarray(box.start + box.header, box.end)) : bytes.subarray(box.start, box.end);
}
var limit, maxAtoms, fourcc, u32, zeros;
var init_atoms = __esm({
  "node_modules/music-metadata/lib/write/mp4/atoms.js"() {
    init_lib3();
    init_bytes();
    init_errors();
    limit = 64 * 1024 * 1024;
    maxAtoms = 1e5;
    fourcc = (bytes, offset) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
    u32 = (n) => {
      const b = new Uint8Array(4);
      UINT32_BE.put(b, 0, n);
      return b;
    };
    zeros = new Uint8Array(4);
  }
});

// node_modules/music-metadata/lib/write/mp4/quicktime.js
function quickTimeTrack(chapters, id, timeScale) {
  const firstStart = chapters[0].start;
  const trackDuration = chapters[chapters.length - 1].end;
  const mediaDuration = trackDuration - firstStart;
  const wide = trackDuration >= 4294967295;
  const timeWidth = wide ? 8 : 4;
  const idOffset = wide ? 20 : 12;
  const putTime = (bytes, offset, time) => {
    if (wide) {
      INT64_BE.put(bytes, offset, BigInt(time));
    } else if (time === -1) {
      UINT32_BE.put(bytes, offset, 4294967295);
    } else {
      UINT32_BE.put(bytes, offset, time);
    }
  };
  const trackHeader2 = new Uint8Array(wide ? 96 : 84);
  trackHeader2[0] = wide ? 1 : 0;
  trackHeader2[3] = 2;
  UINT32_BE.put(trackHeader2, idOffset, id);
  putTime(trackHeader2, idOffset + 8, trackDuration);
  trackHeader2.set(identityMatrix, wide ? 52 : 40);
  const mediaHeader = new Uint8Array(wide ? 36 : 24);
  mediaHeader[0] = trackHeader2[0];
  UINT32_BE.put(mediaHeader, idOffset, timeScale);
  putTime(mediaHeader, idOffset + 4, mediaDuration);
  UINT16_BE.put(mediaHeader, idOffset + 4 + timeWidth, 21956);
  const edits = [];
  if (firstStart > 0) {
    const entryWidth = 2 * timeWidth + 4;
    const list2 = new Uint8Array(8 + 2 * entryWidth);
    list2[0] = trackHeader2[0];
    UINT32_BE.put(list2, 4, 2);
    putTime(list2, 8, firstStart);
    putTime(list2, 8 + timeWidth, -1);
    UINT32_BE.put(list2, 8 + 2 * timeWidth, 65536);
    putTime(list2, 8 + entryWidth, mediaDuration);
    UINT32_BE.put(list2, 8 + entryWidth + 2 * timeWidth, 65536);
    edits.push(atom("edts", atom("elst", list2)));
  }
  const textEntry = new Uint8Array(58);
  UINT16_BE.put(textEntry, 6, 1);
  UINT32_BE.put(textEntry, 8, 1);
  UINT16_BE.put(textEntry, 38, 3);
  textEntry.set(encodeUtf8("Geneva"), 51);
  const encoding = atom("encd", u32(256));
  const timing = new Uint8Array(8 * chapters.length);
  const samples = chapters.map(({ start, end, title }, index) => {
    const duration = end - start;
    if (duration > 4294967295) {
      throw new UnsupportedFeatureError("QuickTime chapter duration exceeds the sample timing range");
    }
    UINT32_BE.put(timing, 8 * index, 1);
    UINT32_BE.put(timing, 8 * index + 4, duration);
    const sample = new Uint8Array(2 + title.length + encoding.length);
    UINT16_BE.put(sample, 0, title.length);
    sample.set(title, 2);
    sample.set(encoding, 2 + title.length);
    return sample;
  });
  const count = u32(samples.length);
  const sampleData = new Uint8Array(samples.reduce((length, sample) => length + sample.length, 0));
  const sampleSizes = new Uint8Array(4 * samples.length);
  let position = 0;
  for (const [index, sample] of samples.entries()) {
    sampleData.set(sample, position);
    position += sample.length;
    UINT32_BE.put(sampleSizes, 4 * index, sample.length);
  }
  const dataReference = atom("dinf", atom("dref", zeros, u32(1), atom("url ", u32(1))));
  const graphicsMode = atom("gmin", zeros, u32(4227072), u32(2147516416), zeros);
  const mediaInfo = atom("gmhd", graphicsMode, atom("text", identityMatrix));
  const mediaHandler = atom("hdlr", zeros, zeros, encodeUtf8("text"), new Uint8Array(12), encodeUtf8("Chapters\0"));
  const description = atom("stsd", zeros, u32(1), atom("text", textEntry));
  const sampleTiming = atom("stts", zeros, count, timing);
  const sampleToChunk = atom("stsc", zeros, u32(1), u32(1), count, u32(1));
  const sampleSizeTable = atom("stsz", zeros, zeros, count, sampleSizes);
  return {
    media: atom("mdat", sampleData),
    buildTrack(offset) {
      const chunkOffset = new Uint8Array(8);
      UINT64_BE.put(chunkOffset, 0, BigInt(offset));
      const table2 = atom("stbl", description, sampleTiming, sampleToChunk, sampleSizeTable, atom("co64", zeros, u32(1), chunkOffset));
      const media = atom("mdia", atom("mdhd", mediaHeader), mediaHandler, atom("minf", mediaInfo, dataReference, table2));
      return atom("trak", atom("tkhd", trackHeader2), ...edits, media);
    }
  };
}
var identityMatrix;
var init_quicktime = __esm({
  "node_modules/music-metadata/lib/write/mp4/quicktime.js"() {
    init_lib3();
    init_bytes();
    init_errors();
    init_atoms();
    identityMatrix = new Uint8Array(36);
    UINT32_BE.put(identityMatrix, 0, 65536);
    UINT32_BE.put(identityMatrix, 16, 65536);
    UINT32_BE.put(identityMatrix, 32, 1073741824);
  }
});

// node_modules/music-metadata/lib/write/mp4/chapters.js
function trackHeader(bytes, children) {
  const headers = children.filter((b) => b.type === "tkhd");
  if (headers.length !== 1) {
    throw new InvalidFileError("MP4 track requires one header");
  }
  const header2 = headers[0];
  const start = header2.start + header2.header;
  const version = bytes[start];
  const offset = version === 0 ? 12 : version === 1 ? 20 : -1;
  if (offset < 0 || header2.end - start < (version === 1 ? 50 : 38)) {
    throw new InvalidFileError("Invalid MP4 track header");
  }
  const id = UINT32_BE.get(bytes, start + offset);
  if (id === 0) {
    throw new InvalidFileError("Invalid MP4 track ID");
  }
  return { id, flags: UINT24_BE.get(bytes, start + 1) };
}
function chapterUpdate(bytes, root, chapters, format) {
  if (chapters !== null && !Array.isArray(chapters)) {
    throw new InvalidPatchError("MP4 chapters must be an array");
  }
  if (chapters !== null && format === "nero" && chapters.length > 255) {
    throw new InvalidPatchError("MP4 chapter lists support an array of at most 255 chapters");
  }
  const maxTitleBytes = format === "nero" ? 255 : 65535;
  const budget = { remaining: maxAtoms };
  const children = boxes(bytes, root.start + root.header, root.end, budget);
  const tracks = children.filter((box) => box.type === "trak");
  const removedTracks = /* @__PURE__ */ new Set();
  const nonChapterTargets = /* @__PURE__ */ new Set();
  const ids = /* @__PURE__ */ new Map();
  for (const track of tracks) {
    const trackChildren = boxes(bytes, track.start + track.header, track.end, budget);
    const { id, flags } = trackHeader(bytes, trackChildren);
    if (ids.has(id)) {
      throw new InvalidFileError("Duplicate MP4 track ID");
    }
    ids.set(id, { box: track, children: trackChildren, flags });
    for (const ref of trackChildren.filter((b) => b.type === "tref")) {
      for (const group of boxes(bytes, ref.start + ref.header, ref.end, budget)) {
        if ((group.end - group.start - group.header) % 4) {
          throw new InvalidFileError("Invalid MP4 track reference");
        }
        for (let p = group.start + group.header; p < group.end; p += 4) {
          if (--budget.remaining < 0) {
            throw new UnsupportedFeatureError("MP4 chapter reference count exceeds limit");
          }
          const target = UINT32_BE.get(bytes, p);
          if (group.type === "chap") {
            removedTracks.add(target);
          } else {
            nonChapterTargets.add(target);
          }
        }
      }
    }
  }
  const removedTrackStarts = /* @__PURE__ */ new Set();
  for (const id of removedTracks) {
    const track = ids.get(id);
    if (!track) {
      throw new InvalidFileError("Missing referenced chapter track");
    }
    const media = track.children.filter((b) => b.type === "mdia");
    const handlers = media.length === 1 ? boxes(bytes, media[0].start + media[0].header, media[0].end, budget).filter((b) => b.type === "hdlr") : [];
    const handler = handlers[0];
    if (handlers.length !== 1 || handler.end - handler.start < handler.header + 12) {
      throw new InvalidFileError("Invalid chapter track handler");
    }
    const type = fourcc(bytes, handler.start + handler.header + 8);
    if (!["text", "sbtl"].includes(type) || nonChapterTargets.has(id) || (track.flags & 1) !== 0) {
      throw new UnsupportedFeatureError("Chapter track is shared with a non-chapter purpose");
    }
    removedTrackStarts.add(track.box.start);
  }
  if (chapters === null || chapters.length === 0) {
    return { removedTrackStarts };
  }
  const movieHeaders = children.filter((box) => box.type === "mvhd");
  if (movieHeaders.length !== 1) {
    throw new InvalidFileError("MP4 movie requires one duration header");
  }
  const movieHeader = movieHeaders[0];
  const start = movieHeader.start + movieHeader.header;
  const version = bytes[start];
  const wide = version === 1;
  if (version !== 0 && version !== 1 || movieHeader.end - start < (wide ? 112 : 100)) {
    throw new InvalidFileError("Invalid MP4 movie header");
  }
  const timeScale = UINT32_BE.get(bytes, start + (wide ? 20 : 12));
  if (timeScale === 0) {
    throw new InvalidFileError("Invalid MP4 movie timescale");
  }
  const duration = wide ? UINT64_BE.get(bytes, start + 24) : BigInt(UINT32_BE.get(bytes, start + 16));
  if (duration === (wide ? 0xffffffffffffffffn : 0xffffffffn)) {
    throw new UnsupportedFeatureError("MP4 movie duration is unknown");
  }
  if (duration > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new UnsupportedFeatureError("Movie duration exceeds safe range");
  }
  const quickTime = format === "quicktime";
  const chapterScale = quickTime ? timeScale : 1e7;
  const ticks = (value, scale) => {
    let numerator = value;
    let denominator = BigInt(scale);
    while (!Number.isInteger(numerator)) {
      numerator *= 2;
      denominator *= 2n;
    }
    return Number((2n * BigInt(numerator) * BigInt(chapterScale) + denominator) / (2n * denominator));
  };
  const movieEnd = quickTime ? Number(duration) : ticks(Number(duration), timeScale);
  if (!Number.isSafeInteger(movieEnd)) {
    throw new UnsupportedFeatureError("Movie duration exceeds safe Nero timestamp range");
  }
  const timestamp = (value, scale) => {
    if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(scale) || scale <= 0) {
      throw new InvalidPatchError("Invalid chapter timestamp or timescale");
    }
    const time = ticks(value, scale);
    if (!Number.isSafeInteger(time)) {
      throw new InvalidPatchError("Chapter timestamp exceeds safe range");
    }
    return time;
  };
  const starts = Array.from(chapters, (chapter) => {
    if (typeof chapter !== "object" || chapter === null || Array.isArray(chapter)) {
      throw new InvalidPatchError("Chapter must be an object");
    }
    return timestamp(chapter.start, chapter.timeScale ?? 1);
  });
  for (const [i, time] of starts.entries()) {
    if (i > 0 && time <= starts[i - 1] || time >= movieEnd) {
      throw new InvalidPatchError("Chapters must have increasing starts before the movie ends");
    }
  }
  const entries = chapters.map((chapter, i) => {
    const time = starts[i];
    if (chapter.url !== void 0 || chapter.image !== void 0) {
      throw new UnsupportedFeatureError("MP4 chapters do not support URLs or pictures");
    }
    const next = starts[i + 1];
    const limit2 = next ?? movieEnd;
    let end = chapter.end === void 0 ? limit2 : timestamp(chapter.end, chapter.timeScale ?? 1);
    if (quickTime && end > time && (end === limit2 + 1 || next !== void 0 && end === limit2 - 1)) {
      end = limit2;
    }
    if (quickTime && (end <= time || end > movieEnd || next !== void 0 && end !== next)) {
      throw new UnsupportedFeatureError("QuickTime chapter ends must match the next start or end within the movie");
    }
    if (!quickTime && (end <= time || Math.abs(end - (next ?? movieEnd)) > 1)) {
      throw new UnsupportedFeatureError("Nero chapter ends must match the next start or movie duration");
    }
    if (typeof chapter.title !== "string") {
      throw new InvalidPatchError("Chapter title must be a string");
    }
    const title = chapter.title.length > maxTitleBytes ? void 0 : encodeUtf8(chapter.title);
    if (title === void 0 || title.length > maxTitleBytes) {
      throw new InvalidPatchError(`MP4 chapter titles support at most ${maxTitleBytes} UTF-8 bytes`);
    }
    return { start: time, end, title };
  });
  if (quickTime) {
    const ownerStarts = /* @__PURE__ */ new Set();
    const referenceStarts = /* @__PURE__ */ new Set();
    const ownersWithReferences = /* @__PURE__ */ new Set();
    let lastId = 0;
    for (const [id, track] of ids) {
      if (!removedTracks.has(id)) {
        lastId = Math.max(lastId, id);
        if ((track.flags & 1) !== 0) {
          const media = track.children.filter((box) => box.type === "mdia");
          const handlers = media.flatMap((box) => boxes(bytes, box.start + box.header, box.end, budget).filter((child) => child.type === "hdlr"));
          const handler = handlers[0];
          if (media.length !== 1 || handlers.length !== 1 || handler.end - handler.start < handler.header + 12) {
            throw new InvalidFileError("Invalid MP4 media track handler");
          }
          if (["soun", "audi", "vide"].includes(fourcc(bytes, handler.start + handler.header + 8))) {
            ownerStarts.add(track.box.start);
            const reference = track.children.find((box) => box.type === "tref");
            if (reference) {
              referenceStarts.add(reference.start);
              ownersWithReferences.add(track.box.start);
            }
          }
        }
      }
    }
    if (!ownerStarts.size) {
      throw new UnsupportedFeatureError("QuickTime chapters require an enabled audio or video track");
    }
    let trackId = lastId + 1;
    while (nonChapterTargets.has(trackId)) {
      trackId++;
    }
    if (trackId >= 4294967295) {
      throw new UnsupportedFeatureError("No available QuickTime chapter track ID");
    }
    const nextTrackIdOffset = start + (wide ? 108 : 96);
    return {
      removedTrackStarts,
      quickTime: {
        ...quickTimeTrack(entries, trackId, timeScale),
        ownerStarts,
        referenceStarts,
        ownersWithReferences,
        nextTrackIdOffset,
        nextTrackId: Math.max(trackId + 1, UINT32_BE.get(bytes, nextTrackIdOffset)),
        reference: atom("chap", u32(trackId))
      }
    };
  }
  const listEntries = entries.map(({ start: start2, title }) => {
    const prefix2 = new Uint8Array(9);
    UINT64_BE.put(prefix2, 0, BigInt(start2));
    prefix2[8] = title.length;
    return concatBytes(prefix2, title);
  });
  const prefix = new Uint8Array(9);
  prefix[0] = 1;
  prefix[8] = chapters.length;
  return { removedTrackStarts, list: atom("chpl", prefix, ...listEntries) };
}
var init_chapters2 = __esm({
  "node_modules/music-metadata/lib/write/mp4/chapters.js"() {
    init_lib3();
    init_bytes();
    init_errors();
    init_atoms();
    init_quicktime();
  }
});

// node_modules/music-metadata/lib/write/mp4/fragments.js
async function readBox(source, box) {
  const length = box.end - box.start;
  if (length > limit) {
    throw new UnsupportedFeatureError(`MP4 ${box.type} exceeds 64 MiB`);
  }
  return source.read(box.start, length);
}
function moved(offset, movieEnd, delta) {
  if (offset > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new UnsupportedFeatureError("MP4 offset exceeds safe range");
  }
  return offset >= BigInt(movieEnd) ? offset + BigInt(delta) : offset;
}
function followsMovie(base, dataOffset, movieEnd) {
  if (base.offset !== void 0) {
    return base.offset + dataOffset >= movieEnd;
  }
  if (base.follows ? dataOffset < 0 : dataOffset > 0) {
    throw new UnsupportedFeatureError("MP4 track fragment with data which cannot be located");
  }
  return base.follows;
}
function auxiliaryOffsets(bytes, box) {
  const body2 = box.start + box.header;
  const count = body2 + 4 + (box.end - body2 >= 4 && bytes[body2 + 3] & 1 ? 8 : 0);
  if (box.end - count < 4) {
    throw new InvalidFileError("Invalid MP4 auxiliary information offsets");
  }
  if (bytes[body2] > 1) {
    throw new UnsupportedFeatureError("Unsupported MP4 auxiliary information offsets version");
  }
  const width = bytes[body2] === 1 ? 8 : 4;
  const entries = UINT32_BE.get(bytes, count);
  if (entries > (box.end - count - 4) / width) {
    throw new InvalidFileError("Truncated MP4 auxiliary information offsets");
  }
  return Array.from({ length: entries }, (_, i) => {
    const position = count + 4 + i * width;
    if (width === 4) {
      return UINT32_BE.get(bytes, position);
    }
    const offset = UINT64_BE.get(bytes, position);
    if (offset > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new UnsupportedFeatureError("MP4 offset exceeds safe range");
    }
    return Number(offset);
  });
}
function relocateTrackFragment(bytes, moof, children, previous, movieEnd, delta) {
  const moofBase = { offset: moof.start, follows: moof.start >= movieEnd };
  const head = children.find((b) => b.type === "tfhd");
  if (!head) {
    return { data: previous ?? moofBase };
  }
  const body2 = head.start + head.header;
  if (head.end - body2 < 8) {
    throw new InvalidFileError("Invalid MP4 track fragment header");
  }
  const explicit = (bytes[body2 + 3] & 1) !== 0;
  let base;
  if (explicit) {
    if (head.end - body2 < 16) {
      throw new InvalidFileError("Invalid MP4 track fragment header");
    }
    const offset = UINT64_BE.get(bytes, body2 + 8);
    if (offset > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new UnsupportedFeatureError("MP4 offset exceeds safe range");
    }
    base = { offset: Number(offset), follows: Number(offset) >= movieEnd };
  } else if (bytes[body2 + 1] & 2 || !previous) {
    base = moofBase;
  } else {
    base = previous;
  }
  const sides = [];
  children.filter((b) => b.type === "trun").forEach((run, i) => {
    const start = run.start + run.header;
    if (run.end - start < 8) {
      throw new InvalidFileError("Invalid MP4 track fragment run");
    }
    if (bytes[start + 3] & 1) {
      if (run.end - start < 12) {
        throw new InvalidFileError("Invalid MP4 track fragment run");
      }
      sides.push(followsMovie(base, INT32_BE.get(bytes, start + 8), movieEnd));
    } else if (i === 0) {
      sides.push(followsMovie(base, 0, movieEnd));
    }
  });
  if (sides.some((follows2) => follows2 !== sides[0])) {
    throw new UnsupportedFeatureError("MP4 track fragment with samples on both sides of the movie");
  }
  const follows = sides.length ? sides[0] : base.follows;
  for (const box of children.filter((b) => b.type === "saio")) {
    if (auxiliaryOffsets(bytes, box).some((offset) => followsMovie(base, offset, movieEnd) !== follows)) {
      throw new UnsupportedFeatureError("MP4 track fragment with samples and auxiliary information on both sides of the movie");
    }
  }
  const data2 = sides.length ? { follows } : previous ?? moofBase;
  if (!explicit) {
    if (follows !== base.follows) {
      throw new UnsupportedFeatureError("MP4 track fragment with samples on the other side of the movie");
    }
    return { data: data2 };
  }
  if (!follows) {
    return { data: data2 };
  }
  const updated = BigInt(base.offset) + BigInt(delta);
  if (updated < 0n) {
    throw new UnsupportedFeatureError("MP4 track fragment base data offset would precede the file");
  }
  const value = new Uint8Array(8);
  UINT64_BE.put(value, 0, updated);
  return { replacement: { offset: moof.start + body2 + 8, bytes: value }, data: data2 };
}
async function relocateFragments(source, top, movieEnd, delta) {
  const replacements = [];
  for (const box of top) {
    const budget = { remaining: maxAtoms };
    if (box.type === "moof") {
      const bytes = await readBox(source, box);
      let previous;
      for (const fragment of boxes(bytes, box.header, bytes.length, budget).filter((b) => b.type === "traf")) {
        const children = boxes(bytes, fragment.start + fragment.header, fragment.end, budget);
        const { replacement, data: data2 } = relocateTrackFragment(bytes, box, children, previous, movieEnd, delta);
        if (replacement) {
          replacements.push(replacement);
        }
        previous = data2;
      }
    } else if (box.type === "mfra") {
      const bytes = new Uint8Array(await readBox(source, box));
      let changed = false;
      for (const index of boxes(bytes, box.header, bytes.length, budget).filter((b) => b.type === "tfra")) {
        const body2 = index.start + index.header;
        if (index.end - body2 < 16) {
          throw new InvalidFileError("Invalid MP4 track fragment random access table");
        }
        const wide = bytes[body2] === 1;
        if (bytes[body2] > 1) {
          throw new UnsupportedFeatureError("Unsupported MP4 track fragment random access version");
        }
        const lengths = bytes[body2 + 11];
        const numbers = (lengths >> 4 & 3) + (lengths >> 2 & 3) + (lengths & 3) + 3;
        const width = wide ? 8 : 4;
        const entry = 2 * width + numbers;
        const count = UINT32_BE.get(bytes, body2 + 12);
        if (count > (index.end - body2 - 16) / entry) {
          throw new InvalidFileError("Truncated MP4 track fragment random access table");
        }
        for (let i = 0; i < count; i++) {
          const position = body2 + 16 + i * entry + width;
          const offset = wide ? UINT64_BE.get(bytes, position) : BigInt(UINT32_BE.get(bytes, position));
          const updated = moved(offset, movieEnd, delta);
          if (updated === offset) {
            continue;
          }
          changed = true;
          if (wide) {
            UINT64_BE.put(bytes, position, updated);
          } else if (updated > 0xffffffffn) {
            throw new UnsupportedFeatureError("MP4 movie fragment offset exceeds 32 bits");
          } else {
            UINT32_BE.put(bytes, position, Number(updated));
          }
        }
      }
      if (changed) {
        replacements.push({ offset: box.start, bytes });
      }
    }
  }
  return replacements.sort((a, b) => a.offset - b.offset);
}
function replacedRange(source, start, end, replacements) {
  const chunks = [];
  let position = start;
  for (const replacement of replacements) {
    if (replacement.offset < start || replacement.offset >= end) {
      continue;
    }
    if (replacement.offset > position) {
      chunks.push({ source, offset: position, length: replacement.offset - position });
    }
    chunks.push(replacement.bytes);
    position = replacement.offset + replacement.bytes.length;
  }
  if (end > position) {
    chunks.push({ source, offset: position, length: end - position });
  }
  return chunks;
}
var init_fragments = __esm({
  "node_modules/music-metadata/lib/write/mp4/fragments.js"() {
    init_lib3();
    init_errors();
    init_atoms();
  }
});

// node_modules/music-metadata/lib/write/mp4/tags.js
function values(value) {
  if (typeof value === "string" || typeof value === "number" && Number.isFinite(value)) {
    return [String(value)];
  }
  if (Array.isArray(value)) {
    return value.flatMap(values);
  }
  if (value && typeof value === "object" && "text" in value) {
    return values(value.text);
  }
  throw new InvalidPatchError("MP4 text must be a string, number or text array");
}
function item(key, value) {
  const payload = values(value).map((v) => data(1, encodeUtf8(v)));
  if (key.startsWith("----:")) {
    const [, mean, ...name] = key.split(":");
    if (!mean || !name.length) {
      throw new InvalidPatchError("Use ----:mean:name for MP4 freeform tags");
    }
    return atom("----", atom("mean", zeros, encodeUtf8(mean)), atom("name", zeros, encodeUtf8(name.join(":"))), ...payload);
  }
  if (key === "----" || !/^[\x20-\xff]{4}$/.test(key)) {
    throw new InvalidPatchError("Invalid MP4 metadata key");
  }
  return atom(key, ...payload);
}
function ratingItem(value) {
  if (value !== null && !Array.isArray(value)) {
    throw new InvalidPatchError("rating must be an array or null");
  }
  if (value?.some((entry) => typeof entry !== "object" || entry === null)) {
    throw new InvalidPatchError("Each rating must be an object");
  }
  const ratings = (value ?? []).filter((entry) => entry.rating !== void 0);
  if (ratings.length > 1) {
    throw new InvalidPatchError("MP4 holds one rating");
  }
  if (ratings.length === 0) {
    return null;
  }
  const { rating } = ratings[0];
  if (typeof rating !== "number" || !Number.isFinite(rating) || rating < 0 || rating > 1) {
    throw new InvalidPatchError("rating must be a number between 0 and 1");
  }
  return item("rate", String(Math.round(rating * 100)));
}
function itemKey(bytes, box, budget) {
  if (box.type !== "----") {
    return box.type;
  }
  const fields = boxes(bytes, box.start + box.header, box.end, budget);
  const text = (type) => {
    const field = fields.find((b) => b.type === type);
    if (!field || field.end - field.start < field.header + 4) {
      throw new InvalidFileError("Invalid MP4 freeform item");
    }
    return new TextDecoder().decode(bytes.subarray(field.start + field.header + 4, field.end));
  };
  return `----:${text("mean")}:${text("name")}`;
}
function rawItem(key, body2) {
  const bytes = atom(key.startsWith("----:") ? "----" : key, body2);
  if (key.startsWith("----:")) {
    let actual;
    try {
      actual = itemKey(bytes, header(bytes, 0, bytes.length), { remaining: maxAtoms });
    } catch (error) {
      if (!(error instanceof InvalidFileError)) {
        throw error;
      }
      throw new InvalidPatchError("Raw MP4 freeform bodies require mean and name children", { cause: error });
    }
    if (actual.toLowerCase() !== key.toLowerCase()) {
      throw new InvalidPatchError("Raw MP4 freeform identity must match its native key");
    }
  }
  return bytes;
}
function editItems(bytes, patch, budget = { remaining: maxAtoms }) {
  const existing = boxes(bytes, 0, bytes.length, budget).map((box) => ({
    key: itemKey(bytes, box, budget),
    bytes: copyBox(bytes, box)
  }));
  const replacements = /* @__PURE__ */ new Map();
  const canonical = (key) => key.startsWith("----:") ? key.toLowerCase() : key;
  const replace = (key, value) => replacements.set(canonical(key), value);
  const entries = { ...patch, ...structuredText(patch, "plain") };
  const aliases3 = /* @__PURE__ */ new Set([
    "trackTotal",
    "discTotal",
    "movementTotal",
    "replayGainTrackGainRatio",
    "replayGainTrackPeakRatio"
  ]);
  for (const [field, value] of Object.entries(entries)) {
    if (aliases3.has(field) || value === void 0 || field === "native" || field === "chapters" || field === "picture" || field === "lyrics" || field === "track" || field === "disk" || field === "movementIndex" || field === "bpm" || field === "stik" || field === "hdVideo" || field === "tvSeason" || field === "tvEpisode" || field === "podcast" || field === "showMovement" || field === "compilation" || field === "gapless" || field === "rating") {
      continue;
    }
    const key = textKeys[field];
    if (!key) {
      throw new UnsupportedFeatureError(`MP4 common field is not writable: ${field}`);
    }
    if (field === "year" && entries.date !== void 0) {
      continue;
    }
    replace(key, value === null || value === "" ? null : item(key, value));
  }
  if (patch.rating !== void 0) {
    replace("rate", ratingItem(patch.rating));
  }
  if (patch.lyrics !== void 0) {
    const lyrics = normalizeLyrics(patch.lyrics);
    replace("\xA9lyr", lyrics ? item("\xA9lyr", lyrics.map(lyricsText)) : null);
  }
  for (const field of ["track", "disk"]) {
    const value = patch[field];
    if (value === void 0) {
      continue;
    }
    const key = field === "track" ? "trkn" : "disk";
    if (value === null) {
      replace(key, null);
      continue;
    }
    if (typeof value !== "object" || Array.isArray(value)) {
      throw new InvalidPatchError("MP4 track/disc must be a number pair");
    }
    const old = existing.find((e) => e.key === key);
    let no = 0;
    let of = 0;
    if (old) {
      const child = boxes(old.bytes, header(old.bytes, 0, old.bytes.length).header, old.bytes.length, budget).find((b) => b.type === "data");
      if (child) {
        const body2 = old.bytes.subarray(child.start + child.header, child.end);
        const value2 = body2.subarray(8);
        if (body2.length >= 8 && [1, 18].includes(UINT32_BE.get(body2, 0))) {
          const pair2 = CommonTagMapper.normalizeTrack(decodeUtf8(value2));
          no = pair2.no ?? 0;
          of = pair2.of ?? 0;
        } else {
          no = value2.length >= 4 ? UINT16_BE.get(value2, 2) : 0;
          of = value2.length >= 6 ? UINT16_BE.get(value2, 4) : 0;
        }
      }
    }
    no = value.no === void 0 ? no : value.no ?? 0;
    of = value.of === void 0 ? of : value.of ?? 0;
    if (![no, of].every((n) => Number.isInteger(n) && n >= 0 && n <= 65535)) {
      throw new InvalidPatchError("MP4 track/disc exceeds uint16");
    }
    const pair = new Uint8Array(field === "track" ? 8 : 6);
    UINT16_BE.put(pair, 2, no);
    UINT16_BE.put(pair, 4, of);
    replace(key, atom(key, data(0, pair)));
  }
  const movement = normalizeNumberPair(patch.movementIndex, "movementIndex");
  const movementAlias = `${iTunesPrefix}Movement`;
  if (movement && movement.no === void 0 !== (movement.of === void 0)) {
    const alias = existing.find((e) => canonical(e.key) === canonical(movementAlias));
    if (alias) {
      const body2 = alias.bytes;
      const child = boxes(body2, header(body2, 0, body2.length).header, body2.length, budget).find((b) => b.type === "data");
      if (child && child.end >= child.start + child.header + 8 && [1, 18].includes(UINT32_BE.get(body2, child.start + child.header))) {
        const pair = CommonTagMapper.normalizeTrack(decodeUtf8(body2.subarray(child.start + child.header + 8, child.end)));
        if (movement.no === void 0 && !existing.some((e) => e.key === "\xA9mvi")) {
          movement.no = pair.no;
        }
        if (movement.of === void 0 && !existing.some((e) => e.key === "\xA9mvc" || canonical(e.key) === canonical(`${movementAlias} Total`))) {
          movement.of = pair.of;
        }
        replace(movementAlias, null);
      }
    }
  }
  for (const [key, alias, value] of [
    ["\xA9mvi", "Movement", movement === null ? null : movement?.no],
    ["\xA9mvc", "Movement Total", movement === null ? null : movement?.of]
  ]) {
    if (value === void 0) {
      continue;
    }
    replace(iTunesPrefix + alias, null);
    if (value === null) {
      replace(key, null);
      continue;
    }
    if (value > 2147483647) {
      throw new InvalidPatchError("MP4 movement number exceeds int32");
    }
    replace(key, atom(key, data(21, u32(value))));
  }
  if (patch.movement !== void 0) {
    replace(`${iTunesPrefix}Movement Name`, null);
  }
  for (const [field, key] of [
    ["stik", "stik"],
    ["hdVideo", "hdvd"]
  ]) {
    const value = patch[field];
    if (value === void 0) {
      continue;
    }
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 255)) {
      throw new InvalidPatchError(`MP4 ${field} exceeds uint8`);
    }
    replace(key, value === null ? null : atom(key, data(22, Uint8Array.of(value))));
  }
  for (const [field, key] of [
    ["tvSeason", "tvsn"],
    ["tvEpisode", "tves"]
  ]) {
    const value = patch[field];
    if (value === void 0) {
      continue;
    }
    if (value === null) {
      replace(key, null);
      continue;
    }
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new InvalidPatchError(`MP4 ${field} must be a non-negative safe integer`);
    }
    const bytes2 = new Uint8Array(value <= 2147483647 ? 4 : 8);
    if (bytes2.length === 4) {
      UINT32_BE.put(bytes2, 0, value);
    } else {
      UINT64_BE.put(bytes2, 0, BigInt(value));
    }
    replace(key, atom(key, data(21, bytes2)));
  }
  if (patch.bpm !== void 0) {
    if (patch.bpm === null) {
      replace("tmpo", null);
    } else {
      const bpm = Number(patch.bpm);
      if (!Number.isInteger(bpm) || bpm < 0 || bpm > 65535) {
        throw new InvalidPatchError("MP4 BPM exceeds uint16");
      }
      const b = new Uint8Array(2);
      UINT16_BE.put(b, 0, bpm);
      replace("tmpo", atom("tmpo", data(21, b)));
    }
  }
  for (const [field, key] of [
    ["compilation", "cpil"],
    ["gapless", "pgap"],
    ["podcast", "pcst"],
    ["showMovement", "shwm"]
  ]) {
    const value = patch[field];
    if (value === void 0) {
      continue;
    }
    if (value !== null && typeof value !== "boolean") {
      throw new InvalidPatchError(`MP4 ${field} must be a boolean`);
    }
    replace(key, value === null ? null : atom(key, data(21, Uint8Array.of(value ? 1 : 0))));
  }
  const pictures = validatePictures(patch.picture);
  if (pictures !== void 0) {
    replace("covr", pictures === null || pictures.length === 0 ? null : atom("covr", ...pictures.map((picture) => {
      const format = normalizePictureMimeType(picture.format).toLowerCase();
      const type = format === "image/png" ? 14 : format === "image/jpeg" || format === "image/jpg" ? 13 : 0;
      if (!type) {
        throw new UnsupportedFeatureError("MP4 artwork must be JPEG or PNG");
      }
      return data(type, picture.data);
    })));
  }
  if (patch.genres !== void 0) {
    replace("gnre", null);
  }
  if (patch.comments !== void 0) {
    replace("\xA9com", null);
    replace(`${iTunesPrefix}NOTES`, null);
  }
  if (patch.albumArtist !== void 0) {
    replace(`${iTunesPrefix}Band`, null);
  }
  if (patch.albumArtistSort !== void 0) {
    replace(`${iTunesPrefix}ALBUMARTISTSORT`, null);
  }
  if (patch.copyright !== void 0) {
    replace("\xA9cpy", null);
  }
  for (const [key, value] of Object.entries(patch.native ?? {})) {
    if (value === void 0) {
      continue;
    }
    if (!/^[\x20-\xff]{4}$/.test(key) && !/^----:[^:]+:.+$/.test(key)) {
      throw new InvalidPatchError("Invalid MP4 native key");
    }
    if (["trkn", "disk", "tmpo", "cpil", "pgap", "pcst", "tvsn", "tves", "covr"].includes(key) && value !== null && !(value instanceof Uint8Array)) {
      throw new InvalidPatchError(`Native MP4 ${key} requires a raw item body`);
    }
    replace(key, value === null ? null : value instanceof Uint8Array ? rawItem(key, value) : item(key, value));
  }
  const items = [];
  const placed = /* @__PURE__ */ new Set();
  for (const e of existing) {
    const key = canonical(e.key);
    if (!replacements.has(key)) {
      items.push(e.bytes);
    } else if (!placed.has(key)) {
      placed.add(key);
      const value = replacements.get(key);
      if (value) {
        items.push(value);
      }
    }
  }
  for (const [key, value] of replacements) {
    if (value && !placed.has(key)) {
      items.push(value);
    }
  }
  return atom("ilst", ...items);
}
var textKeys, data;
var init_tags2 = __esm({
  "node_modules/music-metadata/lib/write/mp4/tags.js"() {
    init_lib3();
    init_GenericTagMapper();
    init_MP4TextAtoms();
    init_flac();
    init_bytes();
    init_errors();
    init_lyrics();
    init_patch();
    init_common();
    init_atoms();
    textKeys = {};
    for (const [key, field] of Object.entries(textAtoms)) {
      textKeys[field] = key;
    }
    textKeys.year = textKeys.date;
    textKeys.performer = textKeys["performer:instrument"];
    data = (type, value) => atom("data", u32(type), zeros, value);
  }
});

// node_modules/music-metadata/lib/write/mp4/mp4.js
var mp4_exports = {};
__export(mp4_exports, {
  buildMp4Update: () => buildMp4Update
});
async function buildMp4Update(source, patch, options) {
  if (options.padding !== void 0) {
    throw new UnsupportedFeatureError("MP4 padding options are not supported");
  }
  if (options.replaceId3) {
    throw new UnsupportedFeatureError("replaceId3 is not supported for MP4");
  }
  const top = [];
  let start = 0;
  while (start < source.size) {
    const bytes = await source.read(start, Math.min(16, source.size - start));
    if (bytes.length < 8) {
      throw new InvalidFileError("Truncated MP4 header");
    }
    const raw = UINT32_BE.get(bytes, 0);
    const size = raw === 1 ? bytes.length < 16 ? 0 : Number(UINT64_BE.get(bytes, 8)) : raw === 0 ? source.size - start : raw;
    const h = raw === 1 ? 16 : 8;
    if (!Number.isSafeInteger(size) || size < h || size > source.size - start) {
      throw new InvalidFileError("Invalid MP4 top-level size");
    }
    const box = { type: fourcc(bytes, 4), start, end: start + size, header: h };
    if (["meta", "meco", "iloc", "saio", "cmov"].includes(box.type)) {
      throw new UnsupportedFeatureError("Top-level MP4 metadata is not supported");
    }
    if (top.length >= maxAtoms) {
      throw new UnsupportedFeatureError("MP4 atom count exceeds limit");
    }
    top.push(box);
    start += size;
  }
  const movies = top.filter((b) => b.type === "moov");
  if (movies.length !== 1 || !top.some((b) => b.type === "mdat")) {
    throw new InvalidFileError("MP4 requires one moov and media data");
  }
  const movie = movies[0];
  if (top.some((b) => (b.type === "sidx" || b.type === "ssix") && b.start < movie.start)) {
    throw new UnsupportedFeatureError("MP4 segment index preceding the movie is not supported");
  }
  const fragmented = top.some((b) => b.type === "moof");
  if (movie.end - movie.start > limit) {
    throw new UnsupportedFeatureError("MP4 movie metadata exceeds 64 MiB");
  }
  const original = await source.read(movie.start, movie.end - movie.start);
  if (fragmented && patch.chapters?.length) {
    throw new UnsupportedFeatureError("Chapter writing is not supported for fragmented MP4");
  }
  const chapterEdit = patch.chapters === void 0 ? void 0 : chapterUpdate(original, header(original, 0, original.length), patch.chapters, options.mp4ChapterFormat ?? "nero");
  if (fragmented && chapterEdit?.removedTrackStarts.size) {
    throw new UnsupportedFeatureError("Chapter removal is not supported for fragmented MP4");
  }
  const chapterTrack = chapterEdit?.quickTime;
  const chapterMediaLength = chapterTrack?.media.length ?? 0;
  const containers = /* @__PURE__ */ new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "udta"]);
  let metadataCount = 0;
  let budget = { remaining: maxAtoms };
  let offsetTables = 0;
  let offsetCount = 0;
  let relocates = false;
  const media = top.filter((b) => b.type === "mdat");
  const containsMedia = (offset) => {
    let low = 0;
    let high = media.length - 1;
    while (low <= high) {
      const mid = low + high >>> 1;
      const box = media[mid];
      if (offset < box.start + box.header) {
        high = mid - 1;
      } else if (offset >= box.end) {
        low = mid + 1;
      } else {
        return true;
      }
    }
    return false;
  };
  const preflightBudget = { remaining: maxAtoms };
  const rootChildren = boxes(original, movie.header, original.length, preflightBudget);
  const userData = rootChildren.filter((b) => b.type === "udta");
  const existingMeta = rootChildren.some((b) => b.type === "meta") || userData.some((b) => boxes(original, b.start + b.header, b.end, preflightBudget).some((c) => c.type === "meta"));
  const newMeta = () => {
    const handler = atom("hdlr", zeros, zeros, Uint8Array.from("mdir", (c) => c.charCodeAt(0)), new Uint8Array(12), new Uint8Array(1));
    return atom("meta", zeros, handler, editItems(new Uint8Array(), patch, budget));
  };
  const rebuild = (bytes, box, delta2, depth = 0, path2 = "") => {
    path2 = `${path2}/${box.type}`;
    if (depth > 32) {
      throw new InvalidFileError("MP4 nesting exceeds limit");
    }
    if (chapterEdit) {
      if (path2 === "/moov/trak" && chapterEdit.removedTrackStarts.has(box.start)) {
        return new Uint8Array();
      }
      if (path2 === "/moov/udta/chpl" || path2 === "/moov/chpl") {
        return new Uint8Array();
      }
      if (path2 === "/moov/trak/tref") {
        const references = boxes(bytes, box.start + box.header, box.end, budget).filter((ref) => ref.type !== "chap");
        const parts = references.map((ref) => copyBox(bytes, ref));
        if (chapterTrack?.referenceStarts.has(box.start)) {
          parts.push(chapterTrack.reference);
        }
        return parts.length ? atom("tref", ...parts) : new Uint8Array();
      }
      if (path2 === "/moov/mvhd" && chapterTrack) {
        const updated2 = new Uint8Array(copyBox(bytes, box));
        UINT32_BE.put(updated2, chapterTrack.nextTrackIdOffset - box.start, chapterTrack.nextTrackId);
        return updated2;
      }
    }
    if (["iloc", "saio", "cmov", "meco"].includes(box.type)) {
      throw new UnsupportedFeatureError(`Unsupported MP4 offset structure: ${box.type}`);
    }
    if (box.type === "dref") {
      const start2 = box.start + box.header;
      if (box.end - start2 < 8 || UINT32_BE.get(bytes, start2) !== 0) {
        throw new InvalidFileError("Invalid MP4 data reference");
      }
      const references = boxes(bytes, start2 + 8, box.end, budget);
      if (references.length !== UINT32_BE.get(bytes, start2 + 4)) {
        throw new InvalidFileError("Invalid MP4 data reference count");
      }
      for (const ref of references) {
        if (ref.type !== "url " || ref.end - ref.start !== ref.header + 4 || UINT32_BE.get(bytes, ref.start + ref.header) !== 1) {
          throw new UnsupportedFeatureError("External MP4 data references are not supported");
        }
      }
    }
    if (box.type === "stco" || box.type === "co64") {
      offsetTables++;
      const body2 = bytes.subarray(box.start + box.header, box.end);
      if (body2.length < 8 || UINT32_BE.get(body2, 0) !== 0) {
        throw new InvalidFileError("Invalid chunk-offset table");
      }
      const count = UINT32_BE.get(body2, 4);
      const width = box.type === "stco" ? 4 : 8;
      if (count > (body2.length - 8) / width || body2.length !== 8 + count * width) {
        throw new InvalidFileError("Truncated chunk-offset table");
      }
      offsetCount += count;
      if (offsetCount > 5e6) {
        throw new UnsupportedFeatureError("MP4 chunk-offset count exceeds limit");
      }
      let wide = width === 8;
      for (let i = 0; i < count; i++) {
        const pos = 8 + i * width;
        const offset = width === 4 ? BigInt(UINT32_BE.get(body2, pos)) : UINT64_BE.get(body2, pos);
        if (offset > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new UnsupportedFeatureError("MP4 offset exceeds safe range");
        }
        const physical = Number(offset);
        if (!containsMedia(physical)) {
          throw new UnsupportedFeatureError("MP4 chunk references external or non-media data");
        }
        if (physical >= movie.end) {
          relocates = true;
        }
        const updated2 = offset + BigInt(physical >= movie.end ? delta2 + chapterMediaLength : 0);
        if (updated2 > 0xffffffffn) {
          wide = true;
        }
      }
      const output = new Uint8Array(8 + count * (wide ? 8 : 4));
      UINT32_BE.put(output, 4, count);
      for (let i = 0; i < count; i++) {
        const pos = 8 + i * width;
        const original2 = width === 4 ? BigInt(UINT32_BE.get(body2, pos)) : UINT64_BE.get(body2, pos);
        const offset = original2 + BigInt(original2 >= BigInt(movie.end) ? delta2 + chapterMediaLength : 0);
        if (wide) {
          UINT64_BE.put(output, 8 + i * 8, offset);
        } else {
          UINT32_BE.put(output, 8 + i * 4, Number(offset));
        }
      }
      return atom(wide ? "co64" : "stco", output);
    }
    if (box.type === "meta") {
      if (!["/moov/meta", "/moov/udta/meta"].includes(path2)) {
        throw new UnsupportedFeatureError("Track-level MP4 metadata is not supported");
      }
      if (++metadataCount > 1) {
        throw new UnsupportedFeatureError("Multiple MP4 metadata containers are not supported");
      }
      const body2 = box.start + box.header;
      if (box.end - body2 < 4 || UINT32_BE.get(bytes, body2) !== 0) {
        throw new UnsupportedFeatureError("Unsupported MP4 meta version");
      }
      const children = boxes(bytes, body2 + 4, box.end, budget);
      if (children.some((child) => ["iloc", "saio", "keys"].includes(child.type))) {
        throw new UnsupportedFeatureError("Unsupported MP4 metadata offset/key structure");
      }
      const handler = children.find((c) => c.type === "hdlr");
      if (!handler || handler.end - handler.start < handler.header + 12 || fourcc(bytes, handler.start + handler.header + 8) !== "mdir") {
        throw new UnsupportedFeatureError("Only iTunes mdir metadata is writable");
      }
      const lists = children.filter((c) => c.type === "ilst");
      if (lists.length > 1) {
        throw new InvalidFileError("Duplicate MP4 item lists");
      }
      return atom("meta", zeros, ...children.map((c) => c.type === "ilst" ? editItems(bytes.subarray(c.start + c.header, c.end), patch, budget) : copyBox(bytes, c)), ...lists.length ? [] : [editItems(new Uint8Array(), patch, budget)]);
    }
    if (containers.has(box.type)) {
      const parts = boxes(bytes, box.start + box.header, box.end, budget).map((c) => rebuild(bytes, c, delta2, depth + 1, path2));
      if (path2 === "/moov/trak" && chapterTrack?.ownerStarts.has(box.start) && !chapterTrack.ownersWithReferences.has(box.start)) {
        parts.push(atom("tref", chapterTrack.reference));
      }
      if (path2 === "/moov" && chapterTrack) {
        const offset = movie.end + delta2 + 8;
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(source.size + delta2 + chapterMediaLength)) {
          throw new UnsupportedFeatureError("QuickTime chapter offset exceeds safe range");
        }
        relocates = true;
        parts.push(chapterTrack.buildTrack(offset));
      }
      if (path2 === "/moov/udta" && box.start === userData[0]?.start) {
        if (!existingMeta) {
          parts.push(newMeta());
        }
        if (chapterEdit?.list) {
          parts.push(chapterEdit.list);
        }
      }
      if (path2 === "/moov" && userData.length === 0 && (chapterEdit?.list || !existingMeta)) {
        parts.push(atom("udta", ...chapterEdit?.list ? [chapterEdit.list] : [], ...!existingMeta ? [newMeta()] : []));
      }
      return atom(box.type, ...parts);
    }
    return copyBox(bytes, box);
  };
  const build = (delta2) => {
    metadataCount = 0;
    budget = { remaining: maxAtoms };
    offsetTables = 0;
    offsetCount = 0;
    relocates = false;
    const result = rebuild(original, header(original, 0, original.length), delta2);
    if (!offsetTables) {
      throw new UnsupportedFeatureError("MP4 requires a chunk-offset table");
    }
    if (result.length > limit) {
      throw new UnsupportedFeatureError("MP4 movie metadata exceeds 64 MiB");
    }
    return result;
  };
  let delta = 0;
  let updated = build(delta);
  for (let pass = 0; relocates && updated.length - original.length !== delta; pass++) {
    if (pass === 16) {
      throw new UnsupportedFeatureError("MP4 chunk offset promotion did not converge");
    }
    delta = updated.length - original.length;
    updated = build(delta);
  }
  delta = updated.length - original.length;
  const replacements = fragmented && delta ? await relocateFragments(source, top, movie.end, delta) : [];
  return {
    chunks: [
      ...replacedRange(source, 0, movie.start, replacements),
      updated,
      ...chapterTrack ? [chapterTrack.media] : [],
      ...replacedRange(source, movie.end, source.size, replacements)
    ],
    paddingBytes: 0
  };
}
var init_mp4 = __esm({
  "node_modules/music-metadata/lib/write/mp4/mp4.js"() {
    init_lib3();
    init_errors();
    init_atoms();
    init_chapters2();
    init_fragments();
    init_tags2();
  }
});

// node_modules/music-metadata/lib/ogg/OggCrc.js
function crc(data2, initialValue = 0) {
  let value = initialValue;
  for (const byte of data2) {
    value = (value << 8 ^ table[(value >>> 24 ^ byte) & 255]) >>> 0;
  }
  return value;
}
var polynomial, table;
var init_OggCrc = __esm({
  "node_modules/music-metadata/lib/ogg/OggCrc.js"() {
    polynomial = 79764919;
    table = (() => {
      const result = new Uint32Array(256);
      for (let index = 0; index < 256; ++index) {
        let value = index << 24;
        for (let bit = 0; bit < 8; ++bit) {
          value = value << 1 ^ (value & 2147483648 ? polynomial : 0);
        }
        result[index] = value >>> 0;
      }
      return result;
    })();
  }
});

// node_modules/music-metadata/lib/write/vorbis/chapters.js
function milliseconds2(value, timeScale) {
  if (typeof value !== "number" || typeof timeScale !== "number" || !(value >= 0 && value < Number.POSITIVE_INFINITY) || !(timeScale > 0 && timeScale < Number.POSITIVE_INFINITY)) {
    throw new InvalidPatchError("Invalid Vorbis chapter time or time scale");
  }
  return Math.round(value * 1e3 / timeScale);
}
function formatTime(time) {
  const pad = (value, length = 2) => String(Math.floor(value)).padStart(length, "0");
  return `${pad(time / 36e5)}:${pad(time / 6e4 % 60)}:${pad(time / 1e3 % 60)}.${pad(time % 1e3, 3)}`;
}
function makeChapterComments(chapters) {
  if (!Array.isArray(chapters) || chapters.length > maxChapters2) {
    throw new InvalidPatchError(`Vorbis chapters must be an array of at most ${maxChapters2} chapters`);
  }
  const starts = Array.from(chapters, (chapter) => {
    if (chapter === null || typeof chapter !== "object") {
      throw new InvalidPatchError("Invalid Vorbis chapter");
    }
    const start = milliseconds2(chapter.start, chapter.timeScale ?? 1);
    if (start >= maxTime) {
      throw new InvalidPatchError("A Vorbis chapter must start before 100 hours");
    }
    return start;
  });
  const first = chapters.length === maxChapters2 ? 0 : 1;
  return chapters.flatMap((chapter, index) => {
    const start = starts[index];
    const next = starts[index + 1];
    if (next < start) {
      throw new InvalidPatchError("Vorbis chapters must be in the order of their start");
    }
    if (chapter.end !== void 0) {
      const end = milliseconds2(chapter.end, chapter.timeScale ?? 1);
      if (end < start) {
        throw new InvalidPatchError("A Vorbis chapter cannot end before it starts");
      }
      if (next !== void 0 && end !== next) {
        throw new UnsupportedFeatureError("A Vorbis chapter must end where the next one starts");
      }
    }
    if (chapter.image !== void 0 || chapter.url?.description) {
      throw new UnsupportedFeatureError("Vorbis chapters do not support pictures or URL descriptions");
    }
    if (typeof chapter.title !== "string" || chapter.url !== void 0 && typeof chapter.url?.url !== "string") {
      throw new InvalidPatchError("The title and the URL of a Vorbis chapter must be strings");
    }
    const key = `CHAPTER${String(first + index).padStart(3, "0")}`;
    return [
      { key, value: formatTime(start) },
      { key: `${key}NAME`, value: chapter.title },
      ...chapter.url ? [{ key: `${key}URL`, value: chapter.url.url }] : []
    ];
  });
}
var maxChapters2, maxTime;
var init_chapters3 = __esm({
  "node_modules/music-metadata/lib/write/vorbis/chapters.js"() {
    init_errors();
    maxChapters2 = 1e3;
    maxTime = 100 * 3600 * 1e3;
  }
});

// node_modules/music-metadata/lib/write/mapping/vorbis.js
function applyVorbisPatch(fields, patch, options = {}) {
  const comments = fields.comments.map((comment) => ({ ...comment }));
  for (const [key, aliases3] of Object.entries(readAliases2)) {
    if (patch[key] !== void 0) {
      for (const alias of aliases3) {
        removeField(comments, alias);
      }
    }
  }
  for (const key of EXTRA_COMMON_FIELDS) {
    if (patch[key] !== void 0 && key !== "movement") {
      if (key === "acoustIdFingerprint") {
        removeField(comments, "ACOUSTID_ID_FINGERPRINT");
      }
      if (key === "musicIpFingerprint") {
        for (let index = comments.length - 1; index >= 0; index--) {
          const comment = comments[index];
          if (comment.key.toUpperCase() === "FINGERPRINT" && comment.value.startsWith("MusicMagic Fingerprint")) {
            comments.splice(index, 1);
          }
        }
      }
      setField(comments, fieldName(key), commonText(patch[key], key));
    }
  }
  for (const [key, value] of Object.entries(structuredText(patch, "plain"))) {
    setField(comments, fieldName(key), value === null ? null : [value]);
  }
  if (patch["performer:instrument"] !== void 0) {
    removeField(comments, "PERFORMER");
    setField(comments, "PERFORMER:INSTRUMENT", commonText(patch["performer:instrument"], "performer:instrument"));
  }
  if (patch.movement !== void 0 || patch.movementIndex !== void 0) {
    const movement = new VorbisMovement();
    for (const comment of comments) {
      movement.add(comment.key, comment.value);
    }
    const { name, index: existing } = movement.value;
    removeField(comments, "MOVEMENT");
    removeField(comments, "MOVEMENTNUMBER");
    setField(comments, "MOVEMENTNAME", patch.movement === void 0 ? name == null ? null : [name] : commonText(patch.movement, "movement"));
    const pair = normalizeNumberPair(patch.movementIndex, "movementIndex");
    const no = pair === null ? null : pair?.no === void 0 ? existing.no : pair.no;
    const of = pair === null ? null : pair?.of === void 0 ? existing.of : pair.of;
    setField(comments, "MOVEMENT", no === null ? null : [String(no)]);
    setField(comments, "MOVEMENTTOTAL", of === null ? null : [String(of)]);
  }
  const lyrics = normalizeLyrics(patch.lyrics);
  if (lyrics !== void 0) {
    if (lyrics === null) {
      removeField(comments, "LYRICS");
    } else {
      const stored = matchSources(lyrics, comments.filter((comment) => comment.key.toUpperCase() === "LYRICS" && isLrc(comment.value)).map((comment) => ({ text: comment.value })));
      setField(comments, "LYRICS", lyrics.map((entry, index) => stored.get(index)?.text ?? (entry.syncText.length > 0 ? vorbisLrc(entry) : entry.text ?? "")));
    }
  }
  if (patch.artists !== void 0) {
    removeField(comments, "DISCOGS_ARTISTS");
    removeField(comments, "DISCOGS_ARTIST_NAME");
  }
  if (patch.albumArtists !== void 0) {
    removeField(comments, "DISCOGS_ALBUM_ARTISTS");
  }
  for (const key of textFields2) {
    const values2 = textValues(patch[key]);
    if (values2 !== void 0) {
      if (values2 && values2.length > 1 && isSingleton(key)) {
        throw new InvalidPatchError(`${key} accepts a single value`);
      }
      setField(comments, fieldName(key), values2);
    }
  }
  if (patch.rating !== void 0) {
    for (let index = comments.length - 1; index >= 0; index--) {
      const key = comments[index]?.key.toUpperCase();
      if (key === "RATING" || key.startsWith("RATING:")) {
        comments.splice(index, 1);
      }
    }
    for (const rating of patch.rating ?? []) {
      if (rating.rating === void 0 || !Number.isFinite(rating.rating) || rating.rating < 0 || rating.rating > 1) {
        throw new InvalidPatchError("rating must be a number between 0 and 1");
      }
      if (rating.source?.includes(":")) {
        throw new InvalidPatchError("rating source must not contain a colon");
      }
      const key = rating.source ? `RATING:${rating.source}` : "RATING";
      validateFieldName(key);
      setField(comments, key, [String(rating.source ? rating.rating : rating.rating * 100)]);
    }
  }
  const commentsPatch = normalizeComments(patch.comments);
  if (commentsPatch !== void 0) {
    setField(comments, "COMMENT", commentsPatch?.map((comment) => comment.text ?? "") ?? null);
  }
  const bpm = numberValue(patch.bpm);
  if (bpm !== void 0) {
    setField(comments, "BPM", bpm === null ? null : [String(bpm)]);
  }
  const originalYear = numberValue(patch.originalYear);
  if (originalYear !== void 0) {
    setField(comments, "ORIGINALYEAR", originalYear === null ? null : [String(Math.trunc(originalYear))]);
  }
  applyNumberPair(comments, normalizeNumberPair(patch.track, "track"), "TRACKNUMBER", ["TRACKTOTAL", "TOTALTRACKS"]);
  applyNumberPair(comments, normalizeNumberPair(patch.disk, "disk"), "DISCNUMBER", ["DISCTOTAL", "TOTALDISCS"]);
  if (patch.picture !== void 0) {
    removeField(comments, "METADATA_BLOCK_PICTURE");
    removeField(comments, "COVERART");
    removeField(comments, "COVERARTMIME");
    if (options.pictureComments) {
      for (const comment of options.pictureComments) {
        comments.push(comment);
      }
    }
  }
  if (patch.chapters !== void 0) {
    const chapterComments = makeChapterComments(patch.chapters ?? []);
    for (let index = comments.length - 1; index >= 0; index--) {
      if (chapterKey.test(comments[index].key)) {
        comments.splice(index, 1);
      }
    }
    for (const comment of chapterComments) {
      comments.push(comment);
    }
  }
  if (patch.native !== void 0) {
    if (patch.native === null) {
    } else {
      for (const [key, value] of Object.entries(patch.native)) {
        validateFieldName(key);
        if (value === null) {
          removeField(comments, key);
          continue;
        }
        if (typeof value !== "string" && !Array.isArray(value)) {
          throw new InvalidPatchError(`native.${key} must be a string, an array of strings, or null`);
        }
        const values2 = typeof value === "string" ? [value] : [...value];
        for (const entry of values2) {
          if (typeof entry !== "string") {
            throw new InvalidPatchError(`native.${key} must contain only strings`);
          }
        }
        setField(comments, key, values2);
      }
    }
  }
  const nativeKeys = patch.native && typeof patch.native === "object" ? new Set(Object.keys(patch.native).map((key) => key.toUpperCase())) : /* @__PURE__ */ new Set();
  for (const aliases3 of [
    ["TRACKTOTAL", "TOTALTRACKS"],
    ["DISCTOTAL", "TOTALDISCS"]
  ]) {
    const source = aliases3.find((alias) => nativeKeys.has(alias));
    if (source !== void 0) {
      const value = findFieldValue(comments, source);
      for (const alias of aliases3) {
        setField(comments, alias, value == null ? null : [value]);
      }
    }
  }
  for (const comment of comments) {
    validateFieldName(comment.key);
    if (comment.value.includes("\0")) {
      throw new InvalidPatchError(`Vorbis Comment field '${comment.key}' contains a NUL character`);
    }
  }
  return { vendor: fields.vendor, comments };
}
function applyNumberPair(comments, pair, numberField, totalFields) {
  if (pair === void 0) {
    return;
  }
  if (pair === null) {
    for (const field of [numberField, ...totalFields]) {
      removeField(comments, field);
    }
    return;
  }
  const stored = findFieldValue(comments, numberField);
  const separator = stored?.indexOf("/") ?? -1;
  let no = pair.no;
  let of = pair.of;
  if (stored != null && separator >= 0) {
    if (no === void 0) {
      no = stored.slice(0, separator).trim() || null;
    }
    if (of === void 0 && totalFields.every((field) => findFieldValue(comments, field) === void 0)) {
      of = stored.slice(separator + 1).trim() || null;
    }
  }
  if (no !== void 0) {
    setField(comments, numberField, no === null ? null : [String(no)]);
  }
  if (of !== void 0) {
    for (const field of totalFields) {
      setField(comments, field, of === null ? null : [String(of)]);
    }
  }
}
function findFieldValue(comments, key) {
  const upper = key.toUpperCase();
  for (const comment of comments) {
    if (comment.key.toUpperCase() === upper) {
      return comment.value;
    }
  }
  return void 0;
}
function setField(comments, key, values2) {
  const insertAt = removeField(comments, key);
  if (values2?.length) {
    comments.splice(insertAt, 0, ...values2.map((value) => ({ key, value })));
  }
}
function removeField(comments, key) {
  const upper = key.toUpperCase();
  let first = comments.length;
  for (let index = comments.length - 1; index >= 0; index--) {
    const comment = comments[index];
    if (comment !== void 0 && comment.key.toUpperCase() === upper) {
      first = index;
      comments.splice(index, 1);
    }
  }
  return first;
}
function validateFieldName(key) {
  if (key.length === 0) {
    throw new InvalidPatchError("Vorbis Comment field name must not be empty");
  }
  for (const character of key) {
    const code = character.charCodeAt(0);
    if (code < 32 || code > 125 || character === "=") {
      throw new InvalidPatchError(`Invalid Vorbis Comment field name '${key}'`);
    }
  }
}
var fieldName, textFields2, readAliases2;
var init_vorbis2 = __esm({
  "node_modules/music-metadata/lib/write/mapping/vorbis.js"() {
    init_GenericTagTypes();
    init_VorbisMovement();
    init_LyricsParser();
    init_VorbisChapters();
    init_VorbisTagMapper();
    init_errors();
    init_lyrics();
    init_patch();
    init_chapters3();
    init_common();
    init_fields();
    fieldName = textFieldName(vorbisTagMap, {
      albumArtist: "ALBUMARTIST",
      artists: "ARTISTS",
      albumArtists: "ALBUMARTISTS",
      date: "DATE",
      originalDate: "ORIGINALDATE",
      genres: "GENRE",
      labels: "LABEL",
      catalogNumber: "CATALOGNUMBER",
      releaseCountry: "RELEASECOUNTRY",
      acoustIdFingerprint: "ACOUSTID_FINGERPRINT",
      musicIpFingerprint: "MUSICIP_FINGERPRINT"
    });
    textFields2 = [
      "notes",
      "barcode",
      "releaseCountry",
      "asin",
      "albumArtistSort",
      "artistSort",
      "script",
      "releaseStatus",
      "releaseType",
      "acoustId",
      "title",
      "artist",
      "artists",
      "albumArtist",
      "albumArtists",
      "album",
      "date",
      "originalDate",
      "releaseDate",
      "recordingDate",
      "genres",
      "composers",
      "lyricists",
      "writers",
      "conductors",
      "remixers",
      "arrangers",
      "engineers",
      "producers",
      "mixers",
      "technicians",
      "labels",
      "catalogNumber",
      "isrcs",
      "copyright",
      "media",
      "mood",
      "grouping",
      "subtitles",
      "website",
      "mbRecordingId",
      "mbReleaseTrackId",
      "mbReleaseId",
      "mbArtistId",
      "mbAlbumArtistId",
      "mbReleaseGroupId",
      "mbWorkId",
      "replayGainTrackGain",
      "replayGainTrackPeak",
      "replayGainAlbumGain",
      "replayGainAlbumPeak"
    ];
    readAliases2 = {
      albumArtist: ["ALBUM ARTIST"],
      date: ["DISCOGS_RELEASED"],
      originalDate: ["DISCOGS_DATE"],
      lyrics: ["UNSYNCEDLYRICS"],
      genres: ["STYLE"],
      labels: ["ORGANIZATION", "PUBLISHER", "DISCOGS_LABEL"],
      catalogNumber: ["DISCOGS_CATALOG", "CATALOGID"],
      releaseCountry: ["DISCOGS_COUNTRY"]
    };
  }
});

// node_modules/music-metadata/lib/write/vorbis/write.js
function assertLength(value, label) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_UINT32) {
    throw new RangeError(`${label} must be between 0 and ${MAX_UINT32}, got ${value}`);
  }
}
function serializeVorbisComment(fields) {
  if (fields.comments.length > MAX_COMMENTS) {
    throw new InvalidPatchError(`Vorbis comment count ${fields.comments.length} exceeds entry limit ${MAX_COMMENTS}`);
  }
  const vendor = textEncode(fields.vendor, "utf-8");
  assertLength(vendor.length, "Vorbis vendor length");
  assertLength(fields.comments.length, "Vorbis comment count");
  const comments = fields.comments.map((comment) => {
    const value = textEncode(`${comment.key}=${comment.value}`, "utf-8");
    assertLength(value.length, `Vorbis comment '${comment.key}' length`);
    return value;
  });
  let size = 4 + vendor.length + 4;
  for (const comment of comments) {
    size += 4 + comment.length;
  }
  const writer = new TokenWriter(size);
  writer.writeToken(UINT32_LE, vendor.length);
  writer.writeBuffer(vendor);
  writer.writeToken(UINT32_LE, comments.length);
  for (const comment of comments) {
    writer.writeToken(UINT32_LE, comment.length);
    writer.writeBuffer(comment);
  }
  return writer.toUint8Array();
}
var MAX_COMMENTS, MAX_UINT32;
var init_write = __esm({
  "node_modules/music-metadata/lib/write/vorbis/write.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_errors();
    MAX_COMMENTS = 1e6;
    MAX_UINT32 = 4294967295;
  }
});

// node_modules/music-metadata/lib/write/vorbis/comment.js
function parseVorbisComment2(data2) {
  return parseShared(data2, {
    maxComments: MAX_COMMENTS,
    createError: (message) => new InvalidFileError(message)
  });
}
function parseVorbisCommentWithSuffix(data2) {
  const view = new DataView(data2.buffer, data2.byteOffset, data2.byteLength);
  let offset = 0;
  const readLength = (label) => {
    if (offset + 4 > data2.length) {
      throw new InvalidFileError(`Truncated Vorbis comment ${label} length`);
    }
    const length = view.getUint32(offset, true);
    offset += 4;
    if (length > data2.length - offset) {
      throw new InvalidFileError(`Vorbis comment ${label} length ${length} exceeds remaining data ${data2.length - offset}`);
    }
    return length;
  };
  const vendorLength = readLength("vendor");
  offset += vendorLength;
  const count = readLength("comment count");
  if (count > MAX_COMMENTS) {
    throw new InvalidFileError(`Vorbis comment count ${count} exceeds entry limit ${MAX_COMMENTS}`);
  }
  if (count > Math.floor((data2.length - offset) / 4)) {
    throw new InvalidFileError(`Vorbis comment count ${count} exceeds remaining data`);
  }
  for (let index = 0; index < count; index++) {
    const length = readLength(`entry ${index}`);
    offset += length;
  }
  const fields = parseShared(data2.subarray(0, offset), {
    maxComments: MAX_COMMENTS,
    createError: (message) => new InvalidFileError(message)
  });
  return { ...fields, suffix: data2.subarray(offset) };
}
function parseShared(data2, options) {
  return parseVorbisComment(data2, options);
}
var init_comment = __esm({
  "node_modules/music-metadata/lib/write/vorbis/comment.js"() {
    init_errors();
    init_write();
    init_write();
    init_vorbis();
  }
});

// node_modules/music-metadata/lib/write/flac/write.js
function assertLength2(value, label) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_UINT322) {
    throw new RangeError(`${label} length must be between 0 and ${MAX_UINT322}, got ${value}`);
  }
}
function pictureValue(value, label) {
  const result = value ?? 0;
  assertLength2(result, label);
  return result;
}
function encodePicture(picture) {
  const format = textEncode(normalizePictureMimeType(picture.format), "utf-8");
  const description = textEncode(picture.description ?? "", "utf-8");
  const typeId = picture.typeId ?? pictureTypeToNumber(picture.type);
  const width = pictureValue(picture.width, "Picture width");
  const height = pictureValue(picture.height, "Picture height");
  const colourDepth = pictureValue(picture.colourDepth ?? picture.colour_depth, "Picture colour depth");
  const colours = pictureValue(picture.colours ?? picture.indexed_color, "Picture colour count");
  assertLength2(typeId, "Picture type");
  assertLength2(format.length, "Picture MIME type");
  assertLength2(description.length, "Picture description");
  assertLength2(picture.data.length, "Picture data");
  const size = 32 + format.length + description.length + picture.data.length;
  const writer = new TokenWriter(size);
  writer.writeToken(UINT32_BE, typeId);
  writer.writeToken(UINT32_BE, format.length);
  writer.writeBuffer(format);
  writer.writeToken(UINT32_BE, description.length);
  writer.writeBuffer(description);
  writer.writeToken(UINT32_BE, width);
  writer.writeToken(UINT32_BE, height);
  writer.writeToken(UINT32_BE, colourDepth);
  writer.writeToken(UINT32_BE, colours);
  writer.writeToken(UINT32_BE, picture.data.length);
  writer.writeBuffer(picture.data);
  return writer.toUint8Array();
}
var MAX_UINT322;
var init_write2 = __esm({
  "node_modules/music-metadata/lib/write/flac/write.js"() {
    init_lib2();
    init_lib();
    init_lib3();
    init_flac();
    MAX_UINT322 = 4294967295;
  }
});

// node_modules/music-metadata/lib/write/flac/picture.js
var init_picture = __esm({
  "node_modules/music-metadata/lib/write/flac/picture.js"() {
    init_flac();
    init_write2();
  }
});

// node_modules/music-metadata/lib/write/flac/flac.js
var flac_exports = {};
__export(flac_exports, {
  BLOCK_TYPE: () => BlockType,
  DEFAULT_PADDING: () => DEFAULT_PADDING,
  DEFAULT_VENDOR: () => DEFAULT_VENDOR,
  FLAC_MARKER: () => FLAC_MARKER,
  applyFlacPatch: () => applyFlacPatch,
  buildFlacUpdate: () => buildFlacUpdate,
  parseFlac: () => parseFlac
});
async function parseFlac(source) {
  if (source.size < 4) {
    throw new InvalidFileError("File is too small to be a FLAC file");
  }
  let offset = 0;
  let id3Prefix = new Uint8Array(0);
  const first = await source.read(0, Math.min(10, source.size));
  if (first.length >= 3 && first[0] === 73 && first[1] === 68 && first[2] === 51) {
    if (first.length < 10) {
      throw new InvalidFileError("Truncated ID3v2 header before FLAC stream");
    }
    const tagSize = readSyncSafeUInt32(first, 6);
    const hasFooter = first[3] >= 4 && (first[5] & 16) !== 0;
    const prefixLength = 10 + tagSize + (hasFooter ? 10 : 0);
    if (prefixLength > source.size) {
      throw new InvalidFileError("ID3v2 tag before FLAC stream exceeds file size");
    }
    id3Prefix = await source.read(0, prefixLength);
    offset = prefixLength;
  }
  const marker = await source.read(offset, 4);
  if (marker[0] !== 102 || marker[1] !== 76 || marker[2] !== 97 || marker[3] !== 67) {
    throw new UnsupportedFormatError("Not a FLAC stream");
  }
  offset += 4;
  const blocks = [];
  let last = false;
  while (!last) {
    if (blocks.length >= MAX_BLOCKS) {
      throw new InvalidFileError(`FLAC metadata block count exceeds limit ${MAX_BLOCKS}`);
    }
    if (offset + 4 > source.size) {
      throw new InvalidFileError("Truncated FLAC metadata block header");
    }
    const header2 = await source.read(offset, 4);
    const { lastBlock, type, length } = BlockHeader.get(header2, 0);
    last = lastBlock;
    offset += 4;
    if (offset + length > source.size) {
      throw new InvalidFileError(`FLAC metadata block type ${type} length ${length} exceeds file size`);
    }
    const data2 = await source.read(offset, length);
    offset += length;
    blocks.push({ type, data: data2 });
  }
  const streamInfo = blocks[0];
  if (streamInfo === void 0 || streamInfo.type !== BlockType.STREAMINFO) {
    throw new InvalidFileError("FLAC STREAMINFO block must be the first metadata block");
  }
  if (streamInfo.data.length !== STREAMINFO_LENGTH) {
    throw new InvalidFileError(`FLAC STREAMINFO block must be ${STREAMINFO_LENGTH} bytes, got ${streamInfo.data.length}`);
  }
  return {
    id3Prefix,
    blocks,
    audioOffset: offset,
    audioLength: source.size - offset
  };
}
async function buildFlacUpdate(source, patch, options = {}) {
  const parsed = await parseFlac(source);
  const id3Prefix = options.stripFlacId3 ? new Uint8Array(0) : parsed.id3Prefix;
  const paddingTarget = validatePadding(options.padding);
  const blocks = applyFlacPatch(parsed.blocks, patch);
  const oldMetadataSize = parsed.audioOffset - parsed.id3Prefix.length;
  const nonPadding = blocks.filter((block) => block.type !== BlockType.PADDING);
  const nonPaddingSize = 4 + nonPadding.reduce((sum, block) => sum + 4 + block.data.length, 0);
  const padding = calculatePadding(oldMetadataSize, nonPaddingSize, paddingTarget);
  if (padding.length > 0) {
    nonPadding.push({ type: BlockType.PADDING, data: padding });
  }
  const metadata = serializeFlac(id3Prefix, nonPadding);
  return {
    id3Prefix,
    blocks: nonPadding,
    metadata,
    audioOffset: parsed.audioOffset,
    audioLength: parsed.audioLength,
    paddingBytes: padding.length,
    bytesWritten: metadata.length + parsed.audioLength
  };
}
function applyFlacPatch(source, patch) {
  const blocks = source.map((block) => ({ type: block.type, data: block.data }));
  const commentIndex = blocks.findIndex((block) => block.type === BlockType.VORBIS_COMMENT);
  const currentFields = commentIndex >= 0 ? parseVorbisComment2(blocks[commentIndex]?.data) : { vendor: DEFAULT_VENDOR, comments: [] };
  const updatedFields = applyVorbisPatch(currentFields, patch);
  let pictures = patch.picture;
  if (hasNativePicture(patch.native)) {
    pictures = updatedFields.comments.filter((comment) => comment.key.toUpperCase() === "METADATA_BLOCK_PICTURE").map((comment) => decodeNativePicture(comment.value));
    updatedFields.comments = updatedFields.comments.filter((comment) => comment.key.toUpperCase() !== "METADATA_BLOCK_PICTURE");
  }
  const commentData = serializeVorbisComment(updatedFields);
  if (commentIndex >= 0) {
    blocks[commentIndex] = { type: BlockType.VORBIS_COMMENT, data: commentData };
  } else {
    blocks.splice(1, 0, { type: BlockType.VORBIS_COMMENT, data: commentData });
  }
  return applyPicturePatch(blocks, pictures);
}
function hasNativePicture(native) {
  return native != null && Object.keys(native).some((key) => key.toUpperCase() === "METADATA_BLOCK_PICTURE");
}
function decodeNativePicture(value) {
  const errorMessage = "native.METADATA_BLOCK_PICTURE must contain valid base64 FLAC PICTURE data";
  const normalized = value.replace(/\s/g, "");
  let data2;
  try {
    data2 = decodeBase64(normalized);
  } catch {
    throw new InvalidPatchError(errorMessage);
  }
  if (encodeBase64(data2) !== normalized) {
    throw new InvalidPatchError(errorMessage);
  }
  const picture = decodePicture(data2, 0, {
    requireExactData: true,
    createError: () => new InvalidPatchError(errorMessage)
  });
  return { ...picture, type: picture.type ?? "Other" };
}
function applyPicturePatch(blocks, pictures) {
  const validated = validatePictures(pictures);
  if (validated === void 0) {
    return blocks;
  }
  const replacement = validated === null ? [] : validated.map((picture) => ({ type: BlockType.PICTURE, data: encodePicture(picture) }));
  const result = [];
  let inserted = false;
  for (const block of blocks) {
    if (block.type === BlockType.PICTURE) {
      if (!inserted) {
        result.push(...replacement);
        inserted = true;
      }
      continue;
    }
    result.push(block);
  }
  if (!inserted && replacement.length > 0) {
    const commentIndex = result.findIndex((block) => block.type === BlockType.VORBIS_COMMENT);
    const insertAt = commentIndex >= 0 ? commentIndex + 1 : 1;
    result.splice(insertAt, 0, ...replacement);
  }
  return result;
}
function calculatePadding(oldMetadataSize, newMetadataSize, target) {
  if (target === 0) {
    return new Uint8Array(0);
  }
  let total = Math.max(oldMetadataSize, newMetadataSize + 4 + target);
  if (total > newMetadataSize && total - newMetadataSize < 4) {
    total = newMetadataSize + 4 + target;
  }
  let paddingLength = total - newMetadataSize - 4;
  if (paddingLength > 16777215) {
    paddingLength = Math.min(target, 16777215);
  }
  return paddingLength > 0 ? new Uint8Array(paddingLength) : new Uint8Array(0);
}
function serializeFlac(id3Prefix, blocks) {
  let size = id3Prefix.length + 4;
  for (const block of blocks) {
    size += 4 + block.data.length;
  }
  const writer = new TokenWriter(size);
  writer.writeBuffer(id3Prefix);
  writer.writeBuffer(FLAC_MARKER_BYTES);
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    const isLast = index === blocks.length - 1;
    if (block.data.length > 16777215) {
      throw new InvalidFileError(`FLAC metadata block is too large: ${block.data.length} bytes`);
    }
    writer.writeToken(BlockHeader, { lastBlock: isLast, type: block.type, length: block.data.length });
    writer.writeBuffer(block.data);
  }
  return writer.toUint8Array();
}
function validatePadding(padding) {
  if (padding === void 0) {
    return DEFAULT_PADDING;
  }
  if (!Number.isSafeInteger(padding) || padding < 0) {
    throw new InvalidPatchError("padding must be a non-negative integer");
  }
  return padding;
}
function readSyncSafeUInt32(data2, offset) {
  if (offset + 4 > data2.length) {
    throw new InvalidFileError("Truncated sync-safe integer");
  }
  return (data2[offset] & 127) << 21 | (data2[offset + 1] & 127) << 14 | (data2[offset + 2] & 127) << 7 | data2[offset + 3] & 127;
}
var FLAC_MARKER, FLAC_MARKER_BYTES, DEFAULT_VENDOR, DEFAULT_PADDING, MAX_BLOCKS, STREAMINFO_LENGTH;
var init_flac2 = __esm({
  "node_modules/music-metadata/lib/write/flac/flac.js"() {
    init_lib();
    init_Base64();
    init_flac();
    init_errors();
    init_patch();
    init_vorbis2();
    init_comment();
    init_picture();
    FLAC_MARKER = "fLaC";
    FLAC_MARKER_BYTES = Uint8Array.of(102, 76, 97, 67);
    DEFAULT_VENDOR = "music-metadata";
    DEFAULT_PADDING = 0;
    MAX_BLOCKS = 1e4;
    STREAMINFO_LENGTH = 34;
  }
});

// node_modules/music-metadata/lib/write/ogg/ogg.js
var ogg_exports = {};
__export(ogg_exports, {
  buildOggUpdate: () => buildOggUpdate,
  crc: () => crc
});
function identifyCodec(packet) {
  if (decodeAscii(packet.subarray(0, 8)) === "OpusHead") {
    return "opus";
  }
  if (packet[0] === 1 && decodeAscii(packet.subarray(1, 7)) === "vorbis") {
    return "vorbis";
  }
  if (decodeAscii(packet.subarray(0, 8)) === "Speex   ") {
    return "speex";
  }
  if (packet[0] === 127 && decodeAscii(packet.subarray(1, 5)) === "FLAC") {
    return "flac";
  }
  throw new UnsupportedFeatureError("Expected Ogg Vorbis, Opus, Speex or FLAC headers");
}
function isHeaderComplete(codec, packets) {
  const index = packets.length - 1;
  const packet = packets[index];
  switch (codec) {
    case "opus":
      if (decodeAscii(packet.subarray(0, 8)) !== (index === 0 ? "OpusHead" : "OpusTags")) {
        throw new InvalidFileError("Invalid Opus header");
      }
      if (index === 0 && (packet.length < 19 || packet[8] > 15 || packet[9] === 0 || packet[18] !== 0 && packet.length < 21 + packet[9])) {
        throw new InvalidFileError("Invalid Opus identification header");
      }
      return index === 1;
    case "vorbis":
      if (packet[0] !== [1, 3, 5][index] || decodeAscii(packet.subarray(1, 7)) !== "vorbis") {
        throw new UnsupportedFeatureError("Expected Ogg Vorbis, Opus, Speex or FLAC headers");
      }
      if (index === 0 && packet.length < 30) {
        throw new InvalidFileError("Invalid Vorbis identification header");
      }
      return index === 2;
    case "speex": {
      const first = packets[0];
      if (first.length < SPEEX_HEADER_LENGTH) {
        throw new InvalidFileError("Invalid Speex identification header");
      }
      const extraHeaders = new DataView(first.buffer, first.byteOffset, first.byteLength).getInt32(68, true);
      if (extraHeaders < 0 || extraHeaders > MAX_HEADER_PACKETS) {
        throw new InvalidFileError("Invalid Speex identification header");
      }
      return index === 1 + extraHeaders;
    }
    case "flac": {
      if (packets.length > MAX_HEADER_PACKETS) {
        throw new UnsupportedFeatureError("Ogg FLAC metadata block count exceeds limit of 10000");
      }
      const block = index === 0 ? packet.subarray(FLAC_MAPPING_LENGTH) : packet;
      if (index === 0 && (packet.length !== FLAC_MAPPING_LENGTH + 4 + FLAC_STREAMINFO_LENGTH || packet[5] !== 1 || decodeAscii(packet.subarray(9, 13)) !== "fLaC")) {
        throw new InvalidFileError("Invalid Ogg FLAC identification header");
      }
      if (block.length < 4) {
        throw new InvalidFileError("Truncated Ogg FLAC metadata block");
      }
      const type = block[0] & 127;
      const length = block[1] << 16 | block[2] << 8 | block[3];
      if (type === BlockType.STREAMINFO !== (index === 0) || length !== block.length - 4) {
        throw new InvalidFileError("Invalid Ogg FLAC metadata block");
      }
      return (block[0] & 128) !== 0;
    }
  }
}
function patchHeaderPackets(codec, packets, patch) {
  if (codec === "flac") {
    return patchFlacPackets(packets, patch);
  }
  const pictures = validatePictures(patch.picture);
  const pictureComments = pictures?.map((picture) => ({
    key: "METADATA_BLOCK_PICTURE",
    value: encodeBase64(encodePicture(picture))
  })) ?? [];
  const prefixLength = { vorbis: 7, opus: 8, speex: 0 }[codec];
  const packet = packets[1];
  const parsed = parseVorbisCommentWithSuffix(packet.subarray(prefixLength));
  if (codec === "vorbis" && (!parsed.suffix.length || !(parsed.suffix[0] & 1))) {
    throw new InvalidFileError("Missing Vorbis comment framing bit");
  }
  const fields = applyVorbisPatch(parsed, patch, { pictureComments });
  const comments = serializeVorbisComment(fields);
  if (prefixLength + comments.length + parsed.suffix.length > MAX_HEADER_PACKET) {
    throw new UnsupportedFeatureError("Ogg header packet exceeds 64 MiB");
  }
  const result = [...packets];
  result[1] = concatBytes(packet.subarray(0, prefixLength), comments, parsed.suffix);
  return result;
}
function patchFlacPackets(packets, patch) {
  const mapping = packets[0].slice(0, FLAC_MAPPING_LENGTH);
  const source = packets.map((packet, index) => {
    const block = index === 0 ? packet.subarray(FLAC_MAPPING_LENGTH) : packet;
    return { type: block[0] & 127, data: block.subarray(4) };
  });
  const blocks = applyFlacPatch(source, patch);
  if (blocks.length > MAX_HEADER_PACKETS) {
    throw new UnsupportedFeatureError("Ogg FLAC metadata block count exceeds limit of 10000");
  }
  new DataView(mapping.buffer).setUint16(7, blocks.length - 1, false);
  return blocks.map((block, index) => {
    const length = block.data.length;
    if (length > 16777215) {
      throw new UnsupportedFeatureError(`FLAC metadata block is too large: ${length} bytes`);
    }
    const header2 = Uint8Array.of((index === blocks.length - 1 ? 128 : 0) | block.type, length >>> 16, length >>> 8 & 255, length & 255);
    return index === 0 ? concatBytes(mapping, header2, block.data) : concatBytes(header2, block.data);
  });
}
function checkPageCount(count) {
  if (count >= MAX_PAGES) {
    throw new UnsupportedFeatureError("Ogg page count exceeds limit of 100000");
  }
}
async function buildOggUpdate(source, patch, options = {}) {
  if (options.padding !== void 0 || options.replaceId3) {
    throw new UnsupportedFeatureError("Ogg does not support padding or ID3 options");
  }
  const chunks = [];
  let offset = 0;
  let serial;
  let expectedSequence = 0;
  let outputSequence = 0;
  let codec;
  let headerPackets = [];
  let headerSize = 0;
  let headersDone = false;
  let pending = [];
  let pendingSize = 0;
  let continued = false;
  let audioPages = 0;
  let ended = false;
  while (offset < source.size) {
    checkPageCount(expectedSequence);
    if (ended) {
      throw new UnsupportedFeatureError("Chained or multiplexed Ogg streams are not supported");
    }
    if (offset + 27 > source.size) {
      throw new InvalidFileError("Truncated Ogg header");
    }
    const header2 = await source.read(offset, 27);
    if (decodeAscii(header2.subarray(0, 4)) !== "OggS" || header2[4] !== 0 || (header2[5] & ~7) !== 0) {
      throw new InvalidFileError("Invalid Ogg header");
    }
    const view = new DataView(header2.buffer, header2.byteOffset, header2.byteLength);
    const pageSerial = view.getUint32(14, true);
    if (serial !== void 0 && pageSerial !== serial) {
      throw new UnsupportedFeatureError("Multiplexed Ogg streams are not supported");
    }
    serial = pageSerial;
    const pageSequence = view.getUint32(18, true);
    const isBos = Boolean(header2[5] & 2);
    const isContinued = Boolean(header2[5] & 1);
    const allowsJoiningContinuation = headersDone && audioPages === 0;
    if (pageSequence !== expectedSequence || isBos !== (expectedSequence === 0) || isContinued !== continued && !(allowsJoiningContinuation && isContinued)) {
      throw new InvalidFileError("Invalid Ogg page sequence or continuation");
    }
    expectedSequence++;
    const laces = await source.read(offset + 27, header2[26]);
    const size = laces.reduce((a, b) => a + b, 0);
    if (offset + 27 + laces.length + size > source.size) {
      throw new InvalidFileError("Truncated Ogg page");
    }
    const body2 = await source.read(offset + 27 + laces.length, size);
    const page = concatBytes(header2, laces, body2);
    const expectedCrc = view.getUint32(22, true);
    page.fill(0, 22, 26);
    if (crc(page) !== expectedCrc) {
      throw new InvalidFileError("Invalid Ogg checksum");
    }
    if (headersDone) {
      checkPageCount(outputSequence);
      if (outputSequence === pageSequence) {
        const last = chunks[chunks.length - 1];
        if (last !== void 0 && !(last instanceof Uint8Array) && last.offset + last.length === offset && last.length + page.length <= MAX_SOURCE_RANGE) {
          last.length += page.length;
        } else {
          chunks.push({ source, offset, length: page.length });
        }
      } else {
        const pageView = new DataView(page.buffer, page.byteOffset, page.byteLength);
        pageView.setUint32(18, outputSequence, true);
        pageView.setUint32(22, crc(page), true);
        chunks.push(page.slice(0, 27 + laces.length), { source, offset: offset + 27 + laces.length, length: size });
      }
      outputSequence++;
      continued = laces.length > 0 ? laces[laces.length - 1] === 255 : isContinued;
      audioPages++;
    } else {
      let position = 0;
      for (let i = 0; i < laces.length; i++) {
        const length = laces[i];
        pending.push(body2.subarray(position, position + length));
        pendingSize += length;
        headerSize += length;
        if (headerSize > MAX_HEADER_PACKET) {
          throw new UnsupportedFeatureError("Ogg header packet exceeds 64 MiB");
        }
        position += length;
        if (length === 255) {
          continue;
        }
        const packet = new Uint8Array(pendingSize);
        let packetOffset = 0;
        for (const fragment of pending) {
          packet.set(fragment, packetOffset);
          packetOffset += fragment.length;
        }
        pending = [];
        pendingSize = 0;
        codec ??= identifyCodec(packet);
        const endsPage = i === laces.length - 1;
        if (codec === "opus" && !endsPage) {
          throw new UnsupportedFeatureError("Shared Opus header/audio pages are not supported");
        }
        headerPackets.push(packet);
        if (!isHeaderComplete(codec, headerPackets)) {
          continue;
        }
        if (!endsPage) {
          throw new UnsupportedFeatureError(codec === "vorbis" ? "Shared setup/audio pages are not supported" : "Shared header/audio pages are not supported");
        }
        const packets = patchHeaderPackets(codec, headerPackets, patch);
        if (packets.reduce((sum, packet2) => sum + packet2.length, 0) > MAX_HEADER_PACKET) {
          throw new UnsupportedFeatureError("Ogg header packet exceeds 64 MiB");
        }
        headerPackets = [];
        headersDone = true;
        const endOfStream = (header2[5] & 4) !== 0;
        packets.forEach((packet2, index) => {
          let start = 0;
          const segments = [...new Array(Math.floor(packet2.length / 255)).fill(255), packet2.length % 255];
          for (let n = 0; n < segments.length; n += 255) {
            checkPageCount(outputSequence);
            const table2 = Uint8Array.from(segments.slice(n, n + 255));
            const count = table2.reduce((a, b) => a + b, 0);
            const h = new Uint8Array(27);
            h.set([79, 103, 103, 83]);
            h[5] = (n ? 1 : 0) | (index === 0 && n === 0 ? 2 : 0);
            if (endOfStream && index === packets.length - 1 && n + 255 >= segments.length) {
              h[5] |= 4;
            }
            if (n + 255 < segments.length) {
              h.fill(255, 6, 14);
            }
            const v = new DataView(h.buffer);
            v.setUint32(14, pageSerial, true);
            v.setUint32(18, outputSequence++, true);
            h[26] = table2.length;
            const out = concatBytes(h, table2, packet2.subarray(start, start + count));
            new DataView(out.buffer, out.byteOffset, out.byteLength).setUint32(22, crc(out), true);
            chunks.push(out);
            start += count;
          }
        });
      }
      continued = pending.length > 0;
    }
    ended = Boolean(header2[5] & 4);
    offset += page.length;
  }
  if (!ended || continued || !headersDone) {
    throw new InvalidFileError("Incomplete Ogg stream");
  }
  return { chunks, paddingBytes: 0 };
}
var MAX_PAGES, MAX_HEADER_PACKET, MAX_SOURCE_RANGE, FLAC_MAPPING_LENGTH, FLAC_STREAMINFO_LENGTH, MAX_HEADER_PACKETS, SPEEX_HEADER_LENGTH;
var init_ogg = __esm({
  "node_modules/music-metadata/lib/write/ogg/ogg.js"() {
    init_Base64();
    init_OggCrc();
    init_bytes();
    init_errors();
    init_patch();
    init_flac2();
    init_picture();
    init_vorbis2();
    init_comment();
    init_OggCrc();
    MAX_PAGES = 1e5;
    MAX_HEADER_PACKET = 64 * 1024 * 1024;
    MAX_SOURCE_RANGE = 1024 * 1024;
    FLAC_MAPPING_LENGTH = 13;
    FLAC_STREAMINFO_LENGTH = 34;
    MAX_HEADER_PACKETS = 1e4;
    SPEEX_HEADER_LENGTH = 80;
  }
});

// node_modules/music-metadata/lib/write/core/shared.js
async function buildUpdate(source, patch, options) {
  const format = await detectFormat(source);
  assertSupported(format);
  if (patch.chapters !== void 0 && !["mp4", "mp3", "aac", "id3", "wav", "flac", "ogg"].includes(format)) {
    throw new UnsupportedFeatureError("Chapter writing is only supported for MP4, ID3v2 and Vorbis comments");
  }
  if (patch.customTags !== void 0 && !["mp3", "aac", "id3", "wav"].includes(format)) {
    throw new UnsupportedFeatureError("Custom tag writing is only supported for ID3v2");
  }
  if (patch.urls !== void 0 && !["mp3", "aac", "id3", "wav"].includes(format)) {
    throw new UnsupportedFeatureError("URL writing is only supported for ID3v2");
  }
  if (options.mp4ChapterFormat !== void 0) {
    if (!["nero", "quicktime"].includes(options.mp4ChapterFormat)) {
      throw new InvalidPatchError("mp4ChapterFormat must be nero or quicktime");
    }
    if (format !== "mp4") {
      throw new UnsupportedFeatureError("mp4ChapterFormat is only supported for MP4");
    }
  }
  switch (format) {
    case "ape":
    case "wv":
    case "mpc": {
      const { buildApeUpdate: buildApeUpdate2 } = await Promise.resolve().then(() => (init_apev2(), apev2_exports));
      return { format, ...await buildApeUpdate2(source, patch, options, format) };
    }
    case "asf": {
      const { buildAsfUpdate: buildAsfUpdate2 } = await Promise.resolve().then(() => (init_asf(), asf_exports));
      return { format, ...await buildAsfUpdate2(source, patch, options), stageToFile: true };
    }
    case "wav": {
      const { buildWavUpdate: buildWavUpdate2 } = await Promise.resolve().then(() => (init_wav(), wav_exports));
      return { format, ...await buildWavUpdate2(source, patch, options) };
    }
    case "mp4": {
      const { buildMp4Update: buildMp4Update2 } = await Promise.resolve().then(() => (init_mp4(), mp4_exports));
      return { format, ...await buildMp4Update2(source, patch, options), stageToFile: true };
    }
    case "ogg": {
      const { buildOggUpdate: buildOggUpdate2 } = await Promise.resolve().then(() => (init_ogg(), ogg_exports));
      return { format, ...await buildOggUpdate2(source, patch, options), stageToFile: true };
    }
  }
  if (format === "flac" && options.replaceId3) {
    throw new UnsupportedFeatureError("replaceId3 is only supported for MP3, ADTS AAC and WAV");
  }
  const shadowed = format === "flac" ? void 0 : await buildShadowedUpdate(source, patch);
  const update = format === "flac" ? {
    ...await (await Promise.resolve().then(() => (init_flac2(), flac_exports))).buildFlacUpdate(source, patch, options),
    format: "flac"
  } : await (await Promise.resolve().then(() => (init_id3v23(), id3v2_exports))).buildId3Update(source, shadowed?.patch ?? patch, options);
  const end = update.audioOffset + update.audioLength;
  return {
    format: update.format,
    chunks: shadowed && shadowed.start >= update.audioOffset && shadowed.end <= end ? [
      update.metadata,
      { source, offset: update.audioOffset, length: shadowed.start - update.audioOffset },
      shadowed.metadata,
      { source, offset: shadowed.end, length: end - shadowed.end }
    ] : [update.metadata, { source, offset: update.audioOffset, length: update.audioLength }],
    paddingBytes: update.paddingBytes
  };
}
async function buildShadowedUpdate(source, patch) {
  const tailLength2 = Math.min(source.size, 160);
  if (!decodeAscii(await source.read(source.size - tailLength2, tailLength2)).includes("APETAGEX")) {
    return;
  }
  return (await Promise.resolve().then(() => (init_apev2(), apev2_exports))).buildShadowedApeUpdate(source, patch);
}
async function updateSourceBuffer(data2, patch, options, open) {
  assertPatch(patch);
  const normalized = normalizeCommonPatch(patch);
  const source = await open(data2);
  try {
    const update = await buildUpdate(source, normalized, options);
    return await writeBuffer(update.chunks);
  } finally {
    await source.close();
  }
}
function assertPatch(patch) {
  if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
    throw new InvalidPatchError("patch must be an object");
  }
}
function assertSupported(format) {
  if (format === "unknown") {
    throw new UnsupportedFormatError("Unsupported audio format; supported formats are FLAC, Ogg (Vorbis, Opus, Speex, FLAC), WAV, WMA/ASF, MP4, MP3, ADTS AAC (ID3v2.4), Monkey\u2019s Audio, WavPack and Musepack (APEv2)");
  }
}
var init_shared = __esm({
  "node_modules/music-metadata/lib/write/core/shared.js"() {
    init_common();
    init_bytes();
    init_chunks();
    init_detect();
    init_errors();
  }
});

// node_modules/music-metadata/lib/write/public.js
var init_public = __esm({
  "node_modules/music-metadata/lib/write/public.js"() {
    init_errors();
    init_picture();
  }
});

// node_modules/music-metadata/lib/write/browser.js
async function updateBuffer(data2, patch, options = {}) {
  return updateSourceBuffer(data2, patch, options, openSource);
}
var init_browser = __esm({
  "node_modules/music-metadata/lib/write/browser.js"() {
    init_shared();
    init_source_browser();
    init_public();
  }
});

// node_modules/music-metadata/lib/core.js
var core_exports = {};
__export(core_exports, {
  CouldNotDetermineFileTypeError: () => CouldNotDetermineFileTypeError,
  FieldDecodingError: () => FieldDecodingError,
  InternalParserError: () => InternalParserError,
  InvalidFileError: () => InvalidFileError,
  InvalidPatchError: () => InvalidPatchError,
  LyricsContentType: () => LyricsContentType,
  MetadataEditorError: () => MetadataEditorError,
  PICTURE_TYPES: () => PICTURE_TYPES,
  TimestampFormat: () => TimestampFormat,
  TrackType: () => TrackType,
  UnexpectedFileContentError: () => UnexpectedFileContentError,
  UnsupportedFeatureError: () => UnsupportedFeatureError,
  UnsupportedFileTypeError: () => UnsupportedFileTypeError,
  UnsupportedFormatError: () => UnsupportedFormatError,
  WriteError: () => WriteError,
  getArtist: () => getArtist,
  getArtists: () => getArtists,
  getSupportedMimeTypes: () => getSupportedMimeTypes,
  lrcToLyrics: () => lrcToLyrics,
  lyricsToLrc: () => lyricsToLrc,
  makeParseError: () => makeParseError,
  makeUnexpectedFileContentError: () => makeUnexpectedFileContentError,
  orderTags: () => orderTags,
  parseBlob: () => parseBlob,
  parseBuffer: () => parseBuffer,
  parseFile: () => parseFile,
  parseFromTokenizer: () => parseFromTokenizer,
  parseStream: () => parseStream2,
  parseWebStream: () => parseWebStream,
  ratingToStars: () => ratingToStars,
  scanAppendingHeaders: () => scanAppendingHeaders,
  selectCover: () => selectCover,
  updateBuffer: () => updateBuffer
});
async function parseBlob(blob, options = {}) {
  const tokenizer = fromBlob(blob, getTokenizerOptions(options));
  try {
    return await parseFromTokenizer(tokenizer, options);
  } finally {
    await tokenizer.close();
  }
}
async function parseWebStream(webStream, fileInfo, options = {}) {
  const tokenizer = fromWebStream(webStream, getTokenizerOptions(options, typeof fileInfo === "string" ? { mimeType: fileInfo } : fileInfo));
  try {
    return await parseFromTokenizer(tokenizer, options);
  } finally {
    await tokenizer.close();
  }
}
async function parseBuffer(uint8Array, fileInfo, options = {}) {
  const tokenizer = fromBuffer(uint8Array, getTokenizerOptions(options, typeof fileInfo === "string" ? { mimeType: fileInfo } : fileInfo));
  return parseFromTokenizer(tokenizer, options);
}
function parseFromTokenizer(tokenizer, options) {
  const parserFactory = new ParserFactory();
  return parserFactory.parse(tokenizer, options);
}
function ratingToStars(rating) {
  return rating === void 0 ? 0 : 1 + Math.round(rating * 4);
}
function selectCover(pictures) {
  return pictures?.find((picture) => picture.type && ["front", "cover", "cover (front)"].includes(picture.type.toLowerCase())) ?? pictures?.[0] ?? null;
}
async function parseFile(_filePath, _options = {}) {
  throw new Error("This function require a Node engine. To load Web API File objects use parseBlob instead.");
}
async function parseStream2(_stream, _fileInfo, _options = {}) {
  throw new Error("This function require a Node engine.");
}
function getSupportedMimeTypes() {
  return new ParserFactory().getSupportedMimeTypes();
}
var init_core2 = __esm({
  "node_modules/music-metadata/lib/core.js"() {
    init_lib();
    init_Allocation();
    init_ParserFactory();
    init_TrailingTags();
    init_ParseError();
    init_ParseError();
    init_type();
    init_browser();
    init_Artists();
    init_Util();
    init_LrcText();
  }
});

// node_modules/music-metadata/lib/index.js
init_lib();
init_Allocation();
init_core2();
init_core2();

// node_modules/music-metadata/lib/parseFile.js
init_lib();
init_Allocation();

// node_modules/music-metadata/lib/common/FileReadAhead.js
init_lib();
var maxWindowSize = 16 * 1024;
var tailLength = 4096;
var FileReadAhead = class extends ReadAheadTokenizer {
  prefetchSize;
  prefetchAfterLargeRead = true;
  constructor(file, maxBufferSize) {
    const windowSize = Math.min(maxWindowSize, maxBufferSize);
    super(file, { maxBufferSize, windowSize });
    this.prefetchSize = windowSize;
    const tail = Math.min(tailLength, windowSize, this.fileInfo.size);
    this.prefetch(0, windowSize);
    this.prefetch(this.fileInfo.size - tail, tail);
  }
  async readBuffer(buffer, options) {
    const length = options?.length ?? buffer.length;
    if (this.prefetchAfterLargeRead && length >= this.prefetchSize) {
      this.prefetchAfterLargeRead = false;
      this.prefetch((options?.position ?? this.position) + length, this.prefetchSize);
    }
    return super.readBuffer(buffer, options);
  }
};

// node_modules/music-metadata/lib/parseFile.js
init_core2();
init_ParserFactory();
async function parseFile2(filePath, options = {}) {
  options.signal?.throwIfAborted();
  const maxBufferSize = getMaxMemoryAllocation(options);
  const fileTokenizer = await fromFile(filePath, {
    maxBufferSize,
    regularFileOnly: true
  });
  const parserFactory = new ParserFactory();
  let readAhead;
  try {
    if (/\.mp3$/i.test(filePath)) {
      readAhead = new FileReadAhead(fileTokenizer, maxBufferSize);
    }
    return await parserFactory.parse(readAhead ?? fileTokenizer, options);
  } catch (error) {
    if (error instanceof CouldNotDetermineFileTypeError || error instanceof UnsupportedFileTypeError) {
      error.message += `: ${filePath}`;
    }
    throw error;
  } finally {
    await readAhead?.close();
    await fileTokenizer.close();
  }
}

// node_modules/music-metadata/lib/write/file.js
init_CombinedTagMapper();
init_LyricsParser();
init_detect();
init_errors();
init_lyrics();
init_shared();
import { isDeepStrictEqual } from "node:util";

// node_modules/music-metadata/lib/write/core/source.js
init_lib();
init_source_shared();
async function openSource2(input) {
  const tokenizer = typeof input === "string" ? await fromFile(input, { regularFileOnly: true }) : fromBuffer(input);
  return new TokenizerSource(tokenizer);
}

// node_modules/music-metadata/lib/write/core/writer.js
init_errors();
import { constants as fsConstants } from "node:fs";
import fs2 from "node:fs/promises";
import path from "node:path";
var COPY_CHUNK_SIZE = 1024 * 1024;
async function writeChunks(filePath, source, chunks, options) {
  const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (totalBytes === source.size && await matchesSource(source, chunks)) {
    return { bytesWritten: 0, atomic: false };
  }
  let destination;
  try {
    destination = await statFile(filePath);
  } catch (error) {
    throw toWriteError(filePath, error);
  }
  const replace = options.atomic && destination.nlink <= 1n;
  if (options.dryRun) {
    return { bytesWritten: totalBytes, atomic: replace };
  }
  filePath = await fs2.realpath(filePath);
  if (!options.atomic && !options.stageToFile) {
    const parts = [];
    for (const chunk of chunks) {
      parts.push(chunk instanceof Uint8Array ? chunk : await chunk.source.read(chunk.offset, chunk.length));
    }
    try {
      if (options.backup) {
        await backupFile(filePath);
      }
      const target = await fs2.open(filePath, "r+");
      try {
        for (const part of parts) {
          await writeAll(target, part);
        }
        await target.truncate(totalBytes);
        await target.sync();
      } finally {
        await target.close();
      }
    } catch (error) {
      throw toWriteError(filePath, error);
    }
    return { bytesWritten: totalBytes, atomic: false };
  }
  const temporaryPath = stagedPath(filePath);
  let mode;
  let uid;
  let gid;
  try {
    const stat = await fs2.stat(filePath);
    mode = stat.mode;
    uid = stat.uid;
    gid = stat.gid;
  } catch {
  }
  const overwrite = { dev: destination.dev, ino: destination.ino };
  let handle;
  try {
    await (await fs2.open(filePath, "r+")).close();
    handle = await fs2.open(temporaryPath, "wx", mode === void 0 ? 438 : mode & 384);
    for (const chunk of chunks) {
      if (chunk instanceof Uint8Array) {
        await writeAll(handle, chunk);
        continue;
      }
      let remaining = chunk.length;
      let offset = chunk.offset;
      while (remaining > 0) {
        const length = Math.min(remaining, COPY_CHUNK_SIZE);
        const data2 = await chunk.source.read(offset, length);
        await writeAll(handle, data2);
        offset += data2.length;
        remaining -= data2.length;
      }
    }
    await handle.sync();
    const staged = await handle.stat();
    await handle.close();
    handle = void 0;
    if (uid !== void 0 && gid !== void 0 && (staged.uid !== uid || staged.gid !== gid)) {
      try {
        await fs2.chown(temporaryPath, uid, gid);
      } catch (error) {
        const savedMode = mode ?? 0;
        const hasGroupOrOtherAccess = (savedMode & 1087) !== 0;
        if (staged.uid !== uid || hasGroupOrOtherAccess || !["EPERM", "EACCES", "ENOSYS", "ENOTSUP", "EOPNOTSUPP"].some((code) => isErrorCode(error, code))) {
          throw error;
        }
      }
    }
    if (mode !== void 0 && (staged.mode & 4095) !== (mode & 4095)) {
      await fs2.chmod(temporaryPath, mode & 4095);
    }
    if (options.backup) {
      await backupFile(filePath);
    }
    await options.beforeReplace?.();
    if (replace) {
      await fs2.rename(temporaryPath, filePath);
    } else {
      await copyContents(temporaryPath, filePath, void 0, overwrite);
      await fs2.unlink(temporaryPath).catch(() => void 0);
    }
    return { bytesWritten: totalBytes, atomic: replace };
  } catch (error) {
    if (handle !== void 0) {
      await handle.close().catch(() => void 0);
    }
    if (overwrite.started) {
      throw new WriteError(`Failed to write '${filePath}': its new content is kept in '${temporaryPath}'`, {
        cause: error
      });
    }
    await fs2.unlink(temporaryPath).catch(() => void 0);
    throw toWriteError(filePath, error);
  }
}
function stagedPath(filePath) {
  const baseName = Buffer.from(path.basename(filePath)).subarray(0, 160).toString("utf8").replace(/\uFFFD+$/, "");
  return path.join(path.dirname(filePath), `.${baseName}.${process.pid}.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 8)}.tmp`);
}
function statFile(filePath) {
  return fs2.stat(filePath, { bigint: true });
}
function toWriteError(filePath, error) {
  return error instanceof WriteError ? error : new WriteError(`Failed to write '${filePath}'`, { cause: error });
}
async function matchesSource(source, chunks) {
  let offset = 0;
  for (const chunk of chunks) {
    if (chunk instanceof Uint8Array || chunk.source !== source || chunk.offset !== offset) {
      for (let start = 0; start < chunk.length; start += COPY_CHUNK_SIZE) {
        const length = Math.min(COPY_CHUNK_SIZE, chunk.length - start);
        const planned = chunk instanceof Uint8Array ? chunk.subarray(start, start + length) : await chunk.source.read(chunk.offset + start, length);
        if (Buffer.compare(planned, await source.read(offset + start, length)) !== 0) {
          return false;
        }
      }
    }
    offset += chunk.length;
  }
  return true;
}
async function backupFile(filePath) {
  let stat;
  try {
    stat = await fs2.stat(filePath);
  } catch (error) {
    if (isErrorCode(error, "ENOENT")) {
      return;
    }
    throw error;
  }
  if (stat.isFile()) {
    const backupPath = `${filePath}.bak`;
    const temporaryPath = stagedPath(backupPath);
    try {
      await copyContents(filePath, temporaryPath, stat.mode & 4095);
      await fs2.rename(temporaryPath, backupPath);
    } catch (error) {
      await fs2.unlink(temporaryPath).catch(() => void 0);
      throw error;
    }
  }
}
async function copyContents(from, to, mode, expected) {
  const source = await fs2.open(from, "r");
  try {
    const create = expected ? 0 : fsConstants.O_CREAT | fsConstants.O_EXCL;
    const target = await fs2.open(to, fsConstants.O_WRONLY | create | (fsConstants.O_NONBLOCK ?? 0), mode);
    try {
      const targetStat = await target.stat({ bigint: true });
      if (expected && (targetStat.dev !== expected.dev || targetStat.ino !== expected.ino)) {
        throw new WriteError(`'${to}' was replaced while it was written`);
      }
      if (mode !== void 0 && (Number(targetStat.mode) & 4095) !== mode) {
        await target.chmod(mode);
      }
      if (expected) {
        expected.started = true;
        await target.truncate(0);
      }
      const buffer = new Uint8Array(COPY_CHUNK_SIZE);
      for (; ; ) {
        const { bytesRead } = await source.read(buffer, 0, buffer.length);
        if (bytesRead === 0) {
          break;
        }
        await writeAll(target, buffer.subarray(0, bytesRead));
      }
      await target.sync();
    } finally {
      await target.close();
    }
  } finally {
    await source.close();
  }
}
async function writeAll(handle, data2) {
  let offset = 0;
  while (offset < data2.length) {
    const result = await handle.write(data2, offset, data2.length - offset);
    if (result.bytesWritten === 0) {
      throw new WriteError("Failed to write chunk: zero bytes written");
    }
    offset += result.bytesWritten;
  }
}
function isErrorCode(error, code) {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

// node_modules/music-metadata/lib/write/file.js
init_common();
var tagMapper = new CombinedTagMapper();
var ignoreWarnings2 = { addWarning: () => void 0 };
function isLyricsTag(tagType2, tag) {
  try {
    return tagMapper.mapTag(tagType2, tag, ignoreWarnings2)?.id === "lyrics";
  } catch {
    return false;
  }
}
var chapterTimes = ({ start, timeScale, end }) => `${start}/${timeScale}/${end}`;
var FileTagSnapshot = class {
  chapters;
  /** The file holds more chapters than `maxChapterCount` */
  chaptersIncomplete;
  /** The chapters of the model as these were loaded, which the caller can edit */
  loadedChapters;
  customTags;
  urls;
  lyrics;
  /** LRC texts as these are stored in the lyrics tags of the file */
  lrcSources = [];
  /** The file is FLAC, of which a leading ID3 tag can be stripped */
  flac;
  /** The Vorbis comments hold lyrics, which stay when a leading ID3 tag is stripped */
  vorbisLyrics;
  year;
  date;
  pendingDateReconciliations = /* @__PURE__ */ new Set();
  movementNumber;
  movementTotal;
  /**
   * @param common - Common tags as these were read
   * @param native - Native tags as these were read, to keep the time tags of stored LRC text
   * @param container - Container of the file, as the parser reports it
   * @param chaptersIncomplete - Whether the chapters were cut at `maxChapterCount`
   */
  constructor(common, native = {}, container, chaptersIncomplete = false) {
    this.chaptersIncomplete = chaptersIncomplete;
    this.loadedChapters = new Set(common.chapters);
    this.flac = container === "FLAC";
    this.chapters = structuredClone(common.chapters);
    this.lyrics = structuredClone(common.lyrics);
    for (const [tagType2, tags] of Object.entries(native)) {
      for (const tag of tags) {
        const { value } = tag;
        const text = typeof value === "object" && value !== null ? value.text : value;
        if (typeof text === "string" && isLrc(text) && isLyricsTag(tagType2, tag)) {
          const { language, descriptor } = typeof value === "object" ? value : {};
          this.lrcSources.push({ text, tagType: tagType2, language, descriptor });
        }
      }
    }
    this.vorbisLyrics = (native.vorbis ?? []).some((tag) => isLyricsTag("vorbis", tag));
    this.customTags = structuredClone(common.customTags);
    this.urls = structuredClone(common.urls);
    const { movementNumber, movementTotal } = common;
    this.year = common.year;
    this.date = common.date;
    this.movementNumber = movementNumber;
    this.movementTotal = movementTotal;
  }
  /**
   * @param patch The common tags to save, without what did not change
   * @param options The options of the save. With `replaceId3` the tag holds only what is written; with `stripFlacId3`
   * a leading ID3 tag of FLAC is removed, and what was read from it is written to the Vorbis comments
   */
  normalize(patch, options = {}) {
    const replaced = !!options.replaceId3;
    const stripped = !!options.stripFlacId3 && this.flac;
    if (!replaced && options.mp4ChapterFormat === void 0 && isDeepStrictEqual(patch.chapters, this.chapters)) {
      delete patch.chapters;
    }
    if (!replaced && isDeepStrictEqual(patch.customTags, this.customTags)) {
      delete patch.customTags;
    }
    if (!replaced && isDeepStrictEqual(patch.urls, this.urls)) {
      delete patch.urls;
    }
    if (!replaced && !stripped && isDeepStrictEqual(patch.lyrics, this.lyrics)) {
      delete patch.lyrics;
    } else if (Array.isArray(patch.lyrics) && this.lrcSources.length > 0) {
      const matched = matchSources(patch.lyrics, this.lrcSources);
      patch.lyrics = patch.lyrics.map((entry, index) => {
        const source = matched.get(index);
        return source && typeof entry === "object" ? { ...entry, text: source.text, syncText: [], timeStampFormat: void 0 } : entry;
      });
    }
    if (this.movementNumber == null && this.movementTotal == null && patch.movementNumber === void 0 && patch.movementTotal === void 0 && patch.movementIndex?.no === null && patch.movementIndex.of === null) {
      delete patch.movementIndex;
    }
  }
  normalizeDate(patch, reconciliation) {
    const year = reconciliation ? reconciliation.year : patch.year;
    const date = reconciliation ? reconciliation.date : patch.date;
    if (reconciliation) {
      patch.year = year;
      if (patch.date !== void 0) {
        patch.date = date;
      }
    }
    if (year !== this.year && date === this.date) {
      delete patch.date;
    }
  }
  trackDateReconciliation(input, date) {
    const reconciliation = { input, date, year: input.year, expectedDate: date, expectedYear: input.year };
    this.pendingDateReconciliations.add(reconciliation);
    return reconciliation;
  }
  untrackDateReconciliation(reconciliation) {
    this.pendingDateReconciliations.delete(reconciliation);
  }
  recordSave(movement) {
    if (movement === null || movement?.no !== void 0) {
      this.movementNumber = movement === null ? null : movement.no;
    }
    if (movement === null || movement?.of !== void 0) {
      this.movementTotal = movement === null ? null : movement.of;
    }
  }
  /**
   * Whether the chapters of the model hold some of a list which was loaded in part, rather than replace it.
   * A loaded chapter is recognized also when it was edited.
   */
  isPartial(chapters) {
    if (!this.chaptersIncomplete || !Array.isArray(chapters)) {
      return false;
    }
    const loadedTimes = new Set(this.chapters?.map(chapterTimes));
    return chapters.some((chapter) => this.loadedChapters.has(chapter) || typeof chapter === "object" && chapter !== null && loadedTimes.has(chapterTimes(chapter)));
  }
  /**
   * The chapters for MP4 without the ends as these were loaded: a chapter ends where the next one starts.
   * Such an end is not a request of the caller, so it is not held against that rule; a changed end is validated.
   * @param keepLast Keep the end of the last chapter which was loaded, as it can end before the movie does
   */
  withoutLoadedEnds(chapters, keepLast) {
    if (!Array.isArray(chapters) || !Array.isArray(this.chapters)) {
      return chapters;
    }
    const loadedTimes = new Set(this.chapters.map(chapterTimes));
    const lastTimes = this.chapters.length > 0 ? chapterTimes(this.chapters[this.chapters.length - 1]) : void 0;
    return chapters.map((chapter, index) => {
      if (typeof chapter !== "object" || chapter === null || chapter.end === void 0 || !loadedTimes.has(chapterTimes(chapter)) || // The reader gives a last chapter of which the end is not known its start as end
      keepLast && index === chapters.length - 1 && chapterTimes(chapter) === lastTimes && chapter.end !== chapter.start) {
        return chapter;
      }
      const { end: _end, ...withoutEnd } = chapter;
      return withoutEnd;
    });
  }
  /**
   * @param chapters Chapters which were written, undefined if these were left out
   * @param replaced The tag was replaced: what was left out, is no longer in the file
   */
  recordChapters(chapters, replaced = false) {
    if (chapters !== void 0 || replaced) {
      this.chapters = structuredClone(chapters);
      this.chaptersIncomplete = false;
    }
  }
  /**
   * @param customTags Custom tags which were written, undefined if these were left out
   * @param replaced The tag was replaced: what was left out, is no longer in the file
   */
  recordCustomTags(customTags, replaced = false) {
    if (customTags !== void 0 || replaced) {
      this.customTags = structuredClone(customTags);
    }
  }
  /**
   * @param urls Links which were written, undefined if these were left out
   * @param replaced The tag was replaced: what was left out, is no longer in the file
   */
  recordUrls(urls, replaced = false) {
    if (urls !== void 0 || replaced) {
      this.urls = structuredClone(urls);
    }
  }
  /**
   * @param lyrics Lyrics which were written, undefined if these were left out
   * @param replaced The tag was replaced: what was left out, is no longer in the file
   * @param stripFlacId3 A leading ID3 tag was removed, if the file is FLAC: what was left out, is no longer in the file
   */
  recordLyrics(lyrics, replaced = false, stripFlacId3 = false) {
    if (lyrics !== void 0 || replaced || stripFlacId3 && this.flac && !this.vorbisLyrics) {
      this.lyrics = structuredClone(lyrics);
    }
  }
  /**
   * @param written Lyrics as these were written, with a stored LRC text in place of the lines it holds;
   *   undefined if these were left out
   * @param replaced The tag was replaced
   * @param stripFlacId3 A leading ID3 tag was removed, if the file is FLAC
   */
  recordWrittenLyrics(written, replaced = false, stripFlacId3 = false) {
    if (written === void 0) {
      if (replaced) {
        this.lrcSources = [];
      } else if (stripFlacId3 && this.flac) {
        this.lrcSources = this.lrcSources.filter((source) => !source.tagType?.startsWith("ID3"));
      }
      return;
    }
    this.vorbisLyrics = this.flac && [written ?? []].flat().some((entry) => entry !== "");
    this.lrcSources = [];
    for (const entry of [written ?? []].flat()) {
      const { text, language, descriptor, syncText } = typeof entry === "string" ? { text: entry } : entry;
      if (typeof text === "string" && isLrc(text) && !syncText?.length) {
        this.lrcSources.push({ text, language, descriptor });
      }
    }
  }
  recordDate(input, submitted, date, reconciliation) {
    if (typeof date === "string" || date === null) {
      this.date = typeof date === "string" ? date : void 0;
      const year = Number.parseInt(this.date?.slice(0, 4) ?? "", 10);
      this.year = Number.isNaN(year) ? void 0 : year;
      const submittedDate = reconciliation ? reconciliation.date : submitted.date;
      const submittedYear = reconciliation ? reconciliation.year : submitted.year;
      for (const pending of this.pendingDateReconciliations) {
        if (pending.input === input) {
          if (pending.date === submittedDate) {
            pending.date = this.date;
          }
          if (pending.year === submittedYear) {
            pending.year = this.year;
          }
        }
      }
      const expectedDate = reconciliation ? reconciliation.expectedDate : submitted.date;
      const liveDate = input.date;
      if (liveDate === expectedDate) {
        input.date = this.date;
        for (const pending of this.pendingDateReconciliations) {
          if (pending.input === input && pending.expectedDate === liveDate) {
            pending.expectedDate = this.date;
          }
        }
      }
      const expectedYear = reconciliation ? reconciliation.expectedYear : submitted.year;
      const liveYear = input.year;
      if (liveYear === expectedYear) {
        input.year = this.year;
        for (const pending of this.pendingDateReconciliations) {
          if (pending.input === input && pending.expectedYear === liveYear) {
            pending.expectedYear = this.year;
          }
        }
      }
    }
  }
};
async function writeFileTags(filePath, input, options = {}, snapshot, previousSave) {
  assertPatch(input);
  options = {
    replaceId3: options.replaceId3,
    id3TextEncoding: options.id3TextEncoding,
    id3Version: options.id3Version,
    id3v23Separator: options.id3v23Separator,
    stripFlacId3: options.stripFlacId3,
    mp4ChapterFormat: options.mp4ChapterFormat,
    padding: options.padding,
    atomic: options.atomic,
    backup: options.backup,
    dryRun: options.dryRun
  };
  const submitted = snapshot ? { ...input } : input;
  const partialChapters = snapshot?.isPartial(input.chapters) ?? false;
  if (snapshot) {
    if (submitted.chapters !== void 0) {
      submitted.chapters = structuredClone(submitted.chapters);
    }
    if (submitted.lyrics !== void 0) {
      submitted.lyrics = structuredClone(submitted.lyrics);
    }
    if (Array.isArray(submitted.customTags)) {
      submitted.customTags = submitted.customTags.map((tag) => tag && typeof tag === "object" ? { name: tag.name, value: tag.value } : tag);
    }
    if (Array.isArray(submitted.urls)) {
      submitted.urls = submitted.urls.map((link) => {
        if (!link || typeof link !== "object") {
          return link;
        }
        const { type, url, description } = link;
        return description === void 0 ? { type, url } : { type, url, description };
      });
    }
    for (const field of ["track", "disk", "movementIndex"]) {
      const pair = submitted[field];
      if (pair && typeof pair === "object" && !Array.isArray(pair)) {
        submitted[field] = { ...pair };
      }
    }
    for (const field of ["artists", "albumArtists"]) {
      const list2 = submitted[field];
      if (Array.isArray(list2)) {
        submitted[field] = list2.slice();
      }
    }
    if (Array.isArray(submitted.picture)) {
      submitted.picture = submitted.picture.map((picture) => picture && typeof picture === "object" ? { ...picture, data: picture.data instanceof Uint8Array ? new Uint8Array(picture.data) : picture.data } : picture);
    }
    for (const field of [
      "replayGainTrackGain",
      "replayGainTrackPeak",
      "replayGainAlbumGain",
      "replayGainAlbumPeak"
    ]) {
      const gain = submitted[field];
      if (gain && typeof gain === "object" && !Array.isArray(gain)) {
        submitted[field] = { ...gain };
      }
    }
  }
  const patch = snapshot ? { ...submitted } : input;
  snapshot?.normalizeDate(patch);
  const dateReconciliation = snapshot?.trackDateReconciliation(input, submitted.date);
  try {
    if (previousSave) {
      await previousSave;
    }
    snapshot?.normalizeDate(patch, dateReconciliation);
    snapshot?.normalize(patch, options);
    const normalized = normalizeCommonPatch(patch);
    const source = await openSource2(filePath);
    try {
      if (snapshot && normalized.chapters && await detectFormat(source) === "mp4") {
        const explicitFormat = options.mp4ChapterFormat !== void 0;
        if (explicitFormat && partialChapters) {
          throw new UnsupportedFeatureError("Cannot convert chapters which were loaded in part: open the file with a higher maxChapterCount");
        }
        normalized.chapters = snapshot.withoutLoadedEnds(normalized.chapters, explicitFormat);
      }
      const update = await buildUpdate(source, normalized, options);
      const result = await writeChunks(filePath, source, update.chunks, {
        atomic: options.atomic ?? true,
        stageToFile: update.stageToFile,
        backup: options.backup ?? false,
        dryRun: options.dryRun ?? false,
        beforeReplace: () => source.close()
      });
      if (!options.dryRun) {
        snapshot?.recordSave(normalized.movementIndex);
        snapshot?.recordChapters(normalized.chapters === void 0 ? void 0 : submitted.chapters, options.replaceId3);
        snapshot?.recordCustomTags(normalized.customTags, options.replaceId3);
        snapshot?.recordUrls(normalized.urls, options.replaceId3);
        snapshot?.recordLyrics(patch.lyrics === void 0 ? void 0 : submitted.lyrics, options.replaceId3, options.stripFlacId3);
        snapshot?.recordWrittenLyrics(patch.lyrics, options.replaceId3, options.stripFlacId3);
        snapshot?.recordDate(input, submitted, normalized.date, dateReconciliation);
      }
      return { format: update.format, ...result, paddingBytes: update.paddingBytes };
    } finally {
      await source.close();
    }
  } finally {
    if (dateReconciliation) {
      snapshot?.untrackDateReconciliation(dateReconciliation);
    }
  }
}

// node_modules/music-metadata/lib/write/index.js
init_browser();
init_public();
async function updateFile(filePath, patch, options = {}) {
  return writeFileTags(filePath, patch, options);
}

// node_modules/music-metadata/lib/write/MediaFile.js
import { resolve } from "node:path";
var MediaFile = class _MediaFile {
  filePath;
  metadata;
  snapshot;
  pendingSave = Promise.resolve();
  constructor(filePath, metadata) {
    this.filePath = filePath;
    this.metadata = metadata;
    this.snapshot = new FileTagSnapshot(
      metadata.common,
      metadata.native,
      metadata.format.container,
      // The warning that chapters are omitted, can be omitted itself
      metadata.quality.warnings.some(({ message }) => /^(Chapter count exceeds the \d+ chapter limit|Warning limit of \d+ exceeded, further warnings are omitted)$/.test(message))
    );
  }
  static async open(filePath, options) {
    const path2 = resolve(filePath);
    return new _MediaFile(path2, await parseFile2(path2, options));
  }
  /** Apply the current common tags as a patch, in save-call order. */
  save(options) {
    const result = writeFileTags(this.filePath, this.metadata.common, options, this.snapshot, this.pendingSave);
    this.pendingSave = result.then(() => void 0, () => void 0);
    return result;
  }
};

// node_modules/music-metadata/lib/index.js
async function parseStream3(stream, fileInfo, options = {}) {
  const tokenizer = await fromStream2(stream, getTokenizerOptions(options, typeof fileInfo === "string" ? { mimeType: fileInfo } : fileInfo));
  try {
    return await parseFromTokenizer(tokenizer, options);
  } finally {
    await tokenizer.close();
  }
}
export {
  CouldNotDetermineFileTypeError,
  FieldDecodingError,
  InternalParserError,
  InvalidFileError,
  InvalidPatchError,
  LyricsContentType,
  MediaFile,
  MetadataEditorError,
  PICTURE_TYPES,
  TimestampFormat,
  TrackType,
  UnexpectedFileContentError,
  UnsupportedFeatureError,
  UnsupportedFileTypeError,
  UnsupportedFormatError,
  WriteError,
  getArtist,
  getArtists,
  getSupportedMimeTypes,
  lrcToLyrics,
  lyricsToLrc,
  makeParseError,
  makeUnexpectedFileContentError,
  orderTags,
  parseBlob,
  parseBuffer,
  parseFile2 as parseFile,
  parseFromTokenizer,
  parseStream3 as parseStream,
  parseWebStream,
  ratingToStars,
  scanAppendingHeaders,
  selectCover,
  updateBuffer,
  updateFile
};
/*! Bundled license information:

ieee754/index.js:
  (*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> *)
*/
