import { describe, expect, test } from 'bun:test';
import {
  cltSource,
  payrollGuide,
  payrollGuideHref,
  searchPayrollGuide,
} from '../src/lib/payroll-guide';

describe('guia de descontos', () => {
  test('encontra o mesmo conteúdo pela sigla e pelo nome popular', () => {
    expect(searchPayrollGuide('IRRF').map(({ id }) => id)).toEqual(['irrf']);
    expect(searchPayrollGuide('  imposto de renda  ').map(({ id }) => id)).toEqual(['irrf']);
    expect(searchPayrollGuide('pensao').map(({ id }) => id)).toEqual(['pensao']);
  });

  test('exibe todas as fichas ao limpar uma busca sem resultados', () => {
    expect(searchPayrollGuide('termo inexistente')).toEqual([]);
    expect(searchPayrollGuide('')).toEqual(payrollGuide);
  });

  test('cada ficha tem âncora estável, fonte oficial e revisão datada', () => {
    expect(new Set(payrollGuide.map(({ id }) => id)).size).toBe(payrollGuide.length);
    for (const entry of payrollGuide) {
      expect(new URL(entry.source.href).hostname).toMatch(/(^|\.)gov\.br$/);
      expect(entry.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(payrollGuideHref(entry.id, '/cltplus/')).toBe('/cltplus/guia#' + entry.id);
    }
  });

  test('as fichas novas aparecem pela busca, sem roubar as buscas antigas', () => {
    expect(searchPayrollGuide('hora extra').map(({ id }) => id)).toEqual(['horas-extras']);
    expect(searchPayrollGuide('noturno').map(({ id }) => id)).toEqual(['adicional-noturno']);
    expect(searchPayrollGuide('salario familia').map(({ id }) => id)).toEqual(['salario-familia']);
    expect(searchPayrollGuide('fgts').map(({ id }) => id)).toEqual(['fgts', 'multa-fgts']);
  });

  test('todas as fichas têm texto completo e os links da CLT apontam para a CLT compilada', () => {
    for (const entry of payrollGuide) {
      expect(entry.title.trim()).not.toBe('');
      for (const text of [entry.incidence, entry.basis, entry.exceptions]) {
        expect(text.trim().length).toBeGreaterThan(10);
      }
      if (entry.source.label.startsWith('CLT ·')) {
        expect(entry.source.href.startsWith(cltSource.href)).toBe(true);
      }
    }
  });
});
