import _i18n from 'i18n'
_i18n.configure({
  locales: ['ja'],
  defaultLocale: 'ja',
  directory: __dirname + '/../resources/locales',
  objectNotation: true
})
export const i18n = _i18n
