export interface MexcAggreDeal {
  price: number;
  qty: number;
  side: 'buy' | 'sell';
  time: number;
}

export interface MexcDecodedMessage {
  channel: string;
  symbol: string;
  deals: MexcAggreDeal[];
}

export function decodeMexcAggreDeals(buf: Uint8Array): MexcDecodedMessage {
  let pos = 0;

  const readVarint = (): number => {
    let result = 0n;
    let shift = 0n;
    while (pos < buf.length) {
      const byte = BigInt(buf[pos++]);
      result |= (byte & 0x7fn) << shift;
      if ((byte & 0x80n) === 0n) break;
      shift += 7n;
    }
    return Number(result);
  };

  const readBytes = (): Uint8Array => {
    const len = readVarint();
    const slice = buf.subarray(pos, pos + len);
    pos += len;
    return slice;
  };

  const skipField = (wireType: number) => {
    if (wireType === 0) {
      readVarint();
    } else if (wireType === 1) {
      pos += 8;
    } else if (wireType === 2) {
      pos += readVarint();
    } else if (wireType === 5) {
      pos += 4;
    }
  };

  const dec = new TextDecoder();
  let channel = '';
  let symbol = '';
  const deals: MexcAggreDeal[] = [];

  while (pos < buf.length) {
    const tag = readVarint();
    const fieldNum = tag >>> 3;
    const wireType = tag & 7;

    if (fieldNum === 1 && wireType === 2) {
      channel = dec.decode(readBytes());
    } else if (fieldNum === 3 && wireType === 2) {
      symbol = dec.decode(readBytes());
    } else if (fieldNum === 314 && wireType === 2) {
      const sub = readBytes();
      let sp = 0;
      const readSubVarint = (): number => {
        let r = 0n;
        let s = 0n;
        while (sp < sub.length) {
          const b = BigInt(sub[sp++]);
          r |= (b & 0x7fn) << s;
          if ((b & 0x80n) === 0n) break;
          s += 7n;
        }
        return Number(r);
      };

      while (sp < sub.length) {
        const stag = readSubVarint();
        const sfn = stag >>> 3;
        const swt = stag & 7;

        if (sfn === 1 && swt === 2) {
          const itemLen = readSubVarint();
          const end = sp + itemLen;
          let priceStr = '';
          let qtyStr = '';
          let tradeType = 1;
          let time = Date.now();

          while (sp < end) {
            const itag = readSubVarint();
            const ifn = itag >>> 3;
            const iwt = itag & 7;
            if (ifn === 1 && iwt === 2) {
              const l = readSubVarint();
              priceStr = dec.decode(sub.subarray(sp, sp + l));
              sp += l;
            } else if (ifn === 2 && iwt === 2) {
              const l = readSubVarint();
              qtyStr = dec.decode(sub.subarray(sp, sp + l));
              sp += l;
            } else if (ifn === 3 && iwt === 0) {
              tradeType = readSubVarint();
            } else if (ifn === 4 && iwt === 0) {
              time = readSubVarint();
            } else if (iwt === 0) {
              readSubVarint();
            } else if (iwt === 2) {
              sp += readSubVarint();
            } else if (iwt === 1) {
              sp += 8;
            } else if (iwt === 5) {
              sp += 4;
            }
          }

          const price = Number(priceStr);
          const qty = Number(qtyStr);
          if (Number.isFinite(price) && price > 0) {
            deals.push({
              price,
              qty: Number.isFinite(qty) ? qty : 0,
              side: tradeType === 2 ? 'sell' : 'buy',
              time,
            });
          }
        } else if (swt === 0) {
          readSubVarint();
        } else if (swt === 2) {
          sp += readSubVarint();
        } else if (swt === 1) {
          sp += 8;
        } else if (swt === 5) {
          sp += 4;
        }
      }
    } else {
      skipField(wireType);
    }
  }

  return { channel, symbol, deals };
}
