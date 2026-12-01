let apiComFalha = false;
const ouvintes = new Set();

export function definirFalhaApi(falha) {
  if (apiComFalha === falha) return;
  apiComFalha = falha;
  ouvintes.forEach((ouvinte) => ouvinte(apiComFalha));
}

export function observarFalhaApi(ouvinte) {
  ouvintes.add(ouvinte);
  ouvinte(apiComFalha);
  return () => {
    ouvintes.delete(ouvinte);
  };
}
