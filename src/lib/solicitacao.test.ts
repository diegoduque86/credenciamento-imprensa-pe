import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FORMULARIO_VAZIO,
  TAMANHO_MAXIMO_FOTO,
  cpfValido,
  formatarCpf,
  formatarTelefone,
  gerarProtocolo,
  validar,
  validarFoto,
  type DadosFormulario,
} from "./solicitacao.ts";

const valido: DadosFormulario = {
  nomeCompleto: "Marina Exemplo da Silva",
  nomeCracha: "Marina Exemplo",
  cpf: "529.982.247-25",
  foto: { nome: "foto.png", tipo: "image/png", tamanho: 1000, url: "data:," },
  funcao: "Repórter",
  veiculo: "Jornal Exemplo",
  email: "marina@example.com",
  telefone: "(81) 99999-0000",
  ciente: true,
};

test("aceita um formulário completo", () => {
  assert.deepEqual(validar(valido), {});
});

test("aponta todos os campos obrigatórios vazios", () => {
  assert.equal(Object.keys(validar(FORMULARIO_VAZIO)).length, 9);
});

test("confere os dígitos verificadores do CPF", () => {
  assert.equal(cpfValido("529.982.247-25"), true);
  assert.equal(cpfValido("529.982.247-26"), false);
  assert.equal(cpfValido("111.111.111-11"), false);
});

test("formata CPF e telefone, inclusive colados", () => {
  assert.equal(formatarCpf("52998224725"), "529.982.247-25");
  assert.equal(formatarCpf("5299"), "529.9");
  assert.equal(formatarTelefone("+55 81 99999-0000"), "(81) 99999-0000");
  assert.equal(formatarTelefone("8133330000"), "(81) 3333-0000");
});

test("limita tipo e tamanho da foto", () => {
  assert.equal(validarFoto({ tipo: "image/png", tamanho: TAMANHO_MAXIMO_FOTO }), null);
  assert.ok(validarFoto({ tipo: "image/png", tamanho: TAMANHO_MAXIMO_FOTO + 1 }));
  assert.ok(validarFoto({ tipo: "application/pdf", tamanho: 10 }));
});

test("gera protocolos no formato esperado", () => {
  assert.match(gerarProtocolo(), /^IMP-2027-[2-9A-HJKMNP-Z]{6}$/);
});
