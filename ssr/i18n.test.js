import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  alternateLinks, localizePath, parseLocalePath, t, translateCategory, translatePricing,
} from './i18n.mjs';
import { isPublicPath, loadPublicPage, renderDocument } from './public-pages.mjs';
import { buildSitemapXml } from './sitemap.mjs';

describe('i18n routing helpers', () => {
  it('parses locale prefixes, zh is Simplified Chinese', () => {
    expect(parseLocalePath('/es/tools')).toEqual({ locale: 'es', path: '/tools' });
    expect(parseLocalePath('/hi')).toEqual({ locale: 'hi', path: '/' });
    expect(parseLocalePath('/zh/faq')).toEqual({ locale: 'zh', path: '/faq' });
    expect(parseLocalePath('/ja/tools/abc')).toEqual({ locale: 'ja', path: '/tools/abc' });
    expect(parseLocalePath('/tools')).toEqual({ locale: 'en', path: '/tools' });
    expect(parseLocalePath('/espanol')).toEqual({ locale: 'en', path: '/espanol' });
  });
  it('localizes paths and alternates incl x-default + zh-CN hreflang', () => {
    expect(localizePath('es', '/')).toBe('/es/');
    expect(localizePath('zh', '/tools')).toBe('/zh/tools');
    expect(localizePath('en', '/tools')).toBe('/tools');
    const links = alternateLinks('https://collectiveai.tools', '/faq');
    expect(links).toContainEqual(['zh-CN', 'https://collectiveai.tools/zh/faq']);
    expect(links).toContainEqual(['x-default', 'https://collectiveai.tools/faq']);
    expect(links).toHaveLength(6);
  });
  it('translates UI, categories and pricing labels with English fallback', () => {
    expect(t('es', 'tools')).toBe('Herramientas');
    expect(t('ja', 'sectionLatest', { noun: t('ja', 'nounTool') })).toContain('ツール');
    expect(translateCategory('zh', 'Writing')).toBe('写作');
    expect(translateCategory('es', 'Unknown Cat')).toBe('Unknown Cat');
    expect(translatePricing('hi', 'Free')).toBe('मुफ़्त');
    expect(translatePricing('en', 'Free')).toBe('Free');
  });
  it('recognizes localized public paths', () => {
    expect(isPublicPath('/es/about')).toBe(true);
    expect(isPublicPath('/zh/tools/695933dedece1dcb62245752')).toBe(true);
    expect(isPublicPath('/es/admin')).toBe(false);
  });
});

describe('localized SSR pages', () => {
  const getJson = async () => { throw new Error('no api in test'); };
  it('localizes About title/content/links', async () => {
    const page = await loadPublicPage('/es/about', getJson);
    expect(page.locale).toBe('es');
    expect(page.path).toBe('/es/about');
    expect(page.title).toContain('Acerca de');
    expect(page.content).toContain('Qué puedes hacer aquí');
    expect(page.content).toContain('href="/es/tools"');
  });
  it('localizes FAQ content and JSON-LD', async () => {
    const page = await loadPublicPage('/ja/faq', getJson);
    expect(page.content).toContain('よくある質問');
    expect(JSON.stringify(page.structuredData)).toContain('Collective AI Tools とは');
  });
  it('renderDocument sets html lang, canonical, hreflang, og:locale, manifest', async () => {
    const page = await loadPublicPage('/zh/about', getJson);
    const template = readFileSync('index.html', 'utf8');
    const html = renderDocument(template, page);
    expect(html).toContain('<html lang="zh-CN">');
    expect(html).toContain('<link rel="canonical" href="https://collectiveai.tools/zh/about">');
    expect(html).toContain('hreflang="zh-CN" href="https://collectiveai.tools/zh/about"');
    expect(html).toContain('hreflang="x-default" href="https://collectiveai.tools/about"');
    expect(html).toContain('property="og:locale" content="zh_CN"');
    expect(html).toContain('/manifest-zh.webmanifest');
  });
});

describe('localized sitemap', () => {
  it('lists localized static + category URLs with alternates, details English-only', () => {
    const xml = buildSitemapXml({
      tools: [{ _id: 'abc', categories: [{ name: 'Writing' }] }],
      mcpServers: [{ id: 'srv' }],
    });
    expect(xml).toContain('<loc>https://collectiveai.tools/es/tools</loc>');
    expect(xml).toContain('<loc>https://collectiveai.tools/zh/tools?category=Writing</loc>');
    expect(xml).toContain('hreflang="hi" href="https://collectiveai.tools/hi/tools?category=Writing"');
    expect(xml).toContain('<loc>https://collectiveai.tools/tools/abc</loc>');
    expect(xml).not.toContain('/es/tools/abc');
  });
});
