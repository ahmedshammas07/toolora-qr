# Toolora QR

**Founder:** Ahmed Shammas  
**Contact:** iahmedshammas@gmail.com

A responsive, static QR code generator website designed for GitHub Pages.

## Included

- URL, text, Wi-Fi, email, phone, WhatsApp and vCard QR formats
- Foreground/background color customization
- PNG download and copy-content action
- QR scanner with live camera scanning and image upload decoding
- Responsive navigation and mobile-friendly layout
- Home, Tools, About, FAQ, Contact, Privacy Policy, Terms, Disclaimer and 404 pages
- Basic SEO metadata, robots.txt and sitemap.xml
- Browser-side QR generation using QRCode.js
- Browser-side QR scanning using jsQR (camera permission required for live scanning; HTTPS required by modern browsers)

## Before publishing

1. Replace `YOUR-USERNAME` in `index.html`, `robots.txt` and `sitemap.xml` with your GitHub username.
2. The Contact page is configured with `iahmedshammas@gmail.com` and founder name `Ahmed Shammas`. Confirm the email inbox is monitored before publishing.
3. Review the Privacy Policy and Terms so they accurately describe your actual setup, location, analytics, advertising and applicable legal requirements.
4. If you add analytics, advertising, cookies, forms or other external services, update the privacy disclosures and add any required consent mechanism.
5. Confirm the QR scanner works on the published HTTPS site, test camera permission and image upload on desktop and mobile, and verify that the camera stops when scanning ends.
6. Check the canonical URL in `index.html`. For a project site it should look like `https://YOUR-USERNAME.github.io/toolora-qr/`. If you use a custom domain, update the canonical URL and sitemap to that domain.
7. Test every QR format on a real phone before launch.

## Deploy to GitHub Pages

1. Create a new public GitHub repository named `toolora-qr`.
2. Upload the contents of this folder to the repository root (not the ZIP file itself).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish your site. Your project URL will normally be `https://YOUR-USERNAME.github.io/toolora-qr/`.

## Technical notes

- The website is static and can run on GitHub Pages. The QR scanner is available at `scanner.html`.
- QR generation uses the QRCode.js library loaded from cdnjs. The first load requires internet access. The QR scanner also loads jsQR from jsDelivr.
- QR generation content and scanner camera/image decoding are processed client-side by this website's JavaScript. The browser still requests third-party CDN/font assets, and the hosting provider may process technical request data.
- This starter creates static QR codes, not editable dynamic QR codes.
- The PNG export is generated from the QR canvas. SVG export is not included in this first version.

## AdSense and SEO

This starter includes technical SEO foundations and policy-page templates, but it does not guarantee search rankings, traffic or AdSense approval. Add genuinely useful original guides, test the site, ensure all placeholders are replaced, and review Google's current publisher policies before applying.
