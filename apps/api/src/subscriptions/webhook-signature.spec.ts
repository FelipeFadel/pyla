import { createHmac } from 'node:crypto';
import {
  buildManifest,
  verifyWebhookSignature,
} from './webhook-signature.js';

const SECRET = 'segredo-de-teste';
const NOW = new Date('2026-03-10T12:00:00.000Z');
const REQUEST_ID = 'req-123';

function sign(manifest: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(manifest).digest('hex');
}

function header(ts: number, v1: string): string {
  return `ts=${ts},v1=${v1}`;
}

describe('buildManifest', () => {
  it('monta id, request-id e ts terminando em ponto e vírgula', () => {
    expect(buildManifest('123', 'req-123', 1000)).toBe(
      'id:123;request-id:req-123;ts:1000;',
    );
  });

  it('coloca o data.id em minúsculas', () => {
    expect(buildManifest('ABC123', 'req-123', 1000)).toBe(
      'id:abc123;request-id:req-123;ts:1000;',
    );
  });
});

describe('verifyWebhookSignature', () => {
  const ts = NOW.getTime();
  const valid = (dataId = '123') =>
    header(ts, sign(buildManifest(dataId, REQUEST_ID, ts)));

  const verify = (
    over: Partial<Parameters<typeof verifyWebhookSignature>[0]> = {},
  ) =>
    verifyWebhookSignature({
      signatureHeader: valid(),
      requestId: REQUEST_ID,
      dataId: '123',
      secret: SECRET,
      now: NOW,
      ...over,
    });

  it('aceita a assinatura calculada com o manifesto correto', () => {
    expect(verify()).toBe(true);
  });

  it('aceita data.id com letras, assinado em minúsculas', () => {
    expect(
      verify({ signatureHeader: valid('abc123'), dataId: 'ABC123' }),
    ).toBe(true);
  });

  it('recusa assinatura calculada com outro segredo', () => {
    expect(verify({ secret: 'outro-segredo' })).toBe(false);
  });

  it('recusa quando o x-request-id não é o assinado', () => {
    expect(verify({ requestId: 'outro-id' })).toBe(false);
  });

  it('recusa ts com mais de 5 minutos de diferença', () => {
    const old = ts - 5 * 60_000 - 1;
    const sig = header(old, sign(buildManifest('123', REQUEST_ID, old)));
    expect(verify({ signatureHeader: sig })).toBe(false);
  });

  it('aceita ts dentro dos 5 minutos', () => {
    const near = ts - 5 * 60_000;
    const sig = header(near, sign(buildManifest('123', REQUEST_ID, near)));
    expect(verify({ signatureHeader: sig })).toBe(true);
  });

  // O Mercado Pago em sandbox manda o ts em segundos; o manifesto usa o ts
  // como veio.
  const signedAt = (value: number) =>
    header(value, sign(buildManifest('123', REQUEST_ID, value)));
  const seconds = NOW.getTime() / 1000;

  it('aceita ts em segundos dentro dos 5 minutos', () => {
    expect(verify({ signatureHeader: signedAt(seconds) })).toBe(true);
    expect(verify({ signatureHeader: signedAt(seconds - 5 * 60) })).toBe(true);
  });

  it('recusa ts em segundos com mais de 5 minutos de diferença', () => {
    expect(verify({ signatureHeader: signedAt(seconds - 5 * 60 - 1) })).toBe(
      false,
    );
  });

  it('recusa v1 de tamanho errado sem lançar erro', () => {
    expect(() => verify({ signatureHeader: header(ts, 'abc') })).not.toThrow();
    expect(verify({ signatureHeader: header(ts, 'abc') })).toBe(false);
  });

  it('recusa cabeçalho ausente ou malformado', () => {
    expect(verify({ signatureHeader: undefined })).toBe(false);
    expect(verify({ signatureHeader: 'lixo' })).toBe(false);
    expect(verify({ signatureHeader: `ts=${ts}` })).toBe(false);
    expect(verify({ signatureHeader: `ts=abc,v1=${'a'.repeat(64)}` })).toBe(
      false,
    );
  });

  it('recusa quando falta data.id ou x-request-id', () => {
    expect(verify({ dataId: undefined })).toBe(false);
    expect(verify({ requestId: undefined })).toBe(false);
  });
});
