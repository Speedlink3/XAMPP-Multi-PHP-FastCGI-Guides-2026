# Windows XAMPP-এ একাধিক PHP: Apache 2.4 + FastCGI — A থেকে Z

একই XAMPP Apache-এ আলাদা virtual host অনুযায়ী PHP 7.4, PHP 8.5 এবং XAMPP-এর নিজস্ব PHP চালানোর পূর্ণাঙ্গ Windows developer guide। এখানে XAMPP download/setup থেকে শুরু করে PHP ZIP install, `php.ini`, Apache vhost, hosts file, FastCGI process, phpMyAdmin, hidden auto-start, safe shutdown, CLI diagnostics এবং সাধারণ 403/502/503 error সমাধান দেখানো হয়েছে।

> **পরীক্ষিত বাস্তব উদাহরণ:** Windows, `C:\xampp`, Apache 2.4.65, XAMPP-এর default PHP 8.5.12, PHP 7.4.33 FastCGI `127.0.0.1:9074`, PHP 8.5.13 FastCGI `127.0.0.1:9085`। বর্তমান কাজের config-এ `takenolizer.local` PHP 8.5, `s3test.cot` PHP 8.5, `aibm.cot` PHP 7.4, `s3s85.cot` PHP 8.5, `s3s74.cot` PHP 7.4 এবং `localhost/phpmyadmin` XAMPP-এর local phpMyAdmin ব্যবহার করে।

এই লেখাটি lab/development setup-এর জন্য। XAMPP production hosting-এর বিকল্প নয়।

## ১. আগে নিরাপত্তা ও version support বুঝুন

- PHP 7.4-এর শেষ release `7.4.33`; এটি 28 November 2022 থেকে unsupported। শুধু পুরোনো application compatibility-এর জন্য রাখুন, loopback-এ সীমাবদ্ধ রাখুন এবং internet/LAN-এ publish করবেন না।
- PHP 8.5 এখনও supported branch। 13 December 2026-এ PHP-এর official support table-এ 8.6-ও supported branch হিসেবে আছে; তবে এই guide-এ আপনার বর্তমান PHP 8.5.13 FastCGI setup-ই রাখা হয়েছে।
- XAMPP download page-এর version সময়ের সঙ্গে বদলায়। Download করার দিন official page-এর version, checksum এবং bundled Apache/PHP মিলিয়ে নিন।
- FastCGI port-গুলো `127.0.0.1`-এ bind করুন—`0.0.0.0` নয়। Apache proxy access open proxy করবেন না।
- `C:\xampp`-কে internet-এ expose করবেন না। MySQL root password, phpMyAdmin access এবং Windows Firewall ঠিকমতো সীমাবদ্ধ না থাকলে ঝুঁকি তৈরি হয়।

Official support: [PHP supported versions](https://www.php.net/supported-versions.php), [PHP end-of-life releases](https://www.php.net/eol.php), [XAMPP security FAQ](https://www.apachefriends.org/faq_windows.html).

## ২. FastCGI-তে কোন অংশ কী করে

| অংশ | কাজ | এই উদাহরণের মান |
|---|---|---|
| Apache `mod_proxy` | proxy infrastructure | Apache 2.4 |
| Apache `mod_proxy_fcgi` | PHP FastCGI-তে request পাঠায় | `mod_proxy_fcgi.so` |
| `php-cgi.exe` | PHP request চালায়; Apache নিজে এটি start করে না | PHP 7.4 / 8.5 |
| PHP 7.4 listener | 7.4 host-এর backend | `127.0.0.1:9074` |
| PHP 8.5 listener | 8.5 host-এর backend | `127.0.0.1:9085` |
| XAMPP default PHP | FastCGI-তে না-যাওয়া XAMPP page/legacy PHP module | `C:\xampp\php` |
| Local host mapping | browser-এর নামকে নিজের PC-তে পাঠায় | Windows `hosts` file |

`mod_proxy_fcgi` শুধু request forward করে; FastCGI process manager হিসেবে PHP process চালায় না। তাই start script বা অন্য process manager দিয়ে `php-cgi.exe` listener আগে চালু রাখতে হবে। Apache-এর official [mod_proxy_fcgi documentation](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html) এই সীমাটি ব্যাখ্যা করে।

### বর্তমান host-to-PHP mapping

| Host | Protocol | PHP |
|---|---|---|
| `takenolizer.local` | HTTP এবং HTTPS | 8.5.13 |
| `s3test.cot`, `www.s3test.cot` | HTTP | 8.5.13 |
| `aibm.cot`, `www.aibm.cot` | HTTP | 7.4.33 |
| `s3s85.cot`, `www.s3s85.cot` | HTTP | 8.5.13 |
| `s3s74.cot`, `www.s3s74.cot` | HTTP | 7.4.33 |
| `localhost` | HTTP | XAMPP default PHP; `/phpmyadmin/` alias local-only |

## ৩. XAMPP download ও install

1. [Apache Friends official download page](https://www.apachefriends.org/download.html) থেকে Windows XAMPP installer অথবা archive নিন। XAMPP-এর official FAQ অনুযায়ী installer সহজতম; archive install করলে XAMPP-এর `setup_xampp.bat` নির্দেশনা অনুসরণ করুন।
2. সম্ভব হলে default `C:\xampp` path ব্যবহার করুন। Existing XAMPP থাকলে installer দিয়ে overwrite করবেন না—আগে database, application এবং config backup নিন।
3. Apache, XAMPP PHP, phpMyAdmin, MariaDB, XAMPP Control Panel install/চালুর পর Control Panel-এ port conflict দেখাচ্ছে কি না দেখুন।
4. XAMPP Control Panel-কে Administrator হিসেবে চালানো দরকার হতে পারে, বিশেষত service install বা system-protected config edit করার সময়।
5. এই guide-এ XAMPP Control Panel দিয়ে Apache/MySQL চালানো এবং custom script দিয়ে একই process আবার চালানো একসঙ্গে করবেন না। একটি পদ্ধতি বেছে নিন, না হলে duplicate process/port conflict হবে।

XAMPP-এর MySQL-compatible database বর্তমানে MariaDB হতে পারে। XAMPP FAQ-তে এ পরিবর্তনের কথা আছে; তাই executable-এর নাম `mysqld.exe` হলেও product MariaDB হতে পারে।

Official: [XAMPP download](https://www.apachefriends.org/download.html), [XAMPP Windows FAQ](https://www.apachefriends.org/faq_windows.html).

## ৪. PHP 7.4 ও 8.5 আলাদা folder-এ install

### ৪.১ Official binary সংগ্রহ

- Latest PHP Windows build: [PHP for Windows official downloads](https://windows.php.net/download/).
- পুরোনো release archive: [PHP Windows release archives](https://windows.php.net/downloads/releases/archives/).
- Windows manual installation এবং build type: [PHP manual — Windows binaries](https://www.php.net/manual/en/install.windows.manual.php).

এই setup-এর PHP version:

- PHP 7.4: `7.4.33`, archive filename সাধারণত `php-7.4.33-Win32-vc15-x64.zip`।
- PHP 8.5: tested workspace-এ `8.5.13`, archive filename সাধারণত `php-8.5.13-Win32-vs17-x64.zip`।

Archive নাম/উপলভ্যতা বদলাতে পারে; official archive page থেকেই version, x64, compiler/runtime এবং build type যাচাই করুন। PHP official manual অনুযায়ী PHP build-এর জন্য compatible Microsoft Visual C++ Redistributable লাগে; missing runtime DLL error হলে official [Visual C++ Redistributable page](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist/) থেকে উপযুক্ত x64 runtime নিন।

**TS বনাম NTS:** PHP manual FastCGI-এর জন্য সাধারণত Non-Thread-Safe (NTS) build সুপারিশ করে; Thread-Safe (TS) ঐতিহাসিকভাবে Apache `mod_php`-এর জন্য ব্যবহৃত হয়। তবে এই guide-এর বিদ্যমান `C:\xampp\php74` এবং `C:\xampp\php85` builds `PHP_ZTS=1` থাকা সত্ত্বেও `php-cgi.exe` FastCGI হিসেবে live probe-এ কাজ করেছে। নতুন binary বাছলে NTS সুপারিশ মেনে একই PHP version, architecture, compiler/runtime এবং matching extension DLL বাছুন। চলমান TS setup-এ শুধু build type অদলবদল করবেন না—প্রথমে সব extension ও host পরীক্ষা করুন।

### ৪.২ Extract করুন

ZIP-এর ভেতরের ফাইলগুলো সরাসরি নিচের আলাদা directory-তে extract করুন:

```text
C:\xampp\php74\
C:\xampp\php85\
```

Folder-এর ভেতরে আরেকটি nested `php-7.4.33\` / `php-8.5.13\` directory যেন না থাকে। সঠিক path-এ `php.exe`, `php-cgi.exe`, `php.ini-development`, `php.ini-production` এবং `ext\` থাকবে।

PowerShell-এ folder ও writable temp/log directory বানাতে:

```powershell
New-Item -ItemType Directory -Force `
  C:\xampp\php74\tmp, C:\xampp\php74\logs, `
  C:\xampp\php85\tmp, C:\xampp\php85\logs, `
  C:\xampp\tmp | Out-Null
```

### ৪.৩ প্রতিটি PHP-র আলাদা `php.ini`

প্রতিটি version-এর নিজের ini বানান। PHP 7.4-এর ini PHP 8.5-এর জন্য কপি করবেন না এবং default `C:\xampp\php\php.ini`-কে অন্য version-এর active config ধরে নেবেন না।

```powershell
Copy-Item C:\xampp\php74\php.ini-development C:\xampp\php74\php.ini
Copy-Item C:\xampp\php85\php.ini-development C:\xampp\php85\php.ini
```

`C:\xampp\php74\php.ini`-তে প্রয়োজন অনুযায়ী একবার করে active directive রাখুন:

```ini
extension_dir = "C:\xampp\php74\ext"
sys_temp_dir = "C:\xampp\php74\tmp"
upload_tmp_dir = "C:\xampp\php74\tmp"
error_log = "C:\xampp\php74\logs\php_error.log"
session.save_path = "C:\xampp\php74\tmp"
date.timezone = "Asia/Dhaka"
max_execution_time = 600
max_input_time = 600
max_input_vars = 3000
memory_limit = 256M
post_max_size = 64M
upload_max_filesize = 64M
```

`C:\xampp\php85\php.ini`-তে একই ধারণা, তবে সব path `C:\xampp\php85\...` হবে। Limit-গুলো application-এর প্রয়োজন অনুযায়ী ঠিক করুন; বড় upload-এর জন্য `post_max_size`-কে `upload_max_filesize`-এর চেয়ে কিছুটা বড় রাখুন। উপরের মানগুলো এই workspace-এর PHP 7.4 সেটিংসের উদাহরণ—সব project-এর জন্য বাধ্যতামূলক নয়।

### ৪.৪ Extension ও CA bundle

`ext\` directory-তে DLL আছে কি না যাচাই না করে extension enable করবেন না। PHP 7.4/8.5-এর extension name বা DLL name আলাদা হতে পারে; যেমন বর্তমান 7.4 config-এ `gd2` এবং PHP 8.x config-এ `gd` ব্যবহৃত হয়। Duplicate active `extension=` লাইন warning দিতে পারে।

সাধারণ database/web extension (আপনার app যা ব্যবহার করে সেগুলোই enable করুন):

```ini
extension=curl
extension=fileinfo
extension=mbstring
extension=mysqli
extension=openssl
extension=pdo_mysql
```

`gd`/`gd2`-এর ক্ষেত্রে ওই PHP version-এর shipped `php.ini` এবং `ext\`-এ থাকা DLL-এর নাম অনুসরণ করুন। `zend_extension=opcache` একবার রাখুন, যদি ওই build-এ OpCache DLL থাকে।

HTTPS certificate verification-এর জন্য CA bundle লাগলে curl-এর official bundle ব্যবহার করুন—curl homepage HTML-কে `cacert.pem` নামে save করবেন না:

```powershell
New-Item -ItemType Directory -Force C:\xampp\php74\extras\ssl,
  C:\xampp\php85\extras\ssl | Out-Null
curl.exe --fail --location https://curl.se/ca/cacert.pem `
  --output C:\xampp\php74\extras\ssl\cacert.pem
curl.exe --fail --location https://curl.se/ca/cacert.pem `
  --output C:\xampp\php85\extras\ssl\cacert.pem
```

প্রতিটি `php.ini`-তে নিজস্ব absolute path সেট করুন:

```ini
curl.cainfo = "C:\xampp\php74\extras\ssl\cacert.pem"
openssl.cafile = "C:\xampp\php74\extras\ssl\cacert.pem"
```

PHP 8.5 ini-তে path হবে `C:\xampp\php85\extras\ssl\cacert.pem`। curl-এর [official CA extract page](https://curl.se/docs/caextract.html) এ bundle-এর তথ্য ও hash প্রকাশ করে।

### ৪.৫ CLI দিয়ে PHP ও ini যাচাই

```powershell
& C:\xampp\php74\php.exe -v
& C:\xampp\php85\php.exe -v
& C:\xampp\php\php.exe -v

& C:\xampp\php74\php.exe --ini
& C:\xampp\php85\php.exe --ini
& C:\xampp\php74\php.exe -m
& C:\xampp\php85\php.exe -m
```

প্রত্যাশিত: PHP 7.4.33 ও 8.5.13 version দেখা যাবে, এবং `Loaded Configuration File` সঠিক পৃথক `php.ini` দেখাবে। `php.exe -v` CLI; এটি FastCGI listener চালু বা Apache routing প্রমাণ করে না।

## ৫. Apache module, include order ও local name resolution

### ৫.১ Proxy module যাচাই

`C:\xampp\apache\conf\httpd.conf`-এ এই লাইনগুলো uncommented/একবার করে আছে কি না দেখুন:

```apache
LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_fcgi_module modules/mod_proxy_fcgi.so
```

তারপর vhost include:

```apache
Include conf/extra/httpd-vhosts.conf
```

SSL configuration ব্যবহার করলে SSL module এবং `Include conf/extra/httpd-ssl.conf`-ও enabled থাকতে হবে। XAMPP PHP/alias definitions সাধারণত `httpd-xampp.conf`-এ থাকে—একই Alias বা `Include` পুনরায় যোগ করবেন না।

বর্তমান tested XAMPP-এ `mod_proxy`/`mod_proxy_fcgi` active, `httpd-vhosts.conf` include করা এবং Apache syntax check `Syntax OK` ছিল। Apache-এর official [mod_proxy](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html) ও [mod_proxy_fcgi](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html) documentation দেখুন।

### ৫.২ Windows hosts file

Administrator-এ Notepad/VS Code খুলে এই file edit করুন:

```text
C:\Windows\System32\drivers\etc\hosts
```

উদাহরণ:

```text
127.0.0.1  demo74.test
127.0.0.1  www.demo74.test
127.0.0.1  demo85.test
127.0.0.1  www.demo85.test
127.0.0.1  takenolizer.local
127.0.0.1  s3test.cot
127.0.0.1  www.s3test.cot
127.0.0.1  aibm.cot
127.0.0.1  www.aibm.cot
127.0.0.1  s3s85.cot
127.0.0.1  www.s3s85.cot
127.0.0.1  s3s74.cot
127.0.0.1  www.s3s74.cot
```

`localhost` সাধারণত hosts file-এ আগে থেকেই থাকে; duplicate entry যোগ না করে যাচাই করুন:

```powershell
Resolve-DnsName demo74.test
ping.exe -n 1 demo74.test
```

`hosts` entry শুধু এই PC-তে কাজ করে। Apache name-based vhost-এ `ServerName`/`ServerAlias`-ও থাকতে হবে—শুধু hosts file edit করলেই site তৈরি হয় না। Apache-এর [name-based vhost selection](https://httpd.apache.org/docs/2.4/vhosts/name-based.html) ব্যাখ্যা করে যে unknown host প্রথম matching vhost-এ যায়।

## ৬. `htdocs` ও `takenolizer-app`-এর বাইরে dummy project

এই sample project দুটো XAMPP-এর `htdocs` এবং `takenolizer-app`—দুই জায়গার বাইরের `C:\xampp\sites\` folder-এ রাখে।

```powershell
New-Item -ItemType Directory -Force `
  C:\xampp\sites\demo74\public, `
  C:\xampp\sites\demo85\public | Out-Null

@'
<?php
header('Content-Type: text/plain; charset=utf-8');
echo 'Project: demo74', PHP_EOL;
echo 'PHP: ', PHP_VERSION, PHP_EOL;
echo 'SAPI: ', PHP_SAPI, PHP_EOL;
'@ | Set-Content C:\xampp\sites\demo74\public\index.php -Encoding ASCII

@'
<?php
header('Content-Type: text/plain; charset=utf-8');
echo 'Project: demo85', PHP_EOL;
echo 'PHP: ', PHP_VERSION, PHP_EOL;
echo 'SAPI: ', PHP_SAPI, PHP_EOL;
'@ | Set-Content C:\xampp\sites\demo85\public\index.php -Encoding ASCII
```

ফল: `C:\xampp\sites\demo74\public\index.php`-এর PHP 7.4, `C:\xampp\sites\demo85\public\index.php`-এর PHP 8.5 দিয়ে চলবে।

## ৭. Copy-paste `httpd-vhosts.conf`

প্রথমে `C:\xampp\apache\conf\extra\httpd-vhosts.conf`-এর backup নিন। নিচের উদাহরণটি বুঝে নিজের বিদ্যমান vhost-এর সঙ্গে merge করুন; অন্ধভাবে পুরো live file overwrite করবেন না। একই host-এর duplicate `<VirtualHost>` তৈরি করবেন না।

```apache
# অচেনা HTTP Host-কে default document root/PHP-তে fallback করতে দেবেন না।
<VirtualHost *:80>
    ServerName default.invalid
    <Location />
        Require all denied
    </Location>
</VirtualHost>

# অচেনা HTTPS Host-এর জন্যও rejecting default।
<VirtualHost *:443>
    ServerName default.invalid
    SSLEngine on
    SSLCertificateFile "C:/xampp/apache/conf/ssl.crt/server.crt"
    SSLCertificateKeyFile "C:/xampp/apache/conf/ssl.key/server.key"
    <Location />
        Require all denied
    </Location>
</VirtualHost>

# localhost-কে আলাদা করে allow করুন; না হলে প্রথম rejecting vhost
# localhost/phpmyadmin-সহ সব unmatched request-এ 403 দিতে পারে।
<VirtualHost *:80>
    ServerName localhost
    DocumentRoot "C:/xampp/htdocs"
    <Directory "C:/xampp/htdocs">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require local
    </Directory>
</VirtualHost>

# PHP 7.4 project: htdocs এবং takenolizer-app-এর বাইরে।
<VirtualHost *:80>
    ServerName demo74.test
    ServerAlias www.demo74.test
    DocumentRoot "C:/xampp/sites/demo74/public"

    <Directory "C:/xampp/sites/demo74/public">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        DirectoryIndex index.php
        Require local
    </Directory>

    # Windows path mapping; SCRIPT_FILENAME-এ actual disk path পাঠায়।
    ProxyFCGISetEnvIf "true" SCRIPT_FILENAME "C:/xampp/sites/demo74/public%{reqenv:SCRIPT_NAME}"
    <FilesMatch "\.php$">
        SetHandler "proxy:fcgi://127.0.0.1:9074/"
    </FilesMatch>

    ErrorLog "C:/xampp/apache/logs/demo74-error.log"
    CustomLog "C:/xampp/apache/logs/demo74-access.log" combined
</VirtualHost>

# PHP 8.5 project: আলাদা document root ও FastCGI port।
<VirtualHost *:80>
    ServerName demo85.test
    ServerAlias www.demo85.test
    DocumentRoot "C:/xampp/sites/demo85/public"

    <Directory "C:/xampp/sites/demo85/public">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        DirectoryIndex index.php
        Require local
    </Directory>

    ProxyFCGISetEnvIf "true" SCRIPT_FILENAME "C:/xampp/sites/demo85/public%{reqenv:SCRIPT_NAME}"
    <FilesMatch "\.php$">
        SetHandler "proxy:fcgi://127.0.0.1:9085/"
    </FilesMatch>

    ErrorLog "C:/xampp/apache/logs/demo85-error.log"
    CustomLog "C:/xampp/apache/logs/demo85-access.log" combined
</VirtualHost>
```

### ৭.১ কেন handler-এ slash ও `SCRIPT_FILENAME` আছে

- Handler-এর শেষে slash রাখুন: `SetHandler "proxy:fcgi://127.0.0.1:9074/"`। এই setup-এ slash বাদ দিলে malformed proxy target/DNS lookup error দেখা গেছে।
- Windows FastCGI request-এ সঠিক filesystem script path না গেলে `No input file specified` আসতে পারে। উপরের `ProxyFCGISetEnvIf` backend-কে document root + request script path দেয়। Apache-এর [ProxyFCGISetEnvIf documentation](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html#proxyfcgisetenvif) দেখুন।
- `SetHandler` শুধু `.php` file-এ প্রযোজ্য। কোনো vhost-এ handler না থাকলে XAMPP global PHP module/default handler-এ fallback হতে পারে; unknown-host rejecting vhost সেই ঝুঁকি কমায়।
- `Require local` local developer-এর জন্য নিরাপদ। LAN থেকে access সত্যিই দরকার হলে নির্দিষ্ট network policy/firewall লিখে দিন; অকারণে `Require all granted` করবেন না।
- `AllowOverride All` project-এর `.htaccess` rewrite-এর জন্য। PHP `php_value`/`php_flag` FastCGI mode-এ `mod_php` settings হিসেবে কাজ করবে না—প্রয়োজনীয় PHP directive সংশ্লিষ্ট version-এর `php.ini`-তে রাখুন।

### ৭.২ বর্তমান বাস্তব host-গুলোর port

বর্তমান live configuration-এ নিচের মত map থাকতে হবে:

```apache
# takenolizer.local: PHP 8.5, HTTP এবং HTTPS
SetHandler "proxy:fcgi://127.0.0.1:9085/"

# s3test.cot এবং s3s85.cot: PHP 8.5
SetHandler "proxy:fcgi://127.0.0.1:9085/"

# aibm.cot এবং s3s74.cot: PHP 7.4
SetHandler "proxy:fcgi://127.0.0.1:9074/"
```

প্রতিটি host-এ নিজস্ব `DocumentRoot`, matching `<Directory>` এবং উপযুক্ত `SCRIPT_FILENAME` path দিন। `www` alias দরকার হলে সংশ্লিষ্ট block-এ `ServerAlias www.example.test` যোগ করুন। `takenolizer.local`-এর বর্তমান config-এ `www.takenolizer.local` alias নেই—চাইলে একই vhost-এ স্পষ্ট করে যোগ করুন।

### ৭.৩ HTTPS-এর optional demo vhost

Apache-এ SSL module/`Listen 443` active থাকলেই এই pattern যোগ করুন। Local self-signed XAMPP certificate-এ browser certificate warning স্বাভাবিক; public trusted certificate হিসেবে ব্যবহার করবেন না।

```apache
<VirtualHost *:443>
    ServerName demo85.test
    DocumentRoot "C:/xampp/sites/demo85/public"
    SSLEngine on
    SSLCertificateFile "C:/xampp/apache/conf/ssl.crt/server.crt"
    SSLCertificateKeyFile "C:/xampp/apache/conf/ssl.key/server.key"

    <Directory "C:/xampp/sites/demo85/public">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        DirectoryIndex index.php
        Require local
    </Directory>

    ProxyFCGISetEnvIf "true" SCRIPT_FILENAME "C:/xampp/sites/demo85/public%{reqenv:SCRIPT_NAME}"
    <FilesMatch "\.php$">
        SetHandler "proxy:fcgi://127.0.0.1:9085/"
    </FilesMatch>
</VirtualHost>
```

## ৮. phpMyAdmin ও `localhost`

XAMPP-এর phpMyAdmin alias সাধারণত `C:\xampp\apache\conf\extra\httpd-xampp.conf`-এ থাকে:

```apache
Alias /phpmyadmin "C:/xampp/phpMyAdmin/"
<Directory "C:/xampp/phpMyAdmin">
    AllowOverride AuthConfig
    Require local
</Directory>
```

এই directory access local-only রাখা ইচ্ছাকৃত। Browser URL:

```text
http://localhost/phpmyadmin/
```

যদি `default.invalid` rejecting vhost-ই `localhost`-এর প্রথম/কার্যকর match হয়, phpMyAdmin-এর নিজের `Require local` থাকা সত্ত্বেও 403 হতে পারে। তাই `ServerName localhost`-সহ explicit local vhost রাখুন। phpMyAdmin-এর Alias/Directory block সরাবেন না; একই Alias duplicate-ও করবেন না।

**403 হলে:** `httpd.exe -S`-এ `localhost` vhost আছে কি না দেখুন, `localhost` browser request loopback থেকে এসেছে কি না নিশ্চিত করুন, এবং `httpd-xampp.conf`-এ Alias/`Require local` যাচাই করুন। `default.invalid`-কে allow করে সমস্যা পাশ কাটাবেন না।

## ৯. Copy-paste management script: `start-all-xampp.bat`

নিচের tested script-টি `C:\xampp\start-all-xampp.bat` নামে save করুন। এটি দুইটি FastCGI process loopback-এ চালু করে, listener readiness যাচাই করে, Apache syntax test করে, তারপর Apache ও MySQL/MariaDB hidden window-তে চালায়। Logs যাবে `C:\xampp\tmp\`-এ।

```bat
@echo off
setlocal
set "PHP_FCGI_MAX_REQUESTS=10000"

call :startFastCgi 9074 "C:\xampp\php74\php-cgi.exe" "C:\xampp\php74\php.ini" "C:\xampp\tmp\php74-fastcgi.pid"
if errorlevel 1 goto startup_failed
set "PHP74_STARTED=1"

call :startFastCgi 9085 "C:\xampp\php85\php-cgi.exe" "C:\xampp\php85\php.ini" "C:\xampp\tmp\php85-fastcgi.pid"
if errorlevel 1 goto startup_failed
set "PHP85_STARTED=1"

"C:\xampp\apache\bin\httpd.exe" -t -f "C:\xampp\apache\conf\httpd.conf"
if errorlevel 1 goto startup_failed

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $exe='C:\xampp\apache\bin\httpd.exe'; $existing=Get-CimInstance Win32_Process | Where-Object { $_.Name -ieq 'httpd.exe' -and $_.ExecutablePath -ieq $exe } | Select-Object -First 1; if($existing) { Write-Host 'XAMPP Apache is already running' } else { $p=Start-Process -FilePath $exe -ArgumentList @('-d','C:\xampp\apache','-f','C:\xampp\apache\conf\httpd.conf') -WorkingDirectory 'C:\xampp\apache' -WindowStyle Hidden -PassThru -RedirectStandardOutput 'C:\xampp\tmp\httpd-start.out.log' -RedirectStandardError 'C:\xampp\tmp\httpd-start.err.log'; Start-Sleep -Seconds 2; $p.Refresh(); if($p.HasExited) { throw 'Apache exited during startup; inspect C:\xampp\apache\logs and C:\xampp\tmp\httpd-start.err.log' }; Write-Host ('Apache started (PID ' + $p.Id + ')') }"
if errorlevel 1 goto startup_failed

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $exe='C:\xampp\mysql\bin\mysqld.exe'; $existing=Get-CimInstance Win32_Process | Where-Object { $_.Name -ieq 'mysqld.exe' -and $_.ExecutablePath -ieq $exe } | Select-Object -First 1; if($existing) { Write-Host 'XAMPP MySQL is already running' } else { $p=Start-Process -FilePath $exe -ArgumentList @('--defaults-file=C:\xampp\mysql\bin\my.ini','--standalone') -WorkingDirectory 'C:\xampp' -WindowStyle Hidden -PassThru -RedirectStandardOutput 'C:\xampp\tmp\mysqld-start.out.log' -RedirectStandardError 'C:\xampp\tmp\mysqld-start.err.log'; Start-Sleep -Seconds 2; $p.Refresh(); if($p.HasExited) { throw 'MySQL exited during startup; inspect C:\xampp\mysql\data and C:\xampp\tmp\mysqld-start.err.log' }; Write-Host ('MySQL started (PID ' + $p.Id + ')') }"
if errorlevel 1 goto startup_failed

echo FastCGI, Apache and MySQL startup commands completed.
exit /b 0

:startup_failed
if defined PHP74_STARTED call :stopManagedFastCgi 9074 "C:\xampp\php74\php-cgi.exe" "C:\xampp\tmp\php74-fastcgi.pid"
if defined PHP85_STARTED call :stopManagedFastCgi 9085 "C:\xampp\php85\php-cgi.exe" "C:\xampp\tmp\php85-fastcgi.pid"
echo XAMPP startup failed. Review the error above and component logs.
exit /b 1

:stopManagedFastCgi
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $port=[int]'%~1'; $exe='%~2'; $pidFile='%~3'; if(Test-Path -LiteralPath $pidFile) { $id=[int](Get-Content -LiteralPath $pidFile -Raw); $p=Get-CimInstance Win32_Process -Filter ('ProcessId=' + $id); if($p -and $p.Name -ieq 'php-cgi.exe' -and $p.ExecutablePath -ieq $exe -and $p.CommandLine.Contains('127.0.0.1:' + $port)) { Stop-Process -Id $id -ErrorAction Stop; Remove-Item -LiteralPath $pidFile -Force; Write-Host ('Rolled back PHP FastCGI PID ' + $id) } else { Write-Warning ('PID file mismatch for port ' + $port + '; no process was terminated') } }"
exit /b 0

:startFastCgi
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $env:PHP_FCGI_MAX_REQUESTS='10000'; $port=[int]'%~1'; $exe='%~2'; $ini='%~3'; $pidFile='%~4'; if(!(Test-Path -LiteralPath $exe) -or !(Test-Path -LiteralPath $ini)) { throw ('Missing FastCGI executable or ini for port ' + $port) }; $listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,$port); try { $listener.Start() } catch { throw ('Port 127.0.0.1:' + $port + ' is already in use') } finally { $listener.Stop() }; $p=Start-Process -FilePath $exe -ArgumentList @('-b',('127.0.0.1:' + $port),'-c',$ini) -WorkingDirectory (Split-Path $exe) -WindowStyle Hidden -PassThru -RedirectStandardOutput ('C:\xampp\tmp\php' + $port + '-fastcgi.out.log') -RedirectStandardError ('C:\xampp\tmp\php' + $port + '-fastcgi.err.log'); $ready=$false; for($i=0;$i -lt 20;$i++) { $client=[System.Net.Sockets.TcpClient]::new(); try { $client.Connect('127.0.0.1',$port); $ready=$true; break } catch { Start-Sleep -Milliseconds 250 } finally { $client.Close() } }; $p.Refresh(); if(!$ready -or $p.HasExited) { if(!$p.HasExited) { Stop-Process -Id $p.Id -ErrorAction SilentlyContinue }; throw ('PHP FastCGI failed to listen on 127.0.0.1:' + $port + '; inspect C:\xampp\tmp startup logs') }; [System.IO.File]::WriteAllText($pidFile,[string]$p.Id); Write-Host ('PHP FastCGI listening on 127.0.0.1:' + $port + ' (PID ' + $p.Id + ')')"
if errorlevel 1 exit /b 1
exit /b 0
```

## ১০. Copy-paste safe shutdown: `stop-all-xampp.bat`

`C:\xampp\stop-all-xampp.bat` নামে save করুন। এটি MySQL root-এ password নেই ধরে `mysqladmin` দিয়ে shutdown চায়; managed PHP PID file ও executable/port মিলিয়ে process থামায়। Apache service না থাকলে শুধু সেই XAMPP Apache parent/worker process-গুলোকেই থামায়, যাদের executable ও config path মেলে।

```bat
@echo off
setlocal
set "FAILED=0"

"C:\xampp\mysql\bin\mysqladmin.exe" -u root shutdown
if errorlevel 1 (
    echo MySQL graceful shutdown failed. Check whether root requires a password.
    set "FAILED=1"
)

"C:\xampp\apache\bin\httpd.exe" -k stop -d "C:\xampp\apache" -f "C:\xampp\apache\conf\httpd.conf"
if errorlevel 1 (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $pidFile='C:\xampp\apache\logs\httpd.pid'; $exe='C:\xampp\apache\bin\httpd.exe'; $config='-f C:\xampp\apache\conf\httpd.conf'; if(!(Test-Path -LiteralPath $pidFile)) { throw 'Apache stop failed and no Apache PID file exists' }; $id=[int](Get-Content -LiteralPath $pidFile -Raw); $parent=Get-CimInstance Win32_Process -Filter ('ProcessId=' + $id); if(!$parent) { Remove-Item -LiteralPath $pidFile -Force; Write-Warning 'Removed a stale Apache PID file'; exit 0 }; if($parent.Name -ine 'httpd.exe' -or $parent.ExecutablePath -ine $exe -or !$parent.CommandLine.Contains($config)) { throw 'Apache PID file did not match the XAMPP Apache process; no process was terminated' }; $targets=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -ieq 'httpd.exe' -and $_.ExecutablePath -ieq $exe -and $_.CommandLine.Contains($config) }); foreach($target in ($targets | Where-Object { [int]$_.ProcessId -ne $id })) { Stop-Process -Id ([int]$target.ProcessId) -ErrorAction Stop }; Stop-Process -Id $id -ErrorAction Stop; Start-Sleep -Seconds 2; $remaining=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -ieq 'httpd.exe' -and $_.ExecutablePath -ieq $exe -and $_.CommandLine.Contains($config) }); if($remaining.Count -gt 0) { throw 'Verified XAMPP Apache parent/worker processes remain after shutdown' }; Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; Write-Warning 'Apache is not installed as a Windows service; stopped only the verified XAMPP Apache PIDs after -k stop failed'"
    if errorlevel 1 (
        echo Apache stop failed; no unverified process was terminated.
        set "FAILED=1"
    )
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; foreach($c in @(@{Port=9074;Exe='C:\xampp\php74\php-cgi.exe';Pid='C:\xampp\tmp\php74-fastcgi.pid'},@{Port=9085;Exe='C:\xampp\php85\php-cgi.exe';Pid='C:\xampp\tmp\php85-fastcgi.pid'})) { if(Test-Path -LiteralPath $c.Pid) { $id=[int](Get-Content -LiteralPath $c.Pid -Raw); $p=Get-CimInstance Win32_Process -Filter ('ProcessId=' + $id); if($p -and $p.Name -ieq 'php-cgi.exe' -and $p.ExecutablePath -ieq $c.Exe -and $p.CommandLine.Contains('127.0.0.1:' + $c.Port)) { Stop-Process -Id $id -ErrorAction Stop; Wait-Process -Id $id -Timeout 5 -ErrorAction SilentlyContinue; Write-Host ('Stopped managed PHP FastCGI PID ' + $id + ' on port ' + $c.Port) } else { Write-Warning ('PID file did not match the expected PHP FastCGI process for port ' + $c.Port + '; no process was terminated') }; Remove-Item -LiteralPath $c.Pid -Force } else { Write-Host ('No managed PHP FastCGI PID file for port ' + $c.Port) } }"
if errorlevel 1 (
    echo A managed PHP FastCGI process could not be stopped safely.
    set "FAILED=1"
)

if "%FAILED%"=="1" exit /b 1
echo XAMPP stop commands completed.
exit /b 0
```

`httpd.exe -k stop` service mode-এ চলে; Apache service install না থাকলে `AH00436: No installed service named "Apache2.4"` আসতে পারে। উপরের fallback সেই exact standalone XAMPP process-গুলো থামায়। `taskkill /IM php-cgi.exe` বা `Stop-Process -Name php-cgi` ব্যবহার করবেন না—অন্য application-এর PHP process-ও বন্ধ হয়ে যেতে পারে।

যদি MySQL root password set করা থাকে, startup/shutdown command-কে আপনার authentication policy অনুযায়ী configure করুন; password script/source control-এ hard-code করবেন না। Shutdown ব্যর্থ হলেও script অন্য managed components থামানোর চেষ্টা করে এবং শেষে non-zero exit code দেয়।

## ১১. Black console ছাড়াই চালানো ও Windows auto-start

Batch file-টি double-click করলে batch-এর নিজস্ব console window দেখা যেতে পারে। Child Apache/PHP/MySQL process hidden হলেও launcher console এড়াতে Windows Script Host wrapper ব্যবহার করুন।

`C:\xampp\start-all-xampp-hidden.vbs`:

```vbscript
Set shell = CreateObject("WScript.Shell")
shell.Run "cmd.exe /c ""C:\xampp\start-all-xampp.bat"" > ""C:\xampp\tmp\start-all-xampp.log"" 2>&1", 0, False
```

`C:\xampp\stop-all-xampp-hidden.vbs`:

```vbscript
Set shell = CreateObject("WScript.Shell")
shell.Run "cmd.exe /c ""C:\xampp\stop-all-xampp.bat"" > ""C:\xampp\tmp\stop-all-xampp.log"" 2>&1", 0, False
```

`wscript.exe C:\xampp\start-all-xampp-hidden.vbs` দিয়ে start করুন; shutdown-এ stop wrapper চালান। Diagnostics দরকার হলে `.bat`-কে সরাসরি PowerShell/Command Prompt থেকে চালান, যাতে warning/error দেখা যায়। Hidden launcher output log-এ রাখে।

### Task Scheduler-এ login-এর সময় auto-start

1. Task Scheduler → **Create Task**।
2. **General:** নাম `XAMPP Multi-PHP`; প্রয়োজন হলে **Run with highest privileges**। নিজের interactive user-এ চালানো সহজ, কারণ log path ও local config সেই account-এর।
3. **Trigger:** **At log on** (নিজের account)।
4. **Action:** Program `wscript.exe`; arguments `"C:\xampp\start-all-xampp-hidden.vbs"`।
5. একই Task একাধিকবার চললে **Do not start a new instance** নির্বাচন করুন।
6. একই সময়ে XAMPP Control Panel-এর Apache/MySQL auto-start অথবা Windows service-ও enable করে duplicate start করবেন না।

Machine boot-এ user login ছাড়াই চালানো দরকার হলে service/task identity, file ACL, MySQL credentials ও logging আলাদা করে পরীক্ষা করুন। সাধারণ development PC-তে logon trigger তুলনামূলক সহজ ও বোধগম্য।

## ১২. Start, port, PHP version ও HTTP test

### ১২.১ Syntax ও vhost table

PowerShell:

```powershell
& C:\xampp\apache\bin\httpd.exe -t
& C:\xampp\apache\bin\httpd.exe -S
```

প্রথম command-এর প্রত্যাশিত output:

```text
Syntax OK
```

`-S` output-এ `default.invalid` প্রথম/default host, `localhost`, এবং প্রতিটি `ServerName`/`ServerAlias` সঠিক port-এ দেখুন।

### ১২.২ Port listeners

```powershell
$ports = 80,443,3306,9074,9085
Get-NetTCPConnection -State Listen |
  Where-Object { $ports -contains $_.LocalPort } |
  Sort-Object LocalPort |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

Process ও window handle:

```powershell
Get-CimInstance Win32_Process |
  Where-Object {
    $_.Name -in @('httpd.exe','php-cgi.exe','mysqld.exe') -and
    $_.ExecutablePath -like 'C:\xampp\*'
  } |
  Select-Object Name,ProcessId,ExecutablePath,CommandLine

Get-Process httpd,php-cgi,mysqld -ErrorAction SilentlyContinue |
  Select-Object ProcessName,Id,MainWindowHandle
```

সব service process-এর `MainWindowHandle` শূন্য থাকা উচিত; এটি process-এর জন্য visible main window নেই বোঝায়, তবে launcher-এর console লুকাতে `.vbs` ব্যবহার করুন।

### ১২.৩ Backend port দ্রুত পরীক্ষা

```powershell
Test-NetConnection 127.0.0.1 -Port 9074
Test-NetConnection 127.0.0.1 -Port 9085
Test-NetConnection 127.0.0.1 -Port 80
Test-NetConnection 127.0.0.1 -Port 443
Test-NetConnection 127.0.0.1 -Port 3306
```

`TcpTestSucceeded : True` listener reachability বোঝায়; PHP version সঠিক কি না তা প্রমাণ করে না।

### ১২.৪ Temporary PHP probe

প্রতিটি site-এর DocumentRoot-এ সাময়িক `fcgi-probe.php` তৈরি করুন:

```php
<?php
header('Content-Type: text/plain; charset=utf-8');
echo PHP_VERSION, '|', PHP_SAPI, PHP_EOL;
```

সাইট অনুযায়ী `DocumentRoot`-এ file রাখুন এবং নির্দিষ্ট Host header-সহ curl চালান:

```powershell
curl.exe --silent --show-error --resolve aibm.cot:80:127.0.0.1 `
  http://aibm.cot/fcgi-probe.php

curl.exe --silent --show-error --resolve s3s85.cot:80:127.0.0.1 `
  http://s3s85.cot/fcgi-probe.php

curl.exe --silent --show-error --resolve takenolizer.local:443:127.0.0.1 -k `
  https://takenolizer.local/fcgi-probe.php
```

প্রত্যাশিত body: `7.4.33|cgi-fcgi` অথবা `8.5.13|cgi-fcgi`। `--resolve` DNS/hosts file ছাড়াই test request-এ IP override করে; `-k` শুধু local self-signed HTTPS test-এর জন্য, production certificate validation বন্ধ করবেন না।

প্রতিটি probe শেষ হলে file delete করুন—`phpinfo()` public/document root-এ রেখে দেবেন না। Probe ছাড়া page test:

```powershell
curl.exe --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve localhost:80:127.0.0.1 http://localhost/phpmyadmin/

curl.exe --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve default.invalid:80:127.0.0.1 http://default.invalid/
```

প্রত্যাশিত: phpMyAdmin local থেকে HTTP 200/login page; `default.invalid` HTTP 403। HTTPS default test:

```powershell
curl.exe -k --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve default.invalid:443:127.0.0.1 https://default.invalid/
```

## ১৩. Error হলে ধাপে ধাপে সমাধান

### `AH00526` / `Syntax error`

1. `httpd.exe -t` চালান।
2. Output-এ দেখানো file/line-এ quote, closing `</Directory>`/`</VirtualHost>`, path ও duplicate directive দেখুন।
3. `httpd.exe -S` সফল না হওয়া পর্যন্ত restart করবেন না।

### `503 Service Unavailable`, `Connection refused`, proxy error

```powershell
Test-NetConnection 127.0.0.1 -Port 9074
Test-NetConnection 127.0.0.1 -Port 9085
Get-Content C:\xampp\tmp\php9074-fastcgi.err.log -Tail 50
Get-Content C:\xampp\tmp\php9085-fastcgi.err.log -Tail 50
Get-Content C:\xampp\apache\logs\error.log -Tail 80
```

- Listener বন্ধ হলে প্রথমে সংশ্লিষ্ট `php-cgi.exe` start error/ini/port conflict ঠিক করুন।
- Vhost handler ভুল port-এ গেলে handler-এ `9074`/`9085` মিলিয়ে নিন।
- Port আগে থেকেই অন্য process নিলে PID/process path যাচাই করুন; blind `taskkill` করবেন না।
- PHP-FCGI service Apache-এর আগে চালু করতে হবে; management script এই sequence অনুসরণ করে।

### `No input file specified`

- `DocumentRoot` এবং `<Directory>`-এর path এক কি না দেখুন।
- `ProxyFCGISetEnvIf`-এর `SCRIPT_FILENAME`-এ ওই project-এর exact Windows path আছে কি না দেখুন।
- PHP file-এর URL ও disk path-এর বানান, slash এবং file permissions মিলিয়ে দেখুন।
- `SetHandler` proxy address শেষে `/` আছে কি না দেখুন।

### সঠিক PHP version নয় / default PHP দিয়ে page চলে

- Request সত্যিই ওই vhost-এর `ServerName`/`ServerAlias`-এ যাচ্ছে কি না `curl --resolve` দিয়ে পরীক্ষা করুন।
- `httpd.exe -S`-এ host কোন vhost-এ match করছে দেখুন।
- ওই vhost-এ `.php` handler আছে কি না এবং port সঠিক কি না দেখুন।
- Unmatched host first/default vhost-এ যায়; default host-কে deny করুন, এবং বৈধ `localhost`-এর জন্য explicit local vhost রাখুন।
- Project `.htaccess`-এ পুরোনো `AddHandler application/x-httpd-ea-php...`, LSAPI/cPanel rule, Linux path বা PHP `php_value` block থাকলে সরান। Apache rewrite/security directives যাচাই করে রাখুন।

### Extension warning / DLL missing

```powershell
& C:\xampp\php74\php.exe --ini
& C:\xampp\php74\php.exe -m
& C:\xampp\php85\php.exe --ini
& C:\xampp\php85\php.exe -m
```

- `extension_dir` ওই version-এর নিজস্ব `ext` directory-তে নির্দেশ করছে কি না দেখুন।
- DLL আছে কি না, extension directive duplicate কি না, compiler/architecture/build type মেলে কি না দেখুন।
- PHP CGI-এর stderr log এবং CLI warning দেখুন। এক version-এর extension DLL অন্য version-এ ব্যবহার করবেন না।

### phpMyAdmin HTTP 403

- `httpd-xampp.conf`-এর `/phpmyadmin` Alias এবং `Require local` block active কি না দেখুন।
- `httpd-vhosts.conf`-এ `ServerName localhost` vhost রাখুন। Catch-all `default.invalid` সব unmatched Host deny করুক, কিন্তু localhost-কে explicit local vhost-এ match করান।
- Request local loopback-এ যাচ্ছে কি না `curl.exe --resolve localhost:80:127.0.0.1 http://localhost/phpmyadmin/` দিয়ে যাচাই করুন।

### `httpd.exe -k stop` বলে service পাওয়া যায়নি

যদি Apache Windows service হিসেবে install না করা হয়, `AH00436` expected। XAMPP Control Panel বা verified standalone process manager ব্যবহার করুন। Process বন্ধ না হলে প্রথমে `C:\xampp\apache\logs\httpd.pid` ও process executable/config path মেলান; stale PID file দেখে নির্বিচারে অন্য PID kill করবেন না।

## ১৪. `.htaccess`-এর জন্য নিয়ম

- Rewrite, access control, headers, cache policy ইত্যাদি Apache rule প্রয়োজন হলে `.htaccess`-এ রাখা যায়—vhost-এ `AllowOverride` অনুমতি থাকতে হবে।
- `php_value` এবং `php_flag` সাধারণত Apache `mod_php`-এর জন্য; FastCGI-তে এগুলো নির্ভরযোগ্য PHP ini override নয় এবং “Invalid command” error-ও দিতে পারে। PHP setting `C:\xampp\php74\php.ini` অথবা `C:\xampp\php85\php.ini`-তে দিন।
- cPanel/LSAPI handler (`AddHandler application/x-httpd-ea-php...`) Windows XAMPP FastCGI handler নয়।
- `/opt/alt/php...`, `/var/lib/php...`-এর মত Linux server path Windows config-এ ব্যবহার করবেন না।
- কোনো stale rule সরানোর আগে rewrite/security directives আলাদা করে পড়ে নিন; পুরো `.htaccess` অন্ধভাবে empty করবেন না।

## ১৫. Release checklist

- [ ] XAMPP, Apache এবং PHP binary official source থেকে নেওয়া; version/architecture/runtime মেলে।
- [ ] PHP 7.4 legacy compatibility-এর জন্য loopback-only এবং internet-exposed নয়।
- [ ] `php74` ও `php85` আলাদা directory, `php.ini`, `ext`, `tmp`, log path ব্যবহার করে।
- [ ] Apache-এ `mod_proxy`, `mod_proxy_fcgi` active; `httpd.exe -t` → `Syntax OK`।
- [ ] `httpd.exe -S`-এ default reject, explicit localhost এবং project vhost ঠিক আছে।
- [ ] PHP 7.4 `9074`, PHP 8.5 `9085`-এ শুধু `127.0.0.1` bind।
- [ ] প্রতিটি `.php` vhost-এর `DocumentRoot`, `SCRIPT_FILENAME`, FastCGI port মিলেছে।
- [ ] `localhost/phpmyadmin` local-only; default-invalid HTTP/HTTPS 403।
- [ ] PHP probe প্রত্যাশিত `PHP_VERSION|cgi-fcgi` দিয়েছে; temporary file মুছে ফেলা হয়েছে।
- [ ] Startup ও shutdown script test করা হয়েছে; port/process/PID file state যাচাই করা হয়েছে।
- [ ] একই Apache/MySQL একসঙ্গে Control Panel, service এবং script দিয়ে duplicate start হচ্ছে না।

## Official reference

- [Apache Friends — XAMPP download](https://www.apachefriends.org/download.html)
- [Apache Friends — Windows FAQ, start/stop/security](https://www.apachefriends.org/faq_windows.html)
- [PHP — Windows downloads](https://windows.php.net/download/)
- [PHP — Windows release archive](https://windows.php.net/downloads/releases/archives/)
- [PHP manual — Windows binaries, TS/NTS, Visual C++ runtime](https://www.php.net/manual/en/install.windows.manual.php)
- [PHP manual — `php.ini` search order](https://www.php.net/manual/en/configuration.file.php)
- [PHP — supported branches](https://www.php.net/supported-versions.php)
- [PHP — unsupported/EOL branches](https://www.php.net/eol.php)
- [Apache 2.4 — `mod_proxy`](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html)
- [Apache 2.4 — `mod_proxy_fcgi` and `ProxyFCGISetEnvIf`](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html)
- [Apache 2.4 — name-based virtual hosts](https://httpd.apache.org/docs/2.4/vhosts/name-based.html)
- [curl — official CA bundle](https://curl.se/docs/caextract.html)

> Official pages and available binaries change. Recheck release/support status and checksums when repeating the setup; do not treat archived PHP 7.4 as a supported production runtime.
