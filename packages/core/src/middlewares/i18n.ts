import { Locale } from '../locale';

export async function i18n(ctx, next) {
  // Provide fallback ctx.t that uses app.i18n directly if localeManager is not available
  if (!ctx.aiva || !ctx.aiva.localeManager) {
    if (ctx.aiva?.i18n) {
      ctx.t = ctx.aiva.i18n.t.bind(ctx.aiva.i18n);
      ctx.i18n = ctx.aiva.i18n;
    }
    await next();
    return;
  }

  ctx.getCurrentLocale = () => {
    const lng =
      ctx.get('X-Locale') ||
      (ctx.request.query.locale as string) ||
      ctx.aiva.i18n?.language ||
      ctx.acceptsLanguages().shift() ||
      'en-US';
    return lng;
  };
  const lng = ctx.getCurrentLocale();
  const localeManager = ctx.aiva.localeManager as Locale;
  const i18n = await localeManager.getI18nInstance(lng);
  ctx.i18n = i18n;
  ctx.t = i18n.t.bind(i18n);
  if (lng !== '*' && lng) {
    i18n.changeLanguage(lng);
    await localeManager.loadResourcesByLang(lng);
  }
  await next();
}
