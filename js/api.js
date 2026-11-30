import { SUPABASE_URL, SUPABASE_CHAVE, TABELA } from './config.js';

const URL_TABELA = `${SUPABASE_URL}/rest/v1/${TABELA}`;

function montarCabecalhos(extras = {}) {
  const cabecalhos = {
    apikey: SUPABASE_CHAVE,
    'Content-Type': 'application/json',
    ...extras
  };
  if (SUPABASE_CHAVE.startsWith('eyJ')) {
    cabecalhos.Authorization = `Bearer ${SUPABASE_CHAVE}`;
  }
  return cabecalhos;
}

async function requisitar(url, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(url, { ...opcoes, headers: montarCabecalhos(opcoes.headers) });
  } catch (erro) {
    throw new Error('Não foi possível conectar à API. Confira a URL em js/config.js e sua conexão.');
  }

  if (!resposta.ok) {
  let detalhe = '';

  try {
    const corpo = await resposta.json();
    detalhe = JSON.stringify(corpo);
  } catch (erro) {
  }

  console.error('Erro na API:', resposta.status, detalhe);

  throw new Error(`Erro ${resposta.status}${detalhe ? ': ' + detalhe : ''}`);
}
  return resposta;
}

function validarId(id) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Identificador de filme inválido.');
  }
}

export async function listarFilmes({ busca = '', genero = '', status = '', ordem = 'titulo.asc' } = {}) {
  const parametros = new URLSearchParams();
  parametros.set('select', '*');
  if (busca) parametros.set('titulo', `ilike.*${busca}*`);
  if (genero) parametros.set('genero', `eq.${genero}`);
  if (status === 'sim') parametros.set('assistido', 'eq.true');
  if (status === 'nao') parametros.set('assistido', 'eq.false');
  parametros.set('order', ordem);

  const resposta = await requisitar(`${URL_TABELA}?${parametros}`);
  return resposta.json();
}

export async function buscarFilmePorId(id) {
  validarId(id);
  const resposta = await requisitar(`${URL_TABELA}?select=*&id=eq.${id}`);
  const lista = await resposta.json();
  return lista[0] ?? null;
}

export async function contarFilmes() {
  const resposta = await requisitar(`${URL_TABELA}?select=id`, {
    headers: { Prefer: 'count=exact' }
  });
  const intervalo = resposta.headers.get('Content-Range'); // ex.: "0-7/8"
  if (intervalo && intervalo.includes('/')) {
    return Number(intervalo.split('/')[1]);
  }
  return (await resposta.json()).length;
}

export async function melhoresFilmes(quantidade = 5) {
  const parametros = new URLSearchParams({
    select: '*',
    nota: 'not.is.null',
    order: 'nota.desc',
    limit: String(quantidade)
  });
  const resposta = await requisitar(`${URL_TABELA}?${parametros}`);
  return resposta.json();
}

export async function criarFilme(dados) {
  const resposta = await requisitar(URL_TABELA, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(dados)
  });
  const lista = await resposta.json();
  return lista[0];
}

export async function atualizarFilme(id, dados) {
  validarId(id);
  const resposta = await requisitar(`${URL_TABELA}?id=eq.${id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(dados)
  });
  const lista = await resposta.json();
  return lista[0];
}

export async function excluirFilme(id) {
  validarId(id);
  await requisitar(`${URL_TABELA}?id=eq.${id}`, { method: 'DELETE' });
}
