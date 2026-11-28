import { describe, expect, test } from 'bun:test';
import { payrollGuide, payrollGuideHref, searchPayrollGuide } from '../src/lib/payroll-guide';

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
    expect(new Set(payrollGuide.map(({ id }) => id)).size).toBe(6);
    for (const entry of payrollGuide) {
      expect(new URL(entry.source.href).hostname).toMatch(/(^|\.)gov\.br$/);
      expect(entry.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(payrollGuideHref(entry.id, '/cltplus/')).toBe('/cltplus/guia#' + entry.id);
    }
  });
});
