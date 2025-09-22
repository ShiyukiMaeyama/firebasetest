import { IImageInfo } from '../shared-camecon/types/imageInfo'
import { ImageBuilder } from './ImageBuilder'

export class HtmlBuilder {
  static ogpHtml({
    lastUpdatedAt,
    ogpImageInfo,
    pageUrl,
    nuxtPageUrl,
    title,
    description
  }: {
    lastUpdatedAt: Date
    ogpImageInfo: IImageInfo | null
    pageUrl: string
    nuxtPageUrl: string
    title: string
    description?: string
  }): string {
    const ogpImageUrl = ogpImageInfo
      ? new ImageBuilder(ogpImageInfo.path).getLargeThumbnailUrl(lastUpdatedAt)
      : 'https://camecon.me/img/ogp.png'
    const width = ogpImageInfo ? ogpImageInfo.width : 1200
    const height = ogpImageInfo ? ogpImageInfo.height : 630
    const escapeTitle = `${HtmlBuilder.escapeHtml(
      title
    )} | Camecon 気軽に投稿できるフォトコンテストサイト`
    const escapeDescription = `${HtmlBuilder.escapeHtml(description || '')}`
    return `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1.0">
        <title>${escapeTitle}</title>
        <meta property="og:title" content="${escapeTitle}">
        <meta property="og:image" content="${ogpImageUrl}">
        <meta property="og:image:width" content="${width}">
        <meta property="og:image:height" content="${height}">
        <meta property="og:description" content="${escapeDescription}">
        <meta property="og:url" content="${pageUrl}">
        <meta property="og:type" content="article">
        <meta property="og:site_name" content="Camecon - フォトコンテストを、もっと自由に身近に">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${escapeTitle}">
        <meta name="twitter:image" content="${ogpImageUrl}">
        <meta name="twitter:description" content="${escapeDescription}">
      </head>
      <body>
        <script type="text/javascript">window.location="${nuxtPageUrl}";</script>
      </body>
    </html>
    `
  }

  private static escapeHtml(str: string): string {
    return str.replace(/[&'`"<>]/g, function (match) {
      return {
        '&': '&amp;',
        "'": '&#x27;',
        '`': '&#x60;',
        '"': '&quot;',
        '<': '&lt;',
        '>': '&gt;'
      }[match]!
    })
  }
}
