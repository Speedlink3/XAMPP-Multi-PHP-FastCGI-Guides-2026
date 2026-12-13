<p align="center">
  <img src="assets/img/og-banner-1200x675.png" alt="XAMPP Multi-PHP FastCGI Setup 2026 banner" width="100%">
</p>

<h1 align="center">XAMPP Multi-PHP FastCGI Setup 2026</h1>

<p align="center"><strong>Run PHP 7.4 and PHP 8.5 Side-by-Side on Windows XAMPP with Zero Port Conflicts &amp; Silent FastCGI Automation</strong></p>

<p align="center">
  <img src="assets/img/icon-logo.png" alt="XAMPP Multi-PHP FastCGI project icon" width="88">
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-blue.svg">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%20%7C%20XAMPP-0078D4">
  <img alt="Languages" src="https://img.shields.io/badge/languages-English%20%7C%20বাংলা-0ea5e9">
</p>

<p align="center">
  <a href="https://github.com/Speedlink3/XAMPP-Multi-PHP-FastCGI-Guides-2026">Public GitHub repository</a>
  &middot;
  <a href="https://github.com/ChatGPT-GURU-Speedlink3-AI">Speedlink3 AI Technologies Community</a>
</p>

## Overview

This project is a practical, bilingual tutorial for developers who need to maintain a legacy PHP application and build a newer PHP application on the same Windows workstation. Apache 2.4 routes each virtual host to a dedicated loopback FastCGI listener, so PHP 7.4 and PHP 8.5 can run side-by-side without replacing XAMPP's bundled PHP or loading multiple PHP modules into Apache.

The examples document PHP 7.4.33 on `127.0.0.1:9074` and PHP 8.5.13 on `127.0.0.1:9085`, alongside the default XAMPP PHP under `C:\xampp\php`. The goal is a reviewable local development pattern with separate PHP configurations, explicit host routing, safe process tracking, and repeatable CLI/HTTP verification.

> **Security:** PHP 7.4 is end-of-life and is documented only for legacy local development. Do not expose it or local XAMPP tools to the public internet. Use a currently supported PHP release in production.

## Architecture

| Request / host | Apache routing | PHP process |
|---|---|---|
| `aibm.cot`, `s3s74.cot` | `mod_proxy_fcgi` → `127.0.0.1:9074` | `C:\xampp\php74\php-cgi.exe` |
| `s3s85.cot`, `takenolizer.local` | `mod_proxy_fcgi` → `127.0.0.1:9085` | `C:\xampp\php85\php-cgi.exe` |
| `localhost` and phpMyAdmin | XAMPP's local/default handler | `C:\xampp\php\` |
| Unmatched host | Explicit deny virtual host | HTTP 403 |

Apache selects the PHP runtime per virtual host. Each PHP build has its own `php.ini`, extensions, temporary directory, logs, and loopback port. FastCGI listeners should bind to `127.0.0.1` only.

![FastCGI architecture: Apache routes virtual hosts to PHP 7.4, PHP 8.5, or XAMPP's default PHP](assets/img/fastcgi-architecture-infographic.png)

## Quick start

1. Install XAMPP under `C:\xampp` and back up any existing database and configuration before changing it.
2. Download compatible PHP Windows builds from [windows.php.net](https://windows.php.net/download/) and extract them to `C:\xampp\php74` and `C:\xampp\php85`.
3. Create and configure a separate `php.ini` in each PHP directory. Use matching extensions and writable per-version temp/log folders.
4. Enable Apache `mod_proxy` and `mod_proxy_fcgi`, then configure name-based virtual hosts with matching document roots, `SCRIPT_FILENAME` mappings, and trailing-slash FastCGI handlers.
5. Add local development names to the Windows hosts file and validate configuration:

   ```powershell
   & C:\xampp\apache\bin\httpd.exe -t
   & C:\xampp\apache\bin\httpd.exe -S
   ```

6. Review and adapt the start/stop scripts in [`s3server-en.md`](s3server-en.md) or [`s3server-bn.md`](s3server-bn.md). The scripts manage only expected XAMPP processes and write diagnostic logs under `C:\xampp\tmp`.
7. Test listeners and HTTP routing with `Test-NetConnection` and `curl.exe --resolve`. Confirm the response reports the expected PHP version and `cgi-fcgi` SAPI, then remove temporary probe files.

Read the [English HTML developer guide](s3server-en.html) or the [বাংলা HTML developer guide](s3server-bn.html). Their original Markdown sources are also available as [s3server-en.md](s3server-en.md) and [s3server-bn.md](s3server-bn.md). The guides include official download sources, PHP ini examples, full virtual-host patterns, scripts, hidden VBS wrappers, Task Scheduler configuration, phpMyAdmin notes, verification commands, and troubleshooting.

## Bilingual portal preview

Open `index.html` through the local Apache site (for example `http://s3s85.cot/`). The portal defaults to English and provides an English / বাংলা switch in the header. Chapter text, explanatory content, labels, and callouts are data-driven in `assets/js/i18n-content.js`; code examples remain unchanged when switching languages. Each full tutorial is also available as a standalone HTML article with a language link, generated table of contents, and SEO metadata.

The page uses the selected FastCGI icon as its main logo and favicon, retains Speedlink3 branding in the credits, and follows the CGS3-inspired dark theme, responsive layout, cyan/indigo accents, and card-based documentation navigation. The banner is also used by the Open Graph metadata at `assets/img/og-banner-1200x675.png`.

## Project layout

```text
.htaccess
index.html
index.php
s3server-en.md
s3server-bn.md
s3server-en.html
s3server-bn.html
README.md
LICENSE
assets/
  css/
    guide-page.css
    main.css
    portal.css
    project-doc.css
    tutorial.css
  js/
    app.js
    doc-nav.js
    i18n-content.js
    main.js
  img/
    cgs3-avatar-sm.webp
    fastcgi-architecture-infographic.png
    icon-logo.png
    og-banner-1200x675.png
    speedlink3-header.webp
    speedlink3-logo.png
    speedlink3-logo-light.png
raw_images/
  Gemini_Generated_Image_g20c87g20c87g20c.jpeg
  Gemini_Generated_Image_h499cwh499cwh499.jpeg
  Gemini_Generated_Image_kqjq06kqjq06kqjq.png
  Speedlink3-Master-Branding-Logo.png
  Speedlink3_For_Dark.png
  Speedlink3_For_Light.png
```

`raw_images/` contains the original artwork sources; the site uses optimized copies from `assets/img/`.

## Roadmap

- Composer wrappers for selecting a PHP version per project.
- Separate Xdebug configuration and IDE profiles for each FastCGI port.
- Local HTTPS certificates with `mkcert`.
- MariaDB/MySQL configuration, backup, and safe service-management guidance.
- Additional XAMPP chapters using the existing modular content registry.

## Official references

- [Apache Friends — XAMPP downloads](https://www.apachefriends.org/download.html)
- [Apache Friends — Windows FAQ](https://www.apachefriends.org/faq_windows.html)
- [PHP for Windows downloads](https://windows.php.net/download/)
- [PHP Windows installation manual](https://www.php.net/manual/en/install.windows.manual.php)
- [PHP supported versions](https://www.php.net/supported-versions.php)
- [Apache `mod_proxy_fcgi`](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html)

## Community bridge

Connect with the [Speedlink3 AI Technologies community on GitHub](https://github.com/ChatGPT-GURU-Speedlink3-AI) for collaboration and related project updates.

## License

This project is licensed under the [MIT License](LICENSE), Copyright 2026 Speedlink3 AI Technologies.

## Credits

Speedlink3 AI Technologies | Google Search AI | Gemini | GitHub Copilot | GitHub
