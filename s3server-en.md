# XAMPP Multi-PHP FastCGI Setup 2026

## Run PHP 7.4 and PHP 8.5 side-by-side on Windows XAMPP

This guide documents a working Windows XAMPP arrangement in which Apache 2.4 routes each virtual host to a separate PHP FastCGI listener. It covers the installation path, PHP binaries and `php.ini` files, Apache modules, name resolution, sample virtual hosts outside `htdocs` and `takenolizer-app`, phpMyAdmin, hidden start/stop scripts, automatic startup, CLI checks, live HTTP probes, and common repairs.

> **Tested workspace snapshot (13 December 2026):** Windows, `C:\xampp`, Apache 2.4.65, XAMPP's default PHP 8.5.12, PHP 7.4.33 FastCGI at `127.0.0.1:9074`, and PHP 8.5.13 FastCGI at `127.0.0.1:9085`. The tested hosts include `takenolizer.local`, `s3test.cot`, `aibm.cot`, `s3s85.cot`, `s3s74.cot`, and `localhost/phpmyadmin`.

This is a local development guide, not a production deployment recipe.

## 1. Security and support status

- PHP 7.4.33 is the final PHP 7.4 release. PHP 7.4 reached end of life on 28 November 2022. Retain it only for legacy compatibility, bind it to loopback, and do not expose it to the internet or an untrusted LAN.
- PHP 8.5 remains supported. As of the date above, PHP 8.6 is also listed as a supported branch; this project intentionally documents the installed PHP 8.5.13 runtime.
- XAMPP and PHP download versions change. Check the official release page, checksums, bundled Apache version, compiler runtime, and support status when downloading.
- Bind FastCGI to `127.0.0.1`, not `0.0.0.0`. Do not configure Apache as an open proxy.
- Do not expose the XAMPP root, phpMyAdmin, or a default MariaDB/MySQL root account to the public internet.

References: [PHP supported versions](https://www.php.net/supported-versions.php), [PHP end-of-life releases](https://www.php.net/eol.php), and the [XAMPP Windows security FAQ](https://www.apachefriends.org/faq_windows.html).

## 2. How the components fit together

| Component | Purpose | Example |
|---|---|---|
| Apache `mod_proxy` | Provides Apache's proxy infrastructure | Apache 2.4 |
| Apache `mod_proxy_fcgi` | Forwards matching PHP requests over FastCGI | `mod_proxy_fcgi.so` |
| `php-cgi.exe` | Executes PHP requests; Apache does not start it automatically | PHP 7.4 or PHP 8.5 |
| PHP 7.4 listener | Legacy application's backend | `127.0.0.1:9074` |
| PHP 8.5 listener | Current application's backend | `127.0.0.1:9085` |
| XAMPP default PHP | Handles XAMPP pages or any PHP route not assigned to a FastCGI host | `C:\xampp\php` |
| Windows hosts file | Resolves local development names to this PC | `127.0.0.1` |

`mod_proxy_fcgi` forwards requests but does not manage or launch the FastCGI application process. Start `php-cgi.exe` independently and keep it available while Apache is serving requests. See Apache's official [mod_proxy_fcgi documentation](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html).

### Host-to-PHP mapping in the tested setup

| Host | Protocol | PHP runtime |
|---|---|---|
| `takenolizer.local` | HTTP and HTTPS | PHP 8.5.13 |
| `s3test.cot`, `www.s3test.cot` | HTTP | PHP 8.5.13 |
| `aibm.cot`, `www.aibm.cot` | HTTP | PHP 7.4.33 |
| `s3s85.cot`, `www.s3s85.cot` | HTTP | PHP 8.5.13 |
| `s3s74.cot`, `www.s3s74.cot` | HTTP | PHP 7.4.33 |
| `localhost` | HTTP | XAMPP's default PHP; `/phpmyadmin/` is local-only |

## 3. Download and install XAMPP

1. Download the Windows installer or archive from the [official Apache Friends download page](https://www.apachefriends.org/download.html). The official [Windows FAQ](https://www.apachefriends.org/faq_windows.html) describes installer and archive setup.
2. Use `C:\xampp` if possible. Do not overwrite an existing XAMPP installation without first backing up databases, applications, and Apache/PHP configuration.
3. Install or start Apache, the XAMPP PHP runtime, phpMyAdmin, MariaDB, and the XAMPP Control Panel. Check for port conflicts before proceeding.
4. Administrator privileges may be needed for service installation or editing protected system files.
5. Choose one process-management method. Do not start Apache/MySQL in the Control Panel and then launch another copy with the custom scripts.

XAMPP may package MariaDB in place of Oracle MySQL. The familiar `mysqld.exe` and `mysqladmin.exe` tools may still be used. The [XAMPP FAQ](https://www.apachefriends.org/faq_windows.html) explains this packaging change.

## 4. Install PHP 7.4 and PHP 8.5 in separate directories

### 4.1 Download official Windows builds

- Current PHP Windows builds: [windows.php.net/download](https://windows.php.net/download/).
- Older PHP releases: [official Windows release archive](https://windows.php.net/downloads/releases/archives/).
- Installation and build-type guidance: [PHP manual — Windows binaries](https://www.php.net/manual/en/install.windows.manual.php).

The tested versions are PHP 7.4.33 and PHP 8.5.13. Their archive names are commonly similar to:

- `php-7.4.33-Win32-vc15-x64.zip`
- `php-8.5.13-Win32-vs17-x64.zip`

Confirm the exact name and package on the official archive page before downloading. Select the correct architecture, compiler/runtime, and build type. PHP's Windows manual notes that official builds require a compatible Microsoft Visual C++ runtime. If the PHP executable reports a missing runtime DLL, install the matching x64 [Microsoft Visual C++ Redistributable](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist/).

**Thread-Safe (TS) and Non-Thread-Safe (NTS):** PHP's Windows manual generally recommends NTS builds for FastCGI and TS builds for Apache `mod_php`. The PHP 7.4 and 8.5 binaries already present in this tested workspace report `PHP_ZTS=1`, yet their `php-cgi.exe` processes were verified serving FastCGI requests. For a fresh installation, follow the current PHP manual's NTS recommendation. Do not swap an existing TS build for NTS without checking extension compatibility and retesting every site.

### 4.2 Extract each version

Extract the contents directly into separate folders:

```text
C:\xampp\php74\
C:\xampp\php85\
```

Do not leave an extra nested version folder such as `C:\xampp\php74\php-7.4.33\`. Each target folder should directly contain `php.exe`, `php-cgi.exe`, `php.ini-development`, `php.ini-production`, and `ext\`.

Create writable temporary and log directories in PowerShell:

```powershell
New-Item -ItemType Directory -Force `
  C:\xampp\php74\tmp, C:\xampp\php74\logs, `
  C:\xampp\php85\tmp, C:\xampp\php85\logs, `
  C:\xampp\tmp | Out-Null
```

### 4.3 Give each PHP version its own `php.ini`

Create independent configuration files. Do not use the default `C:\xampp\php\php.ini` as the active ini for PHP 7.4 or PHP 8.5.

```powershell
Copy-Item C:\xampp\php74\php.ini-development C:\xampp\php74\php.ini
Copy-Item C:\xampp\php85\php.ini-development C:\xampp\php85\php.ini
```

Example settings for `C:\xampp\php74\php.ini`:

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

Use the equivalent PHP 8.5 paths in `C:\xampp\php85\php.ini`. Tune resource limits for the application; they are not universal requirements. For larger uploads, `post_max_size` should be slightly higher than `upload_max_filesize`.

### 4.4 Extensions and CA certificates

Enable only extensions whose DLLs are present in that version's `ext\` directory. Extension names may differ by PHP release: the tested PHP 7.4 configuration uses `gd2`, while PHP 8.x generally uses `gd`. Avoid duplicate active `extension=` lines.

Typical database/web extensions, if required by the application:

```ini
extension=curl
extension=fileinfo
extension=mbstring
extension=mysqli
extension=openssl
extension=pdo_mysql
```

For GD, follow the shipped `php.ini` and DLL name for that exact build. Add `zend_extension=opcache` only once and only when the matching OpCache DLL is present.

If PHP/curl needs an explicit CA bundle, download the real bundle from curl's official endpoint. Do not save the curl homepage HTML as `cacert.pem`:

```powershell
New-Item -ItemType Directory -Force C:\xampp\php74\extras\ssl,
  C:\xampp\php85\extras\ssl | Out-Null
curl.exe --fail --location https://curl.se/ca/cacert.pem `
  --output C:\xampp\php74\extras\ssl\cacert.pem
curl.exe --fail --location https://curl.se/ca/cacert.pem `
  --output C:\xampp\php85\extras\ssl\cacert.pem
```

Set each PHP version's own paths:

```ini
curl.cainfo = "C:\xampp\php74\extras\ssl\cacert.pem"
openssl.cafile = "C:\xampp\php74\extras\ssl\cacert.pem"
```

Use the PHP 8.5 directory in its ini. curl's [official CA extract page](https://curl.se/docs/caextract.html) publishes bundle details and hashes.

### 4.5 Verify the CLI and ini paths

```powershell
& C:\xampp\php74\php.exe -v
& C:\xampp\php85\php.exe -v
& C:\xampp\php\php.exe -v

& C:\xampp\php74\php.exe --ini
& C:\xampp\php85\php.exe --ini
& C:\xampp\php74\php.exe -m
& C:\xampp\php85\php.exe -m
```

Expect PHP 7.4.33 and PHP 8.5.13, with each `Loaded Configuration File` pointing to its own ini. `php.exe -v` checks the CLI runtime only; it does not prove that FastCGI is listening or that Apache routes a site correctly.

## 5. Apache modules, include order, and local host names

### 5.1 Enable the proxy modules

In `C:\xampp\apache\conf\httpd.conf`, verify that these lines are active and appear only once:

```apache
LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_fcgi_module modules/mod_proxy_fcgi.so
```

Ensure the virtual-host file is included:

```apache
Include conf/extra/httpd-vhosts.conf
```

For HTTPS, the SSL module and `Include conf/extra/httpd-ssl.conf` must also be active. XAMPP's PHP and phpMyAdmin aliases are normally configured in `httpd-xampp.conf`; do not add duplicate aliases or duplicate `Include` directives.

The tested XAMPP configuration has both proxy modules loaded and includes `httpd-vhosts.conf`. See Apache's official [mod_proxy](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html) and [mod_proxy_fcgi](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html) documentation.

### 5.2 Edit the Windows hosts file

Open an editor as Administrator and edit:

```text
C:\Windows\System32\drivers\etc\hosts
```

Example entries:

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

`localhost` is normally already defined; check before adding another entry:

```powershell
Resolve-DnsName demo74.test
ping.exe -n 1 demo74.test
```

The hosts file affects only this PC. Apache must also have matching `ServerName`/`ServerAlias` entries. Apache's [name-based virtual-host documentation](https://httpd.apache.org/docs/2.4/vhosts/name-based.html) explains that an unmatched hostname uses the first matching virtual host.

## 6. Create demo projects outside `htdocs` and `takenolizer-app`

The examples use `C:\xampp\sites\`, separate from both `htdocs` and `takenolizer-app`.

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

`demo74\public\index.php` should report PHP 7.4; `demo85\public\index.php` should report PHP 8.5.

## 7. Copy-paste `httpd-vhosts.conf` example

Back up `C:\xampp\apache\conf\extra\httpd-vhosts.conf` first. Merge and adapt the example; do not blindly replace a live configuration or add duplicate virtual hosts for existing names.

```apache
# Reject unknown HTTP hosts instead of falling through to a PHP handler.
<VirtualHost *:80>
    ServerName default.invalid
    <Location />
        Require all denied
    </Location>
</VirtualHost>

# Reject unknown HTTPS hosts as well.
<VirtualHost *:443>
    ServerName default.invalid
    SSLEngine on
    SSLCertificateFile "C:/xampp/apache/conf/ssl.crt/server.crt"
    SSLCertificateKeyFile "C:/xampp/apache/conf/ssl.key/server.key"
    <Location />
        Require all denied
    </Location>
</VirtualHost>

# Keep localhost explicit so the rejecting default does not block phpMyAdmin.
<VirtualHost *:80>
    ServerName localhost
    DocumentRoot "C:/xampp/htdocs"
    <Directory "C:/xampp/htdocs">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require local
    </Directory>
</VirtualHost>

# PHP 7.4 project, outside htdocs and takenolizer-app.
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

    ProxyFCGISetEnvIf "true" SCRIPT_FILENAME "C:/xampp/sites/demo74/public%{reqenv:SCRIPT_NAME}"
    <FilesMatch "\.php$">
        SetHandler "proxy:fcgi://127.0.0.1:9074/"
    </FilesMatch>

    ErrorLog "C:/xampp/apache/logs/demo74-error.log"
    CustomLog "C:/xampp/apache/logs/demo74-access.log" combined
</VirtualHost>

# PHP 8.5 project with its own document root and listener.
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

### 7.1 Why the trailing slash and `SCRIPT_FILENAME` matter

- Keep the slash at the end of the FastCGI handler: `SetHandler "proxy:fcgi://127.0.0.1:9074/"`. In this setup, omitting it caused a malformed proxy target/DNS lookup error.
- If PHP receives an incorrect disk path, it can return `No input file specified`. `ProxyFCGISetEnvIf` maps the document root and request script name to the Windows filesystem path. See Apache's [`ProxyFCGISetEnvIf` documentation](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html#proxyfcgisetenvif).
- The handler applies only to `.php` files. A vhost without an explicit handler can fall back to XAMPP's global PHP module/default handler; a rejecting default vhost reduces that risk.
- `Require local` is appropriate for local development. If LAN access is genuinely required, define a specific network and firewall policy rather than using `Require all granted` indiscriminately.
- `AllowOverride All` permits project `.htaccess` rewrite rules. PHP `php_value`/`php_flag` directives intended for `mod_php` are not FastCGI ini overrides; put PHP settings in the relevant version's `php.ini`.

### 7.2 Map the existing domains

The tested site-to-port mapping is:

```apache
# takenolizer.local: PHP 8.5 on HTTP and HTTPS
SetHandler "proxy:fcgi://127.0.0.1:9085/"

# s3test.cot and s3s85.cot: PHP 8.5
SetHandler "proxy:fcgi://127.0.0.1:9085/"

# aibm.cot and s3s74.cot: PHP 7.4
SetHandler "proxy:fcgi://127.0.0.1:9074/"
```

Give each vhost its own `DocumentRoot`, matching `<Directory>`, and matching `SCRIPT_FILENAME` mapping. Add `ServerAlias www.example.test` only when that alias is required. The current `takenolizer.local` configuration does not define `www.takenolizer.local`; add it explicitly if needed.

### 7.3 Optional HTTPS demo vhost

Use this pattern only when Apache's SSL module and `Listen 443` are active. The XAMPP sample certificate is self-signed and may not match the local hostname; do not use it as a trusted public certificate.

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

## 8. phpMyAdmin and `localhost`

XAMPP's phpMyAdmin alias is normally configured in `C:\xampp\apache\conf\extra\httpd-xampp.conf`:

```apache
Alias /phpmyadmin "C:/xampp/phpMyAdmin/"
<Directory "C:/xampp/phpMyAdmin">
    AllowOverride AuthConfig
    Require local
</Directory>
```

Keeping phpMyAdmin local-only is intentional. Open:

```text
http://localhost/phpmyadmin/
```

If the rejecting `default.invalid` vhost receives an unmatched `localhost` request, phpMyAdmin may return 403 even though its own directory has `Require local`. Define an explicit `ServerName localhost` vhost. Do not remove or duplicate XAMPP's phpMyAdmin Alias/Directory block.

**For a 403:** check `httpd.exe -S` for the `localhost` vhost, confirm the request comes from loopback, and check the Alias/`Require local` rules in `httpd-xampp.conf`. Do not make `default.invalid` permissive to work around the issue.

## 9. Copy-paste management script: `start-all-xampp.bat`

Save this example as `C:\xampp\start-all-xampp.bat`. It starts the two loopback FastCGI processes, checks listener readiness, validates Apache syntax, and starts Apache and MySQL/MariaDB in hidden windows. Component logs are written under `C:\xampp\tmp\`.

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

## 10. Copy-paste safe shutdown: `stop-all-xampp.bat`

Save this as `C:\xampp\stop-all-xampp.bat`. It requests a MySQL shutdown using `mysqladmin` (assuming the local root account has no password), checks managed PHP PID files against the expected executable and port, and only targets Apache processes that match the XAMPP executable and configuration path.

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

`httpd.exe -k stop` is service-oriented. If Apache is not installed as a Windows service, `AH00436: No installed service named "Apache2.4"` is expected. The fallback above targets only verified standalone XAMPP Apache processes. Never use `taskkill /IM php-cgi.exe` or `Stop-Process -Name php-cgi`; that could terminate PHP processes belonging to other applications.

If the MySQL root account has a password, adapt shutdown to the local authentication policy. Do not hard-code credentials in scripts or source control. The script continues stopping other managed components after a MySQL error and returns a non-zero status if shutdown was incomplete.

## 11. Hidden launchers and Windows auto-start

Double-clicking a batch file can show its own Command Prompt window even when its child services are hidden. Use Windows Script Host (`wscript.exe`) to launch the batch without a visible window.

Save as `C:\xampp\start-all-xampp-hidden.vbs`:

```vbscript
Set shell = CreateObject("WScript.Shell")
shell.Run "cmd.exe /c ""C:\xampp\start-all-xampp.bat"" > ""C:\xampp\tmp\start-all-xampp.log"" 2>&1", 0, False
```

Save as `C:\xampp\stop-all-xampp-hidden.vbs`:

```vbscript
Set shell = CreateObject("WScript.Shell")
shell.Run "cmd.exe /c ""C:\xampp\stop-all-xampp.bat"" > ""C:\xampp\tmp\stop-all-xampp.log"" 2>&1", 0, False
```

Start with `wscript.exe C:\xampp\start-all-xampp-hidden.vbs`; stop with the corresponding stop wrapper. For diagnostics, run the `.bat` directly in PowerShell or Command Prompt so warnings are visible. The hidden wrappers redirect batch output to logs.

### Start automatically at user logon

1. Open Task Scheduler and choose **Create Task**.
2. Under **General**, name it `XAMPP Multi-PHP`. Enable **Run with highest privileges** only if required. Running as the normal interactive user keeps file permissions and logs predictable.
3. Add an **At log on** trigger for the intended user.
4. Add an action with Program `wscript.exe` and arguments `"C:\xampp\start-all-xampp-hidden.vbs"`.
5. Set the task to **Do not start a new instance** if it is already running.
6. Do not also auto-start Apache/MySQL in the Control Panel or install duplicate services.

Starting at machine boot before a user logs on requires extra review of task identity, file ACLs, database credentials, and logs. A user-logon trigger is simpler for a development workstation.

## 12. Start, port, PHP version, and HTTP checks

### 12.1 Validate Apache syntax and virtual hosts

Run in PowerShell:

```powershell
& C:\xampp\apache\bin\httpd.exe -t
& C:\xampp\apache\bin\httpd.exe -S
```

The first command should print:

```text
Syntax OK
```

In `-S` output, check that `default.invalid` is the first/default host, `localhost` is explicit, and every `ServerName`/`ServerAlias` maps to the intended port.

### 12.2 Check listening ports and process windows

```powershell
$ports = 80,443,3306,9074,9085
Get-NetTCPConnection -State Listen |
  Where-Object { $ports -contains $_.LocalPort } |
  Sort-Object LocalPort |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

Inspect the matching process paths and command lines:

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

`MainWindowHandle` should be zero for service processes. This indicates no visible main window for those processes; use the `.vbs` wrapper to hide the launcher window too.

### 12.3 Probe individual ports

```powershell
Test-NetConnection 127.0.0.1 -Port 9074
Test-NetConnection 127.0.0.1 -Port 9085
Test-NetConnection 127.0.0.1 -Port 80
Test-NetConnection 127.0.0.1 -Port 443
Test-NetConnection 127.0.0.1 -Port 3306
```

`TcpTestSucceeded : True` confirms reachability only; it does not prove that a PHP host uses the intended version.

### 12.4 Use a temporary PHP probe

Temporarily create `fcgi-probe.php` in the relevant site's DocumentRoot:

```php
<?php
header('Content-Type: text/plain; charset=utf-8');
echo PHP_VERSION, '|', PHP_SAPI, PHP_EOL;
```

Use `curl.exe --resolve` to select the Host header and loopback IP:

```powershell
curl.exe --silent --show-error --resolve aibm.cot:80:127.0.0.1 `
  http://aibm.cot/fcgi-probe.php

curl.exe --silent --show-error --resolve s3s85.cot:80:127.0.0.1 `
  http://s3s85.cot/fcgi-probe.php

curl.exe --silent --show-error --resolve takenolizer.local:443:127.0.0.1 -k `
  https://takenolizer.local/fcgi-probe.php
```

Expected output is `7.4.33|cgi-fcgi` or `8.5.13|cgi-fcgi`. `--resolve` overrides DNS for that request. `-k` is only for local self-signed certificate testing; do not disable certificate validation in production.

Delete the probe file immediately after testing. Do not leave `phpinfo()` exposed in a document root. To check the local phpMyAdmin and rejecting default vhost:

```powershell
curl.exe --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve localhost:80:127.0.0.1 http://localhost/phpmyadmin/

curl.exe --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve default.invalid:80:127.0.0.1 http://default.invalid/
```

Expected: phpMyAdmin returns a local HTTP 200/login page; `default.invalid` returns HTTP 403. Check HTTPS rejection with:

```powershell
curl.exe -k --silent --show-error --output NUL --write-out "HTTP=%{http_code}`n" `
  --resolve default.invalid:443:127.0.0.1 https://default.invalid/
```

## 13. Troubleshooting

### `AH00526` or a syntax error

1. Run `httpd.exe -t`.
2. Check the reported file and line for quotes, missing `</Directory>`/`</VirtualHost>`, invalid paths, or duplicate directives.
3. Do not restart until `httpd.exe -t` and `httpd.exe -S` complete successfully.

### HTTP 503, connection refused, or proxy errors

```powershell
Test-NetConnection 127.0.0.1 -Port 9074
Test-NetConnection 127.0.0.1 -Port 9085
Get-Content C:\xampp\tmp\php9074-fastcgi.err.log -Tail 50
Get-Content C:\xampp\tmp\php9085-fastcgi.err.log -Tail 50
Get-Content C:\xampp\apache\logs\error.log -Tail 80
```

- If a listener is down, inspect that `php-cgi.exe` startup, ini, and port conflict first.
- Check that each vhost points at the intended `9074` or `9085` port.
- If a port is already in use, inspect its PID and executable path. Do not blindly kill it.
- Start the PHP FastCGI backends before Apache; the management script follows this order.

### `No input file specified`

- Confirm `DocumentRoot` and `<Directory>` use the same path.
- Confirm `SCRIPT_FILENAME` maps to the exact Windows path for that site.
- Check the URL, file name, path separators, and file access.
- Confirm the `SetHandler` URL ends in `/`.

### The wrong PHP version is serving a site

- Use `curl --resolve` to ensure the request uses the expected hostname.
- Inspect `httpd.exe -S` to see which vhost matched.
- Check the `.php` handler and port inside that vhost.
- Unmatched hosts use the first/default vhost. Deny the default host and define a separate explicit local vhost for `localhost`.
- Remove stale cPanel/LSAPI handler rules, Linux paths, or PHP `php_value` blocks from project `.htaccess` files only after preserving valid Apache rewrite/security rules.

### Extension warnings or missing DLLs

```powershell
& C:\xampp\php74\php.exe --ini
& C:\xampp\php74\php.exe -m
& C:\xampp\php85\php.exe --ini
& C:\xampp\php85\php.exe -m
```

- Make sure `extension_dir` points to that version's own `ext` directory.
- Confirm the DLL exists, the extension directive is not duplicated, and architecture/compiler/build type match.
- Inspect CLI warnings and the FastCGI stderr logs. Never reuse an extension DLL from a different PHP build.

### phpMyAdmin returns HTTP 403

- Check the `/phpmyadmin` Alias and `Require local` directory block in `httpd-xampp.conf`.
- Add an explicit `ServerName localhost` vhost. Keep `default.invalid` deny-all for unmatched hosts.
- Use `curl.exe --resolve localhost:80:127.0.0.1 http://localhost/phpmyadmin/` to verify the loopback route.

### `httpd.exe -k stop` says no service is installed

If Apache was not installed as a Windows service, `AH00436` is expected. Use the XAMPP Control Panel or a verified standalone process manager. If a process remains, compare `C:\xampp\apache\logs\httpd.pid` with the actual executable and config path. Never terminate an unverified process based only on a stale PID file.

## 14. Rules for `.htaccess`

- Keep Apache rewrites, access controls, headers, and cache rules in `.htaccess` only when the vhost's `AllowOverride` permits them.
- `php_value` and `php_flag` are commonly used with Apache `mod_php`; they are not reliable FastCGI ini overrides and may cause “Invalid command” errors. Put PHP settings in `C:\xampp\php74\php.ini` or `C:\xampp\php85\php.ini`.
- cPanel/LSAPI handlers such as `AddHandler application/x-httpd-ea-php...` are not XAMPP Windows FastCGI handlers.
- Do not use Linux paths such as `/opt/alt/php...` or `/var/lib/php...` in Windows configuration.
- Inspect rules before removing stale directives. Do not empty an entire `.htaccess` file without preserving valid rewrite and security rules.

## 15. Release checklist

- [ ] XAMPP, Apache, and PHP binaries came from official sources; versions, architectures, and runtimes match.
- [ ] PHP 7.4 is isolated to loopback-only legacy development and is not internet-exposed.
- [ ] `php74` and `php85` have separate directories, `php.ini`, extensions, temp folders, and logs.
- [ ] `mod_proxy` and `mod_proxy_fcgi` are active; `httpd.exe -t` prints `Syntax OK`.
- [ ] `httpd.exe -S` shows the rejecting default, explicit localhost, and project vhosts.
- [ ] PHP 7.4 and PHP 8.5 bind only to `127.0.0.1:9074` and `127.0.0.1:9085`.
- [ ] Each PHP vhost has a matching DocumentRoot, `SCRIPT_FILENAME`, and FastCGI port.
- [ ] `localhost/phpmyadmin` remains local-only; `default.invalid` returns HTTP/HTTPS 403.
- [ ] Temporary probes return the expected `PHP_VERSION|cgi-fcgi` and are removed.
- [ ] Start/stop scripts have been tested; port, process, and PID-file states are verified.
- [ ] Apache/MySQL are not started simultaneously by the Control Panel, a service, and the custom scripts.

## Official references

- [Apache Friends — XAMPP download](https://www.apachefriends.org/download.html)
- [Apache Friends — Windows FAQ, start/stop, and security](https://www.apachefriends.org/faq_windows.html)
- [PHP — Windows downloads](https://windows.php.net/download/)
- [PHP — Windows release archive](https://windows.php.net/downloads/releases/archives/)
- [PHP manual — Windows binaries, TS/NTS, and Visual C++ runtime](https://www.php.net/manual/en/install.windows.manual.php)
- [PHP manual — `php.ini` search order](https://www.php.net/manual/en/configuration.file.php)
- [PHP — supported branches](https://www.php.net/supported-versions.php)
- [PHP — unsupported/end-of-life branches](https://www.php.net/eol.php)
- [Apache 2.4 — `mod_proxy`](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html)
- [Apache 2.4 — `mod_proxy_fcgi` and `ProxyFCGISetEnvIf`](https://httpd.apache.org/docs/2.4/mod/mod_proxy_fcgi.html)
- [Apache 2.4 — name-based virtual hosts](https://httpd.apache.org/docs/2.4/vhosts/name-based.html)
- [curl — official CA bundle](https://curl.se/docs/caextract.html)

> Official pages and available binaries change. Recheck support status and checksums when repeating these steps. The archived PHP 7.4 branch is not a supported production runtime.
