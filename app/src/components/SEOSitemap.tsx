
import { useEffect } from 'react';

const SEOSitemap = () => {
  useEffect(() => {
    // Generate sitemap data
    const pages = [
      { url: '/', priority: '1.0', changefreq: 'weekly' },
      { url: '/products', priority: '0.9', changefreq: 'weekly' },
      { url: '/apparels', priority: '0.8', changefreq: 'weekly' },
      { url: '/electronics', priority: '0.8', changefreq: 'weekly' },
      { url: '/bags', priority: '0.8', changefreq: 'weekly' },
      { url: '/drinkware', priority: '0.8', changefreq: 'weekly' },
      { url: '/welcome-kits', priority: '0.8', changefreq: 'weekly' },
      { url: '/about', priority: '0.7', changefreq: 'monthly' },
      { url: '/contact', priority: '0.7', changefreq: 'monthly' },
      { url: '/login', priority: '0.5', changefreq: 'monthly' },
      { url: '/vendor-login', priority: '0.5', changefreq: 'monthly' }
    ];

    // Create sitemap XML
    const sitemapXML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url>
    <loc>https://corporategiftspro.com${page.url}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </url>`).join('\n')}
</urlset>`;

    // Store in console for reference (in a real app, this would be generated server-side)
    console.log('Generated Sitemap:', sitemapXML);
  }, []);

  return null;
};

export default SEOSitemap;
