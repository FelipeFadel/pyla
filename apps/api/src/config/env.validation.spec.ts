import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const completo = {
    DATABASE_URL: 'postgresql://x',
    JWT_SECRET: 'segredo',
    WEB_ORIGIN: 'http://localhost:5173',
    PAGAMENTO_ACCESS_TOKEN: 'TEST-token',
    PAGAMENTO_WEBHOOK_SECRET: 'segredo-do-webhook',
    PAGAMENTO_PUBLIC_KEY: 'TEST-chave-publica',
  };

  it('aceita quando todas as variáveis obrigatórias existem', () => {
    expect(validateEnv(completo)).toEqual(completo);
  });

  it('não sobe sem PAGAMENTO_ACCESS_TOKEN', () => {
    const { PAGAMENTO_ACCESS_TOKEN: _omitido, ...semToken } = completo;
    expect(() => validateEnv(semToken)).toThrow(/PAGAMENTO_ACCESS_TOKEN/);
  });

  it('não sobe sem PAGAMENTO_WEBHOOK_SECRET', () => {
    const { PAGAMENTO_WEBHOOK_SECRET: _omitido, ...semSegredo } = completo;
    expect(() => validateEnv(semSegredo)).toThrow(/PAGAMENTO_WEBHOOK_SECRET/);
  });

  it('não sobe sem PAGAMENTO_PUBLIC_KEY', () => {
    const { PAGAMENTO_PUBLIC_KEY: _omitido, ...semChave } = completo;
    expect(() => validateEnv(semChave)).toThrow(/PAGAMENTO_PUBLIC_KEY/);
  });

  it('trata PAGAMENTO_PUBLIC_KEY vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, PAGAMENTO_PUBLIC_KEY: '  ' })).toThrow(
      /PAGAMENTO_PUBLIC_KEY/,
    );
  });

  it('trata PAGAMENTO_WEBHOOK_SECRET vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, PAGAMENTO_WEBHOOK_SECRET: '  ' })).toThrow(
      /PAGAMENTO_WEBHOOK_SECRET/,
    );
  });

  it('trata PAGAMENTO_ACCESS_TOKEN vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, PAGAMENTO_ACCESS_TOKEN: '  ' })).toThrow(
      /PAGAMENTO_ACCESS_TOKEN/,
    );
  });
});
