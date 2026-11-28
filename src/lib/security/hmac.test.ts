import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { verifyHmac, verifyShopifyWebhook, verifySharedSecret } from './hmac';

const SECRET = 'a-test-secret-at-least-16-chars';
const BODY = '{"handle":"agile-3-race-shorts-black","id":123}';

function sign(body: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(body, 'utf8').digest('base64');
}

describe('verifyShopifyWebhook', () => {
  it('accepts a correct signature', () => {
    expect(verifyShopifyWebhook(BODY, sign(BODY), SECRET)).toBe(true);
  });

  it('rejects a signature made with a different secret', () => {
    expect(verifyShopifyWebhook(BODY, sign(BODY, 'another-secret-value'), SECRET)).toBe(false);
  });

  it('rejects a tampered body', () => {
    const signature = sign(BODY);
    expect(verifyShopifyWebhook(`${BODY} `, signature, SECRET)).toBe(false);
  });

  it('rejects a missing signature header', () => {
    expect(verifyShopifyWebhook(BODY, null, SECRET)).toBe(false);
  });

  it('rejects a signature of the wrong length without throwing', () => {
    expect(() => verifyShopifyWebhook(BODY, 'c2hvcnQ=', SECRET)).not.toThrow();
    expect(verifyShopifyWebhook(BODY, 'c2hvcnQ=', SECRET)).toBe(false);
  });

  it('rejects garbage that is not valid base64', () => {
    expect(verifyShopifyWebhook(BODY, '!!!not-base64!!!', SECRET)).toBe(false);
  });

  it('is sensitive to key order, which is why the raw body must be hashed', () => {
    const reordered = '{"id":123,"handle":"agile-3-race-shorts-black"}';
    expect(verifyShopifyWebhook(reordered, sign(BODY), SECRET)).toBe(false);
  });
});

describe('verifyHmac', () => {
  it('supports hex encoding for providers that use it', () => {
    const signature = createHmac('sha256', SECRET).update(BODY, 'utf8').digest('hex');
    expect(verifyHmac({ rawBody: BODY, signature, secret: SECRET, encoding: 'hex' })).toBe(true);
  });
});

describe('verifySharedSecret', () => {
  it('accepts an exact match', () => {
    expect(verifySharedSecret('token-value', 'token-value')).toBe(true);
  });

  it('rejects a mismatch', () => {
    expect(verifySharedSecret('token-valu', 'token-value')).toBe(false);
  });

  it('rejects null', () => {
    expect(verifySharedSecret(null, 'token-value')).toBe(false);
  });
});
