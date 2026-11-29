import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const completo = {
    DATABASE_URL: 'postgresql://x',
    JWT_SECRET: 'segredo',
    WEB_ORIGIN: 'http://localhost:5173',
    MP_ACCESS_TOKEN: 'TEST-token',
    MP_WEBHOOK_SECRET: 'segredo-do-webhook',
    MP_PUBLIC_KEY: 'TEST-chave-publica',
  };

  it('aceita quando todas as variáveis obrigatórias existem', () => {
    expect(validateEnv(completo)).toEqual(completo);
  });

  it('não sobe sem MP_ACCESS_TOKEN', () => {
    const { MP_ACCESS_TOKEN: _omitido, ...semToken } = completo;
    expect(() => validateEnv(semToken)).toThrow(/MP_ACCESS_TOKEN/);
  });

  it('não sobe sem MP_WEBHOOK_SECRET', () => {
    const { MP_WEBHOOK_SECRET: _omitido, ...semSegredo } = completo;
    expect(() => validateEnv(semSegredo)).toThrow(/MP_WEBHOOK_SECRET/);
  });

  it('não sobe sem MP_PUBLIC_KEY', () => {
    const { MP_PUBLIC_KEY: _omitido, ...semChave } = completo;
    expect(() => validateEnv(semChave)).toThrow(/MP_PUBLIC_KEY/);
  });

  it('trata MP_PUBLIC_KEY vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, MP_PUBLIC_KEY: '  ' })).toThrow(
      /MP_PUBLIC_KEY/,
    );
  });

  it('trata MP_WEBHOOK_SECRET vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, MP_WEBHOOK_SECRET: '  ' })).toThrow(
      /MP_WEBHOOK_SECRET/,
    );
  });

  it('trata MP_ACCESS_TOKEN vazio como ausente', () => {
    expect(() => validateEnv({ ...completo, MP_ACCESS_TOKEN: '  ' })).toThrow(
      /MP_ACCESS_TOKEN/,
    );
  });
});
