import { createHmac, timingSafeEqual } from 'node:crypto';

// Tolerância entre o ts da notificação e o relógio da aplicação.
export const SIGNATURE_TOLERANCE_MS = 5 * 60_000;

// Abaixo disso o ts está em segundos: em milissegundos seria uma data de 2001.
const MIN_TS_IN_MS = 1e12;

export interface VerifySignatureInput {
  signatureHeader: string | undefined;
  requestId: string | undefined;
  dataId: string | undefined;
  secret: string;
  now: Date;
}

// Manifesto assinado pelo Mercado Pago. O data.id vem em minúsculas.
export function buildManifest(
  dataId: string,
  requestId: string,
  ts: number,
): string {
  return `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
}

// x-signature: "ts=<s ou ms>,v1=<hex>". Devolve undefined se malformado.
function parseHeader(
  header: string,
): { ts: number; v1: string } | undefined {
  const parts = new Map<string, string>();
  for (const piece of header.split(',')) {
    const [key, ...rest] = piece.split('=');
    parts.set(key.trim(), rest.join('=').trim());
  }
  const rawTs = parts.get('ts');
  const v1 = parts.get('v1');
  if (!rawTs || !v1 || !/^\d+$/.test(rawTs)) return undefined;
  return { ts: Number(rawTs), v1 };
}

// O Mercado Pago manda o ts em segundos ou em milissegundos. Só a tolerância
// converte: o manifesto usa o ts como veio.
function toMillis(ts: number): number {
  return ts < MIN_TS_IN_MS ? ts * 1000 : ts;
}

// Função pura: nunca lança, só diz se a assinatura vale (CA2).
export function verifyWebhookSignature(input: VerifySignatureInput): boolean {
  const { signatureHeader, requestId, dataId, secret, now } = input;
  if (!signatureHeader || !requestId || !dataId) return false;

  const parsed = parseHeader(signatureHeader);
  if (!parsed) return false;
  if (Math.abs(now.getTime() - toMillis(parsed.ts)) > SIGNATURE_TOLERANCE_MS) {
    return false;
  }

  const expected = createHmac('sha256', secret)
    .update(buildManifest(dataId, requestId, parsed.ts))
    .digest();
  const received = Buffer.from(parsed.v1, 'hex');
  // timingSafeEqual lança com tamanhos diferentes: confere antes.
  if (received.length !== expected.length) return false;
  return timingSafeEqual(received, expected);
}
