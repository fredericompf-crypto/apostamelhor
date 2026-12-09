// Casas de apostas licenciadas pelo SRIJ: bónus de apostas desportivas e link de saída.
// Quando houver link de afiliado aprovado, basta pô-lo em `aff` (o resto do site usa este ficheiro).
export const BOOKS = [
  { name: 'Betano', site: 'https://www.betano.pt/', aff: '', bonus: 'Até 250 € em 4 etapas', terms: 'Depósito mín. 10 € · odd mín. 2,00 · rollover 5x', color: '#FF6B00' },
  { name: 'Bwin', site: 'https://www.bwin.pt/', aff: '', bonus: '5 € sem depósito + aposta sem risco até 50 €', terms: 'Odd mín. 1,70 · aposta grátis após verificar a conta', color: '#1A1A1A' },
  { name: 'Betclic', site: 'https://www.betclic.pt/', aff: '', bonus: 'Até 50 € em apostas grátis', terms: 'Desafios com odds de 1,20 a 3,00 · sem rollover', color: '#E4002B' },
  { name: 'Solverde', site: 'https://www.solverde.pt/', aff: '', bonus: '30 € em 3 apostas grátis', terms: 'Primeira aposta de 1 € · odd mín. 2,00 · sem rollover', color: '#00843D' },
  { name: 'LeBull', site: 'https://www.lebull.pt/', aff: '', bonus: '1 € sem depósito + até 30 € grátis', terms: 'Odd mín. 2,50 · sem rollover', color: '#0E1116' },
  { name: 'ESC Online', site: 'https://www.estorilsolcasinos.pt/', aff: '', bonus: 'Até 100 € em apostas grátis', terms: 'Depósito mín. 10 € · rollover 3x a 12x', color: '#5B2A86' },
  { name: 'Placard', site: 'https://www.placard.pt/', aff: '', bonus: '10 € em aposta grátis', terms: 'Depósito mín. 5 € · odd mín. 2,00 · sem rollover', color: '#E30613' },
  { name: 'Retabet', site: 'https://www.retabet.pt/', aff: '', bonus: 'Bónus de boas-vindas', terms: 'Consulta as condições no site', color: '#0C3C78' },
  { name: 'Casino Portugal', site: 'https://www.casinoportugal.pt/', aff: '', bonus: '2 € grátis sem depósito', terms: 'Só apostas ao vivo · odd mín. 1,30', color: '#7A1F2B' }
];
export const bookUrl = (b) => b.aff || b.site;
